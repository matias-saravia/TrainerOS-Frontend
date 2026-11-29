import { useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ExternalLink, ArrowLeft, Check, ChevronRight, Undo2 } from 'lucide-react'
import {
  toSessionExercise,
  useLogWorkoutSet,
  useUndoWorkoutSet,
  useWeightHistory,
  useWorkoutSession,
} from '../hooks/useClientDashboard'
import { useStudentArea } from '../hooks/useStudentArea'
import ExerciseHistoryChart from '../components/ExerciseHistoryChart'
import WeightLogger from '../components/WeightLogger'
import RestTimer from '../components/RestTimer'
import { formatClock, useRestTimer } from '../hooks/useRestTimer'
import { parseVideoUrl } from '../../../utils/video'
import './ExerciseDetailPage.css'

export default function ExerciseDetailPage() {
  const { sesionId = '', ejercicioId = '' } = useParams()
  const { isPreview, basePath: areaPath } = useStudentArea()
  const basePath = `${areaPath}/sesion/${sesionId}`

  const navigate = useNavigate()

  const { data: session, isLoading: loadingSession } = useWorkoutSession(sesionId)
  const logSet = useLogWorkoutSet(sesionId)
  const undoSet = useUndoWorkoutSet(sesionId)

  const exerciseList = useMemo(
    () => (session?.session_exercises ?? []).map(toSessionExercise),
    [session]
  )

  const exerciseIndex = exerciseList.findIndex(e => e.id === ejercicioId)
  const exercise = exerciseList[exerciseIndex]
  const nextExercise = exerciseList[exerciseIndex + 1]

  const { data: weightHistory = [] } = useWeightHistory(session?.client_id ?? '', exercise?.ejercicioId ?? '')
  // One point per day, with the heaviest set of that day
  const historyData = Object.entries(
    weightHistory.reduce<Record<string, number>>((days, w) => {
      days[w.fecha] = Math.max(days[w.fecha] ?? 0, Number(w.kg))
      return days
    }, {})
  ).map(([fecha, kg]) => ({ fecha, kg }))

  const restTimer = useRestTimer()
  const setsCompleted = exercise?.setsCompletados ?? 0
  const isFinished = session?.status === 'completed'
  const previousKg = [...weightHistory].reverse().find(w => w.session_id !== sesionId)?.kg
  const earlierKgs = weightHistory.filter(w => w.session_id !== sesionId).map(w => Number(w.kg)).filter(kg => kg > 0)
  const bestKg = earlierKgs.length ? Math.max(...earlierKgs) : undefined

  const handleSetComplete = (kg?: number) => {
    if (isPreview || !exercise || setsCompleted >= exercise.series) return
    logSet.mutate(
      { id: exercise.id, kg },
      {
        onSuccess: () => {
          if (setsCompleted + 1 < exercise.series) restTimer.start(exercise.descanso)
        },
      }
    )
  }

  const handleUndo = () => {
    if (isPreview || !exercise) return
    undoSet.mutate(exercise.id, { onSuccess: () => restTimer.stop() })
  }

  const allDone = exercise ? isFinished || setsCompleted >= exercise.series : false

  // The plan day of a preview (?dia=) goes along
  const handleBack = () => navigate(`${basePath}${window.location.search}`)
  const handleNext = () => {
    if (nextExercise) navigate(`${basePath}/ejercicio/${nextExercise.id}${window.location.search}`)
    else navigate(`${basePath}${window.location.search}`)
  }

  const formatRest = (secs: number) => {
    const m = Math.floor(secs / 60)
    return m > 0 ? `${formatClock(secs)} de descanso` : `${secs}s de descanso`
  }

  if (loadingSession) {
    return (
      <div className="exercise-detail-page">
        <div className="ed-loading">
          <div className="ed-loading__spinner" />
          <p>Cargando ejercicio...</p>
        </div>
      </div>
    )
  }

  if (!exercise) {
    return (
      <div className="exercise-detail-page ed-center">
        <p>No encontramos este ejercicio.</p>
        <button className="ed-footer__btn" onClick={handleBack}>
          Volver a la rutina
        </button>
      </div>
    )
  }

  const instrucciones = exercise.instrucciones

  // Resolve video with robust parser
  const video = parseVideoUrl(exercise.videoUrl ?? '')
  // Without a video the space goes to the exercise, not to an empty box
  const hasVideo = video.type !== 'none' && Boolean(video.rawUrl)

  return (
    <div className="exercise-detail-page">

      {/* ── Top Navigation Bar (Mobile & Desktop) ── */}
      <header className="ed-top-nav">
        <button className="ed-back-btn" onClick={handleBack} aria-label="Volver a la sesión">
          <ArrowLeft size={18} strokeWidth={2} />
          <span className="ed-back-btn__label">Volver a la rutina</span>
        </button>
              </header>

      {/* ── Main Grid Layout (2 cols on desktop, 1 col on mobile) ── */}
      <div className={`ed-grid-layout${hasVideo ? '' : ' ed-grid-layout--no-video'}`}>

        {/* ── Column 1: Video Player, only when the exercise has one ── */}
        {hasVideo && (
        <div className="ed-video-col">
          <div className={`ed-video-area${video.isShorts ? ' ed-video-area--shorts' : ''}`}>
            {/* Video: YouTube / Vimeo / Direct / External Link / Placeholder */}
            {video.type === 'youtube' && video.embedUrl ? (
              <iframe
                className="ed-video-embed"
                src={video.embedUrl}
                title={`Video de técnica: ${exercise.nombre}`}
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              />
            ) : video.type === 'vimeo' && video.embedUrl ? (
              <iframe
                className="ed-video-embed"
                src={video.embedUrl}
                title={`Video de técnica: ${exercise.nombre}`}
                allowFullScreen
                allow="autoplay; fullscreen; picture-in-picture"
              />
            ) : video.type === 'direct' && video.rawUrl ? (
              <video
                className="ed-video-embed"
                src={video.rawUrl}
                controls
                autoPlay
                playsInline
                preload="metadata"
                aria-label={`Video demostrativo de ${exercise.nombre}`}
              />
            ) : video.type === 'unsupported' && video.rawUrl ? (
              <div className="ed-video-external">
                <div className="ed-video-placeholder__icon" aria-hidden="true">
                  <ExternalLink size={24} strokeWidth={1.5} />
                </div>
                <p className="ed-video-external__title">El video está en otro sitio</p>
                <a
                  href={video.rawUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ed-video-external__btn"
                >
                  Abrir video
                </a>
              </div>
            ) : null}

          </div>
        </div>
        )}

        {/* ── Column 2: Exercise Details & Notes ── */}
        <div className="ed-details-col">

          {/* Chips */}
          <div className="ed-chips">
            <span className="ed-chip">{exercise.grupoMuscular}</span>
            {exercise.categoria && (
              <span className={`ed-chip ed-chip--categoria ed-chip--${exercise.categoria.toLowerCase()}`}>
                {exercise.categoria}
              </span>
            )}
            {video.rawUrl && (
              <a
                href={video.rawUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ed-chip ed-chip--link"
                title="Abrir video en pestaña nueva"
              >
                <ExternalLink size={14} strokeWidth={2} />
                Abrir el video afuera
              </a>
            )}
          </div>

          {/* Title */}
          <h1 className="ed-exercise-name">{exercise.nombre}</h1>
          <p className="ed-meta">
            {exercise.series} series de {exercise.reps} reps, {formatRest(exercise.descanso)}
          </p>

          {/* Trainer Notes */}
          {instrucciones.length > 0 && (
            <div className="ed-notes-card">
              <div className="ed-notes-card__header">
                <h2 className="ed-notes-card__title">Técnica</h2>
              </div>
              <ul className="ed-notes-list">
                {instrucciones.map((inst, i) => (
                  <li key={i} className="ed-notes-item">
                    <span>{inst}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* History Chart */}
          <ExerciseHistoryChart historial={historyData} label="Historial" />

          {/* Completed / Next Action Button */}
          <div className="ed-action-container">
            {(logSet.isError || undoSet.isError) && (
              <p role="alert" className="alert ed-alert">
                {logSet.isError
                  ? 'No pudimos guardar la serie. Revisá tu conexión e intentá de nuevo.'
                  : 'No pudimos deshacer la serie. Revisá tu conexión e intentá de nuevo.'}
              </p>
            )}
            {!allDone ? (
              <>
                <RestTimer />
                <div className="ed-logger">
                  <WeightLogger
                    key={exercise.id}
                    targetKg={exercise.pesoObjetivo}
                    lastKg={exercise.pesoRegistrado}
                    previousKg={previousKg}
                    bestKg={bestKg}
                    setsTotal={exercise.series}
                    setsCompleted={setsCompleted}
                    onSetComplete={handleSetComplete}
                    onUndo={handleUndo}
                    disabled={isPreview}
                    saving={logSet.isPending || undoSet.isPending}
                  />
                </div>
              </>
            ) : (
              <>
                {!isFinished && !isPreview && (
                  <button type="button" className="ed-undo" onClick={handleUndo} disabled={undoSet.isPending}>
                    <Undo2 size={16} strokeWidth={2} />
                    Deshacer serie {setsCompleted}
                  </button>
                )}
                <button
                  id="btn-siguiente-ejercicio"
                  className="ed-footer__btn ed-footer__btn--next"
                  onClick={handleNext}
                >
                  {nextExercise ? (
                    <>
                      <ChevronRight size={18} strokeWidth={2.5} />
                      <span>Siguiente: {nextExercise.nombre}</span>
                    </>
                  ) : (
                    <>
                      <Check size={18} strokeWidth={2.5} />
                      <span>Volver a la rutina</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>

        </div>

      </div>

    </div>
  )
}
