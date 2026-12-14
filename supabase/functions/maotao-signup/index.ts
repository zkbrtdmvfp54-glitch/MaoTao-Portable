// Only the hosted function creates accounts. The Auth identifier is internal,
// never a user's email, never accepted from clients and never used to send mail.
const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'apikey, content-type, x-client-info, authorization',
  'Cache-Control': 'no-store',
  'Content-Type': 'application/json'
}
const reply = (status: number, code: string) =>
  new Response(JSON.stringify({ code }), { status, headers })

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (req.method !== 'POST') return reply(405, 'method')
  if (!req.headers.get('content-type')?.toLowerCase().startsWith('application/json') ||
      Number(req.headers.get('content-length')) > 2048) return reply(400, 'invalid')
  let handle: string, password: string
  try {
    const data = await req.json()
    if (typeof data.handle !== 'string' || typeof data.password !== 'string') return reply(400, 'invalid')
    handle = data.handle.trim().toLowerCase()
    password = data.password
  } catch { return reply(400, 'invalid') }
  if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(handle)) return reply(400, 'handle')
  const encoder = new TextEncoder()
  if ([...password].length < 8 || encoder.encode(password).length > 72 ||
      !password.trim() || password.toLowerCase() === handle) return reply(400, 'weak')
  try {
    const base = Deno.env.get('SUPABASE_URL')
    const serverKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    if (!serverKey || !base) return reply(503, 'unavailable')
    const post = (path: string, data: object) => fetch(base + path, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { apikey: serverKey, Authorization: 'Bearer ' + serverKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
    // Keep only an hourly digest for throttling. No raw IP addresses or request bodies in our logs.
    const address = req.headers.get('cf-connecting-ip') ||
      req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'unknown'
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(Math.floor(Date.now()/3600000) + '|' + address))
    const p_bucket = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('')
    const limit = await post('/rest/v1/rpc/mt_signup_limit', { p_bucket })
    if (!limit.ok) return reply(503,'unavailable')
    if ((await limit.json()) !== true) return reply(429,'limited')
    const created = await post('/auth/v1/admin/users', {
      email: handle + '@accounts.maotao-desk.top', password, email_confirm: true,
      app_metadata: { maotao_handle: handle }
    })
    if (created.ok) {
      await created.body?.cancel()
      return reply(201, 'created')
    }
    const error = await created.json().catch(() => ({}))
    if (['email_exists','user_already_exists'].includes(error.error_code) || created.status === 409)
      return reply(409,'taken')
    if (error.error_code === 'weak_password') return reply(400,'weak')
    if (created.status === 429) return reply(429,'limited')
    return reply(503,'unavailable')
  } catch { return reply(503,'unavailable') }
})
