/** Lowercase and without accents, so "biceps" finds "Bíceps". */
export function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

interface Searchable {
  nombre: string
  grupo_muscular: string
}

/**
 * Whether an exercise matches what was typed. Every word has to appear, in any
 * order, in the name or the muscle group: "press banca mancuernas" finds
 * "Press de banca con mancuernas".
 */
export function matchesSearch(exercise: Searchable, query: string): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const text = fold(`${exercise.nombre} ${exercise.grupo_muscular}`)
  return words.every(word => text.includes(word))
}

/** How many rows a list shows at first, and how many more each "Mostrar más" adds. */
export const LIST_STEP = 60
