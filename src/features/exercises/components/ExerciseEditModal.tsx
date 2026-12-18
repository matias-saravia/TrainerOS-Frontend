import { useEffect, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, ExternalLink, Info, Link2, Search, X } from 'lucide-react'
import type { Tables } from '../../../lib/supabase'
import { MUSCLE_GROUPS, type Difficulty, type MuscleGroup } from '../api/exercises.api'
import { useSaveTrainerExercise } from '../hooks/useExercises'
import { buildYoutubeSearchUrl, parseVideoUrl } from '../../../utils/video'
import './ExerciseEditModal.css'

interface ExerciseEditModalProps {
  exercise: Tables<'exercises'>
  onSaved: (previousId: string, updated: Tables<'exercises'>) => void
  onClose: () => void
}

const DIFFICULTIES: Difficulty[] = ['Principiante', 'Intermedio', 'Avanzado']

function previewEmbedUrl(embedUrl: string): string {
  return embedUrl.replace(/([?&])autoplay=1\b/i, '$1autoplay=0')
}

export default function ExerciseEditModal({ exercise, onSaved, onClose }: ExerciseEditModalProps) {
  const saveExercise = useSaveTrainerExercise()
  const dialogRef = useRef<HTMLDivElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)

  const [nombre, setNombre] = useState(exercise.nombre)
  const [grupoMuscular, setGrupoMuscular] = useState<MuscleGroup>(exercise.grupo_muscular)
  const [dificultad, setDificultad] = useState<Difficulty>(exercise.dificultad)
  const [instrucciones, setInstrucciones] = useState(exercise.instrucciones.join('\n'))
  const [videoUrl, setVideoUrl] = useState(exercise.video_url ?? '')
  const [error, setError] = useState<string | null>(null)

  const isGlobal = !exercise.trainer_id
  const video = parseVideoUrl(videoUrl)
  const hasVideo = video.type !== 'none' && Boolean(video.rawUrl)
  const embedSrc = video.embedUrl ? previewEmbedUrl(video.embedUrl) : null

  useEffect(() => {
    videoInputRef.current?.focus()
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saveExercise.isPending) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onClose, saveExercise.isPending])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget && !saveExercise.isPending) {
      onClose()
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    const cleanName = nombre.trim()
    if (cleanName.length < 3) {
      setError('El nombre del ejercicio debe tener al menos 3 caracteres.')
      return
    }

    const lines = instrucciones
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)

    if (lines.length === 0) {
      setError('Agregá al menos una línea de técnica para el alumno.')
      return
    }

    try {
      const saved = await saveExercise.mutateAsync({
        id: exercise.id,
        nombre: cleanName,
        grupo_muscular: grupoMuscular,
        dificultad,
        instrucciones: lines,
        video_url: videoUrl.trim() || null,
      })
      onSaved(exercise.id, saved)
    } catch (err: unknown) {
      console.error('Error saving trainer exercise:', err)
      const msg = err instanceof Error ? err.message : String(err)
      setError(msg || 'No pudimos guardar el ejercicio. Intentá de nuevo.')
    }
  }

  return (
    <div
      className="eem-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="eem-title"
      onMouseDown={handleBackdropClick}
    >
      <div className="eem-panel" ref={dialogRef}>
        <div className="eem-header">
          <h2 id="eem-title" className="eem-title">Editar ejercicio</h2>
          <button
            type="button"
            className="eem-close"
            onClick={onClose}
            disabled={saveExercise.isPending}
            aria-label="Cerrar"
          >
            <X size={18} strokeWidth={1.75} />
          </button>
        </div>

        <form className="eem-form" onSubmit={handleSubmit} noValidate>
          <div className="eem-body">
            {isGlobal && (
              <div className="eem-notice" role="note">
                <Info size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>
                  Ejercicio precargado: el video y los cambios se guardan solo para vos y tus alumnos.
                </span>
              </div>
            )}

            {error && (
              <div className="eem-error" role="alert">
                <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {/* Video URL first so coaches can paste a YouTube link right away */}
            <div className="eem-field">
              <div className="eem-label-row">
                <label htmlFor="eem-video" className="eem-label">
                  Link del video (YouTube o Vimeo)
                </label>
                <a
                  href={buildYoutubeSearchUrl(nombre)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="eem-yt-search"
                >
                  <Search size={13} strokeWidth={2} aria-hidden="true" />
                  Buscar en YouTube
                  <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
                </a>
              </div>
              <div className="eem-url-wrap">
                <Link2 size={15} strokeWidth={1.75} className="eem-url-icon" aria-hidden="true" />
                <input
                  ref={videoInputRef}
                  id="eem-video"
                  type="url"
                  className="eem-input eem-input--url"
                  placeholder="https://youtube.com/watch?v=… o Shorts"
                  value={videoUrl}
                  onChange={e => setVideoUrl(e.target.value)}
                />
              </div>
              <p className="eem-hint">Pegá el link: se guarda para este ejercicio en todas tus rutinas.</p>

              {hasVideo && (
                <div className="eem-preview">
                  {embedSrc && (video.type === 'youtube' || video.type === 'vimeo') ? (
                    <iframe
                      className="eem-preview__media"
                      src={embedSrc}
                      title={`Vista previa: ${nombre}`}
                      allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : video.type === 'direct' && video.rawUrl ? (
                    <video
                      className="eem-preview__media"
                      src={video.rawUrl}
                      controls
                      playsInline
                      preload="metadata"
                    />
                  ) : (
                    <a
                      href={video.rawUrl ?? '#'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="eem-preview__external"
                    >
                      <ExternalLink size={14} strokeWidth={1.75} />
                      Abrir link externo para verificar
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="eem-field">
              <label htmlFor="eem-nombre" className="eem-label">Nombre del ejercicio *</label>
              <input
                id="eem-nombre"
                type="text"
                className="eem-input"
                value={nombre}
                onChange={e => setNombre(e.target.value)}
                required
              />
            </div>

            <div className="eem-row">
              <div className="eem-field">
                <label htmlFor="eem-grupo" className="eem-label">Grupo muscular</label>
                <select
                  id="eem-grupo"
                  className="eem-input"
                  value={grupoMuscular}
                  onChange={e => setGrupoMuscular(e.target.value as MuscleGroup)}
                >
                  {MUSCLE_GROUPS.map(g => (
                    <option key={g} value={g}>{g}</option>
                  ))}
                </select>
              </div>

              <div className="eem-field">
                <label htmlFor="eem-dificultad" className="eem-label">Dificultad</label>
                <select
                  id="eem-dificultad"
                  className="eem-input"
                  value={dificultad}
                  onChange={e => setDificultad(e.target.value as Difficulty)}
                >
                  {DIFFICULTIES.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="eem-field">
              <label htmlFor="eem-instrucciones" className="eem-label">
                Técnica <span className="eem-label__hint">(una por línea)</span>
              </label>
              <textarea
                id="eem-instrucciones"
                className="eem-input eem-textarea"
                rows={4}
                value={instrucciones}
                onChange={e => setInstrucciones(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="eem-footer">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={saveExercise.isPending}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary"
              disabled={saveExercise.isPending}
            >
              {saveExercise.isPending ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
