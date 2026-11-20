import { test } from 'node:test'
import assert from 'node:assert/strict'

import { runChain } from '../src/lib/engine.ts'
import { STEP_IDS, toOrchestration } from '../src/lib/orchestration.ts'

test('orchestration: nominal payload exposes the documented seven-step contract', () => {
  const payload = toOrchestration(runChain('nominal'))

  assert.match(payload.runId, /^RUN-/)
  assert.equal(payload.scenario, 'nominal')
  assert.equal(payload.etapes.length, 7)
  assert.deepEqual(STEP_IDS, ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6'])
  assert.equal(payload.executable, true)
  assert.equal(payload.etape_bloquante, null)

  assert.equal(payload.synthese.etapes_validees, 5)
  assert.equal(payload.synthese.etapes_a_valider, 2)
  assert.equal(payload.synthese.etapes_bloquees, 0)
  assert.equal(payload.synthese.anomalies, 4)
  assert.equal(payload.synthese.anomalies_bloquantes, 0)
  assert.equal(payload.synthese.alertes, 3)
  assert.equal(payload.synthese.entrees_journal, 26)

  const byId = Object.fromEntries(payload.etapes.map((step) => [step.id, step]))
  assert.equal(byId.L0.statut, 'valide')
  assert.equal(byId.L1.statut, 'a_valider')
  assert.equal(byId.L2.statut, 'valide')
  assert.equal(byId.L3.statut, 'a_valider')
  assert.equal(byId.L4.statut, 'valide')
  assert.equal(byId.L5.statut, 'valide')
  assert.equal(byId.L6.statut, 'valide')

  assert.equal(byId.L0.motif, null)
  assert.equal(byId.L3.indicateurs.champs_exploitables, 12)
  assert.equal(byId.L3.indicateurs.champs_total, 16)
  assert.equal(byId.L4.indicateurs.retard_h, 17.8)
  assert.equal(byId.L5.indicateurs.couverture_pct, 81.3)
  assert.equal(byId.L6.indicateurs.marge_pct, 50.2)

  assert.equal(payload.etapes[0].suivant?.id, 'L1')
  assert.equal(payload.etapes[6].suivant, null)
  assert.equal(payload.alertes.length, 3)
  assert.equal(payload.journal.length, 26)
  assert.ok(payload.etapes.every((step) => step.anomalies.every((anomaly) => anomaly.step === step.id)))
})

test('orchestration: perturbed payload marks L0 and L3 as blocking', () => {
  const payload = toOrchestration(runChain('perturbe'))

  assert.equal(payload.scenario, 'perturbe')
  assert.equal(payload.executable, false)
  assert.equal(payload.etape_bloquante, 'L0')

  assert.equal(payload.synthese.etapes_bloquees, 2)
  assert.equal(payload.synthese.anomalies, 12)
  assert.equal(payload.synthese.anomalies_bloquantes, 2)

  const blocked = payload.etapes.filter((step) => step.statut === 'bloque').map((step) => step.id)
  assert.deepEqual(blocked, ['L0', 'L3'])
  assert.match(payload.etapes.find((step) => step.id === 'L0')?.motif ?? '', /bloquant/)
  assert.equal(payload.etapes.find((step) => step.id === 'L3')?.indicateurs.champs_exploitables, 10)
  assert.equal(payload.etapes.find((step) => step.id === 'L5')?.indicateurs.couverture_pct, 75)
})