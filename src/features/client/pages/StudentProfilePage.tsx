import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Check, LogOut } from 'lucide-react'
import { useAuth } from '../../auth'
import { useMyClient, type ClientRow } from '../hooks/useClientDashboard'
import { useUpdateMyProfile } from '../hooks/useStudentProfile'
import { useStudentArea } from '../hooks/useStudentArea'
import { ageFrom, latestBirthDate, measureErrors, parseDecimal, personalErrors, type SignupErrors, type SignupFields } from '../../auth/signup'
import ErrorState from '../../../components/ErrorState'
import './StudentPages.css'

type ProfileFields = Pick<SignupFields, 'nombre' | 'apellido' | 'telefono' | 'nacimiento' | 'altura' | 'grasa'>

const toText = (value: number | null) => (value == null ? '' : String(value).replace('.', ','))

function fieldsFrom(client: ClientRow): ProfileFields {
  return {
    nombre: client.nombre,
    apellido: client.apellido,
    telefono: client.telefono ?? '',
    nacimiento: client.fecha_nacimiento ?? '',
    altura: toText(client.altura),
    grasa: toText(client.grasa_corporal),
  }
}

export default function StudentProfilePage() {
  const { isPreview, basePath } = useStudentArea()
  const { user, signOut } = useAuth()
  const { data: client, isLoading, error, refetch } = useMyClient()

  if (isLoading) return <div className="sp-page"><p className="sp-muted" role="status">Cargando tu perfil…</p></div>
  if (error || !client) {
    return (
      <div className="sp-page">
        <ErrorState message="No pudimos cargar tu perfil." onRetry={() => refetch()} />
      </div>
    )
  }

  return (
    <div className="sp-page">
      <h1 className="sp-title">Tu perfil</h1>
      <p className="sp-muted">{isPreview ? client.email : user?.email}</p>

      {/* The key resets the form when the data changes (another device, or after saving) */}
      <ProfileForm key={client.updated_at} client={client} readOnly={isPreview} basePath={basePath} />

      {!isPreview && (
        <section className="sp-section">
          <button type="button" className="sp-btn sp-btn--outline sp-btn--block" onClick={() => signOut()}>
            <LogOut size={18} strokeWidth={2} aria-hidden="true" />
            Cerrar sesión
          </button>
        </section>
      )}
    </div>
  )
}

function ProfileForm({ client, readOnly, basePath }: { client: ClientRow; readOnly: boolean; basePath: string }) {
  const update = useUpdateMyProfile()
  const [fields, setFields] = useState<ProfileFields>(() => fieldsFrom(client))
  const [errors, setErrors] = useState<SignupErrors>({})
  const [saved, setSaved] = useState(false)

  const set = (key: keyof ProfileFields) => (value: string) => {
    setFields(f => ({ ...f, [key]: value }))
    setErrors(e => ({ ...e, [key]: undefined }))
    setSaved(false)
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found = { ...personalErrors(fields), ...measureErrors(fields) }
    setErrors(found)
    if (Object.keys(found).length > 0) return
    update.mutate(
      {
        nombre: fields.nombre.trim(),
        apellido: fields.apellido.trim(),
        telefono: fields.telefono.trim() || null,
        fecha_nacimiento: fields.nacimiento || null,
        altura: parseDecimal(fields.altura),
        grasa_corporal: parseDecimal(fields.grasa),
      },
      { onSuccess: () => setSaved(true) },
    )
  }

  const input = (key: keyof ProfileFields, label: string, props: { type?: string; inputMode?: 'decimal' | 'tel'; autoComplete?: string; max?: string; min?: string; suffix?: string }) => {
    const { suffix, ...rest } = props
    return (
      <div className="sp-field">
        <label className="sp-label" htmlFor={`profile-${key}`}>{label}</label>
        <div className="sp-input-wrap">
          <input
            id={`profile-${key}`}
            className={`sp-input${errors[key] ? ' sp-input--invalid' : ''}`}
            value={fields[key]}
            onChange={e => set(key)(e.target.value)}
            disabled={readOnly}
            aria-invalid={Boolean(errors[key])}
            aria-describedby={errors[key] ? `profile-${key}-msg` : undefined}
            {...rest}
          />
          {suffix && fields[key] && <span className="sp-input__unit">{suffix}</span>}
        </div>
        {errors[key] && <span id={`profile-${key}-msg`} className="sp-error">{errors[key]}</span>}
      </div>
    )
  }

  const age = fields.nacimiento ? ageFrom(fields.nacimiento) : null

  return (
    <form className="sp-section sp-form" onSubmit={submit} noValidate>
      <h2 className="sp-section__title">Tus datos</h2>
      <div className="sp-row">
        {input('nombre', 'Nombre', { autoComplete: 'given-name' })}
        {input('apellido', 'Apellido', { autoComplete: 'family-name' })}
      </div>
      <div className="sp-row">
        {input('nacimiento', age != null && age >= 0 ? `Nacimiento (${age} años)` : 'Fecha de nacimiento', { type: 'date', autoComplete: 'bday', max: latestBirthDate(), min: '1920-01-01' })}
        {input('telefono', 'Teléfono', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
      </div>

      <h2 className="sp-section__title sp-section__title--sub">Tus medidas</h2>
      <div className="sp-row">
        {input('altura', 'Altura', { inputMode: 'decimal', suffix: 'cm' })}
        {input('grasa', '% de grasa', { inputMode: 'decimal', suffix: '%' })}
      </div>
      <p className="sp-muted">
        Tu peso lo cargás en <Link to={`${basePath}/progreso`}>Progreso</Link>, así tu entrenador ve cómo cambia.
      </p>

      {!readOnly && (
        <>
          <button type="submit" className="sp-btn sp-btn--marker sp-btn--block" disabled={update.isPending}>
            {update.isPending ? 'Guardando…' : 'Guardar cambios'}
          </button>
          {saved && (
            <p className="sp-saved" role="status">
              <Check size={18} strokeWidth={2.5} aria-hidden="true" />
              Guardado. Tu entrenador ya ve tus datos nuevos.
            </p>
          )}
          {update.isError && <p className="sp-error" role="alert">No pudimos guardar. Revisá los datos y tu conexión.</p>}
        </>
      )}
    </form>
  )
}
