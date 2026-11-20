import { test } from 'node:test'
import assert from 'node:assert/strict'

import app from '../src/worker/index.ts'

const env = {
  ASSETS: {
    fetch: async () => new Response('asset-body', { status: 200 }),
  },
}

const protectedEnv = {
  ...env,
  ARGANIA_TOKEN: 'secret-token',
}

test('worker: health endpoint returns service status', async () => {
  const response = await app.request('/api/health', undefined, env)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), '*')
  assert.deepEqual(await response.json(), {
    ok: true,
    app: 'argania-chaine-import-export',
  })
})

test('worker: CORS preflight is accepted for API routes', async () => {
  const response = await app.request('/api/chain', { method: 'OPTIONS' }, env)
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS')
  assert.equal(response.headers.get('access-control-allow-headers'), 'content-type, x-argania-token')
})

test('worker: POST /api/chain runs the nominal chain', async () => {
  const response = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scenario: 'nominal' }),
    },
    env,
  )

  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.scenario, 'nominal')
  assert.equal(payload.etapes.length, 7)
  assert.equal(payload.executable, true)
  assert.equal(payload.etape_bloquante, null)
})

test('worker: POST /api/chain runs the perturbed chain', async () => {
  const response = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ scenario: 'perturbe' }),
    },
    env,
  )

  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.scenario, 'perturbe')
  assert.equal(payload.executable, false)
  assert.equal(payload.etape_bloquante, 'L0')
})

test('worker: GET /api/chain/:step returns one step and its journal rows', async () => {
  const response = await app.request('/api/chain/L3?scenario=nominal', undefined, env)
  assert.equal(response.status, 200)

  const payload = await response.json()
  assert.equal(payload.etape.id, 'L3')
  assert.equal(payload.etape.indicateurs.champs_exploitables, 12)
  assert.ok(Array.isArray(payload.journal))
  assert.ok(payload.journal.every((row: { step: string }) => row.step === 'L3'))
})

test('worker: unknown step returns 404', async () => {
  const response = await app.request('/api/chain/L9?scenario=nominal', undefined, env)
  assert.equal(response.status, 404)

  const payload = await response.json()
  assert.match(payload.error, /étape inconnue/)
})

test('worker: token guard rejects and accepts requests', async () => {
  const missing = await app.request('/api/chain', { method: 'POST' }, protectedEnv)
  assert.equal(missing.status, 401)
  assert.deepEqual(await missing.json(), { error: 'jeton invalide' })

  const accepted = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { 'x-argania-token': 'secret-token' },
    },
    protectedEnv,
  )
  assert.equal(accepted.status, 200)
})

test('worker: non-API routes fall back to static assets', async () => {
  const response = await app.request('/some-asset', undefined, env)
  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'asset-body')
})