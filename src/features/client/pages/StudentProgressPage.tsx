import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import { useMyClient } from '../hooks/useClientDashboard'
import { useBodyWeights, useDeleteBodyWeight, useLiftedWeights, useLogBodyWeight } from '../hooks/useStudentProfile'
import { useStudentArea } from '../hooks/useStudentArea'
import { personalBests, weightChange } from '../studentProgress'
import { parseDecimal, weightError } from '../../auth/signup'
import { dayKey, fromKey } from '../../../utils/dates'
import ErrorState from '../../../components/ErrorState'
import './StudentPages.css'

const kg = (value: number) => value.toLocaleString('es-AR', { maximumFractionDigits: 2 })
const shortDate = (key: string) => {
  const d = fromKey(key)
  return `${d.getDate()}/${d.getMonth() + 1}`
}
// A record from the last week is still news
const RECENT_DAYS = 7

export default function StudentProgressPage() {
  const { isPreview } = useStudentArea()
  const { data: client, isLoading, error, refetch } = useMyClient()
  const clientId = client?.id ?? ''
  const { data: weights = [] } = useBodyWeights(clientId)
  const { data: lifted = [], isLoading: loadingLifted } = useLiftedWeights(clientId)

  if (isLoading) return <div className="sp-page"><p className="sp-muted" role="status">Cargando tu progreso…</p></div>
  if (error || !client) {
    return (
      <div className="sp-page">
        <ErrorState message="No pudimos cargar tu progreso." onRetry={() => refetch()} />
      </div>
    )
  }

  const bests = personalBests(lifted)
  const today = new Date()
  const recentCutoff = new Date(today)
  recentCutoff.setDate(today.getDate() - RECENT_DAYS)
  const recentKey = dayKey(recentCutoff)

  return (
    <div className="sp-page">
      <h1 className="sp-title">Tu progreso</h1>

      <BodyWeight clientId={clientId} weights={weights} startKg={client.peso_inicial} readOnly={isPreview} />

      <section className="sp-section" aria-labelledby="sp-records">
        <h2 id="sp-records" className="sp-section__title">Tus récords</h2>
        <p className="sp-muted">La carga más alta que registraste en cada ejercicio.</p>
        {loadingLifted ? (
          <p className="sp-muted" role="status">Cargando…</p>
        ) : bests.length === 0 ? (
          <p className="sp-empty">Cuando registres el peso de tus series, acá aparecen tus mejores marcas.</p>
        ) : (
          <ul className="sp-records">
            {bests.map(b => (
              <li key={b.exerciseId} className="sp-record">
                <div className="sp-record__info">
                  <span className="sp-record__name">{b.nombre}</span>
                  <span className="sp-record__date">
                    {b.fecha >= recentKey && <span className="sp-chip">Nuevo</span>}
                    Desde el {shortDate(b.fecha)}
                  </span>
                </div>
                <span className="sp-record__kg">{kg(b.kg)}<small> kg</small></span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/** Today's weight, how it moved, the form to log it and the latest entries. */
function BodyWeight({ clientId, weights, startKg, readOnly }: { clientId: string; weights: { fecha: string; kg: number }[]; startKg: number | null; readOnly: boolean }) {
  const log = useLogBodyWeight(clientId)
  const remove = useDeleteBodyWeight(clientId)
  const [input, setInput] = useState('')
  const [inputError, setInputError] = useState<string | null>(null)

  const todayKey = dayKey(new Date())
  const last = weights[weights.length - 1]
  const current = last?.kg ?? (startKg != null ? Number(startKg) : null)
  const change = weightChange(weights)
  const loggedToday = last?.fecha === todayKey
  const recent = [...weights].reverse().slice(0, 10)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const problem = weightError(input)
    if (problem) {
      setInputError(problem)
      return
    }
    log.mutate({ kg: parseDecimal(input)!, fecha: todayKey }, { onSuccess: () => setInput('') })
  }

  return (
    <section className="sp-section" aria-labelledby="sp-weight">
      <h2 id="sp-weight" className="sp-section__title">Peso corporal</h2>

      <div className="sp-weight">
        <p className="sp-weight__now">
          {current != null ? <>{kg(current)}<small> kg</small></> : <span className="sp-muted">Sin datos</span>}
        </p>
        <p className="sp-weight__meta">
          {last ? (last.fecha === todayKey ? 'Registrado hoy' : `Último registro: ${shortDate(last.fecha)}`) : 'Todavía no registraste tu peso.'}
          {change != null && change !== 0 && (
            <> · {change > 0 ? '+' : '−'}{kg(Math.abs(change))} kg desde el {shortDate(weights[0].fecha)}</>
          )}
        </p>
      </div>

      {!readOnly && (
        <form className="sp-weight__form" onSubmit={submit} noValidate>
          <label className="sr-only" htmlFor="sp-weight-input">Tu peso de hoy, en kg</label>
          <div className="sp-input-wrap">
            <input
              id="sp-weight-input"
              className="sp-input"
              inputMode="decimal"
              placeholder={current != null ? kg(current) : '72,5'}
              value={input}
              onChange={e => {
                setInput(e.target.value)
                setInputError(null)
              }}
              aria-invalid={Boolean(inputError)}
              aria-describedby="sp-weight-msg"
            />
            <span className="sp-input__unit">kg</span>
          </div>
          <button type="submit" className="sp-btn sp-btn--marker" disabled={log.isPending}>
            {loggedToday ? 'Corregir el de hoy' : 'Guardar el de hoy'}
          </button>
          <p id="sp-weight-msg" className={inputError || log.isError ? 'sp-error' : 'sp-muted'} role={inputError || log.isError ? 'alert' : undefined}>
            {inputError ?? (log.isError ? 'No pudimos guardarlo. Revisá tu conexión e intentá de nuevo.' : 'Pesate siempre a la misma hora, mejor a la mañana.')}
          </p>
        </form>
      )}

      {recent.length > 0 && (
        <ul className="sp-log" aria-label="Últimos registros">
          {recent.map((w, i) => {
            const previous = recent[i + 1]
            const diff = previous ? Math.round((w.kg - previous.kg) * 10) / 10 : null
            return (
              <li key={w.fecha} className="sp-log__row">
                <span className="sp-log__date">{shortDate(w.fecha)}</span>
                <span className="sp-log__kg">{kg(w.kg)} kg</span>
                <span className="sp-log__diff">{diff == null || diff === 0 ? '' : `${diff > 0 ? '+' : '−'}${kg(Math.abs(diff))}`}</span>
                {!readOnly && (
                  <button
                    type="button"
                    className="sp-icon-btn"
                    onClick={() => remove.mutate(w.fecha)}
                    disabled={remove.isPending}
                    aria-label={`Borrar el peso del ${shortDate(w.fecha)}`}
                  >
                    <X size={18} strokeWidth={2} />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
