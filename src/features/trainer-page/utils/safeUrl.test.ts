import { describe, expect, it } from 'vitest'
import { instagramUrl, mailtoUrl, normalizeHex, safeLink, textOn, whatsappUrl } from './safeUrl'

describe('whatsappUrl', () => {
  it('keeps only the digits', () => {
    expect(whatsappUrl('+54 9 11 2233-4455')).toBe('https://wa.me/5491122334455')
  })
  it('adds the message encoded', () => {
    expect(whatsappUrl('5491122334455', 'Hola, quiero info')).toBe('https://wa.me/5491122334455?text=Hola%2C%20quiero%20info')
  })
  it('rejects what is not a phone', () => {
    expect(whatsappUrl('')).toBe('')
    expect(whatsappUrl('123')).toBe('')
  })
})

describe('instagramUrl', () => {
  it('accepts @user, user and a profile link', () => {
    expect(instagramUrl('@juan.fit')).toBe('https://instagram.com/juan.fit')
    expect(instagramUrl('juan_fit')).toBe('https://instagram.com/juan_fit')
    expect(instagramUrl('https://www.instagram.com/juan.fit/?hl=es')).toBe('https://instagram.com/juan.fit')
  })
  it('rejects anything else', () => {
    expect(instagramUrl('juan fit')).toBe('')
    expect(instagramUrl('"><script>')).toBe('')
  })
})

describe('safeLink', () => {
  it('adds https to a bare domain', () => {
    expect(safeLink('miweb.com/planes')).toBe('https://miweb.com/planes')
  })
  it('keeps http and https', () => {
    expect(safeLink('http://a.com')).toBe('http://a.com/')
  })
  it('drops other schemes', () => {
    expect(safeLink('javascript:alert(1)')).toBe('')
    expect(safeLink('JavaScript:alert(1)')).toBe('')
    expect(safeLink('data:text/html,hi')).toBe('')
    expect(safeLink('ftp://a.com')).toBe('')
  })
  it('drops what is not an address', () => {
    expect(safeLink('hola')).toBe('')
    expect(safeLink('')).toBe('')
  })
})

describe('mailtoUrl', () => {
  it('builds a mailto only for an email', () => {
    expect(mailtoUrl('coach@mail.com')).toBe('mailto:coach@mail.com')
    expect(mailtoUrl('coach@mail.com?cc=x')).toBe('')
    expect(mailtoUrl('no es mail')).toBe('')
  })
})

describe('colors', () => {
  it('normalizes hex colors', () => {
    expect(normalizeHex('#ABC', '#000000')).toBe('#aabbcc')
    expect(normalizeHex('#E6F23C', '#000000')).toBe('#e6f23c')
    expect(normalizeHex('red', '#000000')).toBe('#000000')
  })
  it('picks the readable text color', () => {
    expect(textOn('#e6f23c')).toBe('#0f1a2b')
    expect(textOn('#1c2e4a')).toBe('#ffffff')
    expect(textOn('#ff5a1f')).toBe('#0f1a2b')
  })
})
