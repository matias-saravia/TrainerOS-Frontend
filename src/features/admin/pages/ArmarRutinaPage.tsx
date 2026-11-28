import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Plus, X, AlertCircle } from 'lucide-react'
import { useRoutineBuilder } from '../../../features/workouts/hooks/useRoutineBuilder'
import { useRoutine, useSaveRoutine } from '../../../features/workouts/hooks/useRoutines'
import ExercisePicker from '../../../features/workouts/components/ExercisePicker'
import RoutineBuilder from '../../../features/workouts/components/RoutineBuilder'
import ErrorState from '../../../components/ErrorState'
import LoadingSkeleton from '../../../components/LoadingSkeleton'
import { makeId } from '../../../features/workouts/api/workouts.api'
import type { Tables } from '../../../lib/supabase'
import { formatDays, parseDays, WEEK_DAYS } from '../../../utils/days'
import { isRoutineSummary, routineSummary } from '../../../features/workouts/routineSummary'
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

export default function ArmarRutinaPage() {
  const navigate = useNavigate()
  const { id } = useParams()
  // From the week: a new routine can come with its day, and with the student it is for
  const [params] = useSearchParams()
  const startDay = id || params.get('dia') == null ? null : Number(params.get('dia'))
  const forClientId = id ? '' : params.get('alumno') ?? ''
  const { data: forClient } = useClient(forClientId)
  const assignRoutine = useAssignRoutine()
  const [isPickerOpen, setIsPickerOpen] = useState(false) // mobile drawer state
  const [pickerTargetBlockId, setPickerTargetBlockId] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const validStartDay = startDay != null && Number.isInteger(startDay) && startDay >= 0 && startDay <= 6
  const [days, setDays] = useState<number[]>(() => (validStartDay ? [startDay] : []))
  // A routine made from a day of the week starts named after that day
  const [routineTitle, setRoutineTitle] = useState(() =>
    validStartDay ? WEEK_DAYS[startDay].charAt(0).toUpperCase() + WEEK_DAYS[startDay].slice(1) : 'Nueva Rutina',
  )

  const saveRoutine = useSaveRoutine()
  const { data: existingRoutine, isLoading: loadingRoutine, error: routineError, refetch } = useRoutine(id ?? '')

  const {
    blocks,
    addBlock,
    addExerciseToBlock,
    loadBlocks,
    removeBlock,
    removeExerciseFromBlock,
    updateSetsReps,
    moveBlock,
    totalExercises,
    estimatedMinutes,
  } = useRoutineBuilder(routineTitle)

  // Phone and computer get different layouts; only one builder is mounted
  const isPhone = useMediaQuery('(max-width: 1100px)')

  // Pre-fill the canvas when editing an existing routine. Only once per routine:
  // a later refetch must not wipe what the trainer changed and has not saved.
  const loadedRoutineId = useRef<string | null>(null)
  useEffect(() => {
    if (!existingRoutine || loadedRoutineId.current === existingRoutine.id) return
    loadedRoutineId.current = existingRoutine.id
    setRoutineTitle(existingRoutine.nombre)
    setDays(parseDays(existingRoutine.dia))
    loadBlocks(
      existingRoutine.blocks.map(block => ({
        id: makeId(),
        label: block.label,
        type: block.type,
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
  }, [existingRoutine, loadBlocks])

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

  const targetLabel = blocks.find(b => b.id === pickerTargetBlockId)?.label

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

    if (totalExercises === 0) {
      setValidationError('Agregá al menos un ejercicio a la rutina.')
      return
    }

    try {
      const savedId = await saveRoutine.mutateAsync({
        id,
        nombre: routineTitle.trim(),
        // A description the trainer wrote stays; otherwise it summarizes the routine
        descripcion: existingRoutine?.descripcion && !isRoutineSummary(existingRoutine.descripcion)
          ? existingRoutine.descripcion
          : routineSummary(totalExercises, estimatedMinutes),
        dia: formatDays(days),
        blocks: blocks.map(b => ({
          label: b.label,
          type: b.type,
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
      // Made for one student from their week: it is theirs right away
      if (forClient) {
        await assignRoutine.mutateAsync({ clientId: forClient.id, routineId: savedId })
        navigate(`/admin/entrenamientos?alumno=${forClient.id}`)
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

      <div className="armar-rutina__days" role="group" aria-label="Días en que se entrena">
        <span className="armar-rutina__days-label">Se entrena</span>
        {WEEK_DAYS.map((day, i) => (
          <button
            key={day}
            type="button"
            className="armar-rutina__day"
            aria-pressed={days.includes(i)}
            aria-label={day}
            onClick={() => setDays(prev => (prev.includes(i) ? prev.filter(d => d !== i) : [...prev, i]))}
          >
            {day.charAt(0).toUpperCase()}
          </button>
        ))}
        <span className="armar-rutina__days-text">
          {days.length > 0 ? formatDays(days) : 'Sin día fijo: tu alumno la elige.'}
        </span>
        {forClient && (
          <span className="armar-rutina__for">
            Para {forClient.nombre} {forClient.apellido}: se le asigna al guardar
          </span>
        )}
      </div>

      {/* Validation banner */}
      {validationError && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: '#fef2f2',
          borderBottom: '1px solid #fecaca',
          color: '#991b1b',
          padding: '10px 24px',
          fontSize: '13px',
          fontWeight: 500,
        }}>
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
          <ExercisePicker onAdd={handleAddFromPicker} />
        </div>

        {/* Right panel: Routine Builder canvas */}
        <div className="armar-rutina__builder-panel">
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
            onFinalize={handleFinalize}
            totalExercises={totalExercises}
            estimatedMinutes={estimatedMinutes}
          />
        </div>
      </div>
      )}

      {/* ── Mobile: Routine list view ── */}
      {isPhone && (
      <div className="armar-rutina__mobile-body">
        {/* Routine info */}
        <div className="armar-rutina__mobile-meta">
          <span className="armar-rutina__mobile-stats">
            {totalExercises} Ejercicio{totalExercises !== 1 ? 's' : ''} · {estimatedMinutes} min est.
          </span>
        </div>

        {/* Builder blocks */}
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
          onFinalize={handleFinalize}
          totalExercises={totalExercises}
          estimatedMinutes={estimatedMinutes}
        />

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
            Agregar ejercicio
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
                {targetLabel ? `Sumar al bloque ${targetLabel}` : 'Ejercicios'}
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
              <ExercisePicker onAdd={handleAddFromPicker} />
            </div>
          </div>
        </div>
      )}

    </div>
  )
}
