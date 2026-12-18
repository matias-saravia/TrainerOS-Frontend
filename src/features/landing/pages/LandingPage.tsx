import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Plus } from 'lucide-react'
import Logo from '../../../components/Logo'
import { MANUAL_URL } from '../../../lib/constants'
import DemoVideo from '../components/DemoVideo'
import PageShowcase from '../components/PageShowcase'
import './LandingPage.css'

const SIGN_UP = '/login?modo=registro'
const YEAR = new Date().getFullYear()

const sample = [
  { serie: 1, ejercicio: 'Sentadilla', reps: '8', carga: '60 kg' },
  { serie: 2, ejercicio: 'Sentadilla', reps: '8', carga: '65 kg' },
  { serie: 3, ejercicio: 'Sentadilla', reps: '8', carga: '65 kg', now: true },
  { serie: 4, ejercicio: 'Sentadilla', reps: '8', carga: null },
]

const steps = [
  { title: 'Armá la rutina', text: 'Bloques, series, repeticiones y descanso, con tus propios ejercicios y videos.' },
  { title: 'Pasale tu link', text: 'Un link con tu nombre, el mismo para todos tus alumnos. Ahí también podés armar tu propia página.' },
  { title: 'Se registra solo', text: 'Pone su correo, carga sus datos y medidas, y crea su contraseña. Si preferís, lo cargás vos.' },
  { title: 'Le asignás rutinas y entrena', text: 'Sin instalar nada: abre sus rutinas en el celular y registra cada serie y su peso.' },
]

const features = [
  ['Rutinas', 'Editalas cuando quieras. Las sesiones ya hechas conservan lo que se entrenó ese día.'],
  ['Banco de ejercicios', 'Más de 1.100 ya cargados, con la técnica paso a paso. Sumá los tuyos o editá cualquiera con tu video de YouTube o Vimeo.'],
  ['Tu propia página', 'Una web con tu nombre para mostrar tus planes y precios y recibir consultas por WhatsApp. La armás con bloques, sin saber de diseño.'],
  ['Cargas e historial', 'Cada alumno ve cuánto levantó antes. Vos ves lo que registra.'],
  ['Finanzas', 'Un libro diario de entradas y salidas, con el resumen de cada mes.'],
  ['Vista previa', 'Mirá la pantalla de cualquier alumno sin tocar sus datos.'],
  ['Tus datos, separados', 'Cada entrenador ve solo a sus alumnos. Lo controla la base de datos, no un botón.'],
]

const faqs = [
  {
    q: '¿Es gratis de verdad?',
    a: 'Sí. Crear tu cuenta y usarla con tus alumnos es gratis, y no te pedimos tarjeta.',
  },
  {
    q: '¿Mis alumnos tienen que instalar algo?',
    a: 'No. Entran desde el navegador del celular o de la compu, con tu link. No hay app para descargar.',
  },
  {
    q: '¿Cómo se suma un alumno?',
    a: 'Le pasás tu link. Pone su correo, completa sus datos y medidas, crea su contraseña y confirma el correo con el mail que le llega. Si preferís, lo cargás vos desde Alumnos.',
  },
  {
    q: '¿Puedo armar una rutina con varios días?',
    a: 'Sí. Armás un plan de la semana con los ejercicios de cada día. El alumno ve lo que le toca hoy, y si un día no puede, hace el de otro día.',
  },
  {
    q: '¿Puedo usar mis propios ejercicios?',
    a: 'Sí. Tenés más de 1.100 ejercicios ya cargados y podés sumar los tuyos, con instrucciones y video de YouTube o Vimeo. También podés editar los de la biblioteca: el cambio es solo para vos y tus alumnos.',
  },
  {
    q: '¿Puedo tener mi propia página web?',
    a: 'Sí. Desde Mi página la armás con bloques: portada, sobre mí, planes y precios, fotos, testimonios, contacto y preguntas. Elegís el estilo y tu color, y queda en traineros.com.ar/tu-nombre, lista para compartir en Instagram.',
  },
  {
    q: '¿Qué ve el alumno?',
    a: 'Sus rutinas, el plan de la semana, el peso que levantó antes en cada ejercicio, sus récords y su peso corporal. Marca cada serie mientras entrena.',
  },
  {
    q: '¿Otro entrenador puede ver a mis alumnos?',
    a: 'No. Cada entrenador ve solo a sus alumnos, y cada alumno solo sus datos. Lo controla la base de datos, no la pantalla.',
  },
  {
    q: '¿Y si un alumno se olvida la contraseña?',
    a: 'Desde su ficha tocás Restablecer contraseña. La próxima vez que entre con tu link, crea una nueva.',
  },
]

/** The questions above, for search engines. As raw HTML, so the prerendered page keeps the quotes. */
const faqSchema = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
}).replace(/</g, '\\u003c') // a closing script tag inside an answer can't end this one

/** Index for staggering rows when the scroll-driven path is not available */
const order = (i: number) => ({ '--i': i }) as CSSProperties

/**
 * Rows are ruled and written as they scroll in. Browsers with scroll-driven
 * animations do it in CSS; the rest get the same keyframes, started once a row
 * enters the screen. Content stays visible if none of this runs.
 */
function useRowsOnScroll() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || CSS.supports('animation-timeline: view()')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return

    el.classList.add('landing--io')
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('is-in')
        observer.unobserve(entry.target)
      }),
      { rootMargin: '0px 0px -12% 0px' },
    )
    el.querySelectorAll('.landing-rows').forEach(rows => observer.observe(rows))
    return () => observer.disconnect()
  }, [])

  return root
}

export default function LandingPage() {
  const root = useRowsOnScroll()

  return (
    <div className="landing" ref={root}>
      <header className="landing-nav">
        <Link to="/" className="landing-nav__home" aria-label="TrainerOS, inicio">
          <Logo />
        </Link>
        <nav aria-label="Cuenta">
          <a href="#tu-pagina" className="landing-nav__link landing-nav__link--student">Tu página</a>
          <a href={MANUAL_URL} className="landing-nav__link landing-nav__link--student">Manual</a>
          <a href="#alumnos" className="landing-nav__link landing-nav__link--student">Soy alumno</a>
          <Link to="/login" className="landing-nav__link">Entrar</Link>
          <Link to={SIGN_UP} className="landing-nav__cta">
            Crear cuenta<span className="landing-nav__cta-extra">gratis</span>
          </Link>
        </nav>
      </header>

      <section className="landing-hero">

        <div className="landing-hero__body">
          <h1 className="landing-hero__title"><span>Dejá la planilla.</span> <span>Lo que armás es lo que entrenan.</span></h1>
          <div className="landing-hero__offer">
            <p>
              Armá rutinas, pasale tu link a cada alumno y seguí desde el panel las series que registra en el
              celular. Crear tu cuenta es gratis.
            </p>
            <div className="landing-hero__actions">
              <Link to={SIGN_UP} className="btn-marker landing-cta">
                Crear mi cuenta gratis
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#alumnos" className="landing-hero__student">Soy alumno</a>
            </div>
          </div>
        </div>

        <figure className="landing-sheet">
          <figcaption>Ejemplo de lo que ve un alumno en el gimnasio</figcaption>
          <table>
            <thead>
              <tr><th>Serie</th><th>Ejercicio</th><th>Reps</th><th>Carga</th></tr>
            </thead>
            <tbody>
              {sample.map((row, i) => (
                <tr key={row.serie} className={row.now ? 'marker' : undefined} style={order(i)}>
                  <td>{row.serie}</td>
                  <td>{row.ejercicio}</td>
                  <td>{row.reps}</td>
                  <td>{row.carga ?? 'Falta'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      </section>

      <PageShowcase />

      <section className="landing-section" aria-labelledby="landing-how">
        <h2 id="landing-how" className="landing-section__title">Tu primer alumno entrena hoy</h2>
        <ol className="landing-steps landing-rows">
          {steps.map((step, i) => (
            <li key={step.title} style={order(i)}>
              <span className="landing-steps__number" aria-hidden="true">{i + 1}</span>
              <div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="landing-inline-cta">
          <p>Te lleva unos minutos: creás la cuenta y ya tenés tu link para pasar.</p>
          <Link to={SIGN_UP} className="btn-primary landing-cta">
            Armar mi primera rutina
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="landing-section landing-section--sheet" aria-labelledby="landing-features">
        <h2 id="landing-features" className="landing-section__title">Lo que trae, sin vueltas</h2>
        <dl className="landing-features landing-rows">
          {features.map(([name, text], i) => (
            <div key={name} style={order(i)}>
              <dt><Check size={18} strokeWidth={2} aria-hidden="true" />{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <div className="landing-inline-cta">
          <p>Todo esto es gratis y no te pedimos tarjeta.</p>
          <Link to={SIGN_UP} className="btn-primary landing-cta">
            Crear mi cuenta gratis
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link to="/login" className="landing-inline-cta__link">Ya tengo cuenta</Link>
        </div>
      </section>

      <section className="landing-demo" aria-labelledby="landing-demo">
        <div className="landing-demo__head">
          <h2 id="landing-demo">Miralo funcionando</h2>
          <p>Del plan que armás a la serie que marca tu alumno, en medio minuto.</p>
        </div>
        <figure className="landing-demo__frame">
          <DemoVideo />
        </figure>
        <div className="landing-inline-cta landing-inline-cta--navy">
          <Link to={SIGN_UP} className="btn-marker landing-cta">
            Crear mi cuenta gratis
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section id="preguntas" className="landing-section" aria-labelledby="landing-faq">
        <h2 id="landing-faq" className="landing-section__title">Preguntas frecuentes</h2>
        <div className="landing-faq landing-rows">
          {faqs.map(({ q, a }, i) => (
            <details key={q} style={order(i)}>
              <summary>
                <span>{q}</span>
                <Plus size={22} aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: faqSchema }} />
        <p className="landing-faq__more">
          ¿Te quedó otra duda? Mirá el <a href={MANUAL_URL}>manual de uso</a>, paso a paso y con capturas, o{' '}
          <a href="mailto:tucoding15@gmail.com">escribinos</a>.
        </p>
      </section>

      <section id="alumnos" className="landing-student" aria-labelledby="landing-student">
        <h2 id="landing-student">¿Te entrena alguien que usa TrainerOS?</h2>
        <p>
          Pedile a tu entrenador su link. Lo abrís, ponés tu correo y, si es la primera vez, completás tus datos y
          creás tu contraseña. No hace falta instalar nada.
        </p>
      </section>

      <section className="landing-close">
        <h2>Tu próxima rutina ya no va en una planilla.</h2>
        <Link to={SIGN_UP} className="btn-marker landing-cta">
          Crear mi cuenta gratis
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </section>

      <footer className="landing-foot">
        <div>
          <Logo />
          <p>© {YEAR} Tucoding. Todos los derechos reservados.</p>
        </div>
        <nav aria-label="Información legal y contacto">
          <a href={MANUAL_URL}>Manual de uso</a>
          <Link to="/privacidad">Política de privacidad</Link>
          <Link to="/terminos">Términos y condiciones</Link>
          <a href="mailto:tucoding15@gmail.com">Contacto</a>
        </nav>
      </footer>
    </div>
  )
}
