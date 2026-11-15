import { Hono } from 'hono'

// The Worker in front of the static cockpit. The whole rules engine runs in the
// browser and the deliverables are generated client-side, so the server only
// answers a health probe and serves the built assets.
type Env = {
  ASSETS: Fetcher
}

const app = new Hono<{ Bindings: Env }>()

app.get('/api/health', (c) => c.json({ ok: true, app: 'argania-chaine-import-export' }))

app.all('/api/*', (c) => c.json({ error: 'Not found' }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
