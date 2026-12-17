import {
  BLOCK_TYPES, BUTTON_ACTIONS, ITEM_ICONS, LIMITS, THEMES,
  type Block, type BlockType, type PageButton, type PageDoc,
} from '../types'
import { instagramUser, normalizeHex, safeLink, whatsappDigits } from './safeUrl'

// Reads a page saved as JSON, whatever it holds, into a valid PageDoc.
// Unknown blocks are dropped, missing fields get their empty value, texts
// are cut to their limit and photos must come from the landing bucket.
// A page saved by an older or newer app still renders.

export const DEFAULT_ACCENT = '#e6f23c'

type Obj = Record<string, unknown>

function obj(v: unknown): Obj {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {}
}

function str(v: unknown, max: number): string {
  return typeof v === 'string' ? v.slice(0, max) : ''
}

function oneOf<T extends string>(v: unknown, options: readonly T[], fallback: T): T {
  return options.includes(v as T) ? (v as T) : fallback
}

function list(v: unknown, max: number): unknown[] {
  return Array.isArray(v) ? v.slice(0, max) : []
}

/** Public URL prefix of the photos bucket. */
export function landingImageBase(supabaseUrl: string): string {
  return `${supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/public/landing/`
}

export interface ParseOptions {
  /** landingImageBase(VITE_SUPABASE_URL). Photos outside it are dropped. */
  imageBase: string
}

export function parsePage(raw: unknown, { imageBase }: ParseOptions): PageDoc {
  const doc = obj(raw)

  const image = (v: unknown): string => {
    const s = str(v, LIMITS.url)
    if (!s.startsWith(imageBase)) return ''
    const rest = s.slice(imageBase.length)
    return /^[0-9a-f-]{36}\/[A-Za-z0-9._-]+$/.test(rest) ? s : ''
  }

  const button = (v: unknown): PageButton => {
    const b = obj(v)
    const action = oneOf(b.action, BUTTON_ACTIONS, 'none')
    return {
      label: str(b.label, LIMITS.short),
      action,
      url: action === 'link' ? safeLink(str(b.url, LIMITS.url)) : '',
    }
  }

  const title = (p: Obj) => str(p.title, LIMITS.title)
  const text = (p: Obj) => str(p.text, LIMITS.text)

  const parsers: { [T in BlockType]: (p: Obj) => Extract<Block, { type: T }>['props'] } = {
    hero: p => ({ image: image(p.image), title: title(p), subtitle: str(p.subtitle, LIMITS.text), button: button(p.button) }),
    about: p => ({ image: image(p.image), title: title(p), text: text(p), imageSide: oneOf(p.imageSide, ['left', 'right'] as const, 'left') }),
    text: p => ({ title: title(p), text: text(p), align: oneOf(p.align, ['left', 'center'] as const, 'left') }),
    image: p => ({ image: image(p.image), caption: str(p.caption, LIMITS.title), wide: p.wide === true }),
    items: p => ({
      title: title(p),
      items: list(p.items, LIMITS.listItems).map(obj).map(i => ({
        icon: oneOf(i.icon, ITEM_ICONS, 'check'),
        title: str(i.title, LIMITS.title),
        text: str(i.text, LIMITS.text),
      })),
    }),
    plans: p => ({
      title: title(p),
      plans: list(p.plans, LIMITS.plans).map(obj).map(plan => ({
        name: str(plan.name, LIMITS.short),
        price: str(plan.price, LIMITS.short),
        period: str(plan.period, LIMITS.short),
        features: list(plan.features, LIMITS.planFeatures).map(f => str(f, LIMITS.title)),
        featured: plan.featured === true,
        button: button(plan.button),
      })),
    }),
    gallery: p => ({ title: title(p), images: list(p.images, LIMITS.galleryImages).map(image).filter(Boolean) }),
    testimonials: p => ({
      title: title(p),
      items: list(p.items, LIMITS.listItems).map(obj).map(t => ({
        name: str(t.name, LIMITS.short),
        text: str(t.text, LIMITS.text),
        image: image(t.image),
      })),
    }),
    contact: p => ({
      title: title(p),
      text: text(p),
      email: str(p.email, LIMITS.short),
      location: str(p.location, LIMITS.title),
      mapsUrl: safeLink(str(p.mapsUrl, LIMITS.url)),
      hours: str(p.hours, LIMITS.title),
    }),
    faq: p => ({
      title: title(p),
      items: list(p.items, LIMITS.faqs).map(obj).map(f => ({ q: str(f.q, LIMITS.title), a: str(f.a, LIMITS.text) })),
    }),
  }

  const seen = new Set<string>()
  const blocks: Block[] = []
  for (const rawBlock of list(doc.blocks, LIMITS.blocks)) {
    const b = obj(rawBlock)
    const type = b.type as BlockType
    if (!BLOCK_TYPES.includes(type)) continue
    let id = str(b.id, 40)
    if (!id || seen.has(id)) id = `b${blocks.length}-${type}`
    seen.add(id)
    blocks.push({ id, type, hidden: b.hidden === true, props: parsers[type](obj(b.props)) } as Block)
  }

  return {
    theme: oneOf(doc.theme, THEMES, 'claro'),
    accent: normalizeHex(str(doc.accent, 7), DEFAULT_ACCENT),
    whatsapp: whatsappDigits(str(doc.whatsapp, 30)),
    instagram: instagramUser(str(doc.instagram, LIMITS.url)),
    blocks,
  }
}
