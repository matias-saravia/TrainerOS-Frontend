// Student access through the trainer's link. Step one takes the email and says
// what comes next: create a password (first visit), type it (it exists), sign up
// (an email the trainer did not load and nobody uses), or check the inbox.
// Step two creates the password on the first visit, or signs the student up.
// A sign-up stays unconfirmed until the student opens the link we email: an
// address nobody reads never gets an account that works.
//
// Whoever knows the email and the link can create the first password: that is the
// chosen trade-off, so it is only allowed for accounts that belong to this trainer
// alone, and the trainer can clear it from the panel. Any other account (a
// trainer's, or a student shared with another trainer) proves itself with its
// own password or with the email link.
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.112.4'

// One address, or several separated by commas. The first is the main one.
const APP_URLS = (Deno.env.get('APP_URL') ?? '')
  .split(',')
  .map(url => url.trim().replace(/\/$/, ''))
  .filter(Boolean)

function corsHeaders(appUrl: string) {
  return {
    'Access-Control-Allow-Origin': appUrl,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

const WINDOW_SECONDS = 15 * 60
const MAX_ATTEMPTS_PER_EMAIL = 10
// Higher: a whole gym can share one connection
const MAX_ATTEMPTS_PER_IP = 30

async function isWithinLimit(admin: SupabaseClient, key: string, limit: number) {
  const { data, error } = await admin.rpc('register_access_attempt', {
    p_key: key,
    p_limit: limit,
    p_window_seconds: WINDOW_SECONDS,
  })
  if (error) throw error
  return data === true
}

const MIN_PASSWORD = 8
// bcrypt ignores anything past 72 bytes
const MAX_PASSWORD = 72
const DATE = /^\d{4}-\d{2}-\d{2}$/

type Eligibility =
  | { kind: 'not_found' }
  | { kind: 'not_invited'; trainerId: string }
  | { kind: 'own'; userId: string }
  | { kind: 'shared' }

// Decides whether this email is a student of this trainer alone (its first
// password can be created here), one the trainer did not load, or an account
// that has to prove itself.
async function eligibility(admin: SupabaseClient, slug: string, email: string): Promise<Eligibility> {
  const { data: trainer } = await admin
    .from('profiles')
    .select('id')
    .eq('slug', slug)
    .eq('role', 'trainer')
    .maybeSingle()
  if (!trainer) return { kind: 'not_found' }

  const { data: client } = await admin
    .from('clients')
    .select('id, user_id')
    .eq('trainer_id', trainer.id)
    .eq('email', email)
    .maybeSingle()
  if (!client) return { kind: 'not_invited', trainerId: trainer.id }

  const { count: otherTrainers, error: countError } = await admin
    .from('clients')
    .select('id', { count: 'exact', head: true })
    .neq('trainer_id', trainer.id)
    .or(client.user_id ? `user_id.eq.${client.user_id},email.eq."${email}"` : `email.eq."${email}"`)
  if (countError) throw countError
  if (otherTrainers !== 0) return { kind: 'shared' }

  if (client.user_id) {
    // The email of a linked client can be edited: it must still be that account's
    const { data: linked, error: linkedError } = await admin.auth.admin.getUserById(client.user_id)
    if (linkedError) throw linkedError
    return linked.user.email?.toLowerCase() === email ? { kind: 'own', userId: client.user_id } : { kind: 'shared' }
  }

  // A brand new account is linked right away, so the password step finds it.
  // If the email already exists, it is someone else's account.
  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, email_confirm: true })
  if (createError) {
    if (createError.code === 'email_exists') return { kind: 'shared' }
    throw createError
  }
  const { error: linkError } = await admin
    .from('clients')
    .update({ user_id: created.user.id })
    .eq('id', client.id)
    .is('user_id', null)
  if (linkError) throw linkError
  return { kind: 'own', userId: created.user.id }
}

/** The account behind an email, if there is one: whether it has a password and is a trainer. */
async function accountState(admin: SupabaseClient, email: string) {
  const { data, error } = await admin.rpc('client_access_password_state', { p_email: email })
  if (error) throw error
  const row = data?.[0] as { user_id: string; has_password: boolean } | undefined
  if (!row) return null
  const { data: profile, error: profileError } = await admin.from('profiles').select('role').eq('id', row.user_id).maybeSingle()
  if (profileError) throw profileError
  const { data: auth, error: authError } = await admin.auth.admin.getUserById(row.user_id)
  if (authError) throw authError
  return {
    userId: row.user_id,
    hasPassword: row.has_password,
    isTrainer: profile?.role === 'trainer',
    confirmed: Boolean(auth.user.email_confirmed_at),
  }
}

/** Emails the link that confirms a sign-up; it brings the student back to the trainer's page. */
async function sendConfirmation(admin: SupabaseClient, appUrl: string, slug: string, email: string) {
  const { error } = await admin.auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${appUrl}/${slug}/login` } })
  if (error) {
    console.error('Confirmation email not sent:', error)
    return false
  }
  return true
}

async function hasPassword(admin: SupabaseClient, email: string) {
  return Boolean((await accountState(admin, email))?.hasPassword)
}

async function sendLink(admin: SupabaseClient, appUrl: string, slug: string, email: string) {
  const { error } = await admin.auth.signInWithOtp({ email, options: { emailRedirectTo: `${appUrl}/${slug}/login` } })
  if (error) throw error
  return { status: 'email_sent' }
}

// Step one: what the student sees after typing the email
async function checkEmail(admin: SupabaseClient, appUrl: string, slug: string, email: string) {
  const access = await eligibility(admin, slug, email)
  if (access.kind === 'not_found') return { status: 'not_found' }

  // Not on this trainer's list: a new person signs up; an existing student
  // account signs in and joins the trainer (claim_client_access)
  if (access.kind === 'not_invited') {
    const account = await accountState(admin, email)
    if (!account) return { status: 'register' }
    if (account.isTrainer) return { status: 'trainer_account' }
    // Signed up with a password and never opened the link
    if (!account.confirmed && account.hasPassword) return { status: 'confirm' }
    return account.hasPassword ? { status: 'password' } : sendLink(admin, appUrl, slug, email)
  }

  const account = await accountState(admin, email)
  if (account && !account.confirmed && account.hasPassword) return { status: 'confirm' }
  if (account?.hasPassword) return { status: 'password' }
  if (access.kind === 'own') return { status: 'create_password' }
  return sendLink(admin, appUrl, slug, email)
}

// Step two, first visit only: saves the password the student chose
async function createPassword(admin: SupabaseClient, slug: string, email: string, password: string) {
  const access = await eligibility(admin, slug, email)
  if (access.kind === 'not_found' || access.kind === 'not_invited') return { status: 'not_found' }
  if (access.kind !== 'own') return { error: 'not_allowed' }
  // Someone created it in the meantime: it has to be typed, not replaced
  if (await hasPassword(admin, email)) return { status: 'password' }

  const { error } = await admin.auth.admin.updateUserById(access.userId, { password })
  if (error) throw error
  return { status: 'ok' }
}

interface Signup {
  nombre: string
  apellido: string
  telefono: string | null
  fecha_nacimiento: string
  peso: number
  altura: number
  grasa_corporal: number | null
}

const toNumber = (value: unknown) => (value === null || value === undefined || value === '' ? null : Number(value))

/** Checks the data of a new student; returns it clean, or null if something is off. */
function readSignup(body: Record<string, unknown>): Signup | null {
  const nombre = String(body.nombre ?? '').trim()
  const apellido = String(body.apellido ?? '').trim()
  const telefono = String(body.telefono ?? '').trim() || null
  const fecha = String(body.fecha_nacimiento ?? '')
  const peso = toNumber(body.peso)
  const altura = toNumber(body.altura)
  const grasa = toNumber(body.grasa_corporal)

  const birth = new Date(`${fecha}T12:00:00Z`)
  const age = (Date.now() - birth.getTime()) / (365.25 * 86_400_000)
  const ok =
    nombre.length >= 1 && nombre.length <= 60 &&
    apellido.length >= 1 && apellido.length <= 60 &&
    (telefono === null || telefono.length <= 30) &&
    DATE.test(fecha) && !Number.isNaN(birth.getTime()) && age >= 10 && age <= 106 &&
    peso !== null && peso >= 20 && peso <= 350 &&
    altura !== null && altura >= 80 && altura <= 250 &&
    (grasa === null || (grasa >= 2 && grasa <= 60))
  if (!ok) return null
  return { nombre, apellido, telefono, fecha_nacimiento: fecha, peso: peso!, altura: altura!, grasa_corporal: grasa }
}

// Sign-up from the link: a new student of this trainer, with an account and a
// password. The client row goes in first, so the new account starts as a student.
async function register(admin: SupabaseClient, appUrl: string, slug: string, email: string, password: string, data: Signup, today: string) {
  const access = await eligibility(admin, slug, email)
  if (access.kind === 'not_found') return { status: 'not_found' }
  // Already on the list, or the email has an account: back to the normal entry
  if (access.kind !== 'not_invited' || (await accountState(admin, email))) return { status: 'exists' }

  const { data: client, error: insertError } = await admin
    .from('clients')
    .insert({
      trainer_id: access.trainerId,
      email,
      nombre: data.nombre,
      apellido: data.apellido,
      telefono: data.telefono,
      fecha_nacimiento: data.fecha_nacimiento,
      altura: data.altura,
      peso_inicial: data.peso,
      grasa_corporal: data.grasa_corporal,
      nuevo: true,
    })
    .select('id')
    .single()
  if (insertError) {
    // One email per trainer: someone signed up with it a moment ago
    if (insertError.code === '23505') return { status: 'exists' }
    throw insertError
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: false,
    user_metadata: { nombre: data.nombre, apellido: data.apellido },
  })
  if (createError) {
    await admin.from('clients').delete().eq('id', client.id)
    if (createError.code === 'email_exists') return { status: 'exists' }
    throw createError
  }

  const { error: linkError } = await admin.from('clients').update({ user_id: created.user.id }).eq('id', client.id)
  if (linkError) throw linkError

  // The sign-up weight starts the student's weight log
  const { error: weightError } = await admin.from('body_weights').insert({ client_id: client.id, fecha: today, kg: data.peso })
  if (weightError) console.error('First body weight not saved:', weightError)

  // The student enters once they open the link; until then, sign-in is refused
  const sent = await sendConfirmation(admin, appUrl, slug, email)
  return { status: 'confirm', sent }
}

// Only for an unconfirmed student of this trainer: a trainer's link never mails
// someone who is not theirs. Others get the same answer as a failed send, so the
// reply does not tell whose student an address is.
async function resendConfirmation(admin: SupabaseClient, appUrl: string, slug: string, email: string) {
  const { data: trainer, error: trainerError } = await admin
    .from('profiles')
    .select('id')
    .eq('slug', slug)
    .eq('role', 'trainer')
    .maybeSingle()
  if (trainerError) throw trainerError
  if (!trainer) return { status: 'not_found' }

  const account = await accountState(admin, email)
  if (!account || account.confirmed) return { status: 'exists' }

  const { count, error: clientError } = await admin
    .from('clients')
    .select('id', { count: 'exact', head: true })
    .eq('trainer_id', trainer.id)
    .eq('user_id', account.userId)
  if (clientError) throw clientError
  if (!count) return { status: 'confirm', sent: false }

  return { status: 'confirm', sent: await sendConfirmation(admin, appUrl, slug, email) }
}

Deno.serve(async req => {
  const origin = req.headers.get('origin') ?? ''
  const appUrl = APP_URLS.includes(origin) ? origin : (APP_URLS[0] ?? '')

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders(appUrl), 'Content-Type': 'application/json' },
    })

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(appUrl) })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  let slug: string
  let email: string
  let action: string
  let password: string
  let signup: Signup | null = null
  let today = new Date().toISOString().slice(0, 10)
  try {
    const body = await req.json()
    slug = String(body.slug ?? '').trim().toLowerCase()
    email = String(body.email ?? '').trim().toLowerCase()
    action = String(body.action ?? 'check')
    password = typeof body.password === 'string' ? body.password : ''
    if (action === 'register') {
      signup = readSignup(body.datos ?? {})
      // The student's own date, which can be a day off from the server's
      if (typeof body.hoy === 'string' && DATE.test(body.hoy)) today = body.hoy
    }
  } catch {
    return json({ error: 'invalid_body' }, 400)
  }

  if (!['check', 'create_password', 'register', 'resend'].includes(action)) return json({ error: 'invalid_input' }, 400)
  if (action === 'register' && !signup) return json({ error: 'invalid_signup' }, 400)
  if ((action === 'create_password' || action === 'register') && (password.length < MIN_PASSWORD || new TextEncoder().encode(password).length > MAX_PASSWORD)) {
    return json({ error: 'invalid_password' }, 400)
  }

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || !/^[^\s@"]+@[^\s@"]+\.[^\s@"]+$/.test(email)) {
    return json({ error: 'invalid_input' }, 400)
  }

  try {
    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false, autoRefreshToken: false } },
    )

    // cf-connecting-ip is set by the platform; x-forwarded-for can be sent by the caller
    const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim()
    const withinLimits =
      (await isWithinLimit(admin, `email:${email}`, MAX_ATTEMPTS_PER_EMAIL)) &&
      (!ip || (await isWithinLimit(admin, `ip:${ip}`, MAX_ATTEMPTS_PER_IP)))
    if (!withinLimits) return json({ error: 'rate_limited' }, 429)

    if (action === 'register') {
      return json(await register(admin, appUrl, slug, email, password, signup!, today))
    }
    if (action === 'resend') {
      return json(await resendConfirmation(admin, appUrl, slug, email))
    }
    if (action === 'create_password') {
      const result = await createPassword(admin, slug, email, password)
      return json(result, 'error' in result ? 403 : 200)
    }
    return json(await checkEmail(admin, appUrl, slug, email))
  } catch (err) {
    console.error('Access request failed:', err)
    return json({ error: 'access_failed' }, 500)
  }
})
