import { useNavigate, useSearchParams } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useClients } from '../hooks/useClients'
import { useClientRoutines } from '../hooks/useClientRoutines'
import type { RoutineRow } from '../../workouts/hooks/useRoutines'
import { routinesByWeekday } from '../../client/studentProgress'
import { parseDays, WEEK_DAYS } from '../../../utils/days'
import './WeekPlan.css'

/**
 * The week at a glance: which routine falls on each day, from the days written
 * on each routine. For one student it shows only their routines, and a new
 * routine made from an empty day is assigned to them on save.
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
  const byDay = routinesByWeekday(shown.map(r => ({ nombre: r.id, dia: r.dia })))
  const byId = new Map(shown.map(r => [r.id, r]))
  const withoutDay = shown.filter(r => parseDays(r.dia).length === 0)

  const newRoutine = (day: number) => {
    const query = new URLSearchParams({ dia: String(day) })
    if (client) query.set('alumno', client.id)
    navigate(`/admin/entrenamientos/rutinas/nueva?${query}`)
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
          {WEEK_DAYS.map((day, i) => {
            const ids = byDay[i]
            return (
              <li key={day} className="week-plan__day">
                <span className="week-plan__name">{day}</span>
                <div className="week-plan__routines">
                  {ids.map(id => (
                    <button
                      key={id}
                      type="button"
                      className="week-plan__routine"
                      onClick={() => navigate(`/admin/entrenamientos/rutinas/${id}/editar`)}
                    >
                      {byId.get(id)?.nombre}
                    </button>
                  ))}
                  {ids.length === 0 && (
                    <button type="button" className="week-plan__add" onClick={() => newRoutine(i)}>
                      <Plus size={15} strokeWidth={2} aria-hidden="true" />
                      Armar rutina para el {day}
                    </button>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}

      {withoutDay.length > 0 && (
        <p className="week-plan__note">
          Sin día fijo: {withoutDay.map(r => r.nombre).join(', ')}. Tu alumno elige cuándo hacerlas.
        </p>
      )}
      {client && !loadingAssigned && shown.length === 0 && (
        <p className="week-plan__note">
          {client.nombre} todavía no tiene rutinas. Armá una desde un día y queda asignada a {client.nombre}.
        </p>
      )}
    </section>
  )
}
