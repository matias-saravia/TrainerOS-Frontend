// ─── A trainer's public page ─────────────────────────────────────────
// Saved as JSON in trainer_pages.draft / .published. Anything read back goes
// through parsePage() first, so these types always hold in the app.

export const THEMES = ['claro', 'oscuro', 'energia', 'minimal'] as const
export type ThemeId = (typeof THEMES)[number]

export const ITEM_ICONS = [
  'check', 'dumbbell', 'heart-pulse', 'flame', 'target', 'trophy', 'timer',
  'calendar', 'users', 'salad', 'zap', 'star', 'map-pin', 'message-circle',
] as const
export type ItemIcon = (typeof ITEM_ICONS)[number]

/** What a button does: write on WhatsApp, open the student access, or a link. */
export const BUTTON_ACTIONS = ['whatsapp', 'login', 'link', 'none'] as const
export type ButtonAction = (typeof BUTTON_ACTIONS)[number]

export interface PageButton {
  label: string
  action: ButtonAction
  /** Only for 'link' */
  url: string
}

/** A photo is its public URL in the landing bucket, '' when there is none. */
export type ImageUrl = string

export interface HeroProps { image: ImageUrl; title: string; subtitle: string; button: PageButton }
export interface AboutProps { image: ImageUrl; title: string; text: string; imageSide: 'left' | 'right' }
export interface TextProps { title: string; text: string; align: 'left' | 'center' }
export interface ImageProps { image: ImageUrl; caption: string; wide: boolean }
export interface Item { icon: ItemIcon; title: string; text: string }
export interface ItemsProps { title: string; items: Item[] }
export interface Plan { name: string; price: string; period: string; features: string[]; featured: boolean; button: PageButton }
export interface PlansProps { title: string; plans: Plan[] }
export interface GalleryProps { title: string; images: ImageUrl[] }
export interface Testimonial { name: string; text: string; image: ImageUrl }
export interface TestimonialsProps { title: string; items: Testimonial[] }
export interface ContactProps { title: string; text: string; email: string; location: string; mapsUrl: string; hours: string }
export interface Faq { q: string; a: string }
export interface FaqProps { title: string; items: Faq[] }

export interface BlockPropsMap {
  hero: HeroProps
  about: AboutProps
  text: TextProps
  image: ImageProps
  items: ItemsProps
  plans: PlansProps
  gallery: GalleryProps
  testimonials: TestimonialsProps
  contact: ContactProps
  faq: FaqProps
}

export type BlockType = keyof BlockPropsMap
export const BLOCK_TYPES = [
  'hero', 'about', 'text', 'image', 'items', 'plans', 'gallery', 'testimonials', 'contact', 'faq',
] as const satisfies readonly BlockType[]

export type Block = {
  [T in BlockType]: { id: string; type: T; hidden: boolean; props: BlockPropsMap[T] }
}[BlockType]

export type BlockOf<T extends BlockType> = Extract<Block, { type: T }>

export interface PageDoc {
  theme: ThemeId
  /** #rrggbb */
  accent: string
  /** Digits only, with country code (5491122334455). Used by every WhatsApp button. */
  whatsapp: string
  /** Instagram user, without @ */
  instagram: string
  blocks: Block[]
}

/** Limits, also checked by parsePage when reading. */
export const LIMITS = {
  blocks: 30,
  listItems: 12,
  plans: 6,
  planFeatures: 12,
  faqs: 20,
  galleryImages: 12,
  title: 120,
  short: 80,
  text: 2000,
  url: 500,
} as const
