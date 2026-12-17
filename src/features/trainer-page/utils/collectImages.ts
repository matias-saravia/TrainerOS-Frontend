import type { PageDoc } from '../types'

/** Every photo URL a page uses. */
export function collectImages(doc: PageDoc): string[] {
  const urls: string[] = []
  for (const block of doc.blocks) {
    switch (block.type) {
      case 'hero':
      case 'about':
      case 'image':
        urls.push(block.props.image)
        break
      case 'gallery':
        urls.push(...block.props.images)
        break
      case 'testimonials':
        urls.push(...block.props.items.map(t => t.image))
        break
      default:
        break
    }
  }
  return urls.filter(Boolean)
}
