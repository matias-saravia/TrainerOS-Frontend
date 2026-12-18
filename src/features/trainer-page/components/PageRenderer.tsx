import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import type { PageDoc } from '../types'
import { textOn, whatsappUrl } from '../utils/safeUrl'
import { trainerLoginPath } from '../../../utils/trainerLink'
import { BlockView, type RenderContext } from './blocks'
import { WhatsappIcon } from './BrandIcons'
import './PageRenderer.css'

interface Props {
  doc: PageDoc
  slug: string
  trainerName: string
  /** Inside the editor: links do not leave the page and nothing is fixed to the window. */
  preview?: boolean
}

/** A trainer's page. The same component draws the public page and the editor preview. */
export default function PageRenderer({ doc, slug, trainerName, preview = false }: Props) {
  const ctx: RenderContext = { doc, slug, trainerName, embedded: preview }
  const blocks = doc.blocks.filter(b => !b.hidden)
  const wa = whatsappUrl(doc.whatsapp, 'Hola! Vi tu página y quiero más información.')
  const style = { '--tp-accent': doc.accent, '--tp-on-accent': textOn(doc.accent) } as CSSProperties

  return (
    <div
      className={`tp${preview ? ' tp--preview' : ''}`}
      data-theme={doc.theme}
      style={style}
      // In the preview every link stays put: the trainer is editing, not visiting
      onClickCapture={preview ? e => { if ((e.target as HTMLElement).closest('a')) e.preventDefault() } : undefined}
    >
      <header className="tp-bar">
        <span className="tp-bar__name">{trainerName}</span>
        <Link className="tp-bar__login" to={trainerLoginPath(slug)}>Entrar</Link>
      </header>

      <main className="tp-main">
        {blocks.length === 0 && (
          <section className="tp-section tp-empty">
            <p>Agregá bloques para armar tu página.</p>
          </section>
        )}
        {blocks.map((block, i) => (
          <BlockView key={block.id} block={block} ctx={ctx} first={i === 0} />
        ))}
      </main>

      <footer className="tp-foot">
        {/* The content is the trainer's: the rights are theirs, not TrainerOS's */}
        {/* The landing prerenders an example page: the year may differ from the build's */}
        <span suppressHydrationWarning>© {new Date().getFullYear()} {trainerName}. Todos los derechos reservados.</span>
        <a href="/" className="tp-foot__made">Página hecha con TrainerOS</a>
      </footer>

      {wa && (
        <a className="tp-float" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp">
          <WhatsappIcon size={26} />
        </a>
      )}
    </div>
  )
}
