import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plus } from 'lucide-react'
import { MUSCLE_GROUPS, type MuscleGroup } from '../api/exercises.api'
import { useExercises } from '../hooks/useExercises'
import type { Tables } from '../../../lib/supabase'
import ExerciseCard from '../components/ExerciseCard'
import ExerciseEditModal from '../components/ExerciseEditModal'
import LoadingSkeleton from '../../../components/LoadingSkeleton'
import ErrorState from '../../../components/ErrorState'
import { LIST_STEP, matchesSearch } from '../search'
import './ExerciseBankPage.css'

// 'Míos': only the trainer's own (or customized) exercises; 'Con video': exercises with a video link
type Filter = MuscleGroup | 'Todos' | 'Míos' | 'Con video'
const FILTERS: Filter[] = ['Todos', 'Míos', 'Con video', ...MUSCLE_GROUPS]

export default function ExerciseBankPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<Filter>('Todos')

  const muscleQuery =
    activeFilter === 'Todos' || activeFilter === 'Míos' || activeFilter === 'Con video'
      ? undefined
      : activeFilter
  const { data: exercises = [], isLoading, error, refetch } = useExercises(muscleQuery)

  const filtered = useMemo(
    () =>
      exercises.filter(ex => {
        if (activeFilter === 'Míos' && !ex.trainer_id) return false
        if (activeFilter === 'Con video' && !ex.video_url?.trim()) return false
        return matchesSearch(ex, search)
      }),
    [exercises, search, activeFilter],
  )

  // The library has over a thousand exercises: show them a page at a time.
  // The count starts over whenever the search or the filter changes.
  const listKey = `${activeFilter}|${search}`
  const [shown, setShown] = useState({ key: listKey, count: LIST_STEP })
  const visible = shown.key === listKey ? shown.count : LIST_STEP

  // "Agregar video": the quick editor, with the link field focused
  const [videoFor, setVideoFor] = useState<Tables<'exercises'> | null>(null)

  const handleEdit = (ex: Tables<'exercises'>) => {
    navigate(`/admin/entrenamientos/ejercicios/${ex.id}/editar`)
  }

  if (error) {
    return (
      <div className="exercise-bank">
        <ErrorState message={error.message} onRetry={() => refetch()} />
      </div>
    )
  }

  return (
    <div className="exercise-bank">
      <header className="page-header">
        <h1 className="page-header__title">Ejercicios</h1>
        <button
          id="btn-nuevo-ejercicio"
          className="btn-primary"
          onClick={() => navigate('/admin/entrenamientos/ejercicios/nuevo')}
        >
          <Plus size={16} strokeWidth={1.75} />
          Nuevo ejercicio
        </button>
      </header>

      <section className="sheet exercise-bank__sheet">
        <div className="exercise-bank__toolbar">
          <div className="exercise-bank__search-wrap">
            <Search size={16} strokeWidth={1.5} className="exercise-bank__search-icon" />
            <input
              id="exercise-search"
              className="exercise-bank__search"
              type="search"
              placeholder="Buscar ejercicio"
              aria-label="Buscar ejercicio"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="tab-row" role="tablist" aria-label="Filtrar por grupo muscular">
            {FILTERS.map(g => (
              <button
                key={g}
                role="tab"
                aria-selected={activeFilter === g}
                className={`tab-btn${activeFilter === g ? ' tab-btn--active' : ''}`}
                onClick={() => setActiveFilter(g)}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <LoadingSkeleton count={6} variant="list" />
        ) : filtered.length === 0 ? (
          <div className="exercise-bank__empty">
            <p>
              {activeFilter === 'Míos' && search.trim() === ''
                ? 'Todavía no creaste ni personalizaste ejercicios propios. Podés editar cualquiera en "Todos".'
                : activeFilter === 'Con video' && search.trim() === ''
                  ? 'Todavía no cargaste videos. Editá cualquier ejercicio para pegarle un link de YouTube.'
                  : 'No encontramos ejercicios con esa búsqueda.'}
            </p>
            <button
              className="btn-primary"
              onClick={() => navigate('/admin/entrenamientos/ejercicios/nuevo')}
            >
              <Plus size={16} strokeWidth={1.75} />
              Nuevo ejercicio
            </button>
          </div>
        ) : (
          <>
          <p className="exercise-bank__count" aria-live="polite">
            {filtered.length === 1 ? '1 ejercicio' : `${filtered.length} ejercicios`}
          </p>
          <table className="hoja exercise-table">
            <thead>
              <tr>
                <th className="exercise-table__col-name">Ejercicio</th>
                <th className="exercise-table__col-muscle">Grupo muscular</th>
                <th className="exercise-row__level">Dificultad</th>
                <th className="exercise-row__howto">Instrucción</th>
                <th className="hoja__end exercise-table__col-actions" aria-label="Acciones" />
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, visible).map(ex => (
                <ExerciseCard key={ex.id} exercise={ex} onEdit={handleEdit} onAddVideo={setVideoFor} />
              ))}
            </tbody>
          </table>
          {filtered.length > visible && (
            <div className="exercise-bank__more">
              <button
                className="btn-secondary"
                onClick={() => setShown({ key: listKey, count: visible + LIST_STEP })}
              >
                Mostrar más ({filtered.length - visible} restantes)
              </button>
            </div>
          )}
          </>
        )}
      </section>
      {videoFor && (
        <ExerciseEditModal exercise={videoFor} onSaved={() => setVideoFor(null)} onClose={() => setVideoFor(null)} />
      )}
    </div>
  )
}
