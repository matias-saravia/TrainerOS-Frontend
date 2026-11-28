import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { useClientRoutines } from '../hooks/useClientRoutines'
import type { RoutineRow } from '../../workouts/hooks/useRoutines'
import { parseDays, WEEK_DAYS } from '../../../utils/days'
import './WeekPlan.css'

interface DayEntry {
  routineId: string
  dia: number
  porDias: boolean
  text: string
}

/** What each weekday holds: a plan's day (with its title) or a routine without days. */
function weekEntries(routines: RoutineRow[]): DayEntry[][] {
  const week: DayEntry[][] = Array.from({ length: 7 }, () => [])
  for (const r of routines) {
    const titles = (r.dias_titulos ?? {}) as Record<string, string>
    for (const d of parseDays(r.dia)) {
      const title = r.por_dias ? (titles[String(d)] ?? '').trim() : ''
      week[d].push({ routineId: r.id, dia: d, porDias: r.por_dias, text: title ? `${r.nombre} · ${title}` : r.nombre })
    }
  }
  return week
}

/**
 * One student's week: what their assigned routines hold on each day, and the
 * days off. Touching a day opens that routine on that day.
 */
export default function WeekPlan({ clientId, nombre }: { clientId: string; nombre: string }) {
  const navigate = useNavigate()
  const { data: assigned = [], isLoading } = useClientRoutines(clientId)

  const routines = assigned.flatMap(a => (a.routines ? [a.routines as RoutineRow] : []))
  const week = weekEntries(routines)
  const withoutDay = routines.filter(r => parseDays(r.dia).length === 0)

  const open = (entry: DayEntry) =>
    navigate(`/admin/entrenamientos/rutinas/${entry.routineId}/editar${entry.porDias ? `?dia=${entry.dia}` : ''}`)

  return (
    <section className="sheet week-plan" aria-labelledby="week-plan-title">
      <div className="sheet__head">
        <h2 id="week-plan-title" className="sheet__title">Su semana</h2>
      </div>

      {isLoading ? (
        <p className="week-plan__note">Cargando la semana de {nombre}…</p>
      ) : routines.length === 0 ? (
        <div className="week-plan__note week-plan__empty">
          <span>{nombre} todavía no tiene rutinas asignadas.</span>
          <button
            type="button"
            className="week-plan__add"
            onClick={() => navigate(`/admin/entrenamientos/rutinas/nueva?alumno=${clientId}`)}
          >
            <Plus size={15} strokeWidth={2} aria-hidden="true" />
            Armar una rutina para {nombre}
          </button>
        </div>
      ) : (
        <>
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
          {withoutDay.length > 0 && (
            <p className="week-plan__note">
              Sin día fijo: {withoutDay.map(r => r.nombre).join(', ')}. {nombre} elige cuándo hacerlas.
            </p>
          )}
        </>
      )}
    </section>
  )
}
