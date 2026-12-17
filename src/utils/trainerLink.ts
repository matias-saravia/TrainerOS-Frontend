// A trainer's public page lives at the root of the site: /<slug>.
// Students sign in at /<slug>/login. /t/<slug> is the old address and redirects there.

export function trainerPagePath(slug: string): string {
  return `/${slug}`
}

export function trainerLoginPath(slug: string): string {
  return `/${slug}/login`
}

/** The trainer's public page, as a full link to share. */
export function getTrainerLink(slug: string | null | undefined): string {
  return slug ? `${window.location.origin}${trainerPagePath(slug)}` : ''
}

/** Where students sign in, as a full link to share. */
export function getTrainerLoginLink(slug: string | null | undefined): string {
  return slug ? `${window.location.origin}${trainerLoginPath(slug)}` : ''
}
