import { ExternalLink } from 'lucide-react'
import type { Exercise } from '../api/exercises.api'
import { parseVideoUrl } from '../../../utils/video'
import './ClientPreview.css'

interface ClientPreviewProps {
  exercise: Partial<Exercise> & { nombre?: string }
}

/** Preview embeds should not autoplay sound while the trainer is editing. */
function previewEmbedUrl(embedUrl: string): string {
  return embedUrl.replace(/([?&])autoplay=1\b/i, '$1autoplay=0')
}

export default function ClientPreview({ exercise }: ClientPreviewProps) {
  const video = parseVideoUrl(exercise.videoUrl)
  const hasVideo = video.type !== 'none' && Boolean(video.rawUrl)
  const embedSrc = video.embedUrl ? previewEmbedUrl(video.embedUrl) : null

  return (
    <aside className="client-preview">
      <span className="client-preview__label">Lo que ve el alumno</span>

      <div className="client-preview__card">
        {/* Header */}
        <div className="client-preview__card-header">
          <div>
            <h3 className="client-preview__exercise-name">
              {exercise.nombre || 'Nombre del Ejercicio'}
            </h3>
            <div className="client-preview__meta">
              {exercise.duracionEstimada && (
                <span className="client-preview__meta-item">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
                  </svg>
                  {exercise.duracionEstimada}s
                </span>
              )}
              {exercise.series && (
                <span className="client-preview__meta-item">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                  </svg>
                  {exercise.series} Series
                </span>
              )}
            </div>
          </div>
          {exercise.grupoMuscular && (
            <span className="chip chip--navy">{exercise.grupoMuscular}</span>
          )}
        </div>

        {/* Video, only when the exercise has one */}
        {hasVideo && (
          <div className="client-preview__media">
            {embedSrc && (video.type === 'youtube' || video.type === 'vimeo') ? (
              <iframe
                src={embedSrc}
                title="Vista previa del video"
                frameBorder="0"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : video.type === 'direct' && video.rawUrl ? (
              <video
                src={video.rawUrl}
                controls
                playsInline
                preload="metadata"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div className="client-preview__media-placeholder">
                <a
                  href={video.rawUrl ?? '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="client-preview__external"
                >
                  <ExternalLink size={16} strokeWidth={1.75} />
                  <span>Abrir video externo</span>
                </a>
              </div>
            )}
          </div>
        )}

        {/* Instructions */}
        {(exercise.instrucciones?.length ?? 0) > 0 && (
          <div className="client-preview__instructions">
            <span className="client-preview__instructions-label">Técnica</span>
            <ol className="client-preview__instructions-list">
              {exercise.instrucciones?.map((inst, i) => (
                <li key={i}>{inst}</li>
              ))}
            </ol>
          </div>
        )}

        {(exercise.instrucciones?.length ?? 0) === 0 && (
          <div className="client-preview__instructions">
            <span className="client-preview__instructions-label">Técnica</span>
            <p className="client-preview__instructions-empty">
              Acá aparece la técnica a medida que la escribís.
            </p>
          </div>
        )}
      </div>
    </aside>
  )
}
