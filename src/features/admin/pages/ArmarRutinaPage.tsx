import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, X, AlertCircle } from 'lucide-react'
import { useRoutineBuilder } from '../../../features/workouts/hooks/useRoutineBuilder'
import { useRoutine, useSaveRoutine } from '../../../features/workouts/hooks/useRoutines'
import ExercisePicker from '../../../features/workouts/components/ExercisePicker'
import RoutineBuilder from '../../../features/workouts/components/RoutineBuilder'
import ExerciseEditModal from '../../../features/exercises/components/ExerciseEditModal'
import ErrorState from '../../../components/ErrorState'
import LoadingSkeleton from '../../../components/LoadingSkeleton'
import { makeId } from '../../../features/workouts/api/workouts.api'
import type { Tables } from '../../../lib/supabase'
import { formatDays, parseDays, WEEK_DAYS } from '../../../utils/days'
import { isRoutineSummary, planSummary, routineSummary } from '../../../features/workouts/routineSummary'
import { useMediaQuery } from '../../../hooks/useMediaQuery'
import { useClient } from '../hooks/useClients'
import { useAssignRoutine } from '../hooks/useClientRoutines'
import './ArmarRutinaPage.css'

/** What went wrong when saving, in words the trainer can act on. */
function saveErrorMessage(err: unknown): string {
  const code = (err as { code?: string })?.code
  if (code === '42501') return 'No tenés permiso para editar esta rutina. Volvé a la lista y abrila de nuevo.'
  if (err instanceof TypeError) return 'No pudimos conectarnos. Revisá tu conexión e intentá de nuevo.'
  return 'No pudimos guardar la rutina. Revisá los ejercicios e intentá de nuevo en unos minutos.'
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const MAX_TITLE = 60

export default function ArmarRutinaPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  // A new routine can come with a day to open and the student it is for
  const [params] = useSearchParams()
  // ?dia= opens that day of the plan, new or edited (from the week view)
  const startDay = params.get('dia') == null ? null : Number(params.get('dia'))
  const validStartDay = startDay != null && Number.isInteger(startDay) && startDay >= 0 && startDay <= 6
  const forClientId = id ? '' : params.get('alumno') ?? ''
  const { data: forClient } = useClient(forClientId)
  const assignRoutine = useAssignRoutine()
  const [isPickerOpen, setIsPickerOpen] = useState(false) // mobile drawer state
  const [pickerTargetBlockId, setPickerTargetBlockId] = useState<string | null>(null)
  const [editingExercise, setEditingExercise] = useState<Tables<'exercises'> | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [routineTitle, setRoutineTitle] = useState('Nueva rutina')
  // Routines without days (made before weekly plans): the days they are trained
  const [legacyDays, setLegacyDays] = useState<number[]>([])
  // A weekly plan: an optional title for each day, keyed "0" (Monday) to "6"
  const [titles, setTitles] = useState<Record<string, string>>({})

  const saveRoutine = useSaveRoutine()
  const { data: existingRoutine, isLoading: loadingRoutine, error: routineError, refetch } = useRoutine(id ?? '')
  // New routines are weekly plans; existing ones keep how they were made
  const isPlan = id ? Boolean(existingRoutine?.por_dias) : true

  const {
    blocks,
    allBlocks,
    day,
    setDay,
    daysWithBlocks,
    addBlock,
    addExerciseToBlock,
    loadBlocks,
    removeBlock,
    removeExerciseFromBlock,
    updateSetsReps,
    replaceExercise,
    moveBlock,
    totalExercises,
    estimatedMinutes,
    routineExercises,
  } = useRoutineBuilder(routineTitle, id ? null : validStartDay ? startDay : 0)

  // Phone and computer get different layouts; only one builder is mounted
  const isPhone = useMediaQuery('(max-width: 1100px)')

  // Pre-fill the canvas when editing an existing routine. Only once per routine:
  // a later refetch must not wipe what the trainer changed and has not saved.
  const loadedRoutineId = useRef<string | null>(null)
  useEffect(() => {
    if (!existingRoutine || loadedRoutineId.current === existingRoutine.id) return
    loadedRoutineId.current = existingRoutine.id
    setRoutineTitle(existingRoutine.nombre)
    setLegacyDays(parseDays(existingRoutine.dia))
    setTitles((existingRoutine.dias_titulos as Record<string, string> | null) ?? {})
    const firstDay = existingRoutine.blocks.find(b => b.dia != null)?.dia
    setDay(existingRoutine.por_dias ? (validStartDay ? startDay : firstDay ?? 0) : null)
    loadBlocks(
      existingRoutine.blocks.map(block => ({
        id: makeId(),
        label: block.label,
        type: block.type,
        dia: existingRoutine.por_dias ? block.dia : null,
        exercises: block.routine_block_exercises.flatMap(rbe =>
          rbe.exercises
            ? [{
                id: makeId(),
                exercise: rbe.exercises,
                sets: rbe.sets,
                reps: rbe.reps,
                tempo: rbe.tempo ?? '',
                restSeconds: rbe.rest_seconds ?? undefined,
                notes: rbe.notes ?? '',
              }]
            : []
        ),
      }))
    )
  }, [existingRoutine, loadBlocks, setDay, startDay, validStartDay])

  const handleAddFromPicker = (exercise: Tables<'exercises'>) => {
    setValidationError(null)
    if (pickerTargetBlockId) {
      addExerciseToBlock(pickerTargetBlockId, exercise)
    } else {
      addBlock(exercise)
    }
    setIsPickerOpen(false)
    setPickerTargetBlockId(null)
  }

  // "+ Ejercicio" on a block: the next exercise picked goes into that block. On a
  // phone the list is a sheet, so it opens; on a computer the list is already there.
  const handleAddToBlock = (blockId: string) => {
    setValidationError(null)
    setPickerTargetBlockId(current => (current === blockId ? null : blockId))
    if (isPhone) setIsPickerOpen(true)
  }

  const closePicker = () => {
    setIsPickerOpen(false)
    setPickerTargetBlockId(null)
  }

  const changeDay = (next: number) => {
    setDay(next)
    setPickerTargetBlockId(null)
    setValidationError(null)
  }

  const targetLabel = blocks.find(b => b.id === pickerTargetBlockId)?.label
  const dayName = day != null ? WEEK_DAYS[day] : ''

  const handleDropExercise = (exercise: Tables<'exercises'>) => {
    setValidationError(null)
    addBlock(exercise)
  }

  const handleDropToBlock = (blockId: string, exercise: Tables<'exercises'>) => {
    setValidationError(null)
    addExerciseToBlock(blockId, exercise)
  }

  const handleFinalize = async () => {
    setValidationError(null)

    if (!routineTitle.trim()) {
      setValidationError('La rutina debe tener un nombre.')
      return
    }

    if (routineExercises === 0) {
      setValidationError(isPlan ? 'Agregá ejercicios al menos a un día de la semana.' : 'Agregá al menos un ejercicio a la rutina.')
      return
    }

    // Titles only for days that have exercises
    const planTitles = Object.fromEntries(
      daysWithBlocks.flatMap(d => {
        const text = (titles[String(d)] ?? '').trim()
        return text ? [[String(d), text]] : []
      }),
    )

    try {
      const savedId = await saveRoutine.mutateAsync({
        id,
        nombre: routineTitle.trim(),
        // A description the trainer wrote stays; otherwise it summarizes the routine
        descripcion: existingRoutine?.descripcion && !isRoutineSummary(existingRoutine.descripcion)
          ? existingRoutine.descripcion
          : isPlan
            ? planSummary(daysWithBlocks.length, routineExercises)
            : routineSummary(totalExercises, estimatedMinutes),
        dia: formatDays(isPlan ? daysWithBlocks : legacyDays),
        por_dias: isPlan,
        dias_titulos: isPlan ? planTitles : undefined,
        blocks: allBlocks.map(b => ({
          label: b.label,
          type: b.type,
          dia: isPlan ? b.dia ?? null : null,
          exercises: b.exercises.map(e => ({
            exercise_id: e.exercise.id,
            sets: e.sets,
            reps: e.reps,
            tempo: e.tempo,
            rest_seconds: e.restSeconds,
            notes: e.notes,
          })),
        })),
      })
      // Made for one student: it is theirs right away
      if (forClient) {
        await assignRoutine.mutateAsync({ clientId: forClient.id, routineId: savedId })
        navigate(`/admin/clientes/${forClient.id}`)
        return
      }
      navigate('/admin/entrenamientos')
    } catch (err: unknown) {
      console.error('Error saving routine:', err)
      setValidationError(saveErrorMessage(err))
    }
  }

  if (id && loadingRoutine) {
    return (
      <div className="armar-rutina-page" style={{ padding: '24px' }}>
        <LoadingSkeleton count={3} variant="card" />
      </div>
    )
  }

  if (id && routineError) {
    return (
      <div className="armar-rutina-page" style={{ padding: '24px' }}>
        <ErrorState message="No pudimos cargar esta rutina." onRetry={() => refetch()} />
      </div>
    )
  }

  const emptyHint = isPlan
    ? `El ${dayName} no tiene ejercicios. Arrastrá uno acá o tocá + en la lista; si es día de descanso, dejalo vacío.`
    : undefined

  const builder = (
    <RoutineBuilder
      blocks={blocks}
      onDropExercise={handleDropExercise}
      onDropExerciseToBlock={handleDropToBlock}
      onAddToBlock={handleAddToBlock}
      targetBlockId={pickerTargetBlockId}
      onRemoveBlock={removeBlock}
      onMoveBlock={moveBlock}
      onRemoveExercise={removeExerciseFromBlock}
      onUpdateSetsReps={updateSetsReps}
      onEditExercise={setEditingExercise}
      onFinalize={handleFinalize}
      totalExercises={totalExercises}
      estimatedMinutes={estimatedMinutes}
      emptyHint={emptyHint}
    />
  )

  return (
    <div className="armar-rutina-page">

      {/* ── Desktop/Mobile Header ── */}
      <header className="armar-rutina__header">
        <div className="armar-rutina__header-left">
          <button
            className="armar-rutina__back"
            onClick={() => navigate(-1)}
            aria-label="Volver"
          >
            <ArrowLeft size={18} strokeWidth={1.5} />
          </button>
          <div className="armar-rutina__title-wrap">
            <span className="armar-rutina__title-prefix">{id ? 'Editar Rutina:' : 'Armar Rutina:'}</span>
            <input
              className="armar-rutina__title-input"
              value={routineTitle}
              onChange={e => {
                setRoutineTitle(e.target.value)
                setValidationError(null)
              }}
              aria-label="Nombre de la rutina"
              spellCheck={false}
            />
          </div>
        </div>

        {/* Mobile-only: Finalizar en header */}
        <button
          className="armar-rutina__finalize-mobile btn-primary"
          onClick={handleFinalize}
          disabled={saveRoutine.isPending}
        >
          {saveRoutine.isPending ? 'Guardando…' : 'Guardar rutina'}
        </button>
      </header>

      {isPlan ? (
        /* A weekly plan: each day is a tab with its own blocks */
        <div className="armar-rutina__plan">
          <div className="armar-rutina__days" role="tablist" aria-label="Días de la semana">
            <span className="armar-rutina__days-label">Día</span>
            {WEEK_DAYS.map((name, i) => {
              const count = allBlocks.filter(b => b.dia === i).reduce((sum, b) => sum + b.exercises.length, 0)
              return (
                <button
                  key={name}
                  type="button"
                  role="tab"
                  className={`armar-rutina__day${count > 0 ? ' armar-rutina__day--filled' : ''}`}
                  aria-selected={day === i}
                  aria-label={count > 0 ? `${name}, ${count} ${count === 1 ? 'ejercicio' : 'ejercicios'}` : `${name}, sin ejercicios`}
                  onClick={() => changeDay(i)}
                >
                  {name.charAt(0).toUpperCase()}
                </button>
              )
            })}
            <span className="armar-rutina__days-text">
              {daysWithBlocks.length > 0 ? `Se entrena: ${formatDays(daysWithBlocks)}` : 'Elegí un día y sumale ejercicios.'}
            </span>
            {forClient && (
              <span className="armar-rutina__for">
                Para {forClient.nombre} {forClient.apellido}: se le asigna al guardar
              </span>
            )}
          </div>
          {day != null && (
            <div className="armar-rutina__day-head">
              <span className="armar-rutina__day-name">{capitalize(dayName)}</span>
              <label className="sr-only" htmlFor="day-title">Título del {dayName} (opcional)</label>
              <input
                id="day-title"
                className="armar-rutina__day-title"
                value={titles[String(day)] ?? ''}
                maxLength={MAX_TITLE}
                placeholder="Título opcional, por ejemplo Pecho y tríceps"
                onChange={e => setTitles(prev => ({ ...prev, [String(day)]: e.target.value }))}
              />
            </div>
          )}
        </div>
      ) : (
        /* A routine made before weekly plans: one set of blocks and its days */
        <div className="armar-rutina__days" role="group" aria-label="Días en que se entrena">
          <span className="armar-rutina__days-label">Se entrena</span>
          {WEEK_DAYS.map((name, i) => (
            <button
              key={name}
              type="button"
              className="armar-rutina__day"
              aria-pressed={legacyDays.includes(i)}
              aria-label={name}
              onClick={() => setLegacyDays(prev => (prev.includes(i) ? prev.filter(d => d !== i) : [...prev, i]))}
            >
              {name.charAt(0).toUpperCase()}
            </button>
          ))}
          <span className="armar-rutina__days-text">
            {legacyDays.length > 0 ? formatDays(legacyDays) : 'Sin día fijo: tu alumno la elige.'}
          </span>
        </div>
      )}

      {/* Validation banner */}
      {validationError && (
        <div className="armar-rutina__error" role="alert">
          <AlertCircle size={16} />
          <span>{validationError}</span>
        </div>
      )}

      {/* ── Desktop Layout: split panel ── */}
      {!isPhone && (
      <div className="armar-rutina__body">

        {/* Left panel: Exercise Picker */}
        <div className="armar-rutina__picker-panel">
          {targetLabel && (
            <div className="armar-rutina__target" role="status">
              <span>Elegí un ejercicio para sumar al bloque {targetLabel}.</span>
              <button type="button" onClick={() => setPickerTargetBlockId(null)}>Cancelar</button>
            </div>
          )}
          <ExercisePicker onAdd={handleAddFromPicker} onEditExercise={setEditingExercise} />
        </div>

        {/* Right panel: Routine Builder canvas */}
        <div className="armar-rutina__builder-panel">{builder}</div>
      </div>
      )}

      {/* ── Mobile: Routine list view ── */}
      {isPhone && (
      <div className="armar-rutina__mobile-body">
        {/* Routine info */}
        <div className="armar-rutina__mobile-meta">
          <span className="armar-rutina__mobile-stats">
            {isPlan && `${capitalize(dayName)}: `}
            {totalExercises} Ejercicio{totalExercises !== 1 ? 's' : ''} · {estimatedMinutes} min est.
          </span>
        </div>

        {builder}

        {/* Add Exercise button (mobile) */}
        <div className="armar-rutina__mobile-add">
          <button
            className="armar-rutina__mobile-add-btn"
            onClick={() => {
              setPickerTargetBlockId(null)
              setIsPickerOpen(true)
            }}
          >
            <Plus size={18} strokeWidth={2} />
            {isPlan ? `Agregar ejercicio al ${dayName}` : 'Agregar ejercicio'}
          </button>
        </div>

        {/* Mobile FAB */}
        <button
          id="fab-armar-rutina"
          className="armar-rutina__fab"
          onClick={() => {
            setPickerTargetBlockId(null)
            setIsPickerOpen(true)
          }}
          aria-label="Agregar ejercicio"
        >
          <Plus size={24} strokeWidth={2} />
        </button>
      </div>
      )}

      {/* ── Mobile: Exercise Picker Bottom Sheet ── */}
      {isPickerOpen && (
        <div className="armar-rutina__sheet-overlay" onClick={closePicker}>
          <div
            className="armar-rutina__sheet"
            onClick={e => e.stopPropagation()}
          >
            <div className="armar-rutina__sheet-header">
              <span className="armar-rutina__sheet-title">
                {targetLabel ? `Sumar al bloque ${targetLabel}` : isPlan ? `Ejercicios del ${dayName}` : 'Ejercicios'}
              </span>
              <button
                className="armar-rutina__sheet-close"
                onClick={closePicker}
                aria-label="Cerrar"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>
            <div className="armar-rutina__sheet-body">
              <ExercisePicker onAdd={handleAddFromPicker} onEditExercise={setEditingExercise} />
            </div>
          </div>
        </div>
      )}

      {/* ── Quick Exercise / Video Edit Modal ── */}
      {editingExercise && (
        <ExerciseEditModal
          exercise={editingExercise}
          onSaved={(previousId, updated) => {
            replaceExercise(previousId, updated)
            setEditingExercise(null)
          }}
          onClose={() => setEditingExercise(null)}
        />
      )}

    </div>
  )
}
