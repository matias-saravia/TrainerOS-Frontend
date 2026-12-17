import { ITEM_ICONS, LIMITS, type Block, type BlockPropsMap, type BlockType, type Item, type ItemIcon, type Plan } from '../types'
import { ItemIconView } from '../components/blocks'
import { ButtonFields, ImageField, ImageListField, ListEditor, Select, TextArea, TextInput, Toggle } from './fields'

const ICON_LABELS: Record<ItemIcon, string> = {
  check: 'Tilde', dumbbell: 'Pesa', 'heart-pulse': 'Corazón', flame: 'Fuego', target: 'Objetivo',
  trophy: 'Trofeo', timer: 'Cronómetro', calendar: 'Calendario', users: 'Grupo', salad: 'Nutrición',
  zap: 'Energía', star: 'Estrella', 'map-pin': 'Ubicación', 'message-circle': 'Mensaje',
}

function IconPicker({ value, onChange }: { value: ItemIcon; onChange: (v: ItemIcon) => void }) {
  return (
    <div className="pe-field">
      <span className="pe-label">Ícono</span>
      <div className="pe-icons" role="radiogroup" aria-label="Ícono">
        {ITEM_ICONS.map(icon => (
          <button
            key={icon}
            type="button"
            role="radio"
            aria-checked={value === icon}
            aria-label={ICON_LABELS[icon]}
            title={ICON_LABELS[icon]}
            className={`pe-icons__btn${value === icon ? ' pe-icons__btn--on' : ''}`}
            onClick={() => onChange(icon)}
          >
            <ItemIconView icon={icon} size={18} />
          </button>
        ))}
      </div>
    </div>
  )
}

/** A change to a block, applied to its latest version (see ListEditor). */
export type BlockUpdate = (update: (b: Block) => Block) => void

/** Patches some props of the block. */
function propsSetter<T extends BlockType>(update: BlockUpdate) {
  return (next: Partial<BlockPropsMap[T]>) => update(b => ({ ...b, props: { ...b.props, ...next } }) as Block)
}

/** Changes one list of the block's props from its current value. */
function listSetter<T extends BlockType, K extends keyof BlockPropsMap[T]>(update: BlockUpdate, key: K) {
  return (fn: (value: BlockPropsMap[T][K]) => BlockPropsMap[T][K]) =>
    update(b => ({ ...b, props: { ...b.props, [key]: fn((b.props as BlockPropsMap[T])[key]) } }) as Block)
}

/** The form for one block. */
export default function BlockForm({ block, update, hasWhatsapp }: { block: Block; update: BlockUpdate; hasWhatsapp: boolean }) {
  switch (block.type) {
    case 'hero': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <ImageField label="Foto de portada" value={p.image} maxSide={1800} onChange={image => set({ image })} />
          <TextInput label="Título" value={p.title} onChange={title => set({ title })} hint="Si lo dejás vacío se muestra tu nombre." />
          <TextArea label="Bajada" value={p.subtitle} rows={3} onChange={subtitle => set({ subtitle })} />
          <ButtonFields value={p.button} hasWhatsapp={hasWhatsapp} onChange={button => set({ button })} />
        </>
      )
    }
    case 'about': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <ImageField label="Tu foto" value={p.image} onChange={image => set({ image })} />
          <Select
            label="Foto a la"
            value={p.imageSide}
            options={[{ value: 'left', label: 'Izquierda' }, { value: 'right', label: 'Derecha' }] as const}
            onChange={imageSide => set({ imageSide })}
          />
          <TextInput label="Título" value={p.title} onChange={title => set({ title })} />
          <TextArea label="Texto" value={p.text} rows={7} onChange={text => set({ text })} hint="Dejá una línea en blanco para separar párrafos." />
        </>
      )
    }
    case 'text': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título" value={p.title} onChange={title => set({ title })} />
          <TextArea label="Texto" value={p.text} rows={7} onChange={text => set({ text })} hint="Dejá una línea en blanco para separar párrafos." />
          <Select
            label="Alineación"
            value={p.align}
            options={[{ value: 'left', label: 'A la izquierda' }, { value: 'center', label: 'Centrado' }] as const}
            onChange={align => set({ align })}
          />
        </>
      )
    }
    case 'image': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <ImageField label="Foto" value={p.image} maxSide={1800} onChange={image => set({ image })} />
          <TextInput label="Epígrafe" value={p.caption} onChange={caption => set({ caption })} />
          <Toggle label="Ocupar todo el ancho de la pantalla" checked={p.wide} onChange={wide => set({ wide })} />
        </>
      )
    }
    case 'items': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título de la sección" value={p.title} onChange={title => set({ title })} />
          <ListEditor
            items={p.items}
            max={LIMITS.listItems}
            addLabel="Agregar ítem"
            makeItem={(): Item => ({ icon: 'check', title: '', text: '' })}
            itemLabel={(item, i) => item.title || `Ítem ${i + 1}`}
            onChange={listSetter<typeof block.type, 'items'>(update, 'items')}
            renderItem={(item, setItem) => (
              <>
                <IconPicker value={item.icon} onChange={icon => setItem({ icon })} />
                <TextInput label="Título" value={item.title} onChange={title => setItem({ title })} />
                <TextArea label="Descripción" value={item.text} rows={2} onChange={text => setItem({ text })} />
              </>
            )}
          />
        </>
      )
    }
    case 'plans': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título de la sección" value={p.title} onChange={title => set({ title })} />
          <ListEditor
            items={p.plans}
            max={LIMITS.plans}
            addLabel="Agregar plan"
            makeItem={(): Plan => ({ name: 'Nuevo plan', price: '', period: 'por mes', features: [], featured: false, button: { label: 'Quiero este plan', action: 'whatsapp', url: '' } })}
            itemLabel={(plan, i) => plan.name || `Plan ${i + 1}`}
            onChange={listSetter<'plans', 'plans'>(update, 'plans')}
            renderItem={(plan, setPlan) => (
              <>
                <TextInput label="Nombre" value={plan.name} max={LIMITS.short} onChange={name => setPlan({ name })} />
                <div className="pe-row">
                  <TextInput label="Precio" value={plan.price} max={LIMITS.short} placeholder="$30.000" onChange={price => setPlan({ price })} />
                  <TextInput label="Período" value={plan.period} max={LIMITS.short} placeholder="por mes" onChange={period => setPlan({ period })} />
                </div>
                <TextArea
                  label="Qué incluye"
                  hint="Una cosa por línea."
                  rows={4}
                  value={plan.features.join('\n')}
                  onChange={v => setPlan({ features: v.split('\n').slice(0, LIMITS.planFeatures) })}
                />
                <Toggle label="Destacar este plan" checked={plan.featured} onChange={featured => setPlan({ featured })} />
                <ButtonFields value={plan.button} hasWhatsapp={hasWhatsapp} onChange={button => setPlan({ button })} />
              </>
            )}
          />
        </>
      )
    }
    case 'gallery': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título de la sección" value={p.title} onChange={title => set({ title })} />
          <ImageListField value={p.images} max={LIMITS.galleryImages} onChange={listSetter<'gallery', 'images'>(update, 'images')} />
        </>
      )
    }
    case 'testimonials': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título de la sección" value={p.title} onChange={title => set({ title })} />
          <ListEditor
            items={p.items}
            max={LIMITS.listItems}
            addLabel="Agregar testimonio"
            makeItem={() => ({ name: '', text: '', image: '' })}
            itemLabel={(t, i) => t.name || `Testimonio ${i + 1}`}
            onChange={listSetter<typeof block.type, 'items'>(update, 'items')}
            renderItem={(t, setT) => (
              <>
                <TextInput label="Nombre" value={t.name} max={LIMITS.short} onChange={name => setT({ name })} />
                <TextArea label="Lo que dijo" value={t.text} rows={3} onChange={text => setT({ text })} />
                <ImageField label="Foto (opcional)" value={t.image} maxSide={400} round onChange={image => setT({ image })} />
              </>
            )}
          />
        </>
      )
    }
    case 'contact': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <p className="pe-hint">El WhatsApp y el Instagram salen de “Tus datos de contacto”.</p>
          <TextInput label="Título" value={p.title} onChange={title => set({ title })} />
          <TextArea label="Texto" value={p.text} rows={3} onChange={text => set({ text })} />
          <TextInput label="Email" type="email" value={p.email} max={LIMITS.short} onChange={email => set({ email })} />
          <TextInput label="Dónde entrenás" value={p.location} placeholder="Gimnasio, barrio o ciudad" onChange={location => set({ location })} />
          <TextInput label="Link de Google Maps (opcional)" value={p.mapsUrl} max={LIMITS.url} placeholder="https://maps.app.goo.gl/…" onChange={mapsUrl => set({ mapsUrl })} />
          <TextArea label="Horarios" value={p.hours} max={LIMITS.title} rows={2} placeholder="Lunes a viernes de 7 a 21" onChange={hours => set({ hours })} />
        </>
      )
    }
    case 'faq': {
      const p = block.props
      const set = propsSetter<typeof block.type>(update)
      return (
        <>
          <TextInput label="Título de la sección" value={p.title} onChange={title => set({ title })} />
          <ListEditor
            items={p.items}
            max={LIMITS.faqs}
            addLabel="Agregar pregunta"
            makeItem={() => ({ q: '', a: '' })}
            itemLabel={(f, i) => f.q || `Pregunta ${i + 1}`}
            onChange={listSetter<typeof block.type, 'items'>(update, 'items')}
            renderItem={(f, setF) => (
              <>
                <TextInput label="Pregunta" value={f.q} onChange={q => setF({ q })} />
                <TextArea label="Respuesta" value={f.a} rows={3} onChange={a => setF({ a })} />
              </>
            )}
          />
        </>
      )
    }
  }
}
