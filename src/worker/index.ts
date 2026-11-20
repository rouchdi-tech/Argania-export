import { Hono } from 'hono'
import type { Scenario } from '../lib/dataset.ts'
import { runChain } from '../lib/engine.ts'
import { STEP_IDS, toOrchestration } from '../lib/orchestration.ts'

// The Worker in front of the static cockpit. The rules engine runs in the
// browser for the UI and here for automation callers (n8n, Make, scripts), so
// both surfaces always compute the same seven deliverables.
type Env = {
  ASSETS: Fetcher
  ARGANIA_TOKEN?: string
  ALLOWED_ORIGINS?: string
  ENVIRONMENT?: string
  NODE_ENV?: string
}

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8787',
  'http://127.0.0.1:8787',
]

const app = new Hono<{ Bindings: Env }>()

function configuredOrigins(env: Env): string[] {
  const configured = env.ALLOWED_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return configured && configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS
}

function isAllowedOrigin(origin: string, env: Env, requestUrl: string): boolean {
  if (configuredOrigins(env).includes(origin)) return true
  try {
    return new URL(origin).origin === new URL(requestUrl).origin
  } catch {
    return false
  }
}

function corsHeaders(c: { env: Env; req: { header: (name: string) => string | undefined; url: string } }): Record<string, string> {
  const origin = c.req.header('origin')
  if (!origin || !isAllowedOrigin(origin, c.env, c.req.url)) return {}
  return {
    'access-control-allow-origin': origin,
    vary: 'Origin',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type, x-argania-token',
  }
}

function isProduction(env: Env, requestUrl: string): boolean {
  if (env.ENVIRONMENT === 'production' || env.NODE_ENV === 'production') return true
  if (env.ENVIRONMENT === 'development' || env.NODE_ENV === 'development') return false
  try {
    const host = new URL(requestUrl).hostname
    return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1'
  } catch {
    return true
  }
}

function authorize(c: { env: Env; req: { header: (name: string) => string | undefined; url: string } }): { ok: true } | { ok: false; status: 401; error: string } {
  if (isProduction(c.env, c.req.url) && !c.env.ARGANIA_TOKEN) {
    return { ok: false, status: 401, error: 'ARGANIA_TOKEN requis en production' }
  }
  if (c.env.ARGANIA_TOKEN && c.req.header('x-argania-token') !== c.env.ARGANIA_TOKEN) {
    return { ok: false, status: 401, error: 'jeton invalide' }
  }
  return { ok: true }
}

function parseScenarioValue(value: unknown): Scenario | null {
  if (value === undefined || value === null) return 'nominal'
  return value === 'nominal' || value === 'perturbe' ? value : null
}

async function readJsonObject(c: { req: { text: () => Promise<string> } }): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false }> {
  const raw = await c.req.text()
  if (!raw.trim()) return { ok: true, value: {} }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return { ok: false }
  return { ok: true, value: parsed as Record<string, unknown> }
}

app.options('/api/*', (c) => c.body(null, 204, corsHeaders(c)))

app.get('/api/health', (c) => c.json({ ok: true, app: 'argania-chaine-import-export' }, 200, corsHeaders(c)))

/** Exécute la chaîne complète et renvoie le paquet d'orchestration. */
app.post('/api/chain', async (c) => {
  const auth = authorize(c)
  if (!auth.ok) return c.json({ error: auth.error }, auth.status, corsHeaders(c))

  const body = await readJsonObject(c)
  if (!body.ok) return c.json({ error: 'corps JSON invalide' }, 400, corsHeaders(c))

  const scenario = parseScenarioValue(body.value.scenario)
  if (!scenario) {
    return c.json({ error: `scénario invalide : ${String(body.value.scenario)}` }, 400, corsHeaders(c))
  }
  return c.json(toOrchestration(runChain(scenario)), 200, corsHeaders(c))
})

/** Exécute la chaîne et ne renvoie qu'une étape, pour un nœud n8n par étape. */
app.get('/api/chain/:step', (c) => {
  const auth = authorize(c)
  if (!auth.ok) return c.json({ error: auth.error }, auth.status, corsHeaders(c))

  const step = c.req.param('step').toUpperCase()
  if (!STEP_IDS.includes(step as (typeof STEP_IDS)[number])) {
    return c.json({ error: `étape inconnue : ${step}`, etapes: STEP_IDS }, 404, corsHeaders(c))
  }

  const scenario = parseScenarioValue(c.req.query('scenario'))
  if (!scenario) {
    return c.json({ error: `scénario invalide : ${String(c.req.query('scenario'))}` }, 400, corsHeaders(c))
  }

  const payload = toOrchestration(runChain(scenario))
  const etape = payload.etapes.find((e) => e.id === step)
  return c.json(
    {
      runId: payload.runId,
      runAt: payload.runAt,
      scenario: payload.scenario,
      operation: payload.operation,
      executable: payload.executable,
      etape_bloquante: payload.etape_bloquante,
      etape,
      journal: payload.journal.filter((row) => row.step === step),
    },
    200,
    corsHeaders(c),
  )
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404, corsHeaders(c)))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app