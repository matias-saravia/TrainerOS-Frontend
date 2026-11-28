import { useState, type FormEvent, type ReactNode } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react'
import { registerClient, type ClientSignup } from '../api/auth.api'
import {
  EMPTY_SIGNUP,
  latestBirthDate,
  MIN_PASSWORD,
  parseDecimal,
  validateSignup,
  type SignupErrors,
  type SignupFields,
} from '../signup'

/**
 * Sign-up of a student the trainer did not load: their data, their measures and
 * a password, in one screen. On 'exists' the page goes back to the normal entry.
 */
export default function StudentSignupForm({ slug, email, trainerName, onBack, onExists, onConfirm }: {
  slug: string
  email: string
  trainerName: string
  onBack: () => void
  onExists: () => void
  /** Signed up: the student has to open the link we emailed. `sent` is false if it did not go out. */
  onConfirm: (sent: boolean) => void
}) {
  const [fields, setFields] = useState<SignupFields>(EMPTY_SIGNUP)
  const [errors, setErrors] = useState<SignupErrors>({})
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const set = (key: keyof SignupFields) => (value: string) => {
    setFields(f => ({ ...f, [key]: value }))
    setErrors(e => ({ ...e, [key]: undefined }))
    setFormError(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const found = validateSignup(fields)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Revisá los datos marcados.')
      return
    }

    const datos: ClientSignup = {
      nombre: fields.nombre.trim(),
      apellido: fields.apellido.trim(),
      telefono: fields.telefono.trim(),
      fecha_nacimiento: fields.nacimiento,
      peso: parseDecimal(fields.peso)!,
      altura: parseDecimal(fields.altura)!,
      grasa_corporal: parseDecimal(fields.grasa),
    }

    setSubmitting(true)
    setFormError(null)
    try {
      const status = await registerClient(slug, email, fields.password, datos, remember)
      if (status === 'confirm' || status === 'confirm_unsent') onConfirm(status === 'confirm')
      else if (status === 'exists') onExists()
      else if (status === 'rate_limited') setFormError('Hiciste demasiados intentos. Esperá 15 minutos y volvé a probar.')
      else if (status === 'not_found') setFormError('Este link ya no está activo. Pedile a tu entrenador el link correcto.')
    } catch (err) {
      console.error('Student sign-up error:', err)
      setFormError('No pudimos crear tu cuenta. Intentá de nuevo en unos minutos.')
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key: keyof SignupFields, label: string, input: ReactNode, hint?: string) => (
    <div className="auth-field">
      <label className="auth-label" htmlFor={`signup-${key}`}>{label}</label>
      <div className={`auth-input-wrap${errors[key] ? ' auth-input-wrap--error' : ''}`}>{input}</div>
      {errors[key] ? (
        <span id={`signup-${key}-msg`} className="auth-field-error">{errors[key]}</span>
      ) : (
        hint && <span id={`signup-${key}-msg`} className="auth-field-hint">{hint}</span>
      )}
    </div>
  )

  const text = (key: keyof SignupFields, props: { type?: string; autoComplete?: string; inputMode?: 'decimal' | 'tel'; max?: string; min?: string; placeholder?: string }) => (
    <input
      id={`signup-${key}`}
      className="auth-input"
      value={fields[key]}
      onChange={e => set(key)(e.target.value)}
      aria-invalid={Boolean(errors[key])}
      aria-describedby={`signup-${key}-msg`}
      {...props}
    />
  )

  return (
    <>
      <div className="auth-card__header">
        <h2 className="auth-card__title">Creá tu cuenta</h2>
        <p className="auth-card__desc">
          Vas a entrenar con {trainerName}. Completá tus datos: tu entrenador los usa para armarte el plan.
        </p>
      </div>

      <div className="auth-access-email">
        <span>{email}</span>
        <button type="button" className="auth-text-btn" onClick={onBack}>
          <ArrowLeft size={14} aria-hidden="true" />
          Cambiar correo
        </button>
      </div>

      {formError && (
        <div className="auth-alert auth-alert--error" role="alert">
          <AlertCircle size={18} className="auth-alert__icon" />
          <span>{formError}</span>
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />

        <fieldset className="auth-fieldset">
          <legend className="auth-legend">Tus datos</legend>
          <div className="auth-form__row">
            {field('nombre', 'Nombre', text('nombre', { autoComplete: 'given-name' }))}
            {field('apellido', 'Apellido', text('apellido', { autoComplete: 'family-name' }))}
          </div>
          {field('nacimiento', 'Fecha de nacimiento', text('nacimiento', { type: 'date', autoComplete: 'bday', max: latestBirthDate(), min: '1920-01-01' }))}
          {field('telefono', 'Teléfono (opcional)', text('telefono', { type: 'tel', autoComplete: 'tel', inputMode: 'tel', placeholder: '381 555 1234' }))}
        </fieldset>

        <fieldset className="auth-fieldset">
          <legend className="auth-legend">Tus medidas</legend>
          <div className="auth-form__row auth-form__row--measures">
            {field('peso', 'Peso (kg)', text('peso', { inputMode: 'decimal', placeholder: '72,5' }))}
            {field('altura', 'Altura (cm)', text('altura', { inputMode: 'decimal', placeholder: '170' }))}
          </div>
          {field('grasa', '% de grasa corporal (opcional)', text('grasa', { inputMode: 'decimal', placeholder: '18' }), 'Si no lo sabés, dejalo vacío.')}
        </fieldset>

        <fieldset className="auth-fieldset">
          <legend className="auth-legend">Tu contraseña</legend>
          {field(
            'password',
            'Contraseña',
            <>
              <input
                id="signup-password"
                className="auth-input"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={fields.password}
                onChange={e => set('password')(e.target.value)}
                aria-invalid={Boolean(errors.password)}
                aria-describedby="signup-password-msg"
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword(shown => !shown)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </>,
            `Al menos ${MIN_PASSWORD} caracteres.`,
          )}
          {field('confirm', 'Repetí la contraseña', text('confirm', { type: showPassword ? 'text' : 'password', autoComplete: 'new-password' }))}
        </fieldset>

        <label className="auth-remember">
          <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} />
          <span>
            Recordarme
            <small>Destildalo si el celular o la compu no son tuyos.</small>
          </span>
        </label>

        <button type="submit" className="auth-submit-btn" disabled={submitting}>
          {submitting ? (
            <span className="auth-btn-spinner" />
          ) : (
            <>
              <span>Crear mi cuenta</span>
              <ArrowRight size={16} />
            </>
          )}
        </button>
      </form>
    </>
  )
}
