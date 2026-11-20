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
}

const app = new Hono<{ Bindings: Env }>()

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-argania-token',
}

const guard = (c: { env: Env; req: { header: (n: string) => string | undefined } }) =>
  !c.env.ARGANIA_TOKEN || c.req.header('x-argania-token') === c.env.ARGANIA_TOKEN

const parseScenario = (value: unknown): Scenario => (value === 'perturbe' ? 'perturbe' : 'nominal')

app.options('/api/*', (c) => c.body(null, 204, CORS))

app.get('/api/health', (c) => c.json({ ok: true, app: 'argania-chaine-import-export' }, 200, CORS))

/** Exécute la chaîne complète et renvoie le paquet d'orchestration. */
app.post('/api/chain', async (c) => {
  if (!guard(c)) return c.json({ error: 'jeton invalide' }, 401, CORS)
  const body = await c.req.json().catch(() => ({} as Record<string, unknown>))
  const scenario = parseScenario((body as Record<string, unknown>)?.scenario)
  return c.json(toOrchestration(runChain(scenario)), 200, CORS)
})

/** Exécute la chaîne et ne renvoie qu'une étape, pour un nœud n8n par étape. */
app.get('/api/chain/:step', (c) => {
  if (!guard(c)) return c.json({ error: 'jeton invalide' }, 401, CORS)
  const step = c.req.param('step').toUpperCase()
  if (!STEP_IDS.includes(step as (typeof STEP_IDS)[number])) {
    return c.json({ error: `étape inconnue : ${step}`, etapes: STEP_IDS }, 404, CORS)
  }
  const scenario = parseScenario(c.req.query('scenario'))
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
    CORS,
  )
})

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404, CORS))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
