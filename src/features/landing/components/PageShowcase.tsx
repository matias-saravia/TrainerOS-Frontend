import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import PageRenderer from '../../trainer-page/components/PageRenderer'
import { THEMES, type PageDoc, type ThemeId } from '../../trainer-page/types'
import './PageShowcase.css'

const SIGN_UP = '/login?modo=registro'

const THEME_NAMES: Record<ThemeId, string> = { claro: 'Claro', oscuro: 'Oscuro', energia: 'Energía', minimal: 'Minimal' }
const COLORS = [
  { value: '#ff5a1f', name: 'Naranja' },
  { value: '#e6f23c', name: 'Amarillo' },
  { value: '#00b894', name: 'Verde' },
  { value: '#1e88e5', name: 'Azul' },
  { value: '#ff2e63', name: 'Rosa' },
]

const whatsapp = { label: 'Quiero empezar', action: 'whatsapp', url: '' } as const

/** An example page, drawn by the same component that draws every trainer's real page. */
const example: Omit<PageDoc, 'theme' | 'accent'> = {
  whatsapp: '5491100000000',
  instagram: '',
  blocks: [
    { id: 'hero', type: 'hero', hidden: false, props: { image: '', title: 'Lucía Méndez', subtitle: 'Fuerza y funcional en Palermo y online. Un plan a tu medida, con seguimiento semana a semana.', button: whatsapp } },
    { id: 'items', type: 'items', hidden: false, props: { title: 'Cómo trabajo', items: [
      { icon: 'target', title: 'Plan a tu medida', text: 'Arranco por tu objetivo, tu nivel y los días que podés entrenar.' },
      { icon: 'calendar', title: 'Tu rutina en el celu', text: 'Cada día ves qué toca, con series, repeticiones y descansos.' },
      { icon: 'message-circle', title: 'Seguimiento', text: 'Leo tus comentarios después de cada sesión y ajusto el plan.' },
    ] } },
    { id: 'plans', type: 'plans', hidden: false, props: { title: 'Planes', plans: [
      { name: 'Online', price: '$28.000', period: 'por mes', features: ['Rutina personalizada', 'Seguimiento en la app'], featured: false, button: { ...whatsapp, label: 'Quiero este plan' } },
      { name: 'Presencial', price: '$52.000', period: 'por mes', features: ['3 clases por semana', 'Rutina personalizada', 'Seguimiento en la app'], featured: true, button: { ...whatsapp, label: 'Quiero este plan' } },
    ] } },
    { id: 'contact', type: 'contact', hidden: false, props: { title: 'Contacto', text: 'Escribime y armamos tu plan.', email: '', location: 'Palermo, CABA', mapsUrl: '', hours: 'Lunes a viernes de 7 a 21' } },
  ],
}

const points = [
  ['Se arma con bloques', 'Portada, sobre mí, planes y precios, fotos, testimonios, contacto y preguntas. Ponés los que quieras, en el orden que quieras.'],
  ['Con tu estilo', 'Cuatro estilos y tu color. Lo ves cambiar mientras escribís, en el celular y en la compu.'],
  ['Te escriben por WhatsApp', 'Cada botón abre un chat con vos, con el mensaje ya escrito.'],
  ['Tus alumnos entran desde ahí', 'Arriba tiene el botón Entrar, que los lleva directo a su rutina.'],
] as const

export default function PageShowcase() {
  const [theme, setTheme] = useState<ThemeId>('energia')
  const [accent, setAccent] = useState(COLORS[0].value)
  const doc: PageDoc = { ...example, theme, accent }

  return (
    <section id="tu-pagina" className="showcase" aria-labelledby="showcase-title">
      <div className="showcase__text">
        <h2 id="showcase-title" className="showcase__title"><span>Tu página,</span> <span>con tu nombre</span></h2>
        <p className="showcase__lead">
          Además de la app para tus alumnos, armás la web donde te encuentran los nuevos: quién sos, tus planes
          con precio y tu WhatsApp. Sin saber de diseño y gratis, como todo TrainerOS.
        </p>

        <p className="showcase__url" aria-label="Tu dirección: traineros.com.ar barra tu nombre">
          <span className="showcase__url-host">traineros.com.ar/</span><span className="showcase__url-name">tu-nombre</span>
        </p>

        <dl className="showcase__points landing-rows">
          {points.map(([name, text], i) => (
            <div key={name} style={{ '--i': i } as CSSProperties}>
              <dt>{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>

        <div className="showcase__actions">
          <Link to={SIGN_UP} className="btn-marker landing-cta">
            Armar mi página gratis
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="showcase__demo">
        <fieldset className="showcase__style">
          <legend>Probá un estilo</legend>
          <div className="showcase__themes" role="radiogroup" aria-label="Estilo">
            {THEMES.map(t => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={theme === t}
                className={`showcase__theme${theme === t ? ' showcase__theme--on' : ''}`}
                onClick={() => setTheme(t)}
              >
                {THEME_NAMES[t]}
              </button>
            ))}
          </div>
          <div className="showcase__colors" role="radiogroup" aria-label="Color">
            {COLORS.map(c => (
              <button
                key={c.value}
                type="button"
                role="radio"
                aria-checked={accent === c.value}
                aria-label={c.name}
                title={c.name}
                className={`showcase__color${accent === c.value ? ' showcase__color--on' : ''}`}
                style={{ background: c.value }}
                onClick={() => setAccent(c.value)}
              />
            ))}
          </div>
        </fieldset>

        <figure className="showcase__phone">
          {/* The screen scrolls; the page in it is an illustration: its links do nothing
              and assistive tech reads the caption instead */}
          <div className="showcase__screen">
            <div inert aria-hidden="true">
              <PageRenderer doc={doc} slug="lucia-mendez" trainerName="Lucía Méndez" preview />
            </div>
          </div>
          <figcaption>Ejemplo: la página de Lucía, una entrenadora.<span className="showcase__scroll-hint"> Deslizá adentro del celular para verla entera.</span></figcaption>
        </figure>
      </div>
    </section>
  )
}
