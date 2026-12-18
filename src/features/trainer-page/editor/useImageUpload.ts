import { useState } from 'react'
import { useAuth } from '../../auth'
import { uploadLandingImage } from '../api/trainerPage.api'
import { ImageError, shrinkImage } from '../utils/image'

/** Picks a photo, makes it smaller and uploads it. Returns the public URL. */
export function useImageUpload() {
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const upload = async (file: File, maxSide: number): Promise<string | null> => {
    if (!user) return null
    setBusy(true)
    setError('')
    try {
      const blob = await shrinkImage(file, maxSide)
      return await uploadLandingImage(user.id, blob)
    } catch (err) {
      setError(
        err instanceof ImageError ? err.message
        // The storage policy turns uploads down past 150 photos per trainer
        : /row-level security/i.test(err instanceof Error ? err.message : '')
          ? 'Llegaste al límite de fotos guardadas. Publicá tu página: al publicar se borran las fotos que ya no usás.'
          : 'No se pudo subir la foto. Probá de nuevo.',
      )
      return null
    } finally {
      setBusy(false)
    }
  }
  return { upload, busy, error }
}
