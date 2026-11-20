/**
 * Passerelle entre le moteur de règles et un orchestrateur externe (n8n, Make,
 * Zapier, Airflow). Le moteur reste la seule source des calculs : ce module ne
 * fait que résumer chaque étape et exposer son statut de validation, de façon
 * déterministe et documentée (docs/workflow/README.md).
 */

import type { Anomaly, Result } from './engine.ts'

export type StepId = 'L0' | 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6'
export type StepState = 'valide' | 'a_valider' | 'bloque'

export type StepPayload = {
  id: StepId
  libelle: string
  metier: string
  statut: StepState
  bloque: boolean
  motif: string | null
  indicateurs: Record<string, number | string | null>
  livrables: string[]
  anomalies: Anomaly[]
  suivant: { id: StepId; condition: string } | null
}

export type OrchestrationPayload = {
  runId: string
  runAt: string
  scenario: 'nominal' | 'perturbe'
  operation: {
    id: string
    flux: string
    produit: string
    acheteur: string
    incoterm: string
    quantite: number
    prix_unitaire: number
    devise: string
    valeur_totale: number
    taux_mad: number
  }
  executable: boolean
  etape_bloquante: StepId | null
  etapes: StepPayload[]
  synthese: {
    etapes_validees: number
    etapes_a_valider: number
    etapes_bloquees: number
    anomalies: number
    anomalies_bloquantes: number
    alertes: number
    entrees_journal: number
  }
  anomalies: Anomaly[]
  alertes: Result['alerts']
  journal: Result['logs']
}

const STEPS: { id: StepId; libelle: string; metier: string; livrables: string[] }[] = [
  { id: 'L0', libelle: 'Sourcing et sélection des partenaires', metier: 'Achats / développement', livrables: ['XLSX', 'CSV'] },
  { id: 'L1', libelle: 'Vérification des réglementations', metier: 'Conformité / import', livrables: ['DOCX', 'XLSX', 'CSV'] },
  { id: 'L2', libelle: 'Organisation logistique et documentaire', metier: 'Transport / exploitation', livrables: ['XLSX', 'CSV'] },
  { id: 'L3', libelle: 'Préparation douanière', metier: 'Déclarant / douane', livrables: ['DOCX', 'XLSX', 'JSON'] },
  { id: 'L4', libelle: 'Expédition et traçabilité', metier: 'Exploitant logistique', livrables: ['CSV', 'XLSX'] },
  { id: 'L5', libelle: 'Financement et gestion des risques', metier: 'Finance / risk manager', livrables: ['XLSX', 'CSV'] },
  { id: 'L6', libelle: 'Analyse post-opérationnelle', metier: 'Direction / contrôle de gestion', livrables: ['XLSX', 'CSV'] },
]

const CONDITIONS: Record<StepId, { id: StepId; condition: string } | null> = {
  L0: { id: 'L1', condition: 'score calculé : somme des poids = 100 %' },
  L1: { id: 'L2', condition: 'pièces obligatoires réunies, obligations sourcées' },
  L2: { id: 'L3', condition: 'offre retenue avec pièces transport complètes' },
  L3: { id: 'L4', condition: 'aucun contrôle douanier bloquant' },
  L4: { id: 'L5', condition: 'événements ordonnés et dédoublonnés' },
  L5: { id: 'L6', condition: 'exposition identifiée et couverture décidée' },
  L6: null,
}

const round2 = (n: number) => Math.round(n * 100) / 100

/** Statut d'une étape : dérivé des anomalies du moteur, jamais d'une appréciation libre. */
function stateOf(anomalies: Anomaly[], engineBlocked: boolean): StepState {
  if (engineBlocked || anomalies.some((a) => a.severity === 'bloquant')) return 'bloque'
  if (anomalies.some((a) => a.severity === 'majeur')) return 'a_valider'
  return 'valide'
}

function motifOf(anomalies: Anomaly[]): string | null {
  const ranked = [...anomalies].sort((a, b) => {
    const w = { bloquant: 0, majeur: 1, mineur: 2 }
    return w[a.severity] - w[b.severity]
  })
  if (!ranked.length) return null
  return ranked.map((a) => `${a.severity} · ${a.message} (${a.rule})`).join(' | ')
}

function indicateurs(result: Result): Record<StepId, Record<string, number | string | null>> {
  const { l0, l1, l2, l3, l4, l5, l6 } = result
  return {
    L0: {
      partenaires: l0.scores.length,
      meilleur_score: l0.ranking[0] ? round2(l0.ranking[0].final ?? 0) : null,
      meilleur_partenaire: l0.ranking[0]?.name ?? null,
      ecart_deuxieme: round2(l0.gap),
      poids_total: l0.weightSum,
      recommande: l0.recommended?.name ?? null,
    },
    L1: {
      obligations_applicables: l1.applicable,
      obligations_sourcees: l1.sourced,
      obligations_confirmees: l1.confirmed,
      a_verifier: l1.toVerify,
      pieces_fournies: l1.docsProvided,
      pieces_requises: l1.docsRequired,
      part_sourcee_pct: round2(l1.sourcedPct),
    },
    L2: {
      poids_taxable_kg: l2.taxableKg,
      offres_comparees: l2.offers.length,
      transport_retenu: l2.recommended.carrier,
      transport_eur: round2(l2.recommended.landed),
      economie_eur: round2(l2.saving),
      economie_pct: round2(l2.savingPct),
      pieces_fournies: l2.docsProvided,
      pieces_requises: l2.docsRequired,
    },
    L3: {
      valeur_douane_mad: round2(l3.customsValueMad),
      champs_exploitables: l3.fieldsCorrect,
      champs_total: l3.fieldsTotal,
      controles_conformes: l3.checks.filter((c) => c.status === 'conforme').length,
      controles_total: l3.checks.length,
      positions_candidates: l3.hsCandidates.length,
    },
    L4: {
      retard_h: round2(l4.delayH),
      transit_jours: round2(l4.transitDays),
      alertes: l4.alerts.length,
      incidents: l4.incidents,
      doublons: l4.duplicates.length,
      anomalie_sequence: l4.sequenceIssue ? 1 : 0,
    },
    L5: {
      couverture_pct: round2(l5.coveragePct),
      exposition_eur: round2(l5.exposure),
      risques_critiques: l5.criticalCount,
      risques_total: l5.risks.length,
      solution_retenue: l5.recommendedOption.id ?? null,
      cout_solution_eur: round2(l5.recommendedOption.cost),
    },
    L6: {
      cout_reel_eur: round2(l6.actualTotal),
      budget_eur: round2(l6.budgetTotal),
      ecart_pct: round2(l6.variancePct),
      marge_pct: round2(l6.marginPct),
      cout_unitaire_eur: round2(l6.costPerUnit),
      gain_temps_pct: round2(l6.timeSavedPct),
    },
  }
}

const BLOCKED_FLAG: Record<StepId, (r: Result) => boolean> = {
  L0: (r) => r.l0.blocked,
  L1: () => false,
  L2: () => false,
  L3: (r) => r.l3.blocked,
  L4: () => false,
  L5: () => false,
  L6: () => false,
}

export function toOrchestration(result: Result): OrchestrationPayload {
  const ind = indicateurs(result)
  const op = result.dataset.operation

  const etapes: StepPayload[] = STEPS.map((step) => {
    const anomalies = result.anomalies.filter((a) => a.step === step.id)
    const statut = stateOf(anomalies, BLOCKED_FLAG[step.id](result))
    return {
      ...step,
      statut,
      bloque: statut === 'bloque',
      motif: motifOf(anomalies),
      indicateurs: ind[step.id],
      anomalies,
      suivant: CONDITIONS[step.id],
    }
  })

  const bloquees = etapes.filter((e) => e.statut === 'bloque')
  const bloquantes = result.anomalies.filter((a) => a.severity === 'bloquant')

  return {
    runId: result.runId,
    runAt: result.runAt,
    scenario: result.dataset.scenario,
    operation: {
      id: op.id,
      flux: op.flow,
      produit: op.product,
      acheteur: op.buyer,
      incoterm: op.incoterm,
      quantite: op.invoiceQty,
      prix_unitaire: op.unitPrice,
      devise: op.currency,
      valeur_totale: round2(op.invoiceQty * op.unitPrice),
      taux_mad: op.rate,
    },
    executable: etapes.every((e) => e.statut !== 'bloque'),
    etape_bloquante: bloquees[0]?.id ?? null,
    etapes,
    synthese: {
      etapes_validees: etapes.filter((e) => e.statut === 'valide').length,
      etapes_a_valider: etapes.filter((e) => e.statut === 'a_valider').length,
      etapes_bloquees: bloquees.length,
      anomalies: result.anomalies.length,
      anomalies_bloquantes: bloquantes.length,
      alertes: result.alerts.length,
      entrees_journal: result.logs.length,
    },
    anomalies: result.anomalies,
    alertes: result.alerts,
    journal: result.logs,
  }
}

export const STEP_IDS: StepId[] = STEPS.map((s) => s.id)
