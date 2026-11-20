import { Hono } from 'hono'
import type { Scenario } from '../lib/dataset.ts'
import { runChain } from '../lib/engine.ts'
import { STEP_IDS, toOrchestration } from '../lib/orchestration.ts'
import { createRequestId } from '../lib/contract.ts'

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

function allowedOrigins(env: Env): string[] {
  const configured = env.ALLOWED_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
  return configured?.length ? configured : DEFAULT_ALLOWED_ORIGINS
}

function corsHeaders(c: { env: Env; req: { header: (name: string) => string | undefined } }): Record<string, string> {
  const origin = c.req.header('origin')
  if (!origin || !allowedOrigins(c.env).includes(origin)) return {}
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

function authorize(c: { env: Env; req: { header: (name: string) => string | undefined; url: string } }): { ok: true } | { ok: false; error: string } {
  if (isProduction(c.env, c.req.url) && !c.env.ARGANIA_TOKEN) {
    return { ok: false, error: 'ARGANIA_TOKEN requis en production' }
  }
  if (c.env.ARGANIA_TOKEN && c.req.header('x-argania-token') !== c.env.ARGANIA_TOKEN) {
    return { ok: false, error: 'jeton invalide' }
  }
  return { ok: true }
}

function parseScenario(value: unknown): Scenario | null {
  if (value === undefined || value === null) return 'nominal'
  return value === 'nominal' || value === 'perturbe' ? value : null
}

async function readJsonBody(c: { req: { text: () => Promise<string> } }): Promise<Record<string, unknown> | null> {
  const raw = await c.req.text()
  if (!raw.trim()) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return parsed as Record<string, unknown>
  } catch {
    return null
  }
}

app.options('/api/*', (c) => {
  const requestId = createRequestId()
  return c.body(null, 204, { ...corsHeaders(c), 'x-request-id': requestId })
})

app.get('/api/health', (c) => {
  const requestId = createRequestId()
  return c.json({ ok: true, app: 'argania-chaine-import-export', requestId }, 200, { ...corsHeaders(c), 'x-request-id': requestId })
})

/** Exécute la chaîne complète et renvoie le paquet d'orchestration. */
app.post('/api/chain', async (c) => {
  const auth = authorize(c)
  if (!auth.ok) {
    const requestId = createRequestId()
    return c.json({ error: auth.error, requestId }, 401, { ...corsHeaders(c), 'x-request-id': requestId })
  }

  const body = await readJsonBody(c)
  if (!body) {
    const requestId = createRequestId()
    return c.json({ error: 'corps JSON invalide', requestId }, 400, { ...corsHeaders(c), 'x-request-id': requestId })
  }

  const scenario = parseScenario(body.scenario)
  if (!scenario) {
    const requestId = createRequestId()
    return c.json({ error: `scénario invalide : ${String(body.scenario)}`, requestId }, 400, { ...corsHeaders(c), 'x-request-id': requestId })
  }
  const requestId = createRequestId()
  return c.json({ ...toOrchestration(runChain(scenario)), requestId }, 200, { ...corsHeaders(c), 'x-request-id': requestId })
})

/** Exécute la chaîne et ne renvoie qu'une étape, pour un nœud n8n par étape. */
app.get('/api/chain/:step', (c) => {
  const auth = authorize(c)
  if (!auth.ok) {
    const requestId = createRequestId()
    return c.json({ error: auth.error, requestId }, 401, { ...corsHeaders(c), 'x-request-id': requestId })
  }

  const step = c.req.param('step').toUpperCase()
  if (!STEP_IDS.includes(step as (typeof STEP_IDS)[number])) {
    const requestId = createRequestId()
    return c.json({ error: `étape inconnue : ${step}`, etapes: STEP_IDS, requestId }, 404, { ...corsHeaders(c), 'x-request-id': requestId })
  }

  const scenario = parseScenario(c.req.query('scenario'))
  if (!scenario) {
    const requestId = createRequestId()
    return c.json({ error: `scénario invalide : ${String(c.req.query('scenario'))}`, requestId }, 400, { ...corsHeaders(c), 'x-request-id': requestId })
  }

  const requestId = createRequestId()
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
      requestId,
    },
    200,
    { ...corsHeaders(c), 'x-request-id': requestId },
  )
})

app.all('/api/*', (c) => {
  const requestId = createRequestId()
  return c.json({ error: 'Not found', requestId }, 404, { ...corsHeaders(c), 'x-request-id': requestId })
})

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app