import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Check, ChevronRight, MessageSquare, X } from 'lucide-react'
import {
  useClientAssignedRoutines,
  useMyClient,
  useRecentSessions,
  useStartWorkoutSession,
  type RecentSessionRow,
} from '../hooks/useClientDashboard'
import { useStudentArea } from '../hooks/useStudentArea'
import { useAuth } from '../../auth'
import ErrorState from '../../../components/ErrorState'
import { dayKey, fromKey } from '../../../utils/dates'
import { WEEK_DAYS } from '../../../utils/days'
import { weekStreak } from '../studentProgress'
import { toWorkouts, weekdayIndex, workoutsByWeekday, type AssignedRoutine, type Workout } from '../workouts'
import { isRoutineSummary } from '../../workouts/routineSummary'
import './ClientDashboard.css'

function describeDay(key: string): string {
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (key === dayKey(today)) return 'hoy'
  if (key === dayKey(yesterday)) return 'ayer'
  const date = fromKey(key)
  return `${date.toLocaleDateString('es-AR', { weekday: 'long' })} ${date.getDate()}/${date.getMonth() + 1}`
}

function exercisesDone(session: RecentSessionRow) {
  return session.session_exercises.filter(e => e.sets_completados >= e.series).length
}

function hasProgress(session: RecentSessionRow) {
  return session.status === 'completed' || session.session_exercises.some(e => e.sets_completados > 0)
}

const WEEK_LETTERS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

// A reply stays on the home for a week, until the student closes it
const REPLY_DAYS = 7
const SEEN_REPLY_KEY = 'traineros:reply-seen'

function readSeenReply(): string | null {
  try {
    return localStorage.getItem(SEEN_REPLY_KEY)
  } catch {
    return null
  }
}

export default function ClientDashboard() {
  const navigate = useNavigate()
  const location = useLocation()
  const { signOut } = useAuth()
  const { isPreview, basePath } = useStudentArea()

  const { data: dbClient, isLoading: loadingClient, error: clientError, refetch } = useMyClient()
  const { data: assignedRoutines = [], isLoading: loadingRoutines } = useClientAssignedRoutines(dbClient?.id ?? '')
  const { data: sessions = [] } = useRecentSessions(dbClient?.id ?? '')
  const startSession = useStartWorkoutSession()
  const [seenReply, setSeenReply] = useState(readSeenReply)

  const isLoading = loadingClient || loadingRoutines
  const finishedName = (location.state as { finished?: string } | null)?.finished

  // A workout is a routine without days, or one day of a weekly plan
  const handleStart = async (workout: Workout) => {
    if (isPreview) {
      navigate(`${basePath}/sesion/${workout.routineId}${workout.dia != null ? `?dia=${workout.dia}` : ''}`)
      return
    }
    try {
      const sessionId = await startSession.mutateAsync({ routineId: workout.routineId, dia: workout.dia })
      navigate(`${basePath}/sesion/${sessionId}`)
    } catch (err) {
      console.error('Error starting session:', err)
    }
  }

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return 'Buenos días'
    if (h < 19) return 'Buenas tardes'
    return 'Buenas noches'
  }

  if (isLoading) {
    return (
      <div className="client-dashboard">
        <p className="cd-message" role="status">Cargando tu programa…</p>
      </div>
    )
  }

  if (clientError) {
    return (
      <div className="client-dashboard">
        <ErrorState message="No pudimos cargar tu programa." onRetry={() => refetch()} />
      </div>
    )
  }

  if (!dbClient && isPreview) {
    return (
      <div className="client-dashboard">
        <div className="cd-message">
          <h2 className="cd-message__title">No encontramos a este alumno</h2>
        </div>
      </div>
    )
  }

  if (!dbClient) {
    return (
      <div className="client-dashboard">
        <div className="cd-message">
          <h2 className="cd-message__title">Tu cuenta no está vinculada</h2>
          <p>Entrá desde el link que te pasó tu entrenador.</p>
          <button type="button" className="cd-outline-btn" onClick={() => signOut()}>
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  const today = new Date()
  const todayKey = dayKey(today)
  const todayIndex = weekdayIndex(today)

  const workouts = toWorkouts(
    assignedRoutines.flatMap(ar => (ar.routines ? [ar.routines as unknown as AssignedRoutine] : [])),
  )
  const sameWorkout = (s: RecentSessionRow, w: Workout) => s.routine_id === w.routineId && (s.dia ?? null) === w.dia
  // Only today's open session is resumed: starting the workout closes an older one
  const openSessionFor = (w: Workout) =>
    sessions.find(s => sameWorkout(s, w) && s.status === 'in-progress' && s.fecha === todayKey)
  const lastDoneFor = (w: Workout) => sessions.find(s => sameWorkout(s, w) && s.status === 'completed')

  // Monday of this week: a plan day counts as done if it was trained any day this week
  const monday = new Date(today)
  monday.setDate(today.getDate() - todayIndex)
  const mondayKey = dayKey(monday)
  const doneThisWeek = (w: Workout) =>
    sessions.some(s => sameWorkout(s, w) && hasProgress(s) && s.fecha >= mondayKey)

  // What to train now. The day of the week decides: the workout left halfway, else
  // today's; on a day off, the next day that has one, offered to do ahead of time.
  // Routines without days fall back to the one done longest ago.
  const todayName = WEEK_DAYS[todayIndex]
  const openWorkout = workouts.find(w => openSessionFor(w))
  const todaysWorkout = workouts.find(w => w.days.includes(todayIndex) && !doneThisWeek(w))
    ?? workouts.find(w => w.days.includes(todayIndex))
  // Days from today to a weekday, counting the same weekday as next week
  const daysTo = (d: number) => (d - todayIndex + 7) % 7 || 7
  const daysUntil = (w: Workout) => Math.min(...w.days.map(daysTo))
  const nextWorkout = [...workouts].filter(w => w.days.length > 0).sort((a, b) => daysUntil(a) - daysUntil(b))[0]
  const oldestWorkout = [...workouts].sort(
    (a, b) => (lastDoneFor(a)?.fecha ?? '').localeCompare(lastDoneFor(b)?.fecha ?? '')
  )[0]
  const restDay = !openWorkout && !todaysWorkout && Boolean(nextWorkout)
  const trainedToday = sessions.some(s => s.fecha === todayKey && hasProgress(s))
  const featured = openWorkout ?? todaysWorkout ?? nextWorkout ?? oldestWorkout
  const nextDayName = nextWorkout ? WEEK_DAYS[[...nextWorkout.days].sort((a, b) => daysTo(a) - daysTo(b))[0]] : ''
  // Today's suggestion is only a suggestion: any other workout can be done instead
  const otherWorkouts = workouts.filter(w => w.key !== featured?.key)
  const featuredTitle = openWorkout
    ? 'Para seguir'
    : todaysWorkout
      ? `Hoy, ${todayName}`
      : restDay
        ? `Hoy, ${todayName}, ${trainedToday ? 'ya entrenaste' : 'descansás'}`
        : 'Tu próximo entrenamiento'
  const featuredOpen = featured ? openSessionFor(featured) : undefined
  const featuredLast = featured ? lastDoneFor(featured) : undefined
  const featuredDoneToday = featuredLast?.fecha === todayKey && !featuredOpen
  const featuredCount = featured?.exercises ?? 0

  // What each weekday holds, from the days written on each routine
  const plan = workoutsByWeekday(workouts)
  const streak = weekStreak(sessions.filter(hasProgress).map(s => s.fecha), today)

  // Monday to Sunday of this week
  const week = WEEK_LETTERS.map((letter, i) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + i)
    const key = dayKey(date)
    return {
      key,
      letter,
      day: date.getDate(),
      trained: sessions.some(s => s.fecha === key && hasProgress(s)),
      isToday: key === todayKey,
      isFuture: key > todayKey,
      planned: plan[i],
      name: WEEK_DAYS[i],
      // A plan day is done when trained this week, on whatever date; a routine
      // without days, when trained on that date
      inCourse: workouts.filter(w => w.days.includes(i)).some(w => Boolean(openSessionFor(w))),
      planDone: workouts
        .filter(w => w.days.includes(i))
        .some(w => (w.dia != null ? doneThisWeek(w) : sessions.some(s => sameWorkout(s, w) && hasProgress(s) && s.fecha === key))),
    }
  })
  const plannedDays = week.filter(d => d.planned.length > 0)
  const trainedThisWeek = week.filter(d => d.trained).length
  const history = sessions.filter(hasProgress).slice(0, 6)

  const replyCutoff = today.getTime() - REPLY_DAYS * 86_400_000
  const newReply = sessions
    .filter(s => s.respuesta && s.respuesta_at && new Date(s.respuesta_at).getTime() > replyCutoff)
    .sort((a, b) => (b.respuesta_at ?? '').localeCompare(a.respuesta_at ?? ''))[0]
  const showReply = newReply && newReply.respuesta_at !== seenReply

  const closeReply = () => {
    const seen = newReply?.respuesta_at ?? null
    setSeenReply(seen)
    try {
      if (seen) localStorage.setItem(SEEN_REPLY_KEY, seen)
    } catch {
      // Without storage it shows again next time: harmless
    }
  }

  return (
    <div className="client-dashboard">
      <header className="cd-header">
        <div>
          <p className="cd-header__greeting">{greeting()},</p>
          <h1 className="cd-header__name">{dbClient.nombre}</h1>
        </div>
      </header>

      {finishedName && (
        <div className="cd-saved" role="status">
          <Check size={20} strokeWidth={2.5} aria-hidden="true" />
          <p>
            <strong>Sesión guardada: {finishedName}.</strong> Tu entrenador ya la puede ver.
          </p>
          <button
            type="button"
            className="cd-saved__close"
            onClick={() => navigate(location.pathname, { replace: true, state: null })}
            aria-label="Cerrar aviso"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>
      )}

      {showReply && (
        <section className="cd-reply" aria-labelledby="cd-reply-title">
          <MessageSquare size={20} strokeWidth={2} aria-hidden="true" />
          <div className="cd-reply__body">
            <h2 id="cd-reply-title" className="cd-reply__title">
              Tu entrenador te respondió sobre {newReply.nombre} del {describeDay(newReply.fecha)}
            </h2>
            {newReply.notes && <p className="cd-reply__comment">Vos: {newReply.notes}</p>}
            <p className="cd-reply__text">{newReply.respuesta}</p>
          </div>
          <button type="button" className="cd-saved__close" onClick={closeReply} aria-label="Cerrar respuesta">
            <X size={18} strokeWidth={2.5} />
          </button>
        </section>
      )}

      {startSession.isError && (
        <p role="alert" className="alert cd-alert">
          No pudimos abrir la rutina. Revisá tu conexión e intentá de nuevo.
        </p>
      )}

      {featured && (
        <section className="cd-today" aria-labelledby="cd-today-title">
          <h2 id="cd-today-title" className="cd-section-title">{featuredTitle}</h2>
          <div className="cd-today__sheet">
            {restDay && <p className="cd-today__rest">El {nextDayName} te toca:</p>}
            {featured.dia != null && <p className="cd-today__plan">{featured.routineName}</p>}
            <h3 className="cd-today__name">{featured.title}</h3>
            <p className="cd-today__facts">
              {[
                featured.dia == null && featured.days.length > 0 && featured.days.map(d => WEEK_DAYS[d]).join(', '),
                featuredCount > 0 && `${featuredCount} ${featuredCount === 1 ? 'ejercicio' : 'ejercicios'}`,
              ]
                .filter(Boolean)
                .join('. ')}
            </p>
            {/* The automatic summary repeats the line above; only the trainer's own words show */}
            {featured.descripcion && !isRoutineSummary(featured.descripcion) && (
              <p className="cd-today__desc">{featured.descripcion}</p>
            )}
            <p className="cd-today__last">
              {featuredOpen
                ? `Llevás ${exercisesDone(featuredOpen)} de ${featuredOpen.session_exercises.length} ejercicios de hoy.`
                : featuredLast
                  ? `La hiciste por última vez ${describeDay(featuredLast.fecha)}.`
                  : 'Todavía no la hiciste.'}
            </p>
            <button
              type="button"
              className={`cd-today__btn${featuredDoneToday || restDay ? ' cd-today__btn--quiet' : ''}`}
              onClick={() => handleStart(featured)}
              disabled={startSession.isPending}
              aria-label={`${featuredOpen ? 'Seguir' : 'Empezar'} ${featured.title}`}
            >
              {featuredOpen ? 'Seguir donde dejé' : featuredDoneToday ? 'Entrenarla de nuevo' : restDay ? 'Adelantarla hoy' : 'Empezar'}
              <ChevronRight size={22} strokeWidth={2.25} />
            </button>
            {otherWorkouts.length > 0 && !featuredOpen && (
              <div className="cd-today__other">
                <p className="cd-today__other-label">¿Hoy hacés otro día?</p>
                <div className="cd-today__other-list">
                  {otherWorkouts.map(w => (
                    <button
                      key={w.key}
                      type="button"
                      className="cd-today__other-btn"
                      onClick={() => handleStart(w)}
                      disabled={startSession.isPending}
                      aria-label={`Entrenar ${w.title}${doneThisWeek(w) ? ', ya hecho esta semana' : ''}`}
                    >
                      {doneThisWeek(w) && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                      {w.dia != null ? WEEK_DAYS[w.dia].charAt(0).toUpperCase() + WEEK_DAYS[w.dia].slice(1) : w.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="cd-week" aria-labelledby="cd-week-title">
        <div className="cd-week__head">
          <h2 id="cd-week-title" className="cd-section-title">Esta semana</h2>
          <p className="cd-week__count">
            {trainedThisWeek === 0
              ? 'Sin entrenamientos todavía'
              : `${trainedThisWeek} ${trainedThisWeek === 1 ? 'día entrenado' : 'días entrenados'}`}
            {streak >= 2 && <span className="cd-week__streak">{streak} semanas seguidas</span>}
          </p>
        </div>
        <ol className="cd-week__days">
          {week.map(d => (
            <li
              key={d.key}
              className={`cd-day${d.trained ? ' cd-day--trained' : ''}${d.isToday ? ' cd-day--today' : ''}${d.isFuture ? ' cd-day--future' : ''}${d.planned.length ? ' cd-day--planned' : ''}`}
              aria-label={`${fromKey(d.key).toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric' })}${d.trained ? ', entrenaste' : ''}${d.isToday ? ', hoy' : ''}${d.planned.length ? `, toca ${d.planned.join(' y ')}` : ''}`}
            >
              <span className="cd-day__letter" aria-hidden="true">{d.letter}</span>
              <span className="cd-day__num" aria-hidden="true">{d.day}</span>
              {d.trained && <Check className="cd-day__check" size={14} strokeWidth={3} aria-hidden="true" />}
            </li>
          ))}
        </ol>

        {plannedDays.length > 0 && (
          <ul className="cd-plan" aria-label="Tu plan de la semana">
            {plannedDays.map(d => (
              <li key={d.key} className={`cd-plan__row${d.isToday ? ' cd-plan__row--today' : ''}`}>
                <span className="cd-plan__day">{d.isToday ? 'Hoy' : d.name}</span>
                <span className="cd-plan__routine">{d.planned.join(' + ')}</span>
                <span className="cd-plan__state">
                  {d.inCourse ? 'En curso' : d.planDone ? (
                    <>
                      <Check size={15} strokeWidth={3} aria-hidden="true" /> Hecho
                    </>
                  ) : d.isToday ? 'Te toca' : d.isFuture ? '' : 'Sin entrenar'}
                </span>
              </li>
            ))}
          </ul>
        )}

      </section>

      <section className="cd-routines" aria-labelledby="cd-routines-title">
        <h2 id="cd-routines-title" className="cd-section-title">Mis rutinas</h2>

        {workouts.length === 0 ? (
          <p className="cd-routines__empty">
            Tu entrenador todavía no te asignó rutinas. Cuando lo haga, van a aparecer acá.
          </p>
        ) : (
          <ul className="cd-routines__list">
            {workouts.map((w, i) => {
              const open = openSessionFor(w)
              const last = lastDoneFor(w)
              // A plan's name heads its days
              const startsPlan = w.dia != null && workouts[i - 1]?.routineId !== w.routineId
              return (
                <li key={w.key} className={`cd-routine${startsPlan ? ' cd-routine--plan-start' : ''}`}>
                  {startsPlan && <p className="cd-routine__plan">{w.routineName}</p>}
                  <div className="cd-routine__info">
                    <h3 className="cd-routine__name">{w.title}</h3>
                    <p className="cd-routine__meta">
                      {[
                        w.dia == null && w.days.length > 0 && w.days.map(d => WEEK_DAYS[d]).join(', '),
                        w.exercises > 0 && `${w.exercises} ${w.exercises === 1 ? 'ejercicio' : 'ejercicios'}`,
                      ]
                        .filter(Boolean)
                        .join('. ')}
                    </p>
                    <p className="cd-routine__last">
                      {open ? 'A mitad de camino' : last ? `Última vez: ${describeDay(last.fecha)}` : 'Sin hacer todavía'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="cd-routine__btn"
                    onClick={() => handleStart(w)}
                    disabled={startSession.isPending}
                    aria-label={`Entrenar ${w.title}`}
                  >
                    {open ? 'Seguir' : 'Entrenar'}
                    <ChevronRight size={18} strokeWidth={2} />
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      {history.length > 0 && (
        <section className="cd-history" aria-labelledby="cd-history-title">
          <h2 id="cd-history-title" className="cd-section-title">Últimas sesiones</h2>
          <ul className="cd-history__list">
            {history.map(s => {
              const date = fromKey(s.fecha)
              const done = exercisesDone(s)
              const total = s.session_exercises.length
              return (
                <li key={s.id} className="cd-history__row">
                  <span className="cd-history__date">
                    {date.getDate()}/{date.getMonth() + 1}
                  </span>
                  <span className="cd-history__name">{s.nombre}</span>
                  <span className={`cd-history__state${s.status === 'in-progress' && s.fecha === todayKey ? ' cd-history__state--open' : ''}`}>
                    {s.status === 'in-progress' && s.fecha === todayKey
                      ? 'En curso'
                      : s.status === 'in-progress'
                        ? `Sin finalizar, ${done} de ${total}`
                      : done === total
                        ? 'Completa'
                        : `${done} de ${total} ejercicios`}
                  </span>
                  {(s.notes || s.respuesta) && (
                    <div className="cd-history__talk">
                      {s.notes && <p>Vos: {s.notes}</p>}
                      {s.respuesta && <p className="cd-history__answer">Tu entrenador: {s.respuesta}</p>}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
