import {
  CircleHelp, Images, ImageIcon, LayoutTemplate, ListChecks, MessageSquareQuote, Phone, Type, UserRound,
  BadgeDollarSign, type LucideIcon,
} from 'lucide-react'
import type { Block, BlockPropsMap, BlockType, PageButton, PageDoc } from './types'
import { DEFAULT_ACCENT } from './utils/parsePage'

// What the editor offers: each block's name, a one-line hint and the example
// content it starts with, so a new block already looks like something.

export const BLOCK_INFO: Record<BlockType, { label: string; hint: string; icon: LucideIcon }> = {
  hero: { label: 'Portada', hint: 'Foto grande, tu nombre y un botón', icon: LayoutTemplate },
  about: { label: 'Sobre mí', hint: 'Una foto tuya y tu presentación', icon: UserRound },
  text: { label: 'Texto', hint: 'Un título y párrafos', icon: Type },
  image: { label: 'Imagen', hint: 'Una foto con epígrafe', icon: ImageIcon },
  items: { label: 'Ítems', hint: 'Lista con íconos: servicios, beneficios', icon: ListChecks },
  plans: { label: 'Planes y precios', hint: 'Tarjetas con precio y qué incluye', icon: BadgeDollarSign },
  gallery: { label: 'Galería', hint: 'Varias fotos en grilla', icon: Images },
  testimonials: { label: 'Testimonios', hint: 'Lo que dicen tus alumnos', icon: MessageSquareQuote },
  contact: { label: 'Contacto', hint: 'WhatsApp, Instagram, dónde y cuándo', icon: Phone },
  faq: { label: 'Preguntas frecuentes', hint: 'Preguntas que se abren al tocarlas', icon: CircleHelp },
}

const whatsappButton = (label = 'Escribime por WhatsApp'): PageButton => ({ label, action: 'whatsapp', url: '' })

export function defaultProps<T extends BlockType>(type: T, trainerName = ''): BlockPropsMap[T] {
  const all: BlockPropsMap = {
    hero: {
      image: '',
      title: trainerName,
      subtitle: 'Entrenamiento personalizado para que llegues a tu objetivo, con seguimiento semana a semana.',
      button: whatsappButton('Quiero empezar'),
    },
    about: {
      image: '',
      title: 'Sobre mí',
      text: 'Contá quién sos, tu formación y cómo trabajás.\n\nPor ejemplo: hace 8 años que entreno personas de todas las edades, en el gimnasio y online.',
      imageSide: 'left',
    },
    text: { title: 'Un título', text: 'Escribí acá lo que quieras contar.', align: 'left' },
    image: { image: '', caption: '', wide: false },
    items: {
      title: 'Cómo trabajo',
      items: [
        { icon: 'target', title: 'Plan a tu medida', text: 'Arranco por tu objetivo, tu nivel y el tiempo que tenés.' },
        { icon: 'calendar', title: 'Rutina semanal', text: 'Ves cada día en la app, con series, repeticiones y descansos.' },
        { icon: 'message-circle', title: 'Seguimiento', text: 'Reviso tus cargas y te respondo cada consulta.' },
      ],
    },
    plans: {
      title: 'Planes',
      plans: [
        { name: 'Online', price: '$25.000', period: 'por mes', features: ['Rutina personalizada', 'Seguimiento en la app', 'Consultas por WhatsApp'], featured: false, button: whatsappButton('Quiero este plan') },
        { name: 'Presencial', price: '$45.000', period: 'por mes', features: ['3 clases por semana', 'Rutina personalizada', 'Seguimiento en la app'], featured: true, button: whatsappButton('Quiero este plan') },
      ],
    },
    gallery: { title: 'Fotos', images: [] },
    testimonials: {
      title: 'Lo que dicen mis alumnos',
      items: [{ name: 'Nombre del alumno', text: 'Lo que te contó sobre entrenar con vos.', image: '' }],
    },
    contact: { title: 'Contacto', text: '', email: '', location: '', mapsUrl: '', hours: '' },
    faq: {
      title: 'Preguntas frecuentes',
      items: [
        { q: '¿Necesito experiencia previa?', a: 'No. El plan se arma según tu nivel, desde cero.' },
        { q: '¿Cómo veo mi rutina?', a: 'Te paso un acceso a la app y ahí ves tu rutina de cada día.' },
      ],
    },
  }
  return structuredClone(all[type]) as BlockPropsMap[T]
}

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function newBlock(type: BlockType, trainerName = ''): Block {
  return { id: newId(), type, hidden: false, props: defaultProps(type, trainerName) } as Block
}

export function duplicateBlock(block: Block): Block {
  return { ...structuredClone(block), id: newId() }
}

/** The page a trainer starts from the first time they open the editor. */
export function starterPage(trainerName: string, avatarUrl: string): PageDoc {
  const hero = newBlock('hero', trainerName)
  const about = newBlock('about', trainerName)
  // The profile photo, only when it already lives in the bucket the page accepts
  if (avatarUrl.includes('/storage/v1/object/public/landing/') && about.type === 'about') {
    about.props.image = avatarUrl
  }
  return {
    theme: 'claro',
    accent: DEFAULT_ACCENT,
    whatsapp: '',
    instagram: '',
    blocks: [hero, about, newBlock('items'), newBlock('plans'), newBlock('contact')],
  }
}
