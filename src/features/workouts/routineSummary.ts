// A routine without a written description gets a summary in its place, so the
// trainer's lists show what it holds: "3 ejercicios · 16 min est." for a routine
// without days, "3 días · 14 ejercicios" for a weekly plan.

export function routineSummary(exercises: number, minutes: number): string {
  return `${exercises} ${exercises === 1 ? 'ejercicio' : 'ejercicios'} · ${minutes} min est.`
}

export function planSummary(days: number, exercises: number): string {
  return `${days} ${days === 1 ? 'día' : 'días'} · ${exercises} ${exercises === 1 ? 'ejercicio' : 'ejercicios'}`
}

/** Whether a description is one of those summaries rather than words of the trainer. */
export function isRoutineSummary(text: string | null | undefined): boolean {
  const clean = (text ?? '').trim()
  return /^\d+ ejercicios? · \d+ min est\.$/.test(clean) || /^\d+ días? · \d+ ejercicios?$/.test(clean)
}
