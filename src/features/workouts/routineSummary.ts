// A routine without a written description gets a summary in its place, so the
// trainer's lists show what it holds: "3 ejercicios · 16 min est."

export function routineSummary(exercises: number, minutes: number): string {
  return `${exercises} ${exercises === 1 ? 'ejercicio' : 'ejercicios'} · ${minutes} min est.`
}

/** Whether a description is one of those summaries rather than words of the trainer. */
export function isRoutineSummary(text: string | null | undefined): boolean {
  return /^\d+ ejercicios? · \d+ min est\.$/.test((text ?? '').trim())
}
