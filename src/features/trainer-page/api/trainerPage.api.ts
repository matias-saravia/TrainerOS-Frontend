import { supabase } from '../../../lib/supabase'
import type { Json } from '../../../types/database.types'
import type { PageDoc } from '../types'
import { landingImageBase, parsePage } from '../utils/parsePage'
import { collectImages } from '../utils/collectImages'

const BUCKET = 'landing'

export const IMAGE_BASE = landingImageBase(import.meta.env.VITE_SUPABASE_URL ?? '')

export function readPage(raw: unknown): PageDoc {
  return parsePage(raw, { imageBase: IMAGE_BASE })
}

// ─── The trainer's own page ──────────────────────────────────────────

export interface MyPage {
  /** null: the trainer never opened the editor */
  draft: PageDoc | null
  published: PageDoc | null
  publishedAt: string | null
}

export async function getMyPage(trainerId: string): Promise<MyPage> {
  const { data, error } = await supabase
    .from('trainer_pages')
    .select('draft, published, published_at')
    .eq('trainer_id', trainerId)
    .maybeSingle()
  if (error) throw error
  if (!data) return { draft: null, published: null, publishedAt: null }
  return {
    draft: readPage(data.draft),
    published: data.published ? readPage(data.published) : null,
    publishedAt: data.published_at,
  }
}

export async function saveDraft(trainerId: string, doc: PageDoc): Promise<void> {
  const { error } = await supabase
    .from('trainer_pages')
    .upsert({ trainer_id: trainerId, draft: doc as unknown as Json }, { onConflict: 'trainer_id' })
  if (error) throw error
}

/** Saves the draft and makes it the public copy, in one write. */
export async function publishPage(trainerId: string, doc: PageDoc): Promise<string | null> {
  const { data, error } = await supabase
    .from('trainer_pages')
    .upsert(
      { trainer_id: trainerId, draft: doc as unknown as Json, published: doc as unknown as Json },
      { onConflict: 'trainer_id' },
    )
    .select('published_at')
    .single()
  if (error) throw error
  return data.published_at
}

export async function unpublishPage(trainerId: string): Promise<void> {
  const { error } = await supabase.from('trainer_pages').update({ published: null }).eq('trainer_id', trainerId)
  if (error) throw error
}

// ─── What a visitor sees ─────────────────────────────────────────────

export interface PublicPage {
  trainerName: string
  avatarUrl: string
  /** null: the trainer has not published a page */
  page: PageDoc | null
}

/** null when no trainer has that link. */
export async function getPublicPage(slug: string): Promise<PublicPage | null> {
  const { data, error } = await supabase.rpc('get_trainer_page', { p_slug: slug })
  if (error) throw error
  const row = data?.[0]
  if (!row) return null
  return {
    trainerName: `${row.nombre ?? ''} ${row.apellido ?? ''}`.trim(),
    avatarUrl: row.avatar_url ?? '',
    page: row.page ? readPage(row.page) : null,
  }
}

// ─── Photos ──────────────────────────────────────────────────────────

export async function uploadLandingImage(trainerId: string, image: Blob): Promise<string> {
  const ext = image.type === 'image/webp' ? 'webp' : 'jpg'
  const path = `${trainerId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(BUCKET).upload(path, image, {
    contentType: image.type,
    cacheControl: '31536000',
    upsert: false,
  })
  if (error) throw error
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/** A photo younger than this is never cleaned up: it may still be on its way into the draft. */
const CLEANUP_MIN_AGE_MS = 15 * 60_000

/**
 * Deletes the trainer's photos that none of the given pages use. Photos
 * uploaded in the last minutes stay: an upload that finishes while this runs
 * has not reached the draft yet. Best effort: a failure here never blocks
 * publishing.
 */
export async function removeUnusedImages(trainerId: string, docs: PageDoc[], now = Date.now()): Promise<void> {
  const used = new Set(docs.flatMap(collectImages))
  const { data, error } = await supabase.storage.from(BUCKET).list(trainerId, { limit: 1000 })
  if (error || !data) return
  const unused = data
    .filter(f => {
      const created = Date.parse(f.created_at ?? '')
      return Number.isFinite(created) && now - created > CLEANUP_MIN_AGE_MS
    })
    .map(f => `${trainerId}/${f.name}`)
    .filter(path => !used.has(`${IMAGE_BASE}${path}`))
  if (unused.length) await supabase.storage.from(BUCKET).remove(unused)
}
