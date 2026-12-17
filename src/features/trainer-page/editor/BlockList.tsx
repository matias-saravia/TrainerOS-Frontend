import { useState } from 'react'
import {
  DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors,
  type Announcements, type DragEndEvent, type UniqueIdentifier,
} from '@dnd-kit/core'
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ArrowDown, ArrowUp, ChevronDown, Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react'
import type { Block } from '../types'
import { BLOCK_INFO, duplicateBlock } from '../blockCatalog'
import BlockForm, { type BlockUpdate } from './BlockForm'
import ConfirmModal from '../../../components/ConfirmModal'

function blockSummary(block: Block): string {
  const p = block.props as { title?: string; caption?: string }
  return (p.title || p.caption || '').trim()
}

interface ItemProps {
  block: Block
  index: number
  count: number
  open: boolean
  hasWhatsapp: boolean
  onToggle: () => void
  onUpdate: BlockUpdate
  onMove: (d: -1 | 1) => void
  onDuplicate: () => void
  onDelete: () => void
}

function SortableBlock({ block, index, count, open, hasWhatsapp, onToggle, onUpdate, onMove, onDuplicate, onDelete }: ItemProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id: block.id })
  const info = BLOCK_INFO[block.type]
  const Icon = info.icon
  // The block's own title, when it says something its type does not
  const summary = blockSummary(block)
  const showSummary = summary !== '' && summary.toLowerCase() !== info.label.toLowerCase()
  const formId = `pe-block-${block.id}`

  return (
    <li
      ref={setNodeRef}
      className={`pe-block${open ? ' pe-block--open' : ''}${block.hidden ? ' pe-block--hidden' : ''}${isDragging ? ' pe-block--dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
    >
      <div className="pe-block__head">
        <button
          ref={setActivatorNodeRef}
          type="button"
          className="pe-block__grip"
          aria-label={`Mover ${info.label}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={18} />
        </button>
        <button type="button" className="pe-block__toggle" aria-expanded={open} aria-controls={formId} onClick={onToggle}>
          <Icon size={18} strokeWidth={1.75} className="pe-block__icon" />
          <span className="pe-block__names">
            <span className="pe-block__label">{info.label}{block.hidden && <span className="pe-block__tag">Oculto</span>}</span>
            {showSummary && <span className="pe-block__summary">{summary}</span>}
          </span>
          <ChevronDown size={18} className="pe-block__chevron" />
        </button>
      </div>

      {open && (
        <div className="pe-block__body" id={formId}>
          <div className="pe-block__tools">
            <button type="button" className="icon-action-btn" aria-label="Subir" title="Subir" disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></button>
            <button type="button" className="icon-action-btn" aria-label="Bajar" title="Bajar" disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></button>
            <button type="button" className="icon-action-btn" title={block.hidden ? 'Mostrar' : 'Ocultar'} aria-label={block.hidden ? 'Mostrar bloque' : 'Ocultar bloque'} onClick={() => onUpdate(b => ({ ...b, hidden: !b.hidden }))}>
              {block.hidden ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
            <button type="button" className="icon-action-btn" aria-label="Duplicar" title="Duplicar" onClick={onDuplicate}><Copy size={16} /></button>
            <button type="button" className="icon-action-btn icon-action-btn--danger" aria-label="Borrar bloque" title="Borrar" onClick={onDelete}><Trash2 size={16} /></button>
          </div>
          <BlockForm block={block} hasWhatsapp={hasWhatsapp} update={onUpdate} />
        </div>
      )}
    </li>
  )
}

interface Props {
  blocks: Block[]
  openId: string | null
  hasWhatsapp: boolean
  onOpen: (id: string | null) => void
  /** Every change is a function of the current blocks (see BlockForm). */
  onChange: (update: (blocks: Block[]) => Block[]) => void
}

export default function BlockList({ blocks, openId, hasWhatsapp, onOpen, onChange }: Props) {
  const [deleting, setDeleting] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  // What a screen reader hears while a block is moved with the keyboard
  const nameOf = (id: UniqueIdentifier) => {
    const at = blocks.findIndex(b => b.id === id)
    return at < 0 ? 'el bloque' : `${BLOCK_INFO[blocks[at].type].label} (lugar ${at + 1} de ${blocks.length})`
  }
  const announcements: Announcements = {
    onDragStart: ({ active }) => `Agarraste ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) => (over ? `${BLOCK_INFO[blocks.find(b => b.id === active.id)?.type ?? 'text'].label} está sobre ${nameOf(over.id)}.` : undefined),
    onDragEnd: ({ over }) => (over ? `Soltaste el bloque en ${nameOf(over.id)}.` : 'Soltaste el bloque.'),
    onDragCancel: () => 'Cancelaste el movimiento. El bloque quedó donde estaba.',
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    onChange(current => {
      const from = current.findIndex(b => b.id === active.id)
      const to = current.findIndex(b => b.id === over.id)
      return from < 0 || to < 0 ? current : arrayMove(current, from, to)
    })
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable: 'Para mover el bloque, apretá espacio, usá las flechas arriba y abajo, y apretá espacio otra vez para soltarlo. Escape cancela.',
        },
      }}
    >
      <SortableContext items={blocks.map(b => b.id)} strategy={verticalListSortingStrategy}>
        <ul className="pe-blocks">
          {blocks.map((block, i) => (
            <SortableBlock
              key={block.id}
              block={block}
              index={i}
              count={blocks.length}
              open={openId === block.id}
              hasWhatsapp={hasWhatsapp}
              onToggle={() => onOpen(openId === block.id ? null : block.id)}
              onUpdate={fn => onChange(current => current.map(x => (x.id === block.id ? fn(x) : x)))}
              onMove={d => onChange(current => {
                const at = current.findIndex(x => x.id === block.id)
                return at + d < 0 || at + d >= current.length ? current : arrayMove(current, at, at + d)
              })}
              onDuplicate={() => {
                const copy = duplicateBlock(block)
                onChange(current => {
                  const at = current.findIndex(x => x.id === block.id)
                  return [...current.slice(0, at + 1), copy, ...current.slice(at + 1)]
                })
                onOpen(copy.id)
              }}
              onDelete={() => setDeleting(block.id)}
            />
          ))}
        </ul>
      </SortableContext>
      <ConfirmModal
        isOpen={deleting !== null}
        title="Borrar bloque"
        description="Se borra con todo su contenido. Si solo querés sacarlo un tiempo, ocultalo con el ojo."
        confirmText="Borrar"
        onConfirm={() => { onChange(current => current.filter(b => b.id !== deleting)); setDeleting(null) }}
        onClose={() => setDeleting(null)}
      />
    </DndContext>
  )
}
