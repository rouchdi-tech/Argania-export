import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { runChain } from '../src/lib/engine.ts'
import { toOrchestration } from '../src/lib/orchestration.ts'
import { validateOrchestrationPayload } from '../src/lib/contract.ts'

const normalize = (payload: ReturnType<typeof toOrchestration>) => {
  const clone = structuredClone(payload)
  clone.runId = '<run-id>'
  clone.runAt = '<run-at>'
  clone.alertes = clone.alertes.map(({ at, ...rest }) => ({ ...rest, at: '<timestamp>' }))
  clone.journal = clone.journal.map(({ at, ...rest }) => ({ ...rest, at: '<timestamp>' }))
  return JSON.parse(JSON.stringify(clone).replace(/RUN-\d{14}-[A-Z](?:-[A-Z0-9]+)?/g, '<run-id>'))
}

for (const scenario of ['nominal', 'perturbe'] as const) {
  test(`golden: ${scenario} orchestration payload is stable`, () => {
    const actual = normalize(toOrchestration(runChain(scenario)))
    const expected = JSON.parse(
      readFileSync(new URL(`./golden/orchestration-${scenario}.json`, import.meta.url), 'utf8'),
    )

    assert.deepEqual(actual, expected)
    assert.equal(validateOrchestrationPayload(actual).ok, true)
  })
}