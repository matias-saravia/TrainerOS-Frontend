import { useState, useMemo } from 'react'
import { Pencil, Plus, Search, Video, X } from 'lucide-react'
import { MUSCLE_GROUPS, type MuscleGroup } from '../../exercises/api/exercises.api'
import { useExercises } from '../../exercises/hooks/useExercises'
import type { Tables } from '../../../lib/supabase'
import { LIST_STEP, matchesSearch } from '../../exercises/search'
import './ExercisePicker.css'

interface ExercisePickerProps {
  onAdd: (exercise: Tables<'exercises'>) => void
  onEditExercise?: (exercise: Tables<'exercises'>) => void
}

const FILTER_ALL = 'Todos'
type FilterValue = MuscleGroup | typeof FILTER_ALL
type ScopeFilter = 'todos' | 'mios' | 'video'

const SCOPES: { id: ScopeFilter; label: string }[] = [
  { id: 'todos', label: 'Todos' },
  { id: 'mios', label: 'Míos' },
  { id: 'video', label: 'Con video' },
]

export default function ExercisePicker({ onAdd, onEditExercise }: ExercisePickerProps) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterValue>(FILTER_ALL)
  const [scope, setScope] = useState<ScopeFilter>('todos')

  const muscleQuery = filter === FILTER_ALL ? undefined : filter
  const { data: exercises = [], isLoading, error, refetch } = useExercises(muscleQuery)

  const filtered = useMemo(
    () =>
      exercises.filter(ex => {
        if (scope === 'mios' && !ex.trainer_id) return false
        if (scope === 'video' && !ex.video_url?.trim()) return false
        return matchesSearch(ex, search)
      }),
    [exercises, search, scope],
  )

  // Over a thousand exercises: show a page at a time, from the start on each new search
  const listKey = `${filter}|${scope}|${search}`
  const [shown, setShown] = useState({ key: listKey, count: LIST_STEP })
  const visible = shown.key === listKey ? shown.count : LIST_STEP

  return (
    <aside className="exercise-picker" aria-label="Ejercicios">
      <div className="exercise-picker__head">
        <h2 className="exercise-picker__title">Ejercicios</h2>
        {!isLoading && !error && (
          <span className="exercise-picker__count" aria-live="polite">
            {filtered.length}
          </span>
        )}
      </div>

      {/* Search */}
      <div className="exercise-picker__search-wrap">
        <Search size={14} strokeWidth={1.5} className="exercise-picker__search-icon" />
        <input
          className="exercise-picker__search"
          type="text"
          placeholder="Buscar ejercicio…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Buscar ejercicio"
        />
        {search && (
          <button
            type="button"
            className="exercise-picker__clear"
            onClick={() => setSearch('')}
            aria-label="Limpiar búsqueda"
          >
            <X size={14} strokeWidth={2} />
          </button>
        )}
      </div>

      {/* Scope tabs + Muscle group */}
      <div className="exercise-picker__filters">
        <div className="exercise-picker__scopes" role="tablist" aria-label="Filtrar ejercicios">
          {SCOPES.map(s => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={scope === s.id}
              className={`exercise-picker__scope${scope === s.id ? ' exercise-picker__scope--active' : ''}`}
              onClick={() => setScope(s.id)}
            >
              {s.label}
            </button>
          ))}
        </div>

        <select
          className="exercise-picker__group"
          value={filter}
          onChange={e => setFilter(e.target.value as FilterValue)}
          aria-label="Grupo muscular"
        >
          <option value={FILTER_ALL}>Todos los grupos</option>
          {MUSCLE_GROUPS.map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      {/* Exercise list */}
      {isLoading ? (
        <div className="exercise-picker__empty" role="status">Cargando ejercicios…</div>
      ) : error ? (
        <div className="exercise-picker__empty" role="alert">
          No pudimos cargar los ejercicios.
          <button type="button" className="exercise-picker__more" onClick={() => refetch()}>
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <div className="exercise-picker__list" role="list">
            {filtered.slice(0, visible).map(ex => (
              <ExercisePickerItem
                key={ex.id}
                exercise={ex}
                onAdd={onAdd}
                onEdit={onEditExercise}
              />
            ))}
            {filtered.length === 0 && (
              <div className="exercise-picker__empty">
                {search.trim()
                  ? `Sin resultados para "${search}"`
                  : scope === 'video'
                    ? 'Todavía no tenés ejercicios con video en este grupo. Tocá el lápiz en cualquiera para pegarle un link.'
                    : scope === 'mios'
                      ? 'Todavía no tenés ejercicios propios en este grupo.'
                      : 'No hay ejercicios en este grupo'}
              </div>
            )}
          </div>
          {filtered.length > visible && (
            <button
              type="button"
              className="exercise-picker__more"
              onClick={() => setShown({ key: listKey, count: visible + LIST_STEP })}
            >
              Mostrar más ({filtered.length - visible})
            </button>
          )}
        </>
      )}
    </aside>
  )
}

/* ── Exercise Picker Item ── */
function ExercisePickerItem({
  exercise,
  onAdd,
  onEdit,
}: {
  exercise: Tables<'exercises'>
  onAdd: (e: Tables<'exercises'>) => void
  onEdit?: (e: Tables<'exercises'>) => void
}) {
  const hasVideo = Boolean(exercise.video_url?.trim())

  return (
    <div
      className="ep-item"
      role="listitem"
      draggable
      onDragStart={e => {
        e.dataTransfer.setData('application/json', JSON.stringify(exercise))
        e.dataTransfer.effectAllowed = 'copy'
      }}
    >
      {/* Drag handle */}
      <span className="ep-item__handle" aria-hidden="true">⠿</span>

      {/* Info */}
      <div className="ep-item__info">
        <span className="ep-item__name" title={exercise.nombre}>{exercise.nombre}</span>
        <span className="ep-item__meta">
          <span>
            {exercise.grupo_muscular}
            {exercise.grupos_secundarios?.length
              ? `, ${exercise.grupos_secundarios.slice(0, 1).join(', ')}`
              : ''}
          </span>
          {hasVideo && (
            <span className="ep-item__video-badge" title="Tiene video">
              <Video size={12} strokeWidth={2} aria-hidden="true" />
              Video
            </span>
          )}
          {!hasVideo && onEdit && (
            <button
              type="button"
              className="ep-item__video-add"
              onClick={() => onEdit(exercise)}
              aria-label={`Agregar video a ${exercise.nombre}`}
            >
              + Video
            </button>
          )}
        </span>
      </div>

      {/* Actions */}
      <div className="ep-item__actions">
        {onEdit && (
          <button
            type="button"
            className="ep-item__edit-btn"
            onClick={() => onEdit(exercise)}
            aria-label={`Editar ${exercise.nombre}`}
            title={hasVideo ? 'Editar ejercicio y video' : 'Editar ejercicio o agregar video'}
          >
            <Pencil size={13} strokeWidth={1.75} />
          </button>
        )}
        <button
          type="button"
          className="ep-item__add-btn"
          onClick={() => onAdd(exercise)}
          aria-label={`Agregar ${exercise.nombre}`}
          title={`Agregar ${exercise.nombre}`}
        >
          <Plus size={14} strokeWidth={2.25} />
        </button>
      </div>
    </div>
  )
}
