import { test } from 'node:test'
import assert from 'node:assert/strict'

import { runChain, summarize } from '../src/lib/engine.ts'
import { PROMPTS, RULES } from '../src/lib/dataset.ts'

test('engine: dataset declares 18 rules (5 blocking) and 7 prompts', () => {
  assert.equal(RULES.length, 18)
  assert.equal(RULES.filter((rule) => rule.blocking).length, 5)
  assert.equal(PROMPTS.length, 7)
})

test('engine: nominal scenario produces the canonical values', () => {
  const result = runChain('nominal')

  assert.equal(result.dataset.scenario, 'nominal')
  assert.equal(result.dataset.operation.id, 'EXP-2026-014')
  assert.equal(result.dataset.operation.qty, 1200)
  assert.equal(result.dataset.operation.unitPrice, 24)
  assert.equal(result.dataset.operation.grossKg, 500)
  assert.equal(result.dataset.operation.volumeM3, 7)

  assert.equal(result.l0.weightSum, 100)
  assert.equal(result.l0.blocked, false)
  assert.deepEqual(
    result.l0.ranking.map((partner) => `${partner.name}:${partner.final}`),
    ['Naturelle Distribution:93.5', 'Botanique & Co:84.1', 'Maison du Levant:62.7'],
  )
  assert.equal(result.l0.recommended?.name, 'Naturelle Distribution')

  assert.equal(result.l2.taxableKg, 2331)
  assert.equal(result.l2.recommended.carrier, 'Atlas Freight')
  assert.equal(result.l2.recommended.landed, 2501.7)
  assert.equal(result.l2.offers.find((offer) => offer.carrier === 'Maghreb Logistique')?.landed, 2618.67)
  assert.equal(result.l2.saving, 116.97)

  assert.equal(result.l3.customsValueMad, 312480)
  assert.equal(result.l3.fieldsCorrect, 12)
  assert.equal(result.l3.fieldsTotal, 16)
  assert.equal(result.l3.blocked, false)

  assert.equal(result.l4.delayH, 17.8)
  assert.equal(result.l4.transitDays, 8.1)
  assert.equal(result.l4.incidents, 2)
  assert.equal(result.l4.alerts.length, 3)
  assert.equal(result.l4.rows.length, 10)
  assert.equal(result.l4.sequenceIssue, null)
  assert.deepEqual(result.l4.duplicates, [])

  assert.equal(result.l5.coveragePct, 81.3)
  assert.equal(result.l5.exposure, 20160)
  assert.equal(result.l5.criticalCount, 0)
  assert.equal(result.l5.risks.length, 8)
  assert.equal(result.l5.recommendedOption.cost, 72)

  assert.equal(result.l6.budgetTotal, 3262)
  assert.equal(result.l6.actualTotal, 3300.2)
  assert.equal(result.l6.variancePct, 1.2)
  assert.equal(result.l6.marginPct, 50.2)
  assert.equal(result.l6.reconciled, true)
  assert.equal(result.l6.manualHours, 16)
  assert.equal(result.l6.autoHours, 2.1)
  assert.equal(result.l6.timeSavedPct, 86.9)

  assert.equal(result.anomalies.length, 4)
  assert.equal(result.alerts.length, 3)
  assert.equal(result.logs.length, 26)
  assert.deepEqual(summarize(result), { blocking: 0, major: 2, minor: 2, total: 4 })
})

test('engine: perturbed scenario triggers the documented guardrails', () => {
  const result = runChain('perturbe')

  assert.equal(result.dataset.scenario, 'perturbe')
  assert.equal(result.l0.blocked, true)
  assert.deepEqual(result.l0.ranking, [])

  assert.equal(result.l3.fieldsCorrect, 10)
  assert.equal(result.l3.fieldsTotal, 16)
  assert.equal(result.l3.blocked, true)
  assert.equal(result.l3.customsValueMad, 312480)

  assert.equal(result.l2.recommended.carrier, 'Maghreb Logistique')
  assert.equal(result.l2.offers.find((offer) => offer.carrier === 'Atlas Freight')?.landed, 2614.7)
  assert.equal(result.l2.offers.find((offer) => offer.carrier === 'Maghreb Logistique')?.landed, 2618.67)

  assert.equal(result.l4.rows.length, 11)
  assert.equal(result.l4.delayH, 17.8)
  assert.equal(result.l4.transitDays, 8.1)
  assert.equal(result.l4.incidents, 2)
  assert.equal(result.l4.alerts.length, 7)
  assert.deepEqual(result.l4.duplicates, ['EVT-005', 'EVT-006'])
  assert.match(result.l4.sequenceIssue ?? '', /EVT-011/)

  assert.equal(result.l5.coveragePct, 75)
  assert.equal(result.l5.exposure, 20160)
  assert.equal(result.l5.criticalCount, 1)
  assert.equal(result.l5.recommendedOption.cost, 72)

  assert.equal(result.l6.budgetTotal, 3262)
  assert.equal(result.l6.actualTotal, 3429.8)
  assert.equal(result.l6.variancePct, 5.1)
  assert.equal(result.l6.marginPct, 49.8)

  assert.equal(result.anomalies.length, 12)
  assert.equal(result.logs.length, 26)
  assert.deepEqual(summarize(result), { blocking: 2, major: 6, minor: 4, total: 12 })
})

test('engine: results are deterministic for the same scenario', () => {
  const stable = (scenario: 'nominal' | 'perturbe') => {
    const result = runChain(scenario)
    return {
      scenario: result.dataset.scenario,
      weightSum: result.l0.weightSum,
      blocked: result.l0.blocked,
      ranking: result.l0.ranking.map((partner) => partner.final),
      taxableKg: result.l2.taxableKg,
      recommended: result.l2.recommended.carrier,
      fields: `${result.l3.fieldsCorrect}/${result.l3.fieldsTotal}`,
      delayH: result.l4.delayH,
      duplicates: result.l4.duplicates,
      coveragePct: result.l5.coveragePct,
      criticalCount: result.l5.criticalCount,
      actualTotal: result.l6.actualTotal,
      marginPct: result.l6.marginPct,
      anomalies: result.anomalies.map((anomaly) => anomaly.id),
      logCount: result.logs.length,
      alertCount: result.alerts.length,
    }
  }

  assert.deepEqual(stable('nominal'), stable('nominal'))
  assert.deepEqual(stable('perturbe'), stable('perturbe'))
})
