// Photos are made smaller in the browser before upload: a phone photo of
// 4-8 MB becomes a webp of 100-400 KB, and the page loads fast.

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024
export const ACCEPTED_IMAGES = 'image/jpeg,image/png,image/webp'

/** Size that fits inside maxSide x maxSide keeping proportions, never larger than the original. */
export function fitSize(width: number, height: number, maxSide: number): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height))
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) }
}

export class ImageError extends Error {}

export async function shrinkImage(file: File, maxSide: number): Promise<Blob> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
    throw new ImageError('Usá una foto JPG, PNG o WebP.')
  }
  let bitmap: ImageBitmap
  try {
    // Phone photos come rotated by EXIF: from-image applies it
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new ImageError('No se pudo leer la foto. Probá con otra.')
  }
  const { width, height } = fitSize(bitmap.width, bitmap.height, maxSide)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ImageError('Tu navegador no pudo procesar la foto.')
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.82))
  // Old Safari cannot write webp and returns png: use jpeg there
  const out = blob && blob.type === 'image/webp'
    ? blob
    : await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  if (!out) throw new ImageError('Tu navegador no pudo procesar la foto.')
  if (out.size > MAX_UPLOAD_BYTES) throw new ImageError('La foto es demasiado pesada.')
  return out
}
