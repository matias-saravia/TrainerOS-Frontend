import { Fragment, type ComponentType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Calendar, Check, Clock, Dumbbell, Flame, HeartPulse, Mail, MapPin, MessageCircle,
  Salad, Star, Target, Timer, Trophy, Users, Zap, ChevronDown,
} from 'lucide-react'
import type { LucideProps } from 'lucide-react'
import type {
  AboutProps, BlockOf, BlockType, ContactProps, FaqProps, GalleryProps, HeroProps, ImageProps,
  ItemIcon, ItemsProps, PageButton, PageDoc, PlansProps, TestimonialsProps, TextProps,
} from '../types'
import { instagramUrl, instagramUser, mailtoUrl, mapsSearchUrl, safeLink, whatsappUrl } from '../utils/safeUrl'
import { InstagramIcon, WhatsappIcon } from './BrandIcons'
import { trainerLoginPath } from '../../../utils/trainerLink'

/** What every block may need besides its own props. */
export interface RenderContext {
  doc: PageDoc
  slug: string
  trainerName: string
  /** Drawn inside another page (the editor, the TrainerOS landing): that page owns the h1 */
  embedded?: boolean
}

const WHATSAPP_MESSAGE = 'Hola! Vi tu página y quiero más información.'

// ─── Text and buttons ────────────────────────────────────────────────

/** Plain text as paragraphs: a blank line starts a new one, a single line break stays. */
export function Paragraphs({ text, className }: { text: string; className?: string }) {
  const paragraphs = text.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i} className={className}>
          {p.split('\n').map((line, j) => (
            <Fragment key={j}>{j > 0 && <br />}{line}</Fragment>
          ))}
        </p>
      ))}
    </>
  )
}

export function PageCta({ button, ctx, variant = 'solid' }: { button: PageButton; ctx: RenderContext; variant?: 'solid' | 'ghost' }) {
  const label = button.label.trim()
  if (!label || button.action === 'none') return null
  const className = `tp-btn tp-btn--${variant}`

  if (button.action === 'login') {
    return <Link className={className} to={trainerLoginPath(ctx.slug)}>{label}</Link>
  }
  // Cleaned here too: the editor preview draws what is being typed, before parsePage ever sees it
  const href = button.action === 'whatsapp' ? whatsappUrl(ctx.doc.whatsapp, WHATSAPP_MESSAGE) : safeLink(button.url)
  if (!href) return null
  return (
    <a className={className} href={href} target="_blank" rel="noopener noreferrer">
      {button.action === 'whatsapp' && <WhatsappIcon size={18} />}
      {label}
    </a>
  )
}

function Title({ children }: { children: ReactNode }) {
  return children ? <h2 className="tp-title">{children}</h2> : null
}

function Img({ src, alt, className, eager }: { src: string; alt: string; className?: string; eager?: boolean }) {
  return <img className={className} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" />
}

// ─── Blocks ──────────────────────────────────────────────────────────

function Hero({ props, ctx, first }: { props: HeroProps; ctx: RenderContext; first: boolean }) {
  const title = props.title.trim() || ctx.trainerName
  return (
    <section className={`tp-hero${props.image ? ' tp-hero--photo' : ''}`}>
      {props.image && (
        <div className="tp-hero__media">
          <Img src={props.image} alt="" className="tp-hero__img" eager={first} />
        </div>
      )}
      <div className="tp-hero__body">
        {first && !ctx.embedded
          ? <h1 className="tp-hero__title">{title}</h1>
          : <h2 className="tp-hero__title">{title}</h2>}
        {props.subtitle && <Paragraphs text={props.subtitle} className="tp-hero__sub" />}
        <PageCta button={props.button} ctx={ctx} />
      </div>
    </section>
  )
}

function About({ props, ctx }: { props: AboutProps; ctx: RenderContext }) {
  return (
    <section className={`tp-section tp-about tp-about--${props.imageSide}${props.image ? '' : ' tp-about--text'}`}>
      {props.image && <Img src={props.image} alt={ctx.trainerName} className="tp-about__img" />}
      <div className="tp-about__body">
        <Title>{props.title}</Title>
        <div className="tp-prose"><Paragraphs text={props.text} /></div>
      </div>
    </section>
  )
}

function TextBlock({ props }: { props: TextProps }) {
  return (
    <section className={`tp-section tp-text tp-text--${props.align}`}>
      <Title>{props.title}</Title>
      <div className="tp-prose"><Paragraphs text={props.text} /></div>
    </section>
  )
}

function ImageBlock({ props }: { props: ImageProps }) {
  if (!props.image) return null
  return (
    <figure className={`tp-section tp-image${props.wide ? ' tp-image--wide' : ''}`}>
      <Img src={props.image} alt={props.caption} className="tp-image__img" />
      {props.caption && <figcaption className="tp-image__caption">{props.caption}</figcaption>}
    </figure>
  )
}

const ICONS: Record<ItemIcon, ComponentType<LucideProps>> = {
  check: Check, dumbbell: Dumbbell, 'heart-pulse': HeartPulse, flame: Flame, target: Target,
  trophy: Trophy, timer: Timer, calendar: Calendar, users: Users, salad: Salad, zap: Zap,
  star: Star, 'map-pin': MapPin, 'message-circle': MessageCircle,
}

export function ItemIconView({ icon, size = 22 }: { icon: ItemIcon; size?: number }) {
  const Icon = ICONS[icon]
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
}

function Items({ props }: { props: ItemsProps }) {
  if (!props.items.length) return null
  return (
    <section className="tp-section tp-items">
      <Title>{props.title}</Title>
      <ul className="tp-items__list">
        {props.items.map((item, i) => (
          <li key={i} className="tp-items__item">
            <span className="tp-items__icon"><ItemIconView icon={item.icon} /></span>
            <div>
              {item.title && <h3 className="tp-items__title">{item.title}</h3>}
              {item.text && <Paragraphs text={item.text} className="tp-items__text" />}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Plans({ props, ctx }: { props: PlansProps; ctx: RenderContext }) {
  if (!props.plans.length) return null
  return (
    <section className="tp-section tp-plans">
      <Title>{props.title}</Title>
      <div className="tp-plans__list" data-count={props.plans.length}>
        {props.plans.map((plan, i) => (
          <article key={i} className={`tp-plan${plan.featured ? ' tp-plan--featured' : ''}`}>
            <h3 className="tp-plan__name">{plan.name}</h3>
            {plan.price && (
              <p className="tp-plan__price">
                {plan.price}
                {plan.period && <span className="tp-plan__period"> {plan.period}</span>}
              </p>
            )}
            {plan.features.some(f => f.trim()) && (
              <ul className="tp-plan__features">
                {plan.features.filter(f => f.trim()).map((f, j) => (
                  <li key={j}><Check size={16} strokeWidth={2} aria-hidden="true" />{f}</li>
                ))}
              </ul>
            )}
            <PageCta button={plan.button} ctx={ctx} variant={plan.featured ? 'solid' : 'ghost'} />
          </article>
        ))}
      </div>
    </section>
  )
}

function Gallery({ props }: { props: GalleryProps }) {
  if (!props.images.length) return null
  return (
    <section className="tp-section tp-gallery">
      <Title>{props.title}</Title>
      <div className="tp-gallery__grid">
        {props.images.map((src, i) => <Img key={i} src={src} alt="" className="tp-gallery__img" />)}
      </div>
    </section>
  )
}

function Testimonials({ props }: { props: TestimonialsProps }) {
  const items = props.items.filter(t => t.text.trim())
  if (!items.length) return null
  return (
    <section className="tp-section tp-quotes">
      <Title>{props.title}</Title>
      <div className="tp-quotes__list">
        {items.map((t, i) => (
          <figure key={i} className="tp-quote">
            <blockquote className="tp-quote__text"><Paragraphs text={t.text} /></blockquote>
            <figcaption className="tp-quote__who">
              {t.image && <Img src={t.image} alt="" className="tp-quote__img" />}
              {t.name}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

function Contact({ props, ctx }: { props: ContactProps; ctx: RenderContext }) {
  const wa = whatsappUrl(ctx.doc.whatsapp, WHATSAPP_MESSAGE)
  const ig = instagramUrl(ctx.doc.instagram)
  const mail = mailtoUrl(props.email)
  const map = safeLink(props.mapsUrl) || mapsSearchUrl(props.location)
  return (
    <section className="tp-section tp-contact" id="contacto">
      <Title>{props.title}</Title>
      {props.text && <div className="tp-prose"><Paragraphs text={props.text} /></div>}
      {wa && (
        <a className="tp-btn tp-btn--solid tp-contact__wa" href={wa} target="_blank" rel="noopener noreferrer">
          <WhatsappIcon size={20} /> Escribime por WhatsApp
        </a>
      )}
      <ul className="tp-contact__list">
        {ig && (
          <li><InstagramIcon size={18} /><a href={ig} target="_blank" rel="noopener noreferrer">@{instagramUser(ctx.doc.instagram)}</a></li>
        )}
        {mail && (
          <li><Mail size={18} strokeWidth={1.75} aria-hidden="true" /><a href={mail}>{props.email.trim()}</a></li>
        )}
        {props.location && (
          <li>
            <MapPin size={18} strokeWidth={1.75} aria-hidden="true" />
            {map ? <a href={map} target="_blank" rel="noopener noreferrer">{props.location}</a> : props.location}
          </li>
        )}
        {props.hours && (
          <li><Clock size={18} strokeWidth={1.75} aria-hidden="true" /><span><Paragraphs text={props.hours} /></span></li>
        )}
      </ul>
    </section>
  )
}

function FaqBlock({ props }: { props: FaqProps }) {
  const items = props.items.filter(f => f.q.trim())
  if (!items.length) return null
  return (
    <section className="tp-section tp-faq">
      <Title>{props.title}</Title>
      <div className="tp-faq__list">
        {items.map((f, i) => (
          <details key={i} className="tp-faq__item">
            <summary className="tp-faq__q">
              {f.q}
              <ChevronDown size={20} strokeWidth={1.75} className="tp-faq__chevron" aria-hidden="true" />
            </summary>
            <div className="tp-faq__a"><Paragraphs text={f.a} /></div>
          </details>
        ))}
      </div>
    </section>
  )
}

// ─── One entry point ─────────────────────────────────────────────────

export function BlockView({ block, ctx, first }: { block: BlockOf<BlockType>; ctx: RenderContext; first: boolean }) {
  switch (block.type) {
    case 'hero': return <Hero props={block.props} ctx={ctx} first={first} />
    case 'about': return <About props={block.props} ctx={ctx} />
    case 'text': return <TextBlock props={block.props} />
    case 'image': return <ImageBlock props={block.props} />
    case 'items': return <Items props={block.props} />
    case 'plans': return <Plans props={block.props} ctx={ctx} />
    case 'gallery': return <Gallery props={block.props} />
    case 'testimonials': return <Testimonials props={block.props} />
    case 'contact': return <Contact props={block.props} ctx={ctx} />
    case 'faq': return <FaqBlock props={block.props} />
  }
}
