import { test } from 'node:test'
import assert from 'node:assert/strict'

import { cx } from '../src/lib/cx.ts'
import { money, num, stamp } from '../src/lib/format.ts'
import { classifyUiState, severityTone, statusLabel, type UiState } from '../src/lib/uiState.ts'
import {
  createRequestId,
  isApiErrorResponse,
  isHealthResponse,
  isOrchestrationPayload,
  isScenario,
  isStepId,
  validateOrchestrationPayload,
} from '../src/lib/contract.ts'
import { runChain } from '../src/lib/engine.ts'
import { toOrchestration } from '../src/lib/orchestration.ts'
import app from '../src/worker/index.ts'

const origin = 'http://localhost:5173'
const env = {
  ASSETS: { fetch: async () => new Response('asset-body', { status: 200 }) },
  ALLOWED_ORIGINS: origin,
}

test('ui resilience: cx collapses empty/falsy parts', () => {
  assert.equal(cx(), '')
  assert.equal(cx('a', false, null, undefined, 'b'), 'a b')
  assert.equal(cx(false, null, undefined), '')
})

test('ui resilience: formatters handle empty and zero values', () => {
  assert.equal(stamp(''), '—')
  assert.equal(stamp('not-a-date'), 'not-a-date')
  assert.equal(money(0), '0,00 €')
  assert.equal(num(0), '0')
})

test('ui resilience: contract validators reject empty and malformed payloads', () => {
  assert.equal(isOrchestrationPayload(null), false)
  assert.equal(isOrchestrationPayload(undefined), false)
  assert.equal(isOrchestrationPayload({}), false)
  assert.equal(isOrchestrationPayload([]), false)
  assert.equal(validateOrchestrationPayload({}).ok, false)
  assert.equal(isApiErrorResponse(null), false)
  assert.equal(isApiErrorResponse({}), false)
  assert.equal(isApiErrorResponse({ error: 42 }), false)
  assert.equal(isHealthResponse(null), false)
  assert.equal(isHealthResponse({ ok: true }), false)
  assert.equal(isScenario(''), false)
  assert.equal(isScenario(null), false)
  assert.equal(isStepId(''), false)
  assert.equal(isStepId('L9'), false)
})

test('ui resilience: contract validators accept well-formed payloads', () => {
  const payload = toOrchestration(runChain('nominal'))
  assert.equal(isOrchestrationPayload(payload), true)
  assert.equal(validateOrchestrationPayload(payload).ok, true)
  assert.equal(isHealthResponse({ ok: true, app: 'argania-chaine-import-export' }), true)
  assert.equal(isApiErrorResponse({ error: 'boom' }), true)
  assert.equal(isScenario('nominal'), true)
  assert.equal(isStepId('L3'), true)
})

test('ui resilience: orchestration arrays are never null for UI iteration', () => {
  for (const scenario of ['nominal', 'perturbe'] as const) {
    const payload = toOrchestration(runChain(scenario))
    assert.ok(Array.isArray(payload.etapes))
    assert.ok(Array.isArray(payload.anomalies))
    assert.ok(Array.isArray(payload.alertes))
    assert.ok(Array.isArray(payload.journal))
    for (const step of payload.etapes) {
      assert.ok(Array.isArray(step.anomalies))
    }
  }
})

test('ui resilience: empty filtered collections do not throw', () => {
  const payload = toOrchestration(runChain('nominal'))
  const none = payload.alertes.filter((a) => a.severity === 'impossible')
  assert.deepEqual(none, [])
  assert.equal(none.length, 0)
  const emptyTimeline = payload.journal.filter((row) => row.step === 'L9').map((row) => row.step)
  assert.deepEqual(emptyTimeline, [])
})

test('ui resilience: request ids are non-empty and unique', () => {
  const a = createRequestId()
  const b = createRequestId()
  assert.equal(typeof a, 'string')
  assert.ok(a.length > 0)
  assert.notEqual(a, b)
})

test('ui resilience: worker empty body runs nominal chain', async () => {
  const response = await app.request(
    '/api/chain',
    { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '' },
    env,
  )
  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.scenario, 'nominal')
  assert.equal(payload.etapes.length, 7)
})

test('ui resilience: worker health endpoint reports ok', async () => {
  const response = await app.request('/api/health', { headers: { origin } }, env)
  assert.equal(response.status, 200)
  const payload = await response.json()
  assert.equal(payload.ok, true)
  assert.ok(typeof payload.requestId === 'string')
})

test('ui resilience: severityTone maps severity to pill tone', () => {
  assert.equal(severityTone('bloquant'), 'danger')
  assert.equal(severityTone('majeur'), 'warn')
  assert.equal(severityTone('mineur'), 'neutral')
  assert.equal(severityTone('unknown'), 'neutral')
})

test('ui resilience: statusLabel maps known and unknown statuses', () => {
  assert.equal(statusLabel('conforme'), 'ok')
  assert.equal(statusLabel('bloquant'), 'danger')
  assert.equal(statusLabel('inconnu'), 'neutral')
})

test('ui resilience: classifyUiState handles loading, error, empty, ready', () => {
  const loading: UiState<number> = classifyUiState({ loading: true, data: 42 })
  assert.equal(loading.status, 'loading')

  const errored: UiState<number> = classifyUiState({ error: 'boom', data: 42 })
  assert.equal(errored.status, 'error')
  if (errored.status === 'error') assert.equal(errored.error, 'boom')

  const emptyNull: UiState<number> = classifyUiState({ data: null })
  assert.equal(emptyNull.status, 'empty')

  const emptyArr: UiState<number[]> = classifyUiState({ data: [], isEmpty: (d) => d.length === 0 })
  assert.equal(emptyArr.status, 'empty')

  const ready: UiState<number> = classifyUiState({ data: 7 })
  assert.equal(ready.status, 'ready')
  if (ready.status === 'ready') assert.equal(ready.data, 7)
})