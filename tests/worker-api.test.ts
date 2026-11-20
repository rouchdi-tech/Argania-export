import { test } from 'node:test'
import assert from 'node:assert/strict'

import app from '../src/worker/index.ts'

const origin = 'http://localhost:5173'
const env = {
  ASSETS: {
    fetch: async () => new Response('asset-body', { status: 200 }),
  },
  ALLOWED_ORIGINS: origin,
}

const protectedEnv = {
  ...env,
  ARGANIA_TOKEN: 'secret-token',
}

const productionEnv = {
  ...env,
  ENVIRONMENT: 'production',
}

test('worker: health endpoint returns service status with restricted CORS', async () => {
  const response = await app.request('/api/health', { headers: { origin } }, env)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  assert.ok(response.headers.get('x-request-id'))

  const payload = await response.json()
  assert.equal(payload.ok, true)
  assert.equal(payload.app, 'argania-chaine-import-export')
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: CORS preflight is accepted for allowed origins', async () => {
  const response = await app.request('/api/chain', { method: 'OPTIONS', headers: { origin } }, env)
  assert.equal(response.status, 204)
  assert.equal(response.headers.get('access-control-allow-origin'), origin)
  assert.equal(response.headers.get('access-control-allow-methods'), 'GET, POST, OPTIONS')
  assert.equal(response.headers.get('access-control-allow-headers'), 'content-type, x-argania-token')
  assert.ok(response.headers.get('x-request-id'))
})

test('worker: POST /api/chain runs the nominal chain', async () => {
  const response = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ scenario: 'nominal' }),
    },
    env,
  )

  assert.equal(response.status, 200)
  assert.ok(response.headers.get('x-request-id'))
  const payload = await response.json()
  assert.equal(payload.scenario, 'nominal')
  assert.equal(payload.etapes.length, 7)
  assert.equal(payload.executable, true)
  assert.equal(payload.etape_bloquante, null)
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: POST /api/chain runs the perturbed chain', async () => {
  const response = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ scenario: 'perturbe' }),
    },
    env,
  )

  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.scenario, 'perturbe')
  assert.equal(payload.executable, false)
  assert.equal(payload.etape_bloquante, 'L0')
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: GET /api/chain/:step returns one step and its journal rows', async () => {
  const response = await app.request('/api/chain/L3?scenario=nominal', { headers: { origin } }, env)
  assert.equal(response.status, 200)
  assert.ok(response.headers.get('x-request-id'))

  const payload = await response.json()
  assert.equal(payload.etape.id, 'L3')
  assert.equal(payload.etape.indicateurs.champs_exploitables, 12)
  assert.ok(Array.isArray(payload.journal))
  assert.ok(payload.journal.every((row: { step: string }) => row.step === 'L3'))
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: unknown step returns 404', async () => {
  const response = await app.request('/api/chain/L9?scenario=nominal', { headers: { origin } }, env)
  assert.equal(response.status, 404)

  const payload = await response.json()
  assert.match(payload.error, /étape inconnue/)
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: token guard rejects and accepts requests', async () => {
  const missing = await app.request('/api/chain', { method: 'POST' }, protectedEnv)
  assert.equal(missing.status, 401)
  const missingPayload = await missing.json()
  assert.equal(missingPayload.error, 'jeton invalide')
  assert.ok(typeof missingPayload.requestId === 'string')

  const accepted = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { 'x-argania-token': 'secret-token' },
    },
    protectedEnv,
  )
  assert.equal(accepted.status, 200)
  const acceptedPayload = await accepted.json()
  assert.ok(typeof acceptedPayload.requestId === 'string')
})

test('worker: production requires ARGANIA_TOKEN', async () => {
  const response = await app.request('/api/chain', { method: 'POST' }, productionEnv)
  assert.equal(response.status, 401)
  const payload = await response.json()
  assert.equal(payload.error, 'ARGANIA_TOKEN requis en production')
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: malformed JSON is rejected', async () => {
  const response = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: '{not json',
    },
    env,
  )
  assert.equal(response.status, 400)
  const payload = await response.json()
  assert.equal(payload.error, 'corps JSON invalide')
  assert.ok(typeof payload.requestId === 'string')
})

test('worker: invalid scenario values are rejected', async () => {
  const post = await app.request(
    '/api/chain',
    {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ scenario: 'unknown' }),
    },
    env,
  )
  assert.equal(post.status, 400)
  const postPayload = await post.json()
  assert.match(postPayload.error, /scénario invalide/)
  assert.ok(typeof postPayload.requestId === 'string')

  const get = await app.request('/api/chain/L3?scenario=unknown', { headers: { origin } }, env)
  assert.equal(get.status, 400)
  const getPayload = await get.json()
  assert.match(getPayload.error, /scénario invalide/)
  assert.ok(typeof getPayload.requestId === 'string')
})

test('worker: non-API routes fall back to static assets', async () => {
  const response = await app.request('/some-asset', undefined, env)
  assert.equal(response.status, 200)
  assert.equal(await response.text(), 'asset-body')
})