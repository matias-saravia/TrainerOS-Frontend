import { dayKey } from '../../utils/dates'

export const MIN_PASSWORD = 8

/** "72,5" or "72.5" → 72.5; empty → null; anything else → NaN */
export function parseDecimal(value: string): number | null {
  const clean = value.trim().replace(',', '.')
  if (clean === '') return null
  return /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN
}

export interface SignupFields {
  nombre: string
  apellido: string
  telefono: string
  nacimiento: string
  peso: string
  altura: string
  grasa: string
  password: string
  confirm: string
}

export type SignupErrors = Partial<Record<keyof SignupFields, string>>

export const EMPTY_SIGNUP: SignupFields = {
  nombre: '', apellido: '', telefono: '', nacimiento: '', peso: '', altura: '', grasa: '', password: '', confirm: '',
}

/** Latest birth date allowed: a student is at least 10 years old. */
export function latestBirthDate(today = new Date()): string {
  const d = new Date(today)
  d.setFullYear(d.getFullYear() - 10)
  return dayKey(d)
}

/** Errors in the measures a student types (also used when editing the profile). */
export function measureErrors(f: Pick<SignupFields, 'altura' | 'grasa'>): SignupErrors {
  const errors: SignupErrors = {}
  const altura = parseDecimal(f.altura)
  if (altura === null) errors.altura = 'Escribí tu altura.'
  else if (!(altura >= 80 && altura <= 250)) errors.altura = 'Escribí tu altura en cm, entre 80 y 250.'

  const grasa = parseDecimal(f.grasa)
  if (grasa !== null && !(grasa >= 2 && grasa <= 60)) errors.grasa = 'Si lo sabés, entre 2 y 60%. Si no, dejalo vacío.'
  return errors
}

/** Errors in the personal data (also used when editing the profile). */
export function personalErrors(f: Pick<SignupFields, 'nombre' | 'apellido' | 'nacimiento' | 'telefono'>, today = new Date()): SignupErrors {
  const errors: SignupErrors = {}
  if (!f.nombre.trim()) errors.nombre = 'Escribí tu nombre.'
  if (!f.apellido.trim()) errors.apellido = 'Escribí tu apellido.'
  if (!f.nacimiento) errors.nacimiento = 'Elegí tu fecha de nacimiento.'
  else if (f.nacimiento > latestBirthDate(today) || f.nacimiento < '1920-01-01') errors.nacimiento = 'Revisá la fecha de nacimiento.'
  if (f.telefono.trim().length > 30) errors.telefono = 'El teléfono es demasiado largo.'
  return errors
}

export function weightError(value: string): string | undefined {
  const kg = parseDecimal(value)
  if (kg === null) return 'Escribí tu peso.'
  if (!(kg >= 20 && kg <= 350)) return 'Escribí tu peso en kg, entre 20 y 350.'
  return undefined
}

export function validateSignup(f: SignupFields, today = new Date()): SignupErrors {
  const errors: SignupErrors = { ...personalErrors(f, today), ...measureErrors(f) }
  const peso = weightError(f.peso)
  if (peso) errors.peso = peso
  if (f.password.length < MIN_PASSWORD) errors.password = `Al menos ${MIN_PASSWORD} caracteres.`
  else if (f.password !== f.confirm) errors.confirm = 'Las dos contraseñas no coinciden.'
  return errors
}

/** Whole years between a birth date (YYYY-MM-DD) and today. */
export function ageFrom(birth: string, today = new Date()): number {
  const [y, m, d] = birth.split('-').map(Number)
  let age = today.getFullYear() - y
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1
  return age
}
