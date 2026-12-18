// Every link on a trainer's page is built here. Text typed by the trainer never
// becomes an href without passing through one of these.

/** wa.me link for a phone typed any way ("+54 9 11 2233-4455"). '' if it is not a number. */
export function whatsappUrl(phone: string, message = ''): string {
  const digits = whatsappDigits(phone)
  if (!digits) return ''
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}

export function whatsappDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  return digits.length >= 8 && digits.length <= 15 ? digits : ''
}

/** Instagram user from "@juan.fit", "juan.fit" or a profile URL. '' if not valid. */
export function instagramUser(value: string): string {
  let v = value.trim()
  const fromUrl = v.match(/instagram\.com\/([^/?#]+)/i)
  if (fromUrl) v = fromUrl[1]
  v = v.replace(/^@/, '')
  return /^[A-Za-z0-9._]{1,30}$/.test(v) ? v : ''
}

export function instagramUrl(value: string): string {
  const user = instagramUser(value)
  return user ? `https://instagram.com/${user}` : ''
}

/** An outside link, only http(s). "miweb.com" becomes "https://miweb.com". '' if not valid. */
export function safeLink(value: string): string {
  const v = value.trim()
  if (!v) return ''
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return ''
    if (!url.hostname.includes('.')) return ''
    return url.href
  } catch {
    return ''
  }
}

export function mailtoUrl(email: string): string {
  const v = email.trim()
  return /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(v) ? `mailto:${v}` : ''
}

/** Google Maps search for an address, when no map link was given. */
export function mapsSearchUrl(address: string): string {
  const v = address.trim()
  return v ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(v)}` : ''
}

// ─── Colors ──────────────────────────────────────────────────────────
export function normalizeHex(value: string, fallback: string): string {
  const v = value.trim().toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(v)) return v
  if (/^#[0-9a-f]{3}$/.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`
  return fallback
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

/** Dark or white text, whichever reads better on the accent color. */
export function textOn(hex: string): '#0f1a2b' | '#ffffff' {
  const l = luminance(hex)
  const onDark = (1 + 0.05) / (l + 0.05)
  const onLight = (l + 0.05) / (luminance('#0f1a2b') + 0.05)
  return onLight >= onDark ? '#0f1a2b' : '#ffffff'
}
