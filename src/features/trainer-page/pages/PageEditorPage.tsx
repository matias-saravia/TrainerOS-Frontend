import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, Copy, ExternalLink, Monitor, Plus, Smartphone, X } from 'lucide-react'
import { useAuth } from '../../auth'
import { trainerPageKeys } from '../../../lib/queryKeys'
import { getTrainerLink } from '../../../utils/trainerLink'
import LoadingSkeleton from '../../../components/LoadingSkeleton'
import ErrorState from '../../../components/ErrorState'
import ConfirmModal from '../../../components/ConfirmModal'
import { getMyPage, publishPage, removeUnusedImages, saveDraft, unpublishPage, type MyPage } from '../api/trainerPage.api'
import { BLOCK_INFO, newBlock, starterPage } from '../blockCatalog'
import { BLOCK_TYPES, LIMITS, THEMES, type Block, type BlockType, type PageDoc, type ThemeId } from '../types'
import { instagramUser, normalizeHex, whatsappDigits } from '../utils/safeUrl'
import PageRenderer from '../components/PageRenderer'
import BlockList from '../editor/BlockList'
import { TextInput } from '../editor/fields'
import '../editor/PageEditor.css'

const THEME_INFO: Record<ThemeId, { label: string; swatch: [string, string] }> = {
  claro: { label: 'Claro', swatch: ['#f3f5f8', '#14202e'] },
  oscuro: { label: 'Oscuro', swatch: ['#15181d', '#f1f3f6'] },
  energia: { label: 'Energía', swatch: ['accent', '#101820'] },
  minimal: { label: 'Minimal', swatch: ['#ffffff', '#1a1d21'] },
}

const ACCENTS = ['#e6f23c', '#ff5a1f', '#ff2e63', '#7c4dff', '#1e88e5', '#00b894', '#14202e', '#c8a24a']

type SaveState = 'saved' | 'pending' | 'saving' | 'error'

const sameDoc = (a: PageDoc | null, b: PageDoc | null) => JSON.stringify(a) === JSON.stringify(b)

/** Width the "Computadora" preview is drawn at, then scaled down to fit. */
const DESKTOP_WIDTH = 1280

function PreviewFrame({ device, children }: { device: 'phone' | 'desktop'; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(1)

  useEffect(() => {
    const el = frame.current
    if (!el || device !== 'desktop') return
    const observer = new ResizeObserver(() => setZoom(Math.min(1, el.clientWidth / DESKTOP_WIDTH)))
    observer.observe(el)
    return () => observer.disconnect()
  }, [device])

  return (
    <div ref={frame} className={`pe-frame pe-frame--${device}`}>
      <div className="pe-frame__page" style={device === 'desktop' ? { width: DESKTOP_WIDTH, zoom } : undefined}>
        {children}
      </div>
    </div>
  )
}

export default function PageEditorPage() {
  const { user } = useAuth()
  const trainerId = user?.id ?? ''
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: trainerPageKeys.mine(trainerId),
    queryFn: () => getMyPage(trainerId),
    enabled: Boolean(trainerId),
    // The editor holds the page in its own state from here on
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })

  if (isLoading || !trainerId) return <div className="pe-page"><LoadingSkeleton /></div>
  if (error || !data) {
    return <div className="pe-page"><ErrorState message="No se pudo cargar tu página." onRetry={() => refetch()} /></div>
  }
  return <Editor trainerId={trainerId} initial={data} />
}

function Editor({ trainerId, initial }: { trainerId: string; initial: MyPage }) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const slug = profile?.slug ?? ''
  const trainerName = `${profile?.nombre ?? ''} ${profile?.apellido ?? ''}`.trim()
  const link = getTrainerLink(slug)

  const [doc, setDoc] = useState<PageDoc>(() => initial.draft ?? starterPage(trainerName, profile?.avatar_url ?? ''))
  const [published, setPublished] = useState<PageDoc | null>(initial.published)
  const [saveState, setSaveState] = useState<SaveState>(initial.draft ? 'saved' : 'pending')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone')
  const [tab, setTab] = useState<'edit' | 'preview'>('edit')
  const [publishing, setPublishing] = useState(false)
  const [publishError, setPublishError] = useState('')
  const [confirmUnpublish, setConfirmUnpublish] = useState(false)
  const [copied, setCopied] = useState(false)

  // ─── Autosave: 1.2 s after the last change ────────────────────────
  // Every write (autosave, publish, unpublish, the save on leaving) runs in one
  // queue, so an older version can never land after a newer one.
  const latest = useRef(doc)
  const saved = useRef<PageDoc | null>(initial.draft)
  const timer = useRef<number | undefined>(undefined)
  const queue = useRef<Promise<unknown>>(Promise.resolve())

  const enqueue = useCallback(<T,>(task: () => Promise<T>): Promise<T> => {
    const run = queue.current.then(task)
    queue.current = run.catch(() => {})
    return run
  }, [])

  // The cached page follows every write: coming back to the editor in this
  // session starts from what was saved, not from the first load.
  const cache = useCallback((patch: Partial<MyPage>) => {
    queryClient.setQueryData<MyPage>(trainerPageKeys.mine(trainerId), old => ({
      ...(old ?? { draft: null, published: null, publishedAt: null }),
      ...patch,
    }))
  }, [queryClient, trainerId])

  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    return enqueue(async () => {
      const snapshot = latest.current
      if (snapshot === saved.current) return
      setSaveState('saving')
      try {
        await saveDraft(trainerId, snapshot)
        saved.current = snapshot
        cache({ draft: snapshot })
        setSaveState(latest.current === snapshot ? 'saved' : 'pending')
      } catch {
        setSaveState('error')
      }
    })
  }, [trainerId, enqueue, cache])

  const change = (update: (d: PageDoc) => PageDoc) => {
    const next = update(latest.current)
    latest.current = next
    setDoc(next)
    setSaveState('pending')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => { void flush() }, 1200)
  }

  // A first visit saves the starter page right away, so it is not lost
  useEffect(() => {
    if (!initial.draft) void flush()
  }, [initial.draft, flush])

  // Leaving with changes not yet saved: save now, and ask the browser to warn
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (saveState === 'saved') return
      void flush()
      e.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [saveState, flush])

  // Moving to another admin page: send what is pending, after any save in flight
  useEffect(() => () => {
    void flush()
  }, [flush])

  const setBlocks = (update: (blocks: Block[]) => Block[]) => change(d => ({ ...d, blocks: update(d.blocks) }))

  const addBlock = (type: BlockType) => {
    const block = newBlock(type, trainerName)
    change(d => ({ ...d, blocks: [...d.blocks, block] }))
    setOpenId(block.id)
    setAdding(false)
    requestAnimationFrame(() => document.getElementById(`pe-block-${block.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }))
  }

  // ─── Publishing ───────────────────────────────────────────────────
  const publish = async () => {
    setPublishing(true)
    setPublishError('')
    window.clearTimeout(timer.current)
    try {
      const snapshot = await enqueue(async () => {
        const current = latest.current
        await publishPage(trainerId, current)
        saved.current = current
        return current
      })
      setPublished(snapshot)
      setSaveState(latest.current === snapshot ? 'saved' : 'pending')
      if (latest.current !== snapshot) timer.current = window.setTimeout(() => { void flush() }, 1200)
      cache({ draft: snapshot, published: snapshot, publishedAt: new Date().toISOString() })
      void queryClient.invalidateQueries({ queryKey: trainerPageKeys.public(slug) })
      // The photos the draft uses now are kept too, even if newer than what was published
      void enqueue(() => removeUnusedImages(trainerId, [snapshot, latest.current]))
    } catch {
      setPublishError('No se pudo publicar. Revisá tu conexión y probá de nuevo.')
    } finally {
      setPublishing(false)
    }
  }

  const unpublish = async () => {
    setPublishing(true)
    try {
      await enqueue(() => unpublishPage(trainerId))
      setPublished(null)
      cache({ published: null, publishedAt: null })
      void queryClient.invalidateQueries({ queryKey: trainerPageKeys.public(slug) })
    } catch {
      setPublishError('No se pudo despublicar. Probá de nuevo.')
    } finally {
      setPublishing(false)
      setConfirmUnpublish(false)
    }
  }

  const copyLink = () => {
    void navigator.clipboard?.writeText(link).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const hasChanges = published !== null && !sameDoc(doc, published)
  const status = saveState === 'error'
    ? 'No se pudo guardar'
    : saveState === 'saved' ? 'Borrador guardado' : 'Guardando…'

  return (
    <div className="pe-page">
      <header className="page-header pe-header">
        <div>
          <h1 className="page-header__title">Mi página</h1>
          <p className="page-header__sub">
            Armá la página que ven tus futuros alumnos. Tus alumnos actuales entran con el botón “Entrar”.
          </p>
        </div>
        <div className="pe-publish">
          <span className={`pe-status${saveState === 'error' ? ' pe-status--error' : ''}`} role="status">{status}</span>
          <span className={`chip${published !== null && !hasChanges ? ' pe-chip--live' : ''}`}>
            {published === null ? 'Sin publicar' : hasChanges ? 'Cambios sin publicar' : 'Publicada'}
          </span>
          {saveState === 'error' && (
            <button type="button" className="pe-link-btn" onClick={() => void flush()}>Reintentar</button>
          )}
          {published !== null && (
            <button type="button" className="btn-secondary" disabled={publishing} onClick={() => setConfirmUnpublish(true)}>Despublicar</button>
          )}
          <button
            type="button"
            className="btn-marker"
            disabled={publishing || (published !== null && !hasChanges)}
            onClick={() => void publish()}
          >
            {publishing ? 'Publicando…' : published === null ? 'Publicar' : 'Publicar cambios'}
          </button>
        </div>
      </header>

      {publishError && <p className="alert pe-alert" role="alert">{publishError}</p>}

      <div className="pe-linkbar">
        <span className="pe-linkbar__label">Tu link</span>
        <code className="pe-linkbar__url">{link.replace(/^https?:\/\//, '')}</code>
        <button type="button" className={`icon-action-btn${copied ? ' icon-action-btn--copied' : ''}`} onClick={copyLink} aria-label="Copiar link" title="Copiar link">
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
        {published !== null && (
          <a className="pe-link-btn" href={link} target="_blank" rel="noopener">
            Ver mi página <ExternalLink size={14} />
          </a>
        )}
        {published === null && <span className="pe-linkbar__note">Hasta que publiques, este link lleva al ingreso de alumnos.</span>}
      </div>

      <div className="pe-tabs tab-row" role="tablist" aria-label="Editor">
        <button role="tab" aria-selected={tab === 'edit'} className={`tab-btn${tab === 'edit' ? ' tab-btn--active' : ''}`} onClick={() => setTab('edit')}>Editar</button>
        <button role="tab" aria-selected={tab === 'preview'} className={`tab-btn${tab === 'preview' ? ' tab-btn--active' : ''}`} onClick={() => setTab('preview')}>Vista previa</button>
      </div>

      <div className="pe-layout" data-tab={tab}>
        <div className="pe-panel">
          <section className="sheet pe-card">
            <h2 className="pe-card__title">Estilo</h2>
            <div className="pe-themes" role="radiogroup" aria-label="Tema">
              {THEMES.map(t => {
                const [bg, ink] = THEME_INFO[t].swatch
                return (
                  <button
                    key={t}
                    type="button"
                    role="radio"
                    aria-checked={doc.theme === t}
                    className={`pe-theme${doc.theme === t ? ' pe-theme--on' : ''}`}
                    onClick={() => change(d => ({ ...d, theme: t }))}
                  >
                    <span className="pe-theme__swatch" style={{ background: bg === 'accent' ? doc.accent : bg }}>
                      <span style={{ background: ink }} />
                      <span style={{ background: doc.accent }} />
                    </span>
                    {THEME_INFO[t].label}
                  </button>
                )
              })}
            </div>
            <div className="pe-field">
              <span className="pe-label">Color</span>
              <div className="pe-accents">
                {ACCENTS.map(c => (
                  <button
                    key={c}
                    type="button"
                    className={`pe-accent${doc.accent === c ? ' pe-accent--on' : ''}`}
                    style={{ background: c }}
                    aria-label={`Color ${c}`}
                    aria-pressed={doc.accent === c}
                    onClick={() => change(d => ({ ...d, accent: c }))}
                  />
                ))}
                <label className="pe-accent pe-accent--custom" title="Otro color">
                  <input
                    type="color"
                    value={doc.accent}
                    aria-label="Elegir otro color"
                    onChange={e => change(d => ({ ...d, accent: normalizeHex(e.target.value, d.accent) }))}
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="sheet pe-card">
            <h2 className="pe-card__title">Tus datos de contacto</h2>
            <p className="pe-hint">Los usan los botones de WhatsApp, el bloque de contacto y el botón flotante.</p>
            <TextInput
              label="WhatsApp"
              type="tel"
              value={doc.whatsapp}
              max={30}
              placeholder="+54 9 11 2233 4455"
              hint={doc.whatsapp && !whatsappDigits(doc.whatsapp)
                ? <span className="pe-warn">Poné el número completo, con código de país y de área.</span>
                : 'Con código de país y de área, sin el 15.'}
              onChange={whatsapp => change(d => ({ ...d, whatsapp }))}
            />
            <TextInput
              label="Instagram"
              value={doc.instagram}
              max={LIMITS.url}
              placeholder="@tuusuario"
              hint={doc.instagram && !instagramUser(doc.instagram) ? <span className="pe-warn">Ese usuario no es válido.</span> : undefined}
              onChange={instagram => change(d => ({ ...d, instagram }))}
            />
          </section>

          <section className="pe-blocks-wrap">
            <h2 className="pe-card__title pe-card__title--bare">Bloques</h2>
            {doc.blocks.length === 0 && <p className="pe-hint">Tu página está vacía. Agregá el primer bloque.</p>}
            <BlockList
              blocks={doc.blocks}
              openId={openId}
              hasWhatsapp={Boolean(whatsappDigits(doc.whatsapp))}
              onOpen={setOpenId}
              onChange={setBlocks}
            />

            {doc.blocks.length < LIMITS.blocks && (adding ? (
              <div className="sheet pe-add">
                <div className="pe-add__head">
                  <h3 className="pe-add__title">Agregar un bloque</h3>
                  <button type="button" className="icon-action-btn" aria-label="Cerrar" onClick={() => setAdding(false)}><X size={18} /></button>
                </div>
                <ul className="pe-add__grid">
                  {BLOCK_TYPES.map(type => {
                    const { label, hint, icon: Icon } = BLOCK_INFO[type]
                    return (
                      <li key={type}>
                        <button type="button" className="pe-add__option" onClick={() => addBlock(type)}>
                          <Icon size={20} strokeWidth={1.75} />
                          <span><strong>{label}</strong><small>{hint}</small></span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ) : (
              <button type="button" className="btn-primary pe-add-btn" onClick={() => setAdding(true)}>
                <Plus size={16} strokeWidth={1.75} /> Agregar bloque
              </button>
            ))}
          </section>
        </div>

        <div className="pe-preview">
          <div className="pe-preview__bar">
            <span className="pe-preview__label">Vista previa</span>
            <div className="pe-devices" role="group" aria-label="Tamaño de la vista previa">
              <button type="button" aria-pressed={device === 'phone'} className={device === 'phone' ? 'pe-devices__on' : ''} onClick={() => setDevice('phone')}>
                <Smartphone size={16} /> Celular
              </button>
              <button type="button" aria-pressed={device === 'desktop'} className={device === 'desktop' ? 'pe-devices__on' : ''} onClick={() => setDevice('desktop')}>
                <Monitor size={16} /> Computadora
              </button>
            </div>
          </div>
          <PreviewFrame device={device}>
            <PageRenderer doc={doc} slug={slug} trainerName={trainerName} preview />
          </PreviewFrame>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmUnpublish}
        title="Despublicar tu página"
        description="Tu link va a llevar directo al ingreso de alumnos, como antes. El borrador queda guardado y podés volver a publicarlo cuando quieras."
        confirmText="Despublicar"
        variant="warning"
        isLoading={publishing}
        onConfirm={() => void unpublish()}
        onClose={() => setConfirmUnpublish(false)}
      />
    </div>
  )
}
