import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useClients } from '../hooks/useClients'
import { useClientRoutines } from '../hooks/useClientRoutines'
import type { RoutineRow } from '../../workouts/hooks/useRoutines'
import { parseDays, WEEK_DAYS } from '../../../utils/days'
import './WeekPlan.css'

interface DayEntry {
  routineId: string
  dia: number
  text: string
}

/** What each weekday holds: a plan's day (with its title) or a routine without days. */
function weekEntries(routines: RoutineRow[]): DayEntry[][] {
  const week: DayEntry[][] = Array.from({ length: 7 }, () => [])
  for (const r of routines) {
    const titles = (r.dias_titulos ?? {}) as Record<string, string>
    for (const d of parseDays(r.dia)) {
      const title = r.por_dias ? (titles[String(d)] ?? '').trim() : ''
      week[d].push({ routineId: r.id, dia: d, text: title ? `${r.nombre} · ${title}` : r.nombre })
    }
  }
  return week
}

/**
 * The week at a glance, from the days of each routine. A weekly plan shows on
 * each of its days. For one student it shows only what they have assigned.
 */
export default function WeekPlan({ routines }: { routines: RoutineRow[] }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const clientId = params.get('alumno') ?? ''
  const { data: clients = [] } = useClients()
  const { data: assigned = [], isLoading: loadingAssigned } = useClientRoutines(clientId)

  const client = clients.find(c => c.id === clientId)
  const shown: RoutineRow[] = client
    ? assigned.flatMap(a => (a.routines ? [a.routines as RoutineRow] : []))
    : routines
  const week = weekEntries(shown)
  const withoutDay = shown.filter(r => parseDays(r.dia).length === 0)

  const open = (entry: DayEntry) => {
    const routine = shown.find(r => r.id === entry.routineId)
    // A plan opens on that day's tab
    navigate(`/admin/entrenamientos/rutinas/${entry.routineId}/editar${routine?.por_dias ? `?dia=${entry.dia}` : ''}`)
  }

  return (
    <section className="sheet week-plan" aria-labelledby="week-plan-title">
      <div className="sheet__head week-plan__head">
        <h2 id="week-plan-title" className="sheet__title">Semana</h2>
        <label className="week-plan__who">
          <span>Ver</span>
          <select
            value={clientId}
            onChange={e => setParams(e.target.value ? { alumno: e.target.value } : {}, { replace: true })}
          >
            <option value="">Todas tus rutinas</option>
            {clients.map(c => (
              <option key={c.id} value={c.id}>{c.nombre} {c.apellido}</option>
            ))}
          </select>
        </label>
      </div>

      {client && loadingAssigned ? (
        <p className="week-plan__note">Cargando la semana de {client.nombre}…</p>
      ) : (
        <ol className="week-plan__days">
          {WEEK_DAYS.map((day, i) => (
            <li key={day} className="week-plan__day">
              <span className="week-plan__name">{day}</span>
              <div className="week-plan__routines">
                {week[i].map(entry => (
                  <button key={entry.routineId} type="button" className="week-plan__routine" onClick={() => open(entry)}>
                    {entry.text}
                  </button>
                ))}
                {week[i].length === 0 && <span className="week-plan__rest">Descanso</span>}
              </div>
            </li>
          ))}
        </ol>
      )}

      {withoutDay.length > 0 && (
        <p className="week-plan__note">
          Sin día fijo: {withoutDay.map(r => r.nombre).join(', ')}. Tu alumno elige cuándo hacerlas.
        </p>
      )}
      {client && !loadingAssigned && shown.length === 0 && (
        <div className="week-plan__note week-plan__empty">
          <span>{client.nombre} todavía no tiene rutinas.</span>
          <button
            type="button"
            className="week-plan__add"
            onClick={() => navigate(`/admin/entrenamientos/rutinas/nueva?alumno=${client.id}`)}
          >
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            Armar una rutina para {client.nombre}
          </button>
        </div>
      )}
    </section>
  )
}
