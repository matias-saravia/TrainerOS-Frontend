import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Plus, Trash2, X } from 'lucide-react'
import { ACCEPTED_IMAGES } from '../utils/image'
import { useImageUpload } from './useImageUpload'
import { BUTTON_ACTIONS, LIMITS, type ButtonAction, type PageButton } from '../types'
import { safeLink } from '../utils/safeUrl'

// Small form pieces shared by every block form.

export function Field({ label, hint, children, id }: { label: string; hint?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <div className="pe-field">
      <label className="pe-label" htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="pe-hint">{hint}</p>}
    </div>
  )
}

export function TextInput({ label, value, onChange, max = LIMITS.title, placeholder, hint, type = 'text' }: {
  label: string; value: string; onChange: (v: string) => void; max?: number; placeholder?: string; hint?: ReactNode; type?: string
}) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <input id={id} className="pe-input" type={type} value={value} maxLength={max} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </Field>
  )
}

export function TextArea({ label, value, onChange, max = LIMITS.text, rows = 4, placeholder, hint }: {
  label: string; value: string; onChange: (v: string) => void; max?: number; rows?: number; placeholder?: string; hint?: ReactNode
}) {
  const id = useId()
  return (
    <Field label={label} hint={hint} id={id}>
      <textarea id={id} className="pe-input pe-textarea" rows={rows} value={value} maxLength={max} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
    </Field>
  )
}

export function Select<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly { value: T; label: string }[]; onChange: (v: T) => void
}) {
  const id = useId()
  return (
    <Field label={label} id={id}>
      <select id={id} className="pe-input" value={value} onChange={e => onChange(e.target.value as T)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  )
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="pe-toggle">
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span>{label}</span>
    </label>
  )
}

// ─── Buttons ─────────────────────────────────────────────────────────

const ACTION_LABELS: Record<ButtonAction, string> = {
  whatsapp: 'Abre tu WhatsApp',
  login: 'Lleva al ingreso de alumnos',
  link: 'Abre otro link',
  none: 'Sin botón',
}

export function ButtonFields({ value, onChange, hasWhatsapp }: { value: PageButton; onChange: (b: PageButton) => void; hasWhatsapp: boolean }) {
  const set = (p: Partial<PageButton>) => onChange({ ...value, ...p })
  const badLink = value.action === 'link' && value.url.trim() !== '' && !safeLink(value.url)
  return (
    <div className="pe-group">
      <Select
        label="Botón"
        value={value.action}
        options={BUTTON_ACTIONS.map(a => ({ value: a, label: ACTION_LABELS[a] }))}
        onChange={action => set({ action })}
      />
      {value.action !== 'none' && (
        <TextInput label="Texto del botón" value={value.label} max={LIMITS.short} onChange={label => set({ label })} />
      )}
      {value.action === 'whatsapp' && !hasWhatsapp && (
        <p className="pe-warn">Cargá tu WhatsApp en “Tus datos de contacto” para que este botón aparezca.</p>
      )}
      {value.action === 'link' && (
        <TextInput
          label="Link"
          value={value.url}
          max={LIMITS.url}
          placeholder="https://"
          onChange={url => set({ url })}
          hint={badLink ? <span className="pe-warn">Ese link no es válido: tiene que empezar con https://</span> : undefined}
        />
      )}
    </div>
  )
}

// ─── Photos ──────────────────────────────────────────────────────────

export function ImageField({ label, value, onChange, maxSide = 1200, round = false }: {
  label: string; value: string; onChange: (url: string) => void; maxSide?: number; round?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, busy, error } = useImageUpload()

  const pick = async (file: File | undefined) => {
    if (!file) return
    const url = await upload(file, maxSide)
    if (url) onChange(url)
  }

  return (
    <div className="pe-field">
      <span className="pe-label">{label}</span>
      <div className="pe-image">
        {value
          ? <img className={`pe-image__thumb${round ? ' pe-image__thumb--round' : ''}`} src={value} alt="" />
          : <div className={`pe-image__thumb pe-image__thumb--empty${round ? ' pe-image__thumb--round' : ''}`} />}
        <div className="pe-image__actions">
          <button type="button" className="btn-secondary pe-btn-sm" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? <Loader2 size={15} className="pe-spin" /> : <ImagePlus size={15} strokeWidth={1.75} />}
            {busy ? 'Subiendo…' : value ? 'Cambiar foto' : 'Subir foto'}
          </button>
          {value && !busy && (
            <button type="button" className="pe-link-btn" onClick={() => onChange('')}>Quitar</button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_IMAGES}
          hidden
          onChange={e => { void pick(e.target.files?.[0]); e.target.value = '' }}
        />
      </div>
      {error && <p className="pe-warn" role="alert">{error}</p>}
    </div>
  )
}

/** Several photos at once, for the gallery. */
// Changes are functions of the current list: uploads finish later, and must
// not undo what changed in the meantime (another upload, a removal).
export function ImageListField({ value, onChange, max }: { value: string[]; onChange: (update: (urls: string[]) => string[]) => void; max: number }) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, busy, error } = useImageUpload()
  const room = max - value.length

  const pick = async (files: FileList | null) => {
    if (!files) return
    const urls: string[] = []
    for (const file of Array.from(files).slice(0, room)) {
      const url = await upload(file, 1400)
      if (url) urls.push(url)
    }
    if (urls.length) onChange(current => [...current, ...urls].slice(0, max))
  }

  const move = (url: string, d: -1 | 1) => onChange(current => {
    const i = current.indexOf(url)
    if (i < 0 || i + d < 0 || i + d >= current.length) return current
    const next = [...current]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    return next
  })

  return (
    <div className="pe-field">
      <span className="pe-label">Fotos ({value.length} de {max})</span>
      {value.length > 0 && (
        <ul className="pe-gallery">
          {value.map((url, i) => (
            <li key={url} className="pe-gallery__item">
              <img src={url} alt="" />
              <div className="pe-gallery__tools">
                <button type="button" aria-label="Mover antes" disabled={i === 0} onClick={() => move(url, -1)}><ArrowUp size={14} /></button>
                <button type="button" aria-label="Mover después" disabled={i === value.length - 1} onClick={() => move(url, 1)}><ArrowDown size={14} /></button>
                <button type="button" aria-label="Quitar foto" onClick={() => onChange(current => current.filter(u => u !== url))}><X size={14} /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {room > 0 && (
        <button type="button" className="btn-secondary pe-btn-sm" disabled={busy} onClick={() => input.current?.click()}>
          {busy ? <Loader2 size={15} className="pe-spin" /> : <ImagePlus size={15} strokeWidth={1.75} />}
          {busy ? 'Subiendo…' : 'Agregar fotos'}
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept={ACCEPTED_IMAGES}
        multiple
        hidden
        onChange={e => { void pick(e.target.files); e.target.value = '' }}
      />
      {error && <p className="pe-warn" role="alert">{error}</p>}
    </div>
  )
}

// ─── Repeating lists: plans, items, testimonials, questions ──────────

// Same as photos: every change is a function of the current list. Each item
// also gets a key of its own, so a change that arrives late (a photo that
// finishes uploading) reaches the same item even if the list was reordered or
// shortened meanwhile, and is dropped if that item was deleted.
export function ListEditor<T extends object>({ items, onChange, max, addLabel, makeItem, itemLabel, renderItem }: {
  items: T[]
  onChange: (update: (items: T[]) => T[]) => void
  max: number
  addLabel: string
  makeItem: () => T
  itemLabel: (item: T, index: number) => string
  renderItem: (item: T, set: (patch: Partial<T>) => void) => ReactNode
}) {
  const [keys, setKeys] = useState(() => items.map((_, i) => i))
  // The same keys, readable when a late change arrives
  const keysRef = useRef(keys)
  useEffect(() => { keysRef.current = keys }, [keys])

  // The list changed from outside (not through these buttons): start the keys over
  if (keys.length !== items.length) {
    const fresh = items.map((_, i) => i)
    setKeys(fresh)
  }

  const setKeysNow = (next: number[]) => {
    keysRef.current = next
    setKeys(next)
  }

  const update = (key: number, patch: Partial<T>) => onChange(current => {
    const i = keysRef.current.indexOf(key)
    return i < 0 || i >= current.length ? current : current.map((x, j) => (j === i ? { ...x, ...patch } : x))
  })
  const move = (i: number, d: -1 | 1) => {
    if (i + d < 0 || i + d >= items.length) return
    const next = [...keysRef.current]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    setKeysNow(next)
    onChange(current => {
      const list = [...current]
      ;[list[i], list[i + d]] = [list[i + d], list[i]]
      return list
    })
  }
  const remove = (i: number) => {
    setKeysNow(keysRef.current.filter((_, j) => j !== i))
    onChange(current => current.filter((_, j) => j !== i))
  }
  const add = () => {
    if (items.length >= max) return
    setKeysNow([...keysRef.current, Math.max(-1, ...keysRef.current) + 1])
    onChange(current => [...current, makeItem()])
  }
  return (
    <div className="pe-list">
      {/* eslint-disable-next-line react-hooks/refs -- keysRef is read only when a change arrives (a click or a finished upload), never while rendering */}
      {items.map((item, i) => (
        <fieldset key={keys[i] ?? `i${i}`} className="pe-list__item">
          <legend className="pe-list__head">
            <span className="pe-list__name">{itemLabel(item, i)}</span>
            <span className="pe-list__tools">
              <button type="button" className="icon-action-btn" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
              <button type="button" className="icon-action-btn" aria-label="Bajar" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
              <button type="button" className="icon-action-btn icon-action-btn--danger" aria-label="Borrar" onClick={() => remove(i)}><Trash2 size={15} /></button>
            </span>
          </legend>
          {renderItem(item, patch => update(keys[i], patch))}
        </fieldset>
      ))}
      {items.length < max && (
        <button type="button" className="btn-secondary pe-btn-sm" onClick={add}>
          <Plus size={15} strokeWidth={1.75} /> {addLabel}
        </button>
      )}
    </div>
  )
}
