import { describe, expect, it } from 'vitest'
import { landingImageBase, parsePage } from './parsePage'
import { LIMITS } from '../types'
import { fitSize } from './image'

const base = landingImageBase('https://abc.supabase.co/')
const opts = { imageBase: base }
const uid = '0b9c6a52-6f4e-4d4f-9a63-1f2e3d4c5b6a'
const photo = `${base}${uid}/foto.webp`

describe('parsePage', () => {
  it('turns anything into an empty, valid page', () => {
    for (const raw of [null, undefined, 3, 'x', [], {}]) {
      expect(parsePage(raw, opts)).toEqual({ theme: 'claro', accent: '#e6f23c', whatsapp: '', instagram: '', blocks: [] })
    }
  })

  it('keeps a valid page as it is', () => {
    const page = {
      theme: 'oscuro',
      accent: '#ff5a1f',
      whatsapp: '5491122334455',
      instagram: 'juan.fit',
      blocks: [
        { id: 'a', type: 'hero', hidden: false, props: { image: photo, title: 'Hola', subtitle: 'Sub', button: { label: 'Escribime', action: 'whatsapp', url: '' } } },
        { id: 'b', type: 'faq', hidden: true, props: { title: 'Preguntas', items: [{ q: '¿Cuánto?', a: 'Poco' }] } },
      ],
    }
    expect(parsePage(page, opts)).toEqual(page)
  })

  it('drops unknown blocks and fills missing fields', () => {
    const doc = parsePage({ blocks: [{ type: 'video', props: {} }, { type: 'text' }] }, opts)
    expect(doc.blocks).toHaveLength(1)
    expect(doc.blocks[0]).toMatchObject({ type: 'text', hidden: false, props: { title: '', text: '', align: 'left' } })
    expect(doc.blocks[0].id).toBeTruthy()
  })

  it('gives repeated ids a new one', () => {
    const doc = parsePage({ blocks: [{ id: 'x', type: 'text' }, { id: 'x', type: 'text' }] }, opts)
    expect(new Set(doc.blocks.map(b => b.id)).size).toBe(2)
  })

  it('drops photos from outside the bucket', () => {
    const doc = parsePage({
      blocks: [
        { type: 'image', props: { image: 'https://evil.com/x.png' } },
        { type: 'image', props: { image: `${base}${uid}/../../x.png` } },
        { type: 'gallery', props: { images: [photo, 'javascript:alert(1)', 42] } },
      ],
    }, opts)
    expect(doc.blocks[0].props).toMatchObject({ image: '' })
    expect(doc.blocks[1].props).toMatchObject({ image: '' })
    expect(doc.blocks[2].props).toMatchObject({ images: [photo] })
  })

  it('cleans links and contact data', () => {
    const doc = parsePage({
      whatsapp: '+54 9 11 2233-4455',
      instagram: '@juan.fit',
      accent: 'url(x)',
      theme: 'neon',
      blocks: [
        { type: 'hero', props: { button: { label: 'Ir', action: 'link', url: 'javascript:alert(1)' } } },
        { type: 'hero', props: { button: { label: 'Ir', action: 'login', url: 'https://a.com' } } },
        { type: 'contact', props: { mapsUrl: 'maps.app.goo.gl/abc' } },
      ],
    }, opts)
    expect(doc).toMatchObject({ whatsapp: '5491122334455', instagram: 'juan.fit', accent: '#e6f23c', theme: 'claro' })
    expect(doc.blocks[0].props).toMatchObject({ button: { action: 'link', url: '' } })
    expect(doc.blocks[1].props).toMatchObject({ button: { action: 'login', url: '' } })
    expect(doc.blocks[2].props).toMatchObject({ mapsUrl: 'https://maps.app.goo.gl/abc' })
  })

  it('applies the limits', () => {
    const doc = parsePage({
      blocks: Array.from({ length: 40 }, () => ({ type: 'text', props: { title: 'x'.repeat(500) } })),
    }, opts)
    expect(doc.blocks).toHaveLength(LIMITS.blocks)
    expect(doc.blocks[0].props).toMatchObject({ title: 'x'.repeat(LIMITS.title) })
  })
})

describe('fitSize', () => {
  it('shrinks the long side to the limit', () => {
    expect(fitSize(4000, 3000, 1600)).toEqual({ width: 1600, height: 1200 })
    expect(fitSize(3000, 4000, 1000)).toEqual({ width: 750, height: 1000 })
  })
  it('never enlarges', () => {
    expect(fitSize(800, 600, 1600)).toEqual({ width: 800, height: 600 })
  })
})
