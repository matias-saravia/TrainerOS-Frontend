/** The user manual: a static page in public/manual, outside the app's routes. */
export const MANUAL_URL = '/manual/'

/**
 * Names a trainer's link may not take: trainer pages live at the root of the
 * site (/<slug>), so these are app routes or folders of public/.
 * Keep in step with private.reserved_slugs() in migration 00022.
 */
export const RESERVED_SLUGS: readonly string[] = [
  'admin', 'alumno', 'api', 'app', 'assets', 'auth', 'ayuda', 'blog', 'brand',
  'contacto', 'demo', 'login', 'manual', 'og', 'precios', 'privacidad',
  'registro', 'restablecer-contrasena', 'soporte', 'static', 't', 'terminos',
  'traineros', 'vista-alumno',
]

/** Whether a path segment can be a trainer's link. */
export function isTrainerSlug(value: string): boolean {
  const v = value.toLowerCase()
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(v) && !RESERVED_SLUGS.includes(v)
}
