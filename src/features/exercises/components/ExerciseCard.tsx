import { Pencil, Plus, Video } from 'lucide-react'
import type { Tables } from '../../../lib/supabase'
import './ExerciseCard.css'

interface ExerciseCardProps {
  exercise: Tables<'exercises'>
  onEdit?: (ex: Tables<'exercises'>) => void
  /** Shown on exercises without a video: opens the quick editor on the link field */
  onAddVideo?: (ex: Tables<'exercises'>) => void
}

export default function ExerciseCard({ exercise, onEdit, onAddVideo }: ExerciseCardProps) {
  const hasVideo = Boolean(exercise.video_url?.trim())

  return (
    <tr className="exercise-row">
      <td className="hoja__name">
        <span className="exercise-row__name-wrap">
          <span>{exercise.nombre}</span>
          {hasVideo && (
            <span className="exercise-row__video" title="Tiene video" aria-label="Tiene video">
              <Video size={14} strokeWidth={1.75} aria-hidden="true" />
            </span>
          )}
        </span>
      </td>
      <td className="exercise-row__muscle">
        {/* Every group it works, the main one first */}
        <span className="exercise-row__groups">
          <span className="chip">{exercise.grupo_muscular}</span>
          {exercise.grupos_secundarios?.filter(g => g !== exercise.grupo_muscular).map(g => (
            <span key={g} className="chip">{g}</span>
          ))}
        </span>
      </td>
      <td className="exercise-row__level">{exercise.dificultad}</td>
      <td className="exercise-row__howto">{exercise.instrucciones[0]}</td>
      <td className="hoja__end">
        <div className="exercise-row__actions">
          {!hasVideo && onAddVideo && (
            <button
              type="button"
              className="exercise-row__add-video"
              onClick={() => onAddVideo(exercise)}
              aria-label={`Agregar video a ${exercise.nombre}`}
              title="Pegá un link de YouTube o Vimeo"
            >
              <Plus size={13} strokeWidth={2} aria-hidden="true" />
              Video
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              className="icon-action-btn"
              onClick={() => onEdit(exercise)}
              aria-label={`Editar ${exercise.nombre}`}
              title={`Editar ${exercise.nombre}`}
            >
              <Pencil size={16} strokeWidth={1.5} />
            </button>
          )}
        </div>
      </td>
    </tr>
  )
}
