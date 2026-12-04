/**
 * Feuilles Excel des livrables : sept fiches métier, fiches techniques
 * d’automatisation, jeux de données, prompts et règles, journaux, comparatif.
 * Chaque classeur est produit à partir du run réel du moteur.
 */
import type { Result } from '../../src/lib/engine'
import {
  BENCHMARK,
  COMPANY,
  FIELDS,
  HYPOTHESES,
  PROMPTS,
  RULES,
  SCENARIOS,
  getDataset,
} from '../../src/lib/dataset'
import { STEPS } from '../../src/lib/steps'
import type { SheetSpec } from '../../src/lib/xlsx'
import { blocking, ficheRows, operationRows, statutOf, VALUES } from './docs'
import { GENERATED_AT } from './clock'

const { eur, mad, pct, dec, int, dateFr } = VALUES
const num = (v: number | null | undefined, digits = 2) => (v === null || v === undefined ? '' : Number(v.toFixed(digits)))

const MENTION = 'Données estimatives et fictives — document préparatoire, non officiel.'

function entete(step: string, r: Result): SheetSpec {
  const meta = STEPS.find((s) => s.code === step)!
  return {
    name: 'En-tête',
    widths: [34, 86],
    header: ['Rubrique', 'Valeur'],
    rows: [
      ['Opération', r.dataset.operation.id],
      ['Flux', r.dataset.operation.flow],
      ['Entreprise', COMPANY.name],
      ['Produit', r.dataset.operation.product],
      ['Acheteur', r.dataset.operation.buyer],
      ['Incoterms 2020', r.dataset.operation.incoterm],
      ['Étape', `${step} — ${meta.title}`],
      ['Propriétaire du livrable', meta.owner],
      ['Livrable', meta.deliverable],
      ['Statut calculé', statutOf(r, step)],
      ['Indicateur suivi', meta.indicator],
      ['Scénario', r.dataset.scenario],
      ['Run', r.runId],
      ['Exécuté le', dateFr(r.runAt)],
      ['Anomalies de l’étape', String(r.anomalies.filter((a) => a.step === step).length)],
      ['Mention', MENTION],
    ],
  }
}

// ------------------------------------------------------------------ L0

export function l0Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  const top = r.l0.ranking[0]
  return [
    entete('L0', r),
    {
      name: 'Synthèse',
      widths: [40, 80],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Partenaires comparés', String(ds.partners.length)],
        ['Critères pondérés', String(ds.criteria.length)],
        ['Somme des poids', `${r.l0.weightSum} %`],
        ['Meilleur score', top ? `${top.name} — ${dec(top.final ?? 0, 1)}/100` : 'non calculé (garde-fou)'],
        ['Écart avec le deuxième', `${dec(r.l0.gap, 1)} points`],
        ['Recommandation du moteur', r.l0.recommended?.name ?? 'aucune (run bloqué)'],
        ['Décision humaine', r.l0.decision.choice],
        ['Décision prise par', `${r.l0.decision.by} le ${r.l0.decision.at}`],
        ['Justification', r.l0.decision.justification],
      ],
    },
    {
      name: 'Critères',
      widths: [8, 40, 12, 14, 60],
      header: ['Id', 'Critère', 'Poids %', 'Type', 'Échelle'],
      rows: ds.criteria.map((c) => [c.id, c.label, c.weight, c.kind, c.scale]),
    },
    {
      name: 'Partenaires',
      widths: [8, 30, 14, 12, 13, 15, 11, 12, 12, 13, 50],
      header: ['Id', 'Partenaire', 'Ville', 'Pays', 'Prix EUR', 'Volume annuel', 'Solidité', 'Conformité', 'Logistique', 'Notoriété', 'Note'],
      rows: ds.partners.map((p) => [
        p.id,
        p.name,
        p.city,
        p.country,
        num(p.price),
        p.volume,
        p.ratings.solidite,
        p.ratings.conformite,
        p.ratings.logistique,
        p.ratings.notoriete,
        p.note,
      ]),
    },
    {
      name: 'Scores détaillés',
      widths: [30, 34, 10, 11, 12],
      header: ['Partenaire', 'Critère', 'Poids %', 'Note 0–5', 'Pondéré'],
      rows: r.l0.scores.flatMap((s) =>
        s.parts.map((part) => [s.name, part.criterion, part.weight, num(part.score), num(part.weighted)]),
      ),
    },
    {
      name: 'Classement',
      widths: [8, 30, 14, 16],
      header: ['Rang', 'Partenaire', 'Score /100', 'Écart au 1er'],
      rows: r.l0.ranking.map((s, i) => [i + 1, s.name, num(s.final, 1), num((r.l0.ranking[0].final ?? 0) - (s.final ?? 0), 1)]),
    },
    {
      name: 'Décision',
      widths: [26, 90],
      header: ['Rubrique', 'Contenu'],
      rows: [
        ['Choix retenu', r.l0.decision.choice],
        ['Justification', r.l0.decision.justification],
        ['Décideurs', r.l0.decision.by],
        ['Date', r.l0.decision.at],
        ['Règle de garde-fou', 'RG-L0-01 — Σ poids = 100 %, sinon aucun score n’est diffusé'],
      ],
    },
  ]
}

// ------------------------------------------------------------------ L1

export function l1Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L1', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Obligations applicables', String(r.l1.applicable)],
        ['Obligations sourcées', `${r.l1.sourced} (${pct(r.l1.sourcedPct)})`],
        ['Obligations confirmées', String(r.l1.confirmed)],
        ['Obligations à vérifier', String(r.l1.toVerify)],
        ['Obligations non sourcées', r.l1.unsourced.join(', ') || 'aucune'],
        ['Pièces obligatoires disponibles', `${r.l1.docsProvided}/${r.l1.docsRequired}`],
        ['Pièces manquantes', r.l1.missingDocs.map((d) => d.label).join(' · ') || 'aucune'],
        ['Statut du livrable', statutOf(r, 'L1')],
      ],
    },
    {
      name: 'Obligations',
      widths: [6, 46, 22, 30, 26, 13, 20, 13, 40],
      header: ['Id', 'Obligation', 'Autorité', 'Document exigé', 'Source', 'Date source', 'Version', 'Statut', 'Action'],
      rows: ds.compliance.map((c) => [c.id, c.obligation, c.authority, c.document, c.source, c.sourceDate || '—', c.version, c.status, c.action]),
    },
    {
      name: 'Check-list',
      widths: [6, 40, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.complianceDocs.map((p) => [p.id, p.label, p.required ? 'oui' : 'non', p.provided ? 'oui' : 'non', p.owner, p.note ?? '']),
    },
  ]
}

// ------------------------------------------------------------------ L2

export function l2Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L2', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Offres comparées', String(r.l2.offers.length)],
        ['Poids taxable', `${int.format(r.l2.taxableKg)} kg — max(poids brut ; volume × 333)`],
        ['Offre retenue', `${r.l2.recommended.carrier} — ${eur(r.l2.recommended.landed)}`],
        ['Écart avec l’offre suivante', `${eur(r.l2.saving)} (${pct(r.l2.savingPct)})`],
        ['Motif de l’arbitrage', r.l2.reason],
        ['Pièces transport disponibles', `${r.l2.docsProvided}/${r.l2.docsRequired}`],
        ['Pièces manquantes', r.l2.missingDocs.map((d) => d.label).join(' · ') || 'aucune'],
        ['Statut du livrable', statutOf(r, 'L2')],
      ],
    },
    {
      name: 'Cotations',
      widths: [6, 24, 34, 30, 10, 10, 12, 22, 11, 12, 11, 12, 13, 10, 9],
      header: ['Id', 'Transporteur', 'Mode', 'Itinéraire', 'Transit j', 'Validité j', 'Sous-total', 'Surcharge', 'Montant', 'Fret', 'Assurance', 'Possession', 'Coût complet', 'EUR/kg', 'Éligible'],
      rows: r.l2.offers.map((o) => [
        o.id,
        o.carrier,
        o.mode,
        ds.quotes.find((q) => q.id === o.id)?.routing ?? '',
        o.days,
        o.validityDays,
        num(o.subtotal),
        o.surchargeLabel,
        num(o.surchargeAmount),
        num(o.freight),
        num(o.insurance),
        num(o.possession),
        num(o.landed),
        num(o.perKg),
        o.eligible ? 'oui' : 'non',
      ]),
    },
    {
      name: 'Détail des lignes',
      widths: [24, 40, 12, 44],
      header: ['Transporteur', 'Ligne', 'Montant EUR', 'Note'],
      rows: r.l2.offers.flatMap((o) => o.lines.map((l) => [o.carrier, l.label, num(l.amount), l.note ?? ''])),
    },
    {
      name: 'Pièces transport',
      widths: [6, 42, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.logisticsDocs.map((p) => [p.id, p.label, p.required ? 'oui' : 'non', p.provided ? 'oui' : 'non', p.owner, p.note ?? '']),
    },
    {
      name: 'Paramètres',
      widths: [40, 20, 60],
      header: ['Paramètre', 'Valeur', 'Origine'],
      rows: [
        ['Poids taxable = max(poids brut ; volume × 333)', `${int.format(r.l2.taxableKg)} kg`, 'RG-L2-01 — 1 m³ = 333 kg'],
        ['Assurance ad valorem', '0,35 %', 'Hypothèse de travail (L2 / L5)'],
        ['Coût de possession', '8 % par an', 'Hypothèse de trésorerie'],
        ['Seuil d’arbitrage coût / délai', '2 %', 'RG-L2-03 — en deçà, la rapidité tranche'],
        ['Délai contractuel', `${ds.operation.deadlineDays} jours`, 'Commande acheteur'],
      ],
    },
  ]
}

// ------------------------------------------------------------------ L3

export function l3Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L3', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Valeur facture', eur(r.l3.invoiceTotal)],
        ['Taux de change retenu', `${dec(ds.operation.rate)} MAD/EUR (hypothèse)`],
        ['Valeur en douane', mad(r.l3.customsValueMad)],
        ['Champs exploitables', `${r.l3.fieldsCorrect}/${r.l3.fieldsTotal}`],
        ['Champs à lever', r.l3.missingFields.join(' · ') || 'aucun'],
        ['Contrôles conformes', `${r.l3.checks.filter((c) => c.status === 'conforme').length}/${r.l3.checks.length}`],
        ['Contrôles bloquants', String(r.l3.checks.filter((c) => c.status === 'bloquant').length)],
        ['Positions tarifaires candidates', r.l3.hsCandidates.join(' / ')],
        ['Statut du livrable', statutOf(r, 'L3')],
        ['Nature du document', 'Fiche préparatoire — aucune déclaration déposée (RG-L3-03)'],
      ],
    },
    {
      name: 'Champs douaniers',
      widths: [18, 34, 34, 20, 14],
      header: ['Clé', 'Libellé', 'Valeur', 'Origine', 'Statut'],
      rows: ds.customs.map((f) => [f.key, f.label, f.value, f.origin, f.status]),
    },
    {
      name: 'Contrôles',
      widths: [6, 44, 12, 60, 12],
      header: ['Id', 'Contrôle', 'Statut', 'Détail', 'Règle'],
      rows: r.l3.checks.map((c) => [c.id, c.label, c.status, c.detail, c.rule]),
    },
    {
      name: 'Positions tarifaires',
      widths: [60, 40],
      header: ['Position candidate', 'Statut'],
      rows: r.l3.hsCandidates.map((h) => [h, 'à valider par un expert tarifaire']),
    },
  ]
}

export function l3Json(r: Result) {
  const ds = r.dataset
  return {
    operation: ds.operation.id,
    run: r.runId,
    nature: 'Fiche douanière préparatoire — document de travail interne, aucune DUM déposée',
    statut: statutOf(r, 'L3'),
    valeur: {
      facture_eur: r.l3.invoiceTotal,
      taux_mad_eur: ds.operation.rate,
      valeur_douane_mad: r.l3.customsValueMad,
    },
    champs: ds.customs.map((f) => ({ cle: f.key, libelle: f.label, valeur: f.value, origine: f.origin, statut: f.status })),
    controles: r.l3.checks,
    positions_candidates: r.l3.hsCandidates,
    anomalies: r.anomalies.filter((a) => a.step === 'L3'),
    mention: 'Données estimatives et fictives ; aucune conformité affirmée.',
  }
}

// ------------------------------------------------------------------ L4

export function l4Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L4', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Événements reçus', String(ds.events.length)],
        ['Doublons ignorés', r.l4.duplicates.join(', ') || 'aucun'],
        ['Anomalie de séquence', r.l4.sequenceIssue ?? 'aucune'],
        ['Retard final', `${dec(r.l4.delayH, 1)} h`],
        ['Transit réel', `${dec(r.l4.transitDays, 1)} jours`],
        ['Livraison constatée', r.l4.delivered ? 'oui' : 'non'],
        ['Incidents', String(r.l4.incidents)],
        ['Preuve de réception', r.l4.proof || 'absente'],
        ['Réserves', r.l4.reserves],
        ['Alertes émises', String(r.l4.alerts.length)],
        ['Statut du livrable', statutOf(r, 'L4')],
      ],
    },
    {
      name: 'Journal d’événements',
      widths: [10, 20, 30, 32, 14, 12, 40, 10, 22],
      header: ['Id', 'Horodatage', 'Lieu', 'Statut', 'Source', 'Type', 'Note', 'Retard h', 'Signal'],
      rows: r.l4.rows.map((e) => [e.id, dateFr(e.at), e.place, e.status, e.source, e.kind, e.note ?? '', num(e.delayH, 1), e.flag ?? '']),
    },
    {
      name: 'Anomalies',
      widths: [14, 8, 10, 70, 14],
      header: ['Anomalie', 'Étape', 'Sévérité', 'Message', 'Règle'],
      rows: r.anomalies.map((a) => [a.id, a.step, a.severity, a.message, a.rule]),
    },
    {
      name: 'Alertes',
      widths: [10, 8, 10, 34, 60, 20],
      header: ['Alerte', 'Étape', 'Sévérité', 'Titre', 'Détail', 'Horodatage'],
      rows: r.alerts.map((a) => [a.id, a.step, a.severity, a.title, a.detail, dateFr(a.at)]),
    },
  ]
}

export function l4Csv(r: Result) {
  const header = ['id', 'horodatage', 'lieu', 'statut', 'source', 'type', 'note', 'retard_h', 'signal']
  const rows = r.l4.rows.map((e) => [e.id, e.at, e.place, e.status, e.source, e.kind, e.note ?? '', e.delayH ?? '', e.flag ?? ''])
  return { header, rows }
}

// ------------------------------------------------------------------ L5

export function l5Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L5', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Risques identifiés', String(r.l5.risks.length)],
        ['Risques critiques', String(r.l5.criticalCount)],
        ['Taux de couverture', pct(r.l5.coveragePct)],
        ['Exposition (70 % de la valeur)', eur(r.l5.exposure)],
        ['Instrument recommandé', `${r.l5.recommendedOption.label} — ${eur(r.l5.recommendedOption.cost)}`],
        ['Pièces de paiement manquantes', r.l5.missingDocs.map((d) => d.label).join(' · ') || 'aucune'],
        ['Statut du livrable', statutOf(r, 'L5')],
      ],
    },
    {
      name: 'Registre des risques',
      widths: [7, 34, 16, 9, 10, 10, 12, 40, 13, 13],
      header: ['Id', 'Risque', 'Famille', 'Proba', 'Gravité', 'Criticité', 'Niveau', 'Mesure de réduction', 'Couverture', 'Propriétaire'],
      rows: r.l5.risks.map((k) => [k.id, k.label, k.family, k.probability, k.gravity, k.criticality, k.level, k.measure, k.coverage, k.owner]),
    },
    {
      name: 'Paiement',
      widths: [7, 40, 9, 12, 10, 30, 50, 12],
      header: ['Id', 'Instrument', 'Taux %', 'Coût EUR', 'Sécurité', 'Délai', 'Note', 'Recommandé'],
      rows: r.l5.options.map((o) => [
        o.id,
        o.label,
        num(o.costRate * 100, 3),
        num(o.cost),
        o.security,
        o.delay,
        o.note,
        o.id === r.l5.recommendedOption.id ? 'oui' : '',
      ]),
    },
    {
      name: 'Pièces paiement',
      widths: [6, 42, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.paymentDocs.map((p) => [p.id, p.label, p.required ? 'oui' : 'non', p.provided ? 'oui' : 'non', p.owner, p.note ?? '']),
    },
  ]
}

// ------------------------------------------------------------------ L6

export function l6Sheets(r: Result): SheetSpec[] {
  const ds = r.dataset
  return [
    entete('L6', r),
    {
      name: 'Synthèse',
      widths: [38, 82],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Budget prévu', eur(r.l6.budgetTotal)],
        ['Coûts réalisés', eur(r.l6.actualTotal)],
        ['Écart', `${eur(r.l6.variance)} (${pct(r.l6.variancePct)})`],
        ['Chiffre d’affaires', eur(r.l6.revenue)],
        ['Coût des marchandises', eur(r.l6.cogs)],
        ['Marge nette', `${eur(r.l6.margin)} (${pct(r.l6.marginPct)})`],
        ['Coût par flacon', eur(r.l6.costPerUnit)],
        ['Transit prévu / réel', `${dec(r.l6.transitPlanned, 1)} j / ${dec(r.l6.transitReal, 1)} j`],
        ['Incidents', String(r.l6.incidents)],
        ['Réconciliation', r.l6.reconciled ? 'vérifiée' : 'refusée'],
        ['Temps de production', `${dec(r.l6.manualHours, 1)} h → ${dec(r.l6.autoHours, 1)} h (${pct(r.l6.timeSavedPct)})`],
        ['Statut du livrable', statutOf(r, 'L6')],
      ],
    },
    {
      name: 'Budget vs réel',
      widths: [6, 38, 12, 12, 12, 11, 11, 40],
      header: ['Id', 'Poste', 'Budget EUR', 'Réel EUR', 'Écart EUR', 'Écart %', 'Signalé', 'Note'],
      rows: r.l6.lines.map((l) => [l.id, l.label, num(l.budget), num(l.actual), num(l.variance), num(l.variancePct, 1), l.flagged ? 'oui' : '', l.note]),
    },
    {
      name: 'KPI',
      widths: [40, 20, 20, 40],
      header: ['KPI', 'Valeur', 'Cible', 'Commentaire'],
      rows: [
        ['Coût total de l’opération', eur(r.l6.actualTotal), eur(r.l6.budgetTotal), 'Budget de référence L6'],
        ['Écart budgétaire', pct(r.l6.variancePct), '≤ 10 %', 'Seuil RG-L6-02 avant signalement'],
        ['Marge nette', pct(r.l6.marginPct), '≥ 45 %', 'Marge après coûts logistiques'],
        ['Coût par flacon', eur(r.l6.costPerUnit), '≤ 3 EUR', 'Coûts logistiques rapportés à la quantité'],
        ['Transit réel', `${dec(r.l6.transitReal, 1)} j`, `${r.l6.transitPlanned} j`, 'Délai contractuel de 8 jours'],
        ['Gain de temps', pct(r.l6.timeSavedPct), '—', 'Estimation, voir livrable 09'],
      ],
    },
    {
      name: 'Plan d’amélioration',
      widths: [6, 26, 60, 26, 16, 14],
      header: ['Id', 'Levier', 'Action', 'Gain attendu', 'Responsable', 'Échéance'],
      rows: ds.improvement.map((a) => [a.id, a.lever, a.action, a.gain, a.owner, a.due]),
    },
  ]
}

// ------------------------------------- preuve de régénération L6 (livrable 4b)

export type SingleChange = { id: string; label: string; before: number; after: number }

export function l6RegenerationSheets(n: Result, p: Result, v: Result, change: SingleChange): SheetSpec[] {
  const nOp = n.dataset.operation
  const pOp = p.dataset.operation
  const riskOf = (r: Result, id: string) => r.dataset.risks.find((x) => x.id === id)
  const flagged = (r: Result) => String(r.l6.lines.filter((l) => l.flagged).length)
  const rate = (v: number) => `${dec(v * 100, 1)} %`

  const surcharges = n.dataset.quotes.flatMap((q) => {
    const after = p.dataset.quotes.find((x) => x.id === q.id)
    if (!after || after.surchargeRate === q.surchargeRate) return []
    return [[
      `${after.surchargeLabel} — ${after.carrier}`,
      rate(q.surchargeRate),
      rate(after.surchargeRate),
      'Cotation L2 recalculée, donc ligne B1 (fret) et total L6',
    ]]
  })

  const entrees: (string | number)[][] = [
    [
      'Colisage expédié',
      `${int.format(nOp.packingQty)} flacons`,
      `${int.format(pOp.packingQty)} flacons`,
      'Poids taxable et contrôles douaniers ; n’entre pas dans les lignes de coût L6',
    ],
    ...surcharges,
    ['Conditions de paiement', nOp.paymentTerms, pOp.paymentTerms, 'Criticité du risque de paiement ; la ligne B7 reste au montant budgété'],
    ['Événements de suivi', `${n.dataset.events.length} lignes`, `${p.dataset.events.length} lignes`, 'Délai réel, incidents et alertes consolidés au L6'],
    ['Risque RK1 — couverture', String(riskOf(n, 'RK1')?.coverage ?? ''), String(riskOf(p, 'RK1')?.coverage ?? ''), 'Exposition reprise dans la synthèse L6'],
    [
      'Budgets de référence',
      `${eur(n.l6.budgetTotal)} (${n.l6.lines.length} lignes)`,
      `${eur(p.l6.budgetTotal)} (${p.l6.lines.length} lignes)`,
      'Aucune ligne budgétaire modifiée : seul le réalisé bouge',
    ],
  ]

  const deltaMoney = (a: number, b: number) => (Math.abs(b - a) < 0.005 ? 'identique' : eur(b - a))
  const deltaNum = (a: number, b: number, unit: string) =>
    Math.abs(b - a) < 0.005 ? 'identique' : `${dec(b - a, 1)}${unit}`

  const kpiRows = (other: Result): (string | number)[][] => [
    ['Coûts réalisés', eur(n.l6.actualTotal), eur(other.l6.actualTotal), deltaMoney(n.l6.actualTotal, other.l6.actualTotal)],
    ['Écart budgétaire', eur(n.l6.variance), eur(other.l6.variance), deltaMoney(n.l6.variance, other.l6.variance)],
    ['Écart budgétaire (%)', pct(n.l6.variancePct), pct(other.l6.variancePct), deltaNum(n.l6.variancePct, other.l6.variancePct, ' pt')],
    ['Coût par flacon', eur(n.l6.costPerUnit), eur(other.l6.costPerUnit), deltaMoney(n.l6.costPerUnit, other.l6.costPerUnit)],
    ['Marge nette', eur(n.l6.margin), eur(other.l6.margin), deltaMoney(n.l6.margin, other.l6.margin)],
    ['Marge nette (%)', pct(n.l6.marginPct), pct(other.l6.marginPct), deltaNum(n.l6.marginPct, other.l6.marginPct, ' pt')],
    ['Transit réel (jours)', dec(n.l6.transitReal, 1), dec(other.l6.transitReal, 1), deltaNum(n.l6.transitReal, other.l6.transitReal, ' j')],
    ['Incidents', String(n.l6.incidents), String(other.l6.incidents), deltaNum(n.l6.incidents, other.l6.incidents, '')],
    ['Alertes', String(n.l6.alertCount), String(other.l6.alertCount), deltaNum(n.l6.alertCount, other.l6.alertCount, '')],
    ['Lignes signalées', flagged(n), flagged(other), deltaNum(Number(flagged(n)), Number(flagged(other)), '')],
    ['Réconciliation', n.l6.reconciled ? 'vérifiée' : 'refusée', other.l6.reconciled ? 'vérifiée' : 'refusée', '—'],
    ['Statut du livrable', statutOf(n, 'L6'), statutOf(other, 'L6'), '—'],
  ]

  const kpis = kpiRows(p)

  const variante: (string | number)[][] = [
    [
      `Entrée modifiée : ${change.id} — ${change.label}`,
      eur(change.before),
      eur(change.after),
      eur(change.after - change.before),
    ],
    ...kpiRows(v),
  ]

  const lignes: (string | number)[][] = n.l6.lines.map((l) => {
    const after = p.l6.lines.find((x) => x.id === l.id)
    const reelP = after ? after.actual : l.actual
    return [
      l.id,
      l.label,
      num(l.budget),
      num(l.actual),
      num(reelP),
      num(reelP - l.actual),
      Math.abs(reelP - l.actual) > 0.004 ? 'recalculée' : 'inchangée',
      l.note,
    ]
  })

  const journal: (string | number)[][] = [n, p, v].flatMap((r) =>
    r.logs
      .filter((x) => x.step === 'L6')
      .map((x) => [r.runId, x.seq, dateFr(x.at), x.action, x.rule, x.status, x.detail]),
  )

  const procedure: (string | number)[][] = [
    ['Livrable démontré', 'L6 — tableau de bord des coûts, délais et écarts, plan d’amélioration'],
    ['Preuve apportée', 'Régénération du tableau de bord après modification d’une donnée d’entrée'],
    ['Commande', 'bun run livrables'],
    ['Moteur', 'src/lib/engine.ts — runChain(scenario, dataset), exécuté par Node après compilation Vite'],
    ['Jeu de départ', `scénario nominal — ${n.runId} (${dateFr(n.runAt)})`],
    ['Rejeu 1 — entrées multiples', `scénario perturbé — ${p.runId} (${dateFr(p.runAt)})`],
    ['Rejeu 2 — une seule entrée', `${change.id} ${change.label} : ${eur(change.before)} → ${eur(change.after)} — ${v.runId} (${dateFr(v.runAt)})`],
    ['Données modifiées', `${entrees.length} entrées (feuille « Entrées modifiées ») et 1 entrée seule (feuille « Variante 1 entrée »)`],
    ['Journal L6', `${journal.length} lignes horodatées sur les trois runs`],
    ['Réconciliation', n.l6.reconciled && p.l6.reconciled && v.l6.reconciled ? 'vérifiée sur les trois runs' : 'à vérifier'],
    ['Saisie manuelle', 'aucune : montants, écarts et KPI sont recalculés par le moteur'],
    ['Généré le', dateFr(GENERATED_AT)],
    ['Mention', MENTION],
  ]

  return [
    { name: 'Procédure', widths: [30, 90], header: ['Rubrique', 'Valeur'], rows: procedure },
    { name: 'Entrées modifiées', widths: [34, 30, 30, 52], header: ['Donnée d’entrée', 'Jeu nominal', 'Jeu perturbé', 'Effet sur L6'], rows: entrees },
    { name: 'Variante 1 entrée', widths: [52, 20, 20, 20], header: ['Indicateur', 'Run nominal', 'Variante', 'Écart'], rows: variante },
    { name: 'L6 avant - après', widths: [30, 20, 20, 20], header: ['Indicateur', 'Nominal', 'Perturbé', 'Écart'], rows: kpis },
    {
      name: 'Budget vs réel',
      widths: [6, 32, 12, 13, 13, 12, 12, 44],
      header: ['Id', 'Poste', 'Budget EUR', 'Réel nominal', 'Réel perturbé', 'Écart EUR', 'Ligne', 'Note'],
      rows: lignes,
    },
    { name: 'Journal L6', widths: [26, 6, 17, 44, 12, 9, 60], header: ['Run', 'Seq', 'Horodatage', 'Action', 'Règle', 'Statut', 'Détail'], rows: journal },
  ]
}

// ------------------------------------------------- fiches techniques (03)

export function fichesSheets(n: Result, p: Result): SheetSpec[] {
  const synth: SheetSpec = {
    name: 'Synthèse L0–L6',
    widths: [7, 34, 28, 30, 34, 34, 34, 20, 11, 11],
    header: ['Étape', 'Libellé', 'Métier', 'Déclencheur', 'Garde-fou', 'Condition de passage', 'Livrable', 'Formats', 'Nominal', 'Perturbé'],
    rows: [
      ['L0', 'Sourcing et sélection des partenaires', 'Achats / développement', 'Webhook ou POST /api/chain', 'Σ poids = 100 %, sinon scores non calculés', 'score calculé', 'Matrice scorée + note de marché', 'XLSX · CSV', statutOf(n, 'L0'), statutOf(p, 'L0')],
      ['L1', 'Vérification des réglementations', 'Conformité / import', 'Sortie L0', 'Obligation sans source datée → anomalie majeure', 'obligations sourcées, pièces réunies', 'Fiche réglementaire + check-list', 'DOCX · XLSX · CSV', statutOf(n, 'L1'), statutOf(p, 'L1')],
      ['L2', 'Organisation logistique et documentaire', 'Transport / exploitation', 'Sortie L1', 'Offre éligible si délai ≤ 8 j ; écart < 2 % → rapidité', 'offre retenue, pièces complètes', 'Comparateur de cotations', 'XLSX · CSV', statutOf(n, 'L2'), statutOf(p, 'L2')],
      ['L3', 'Préparation douanière', 'Déclarant / douane', 'Sortie L2', 'Quantité/poids incohérents → bloquant ; aucune DUM', 'aucun contrôle bloquant', 'Fiche douanière préparatoire', 'DOCX · XLSX · JSON', statutOf(n, 'L3'), statutOf(p, 'L3')],
      ['L4', 'Expédition et traçabilité', 'Exploitant logistique', 'Sortie L3', 'Doublon ignoré ; réception avant arrivée → majeure', 'événements ordonnés et dédoublonnés', 'Journal + rapport d’écarts', 'CSV · XLSX', statutOf(n, 'L4'), statutOf(p, 'L4')],
      ['L5', 'Financement et gestion des risques', 'Finance / risk manager', 'Sortie L4', 'Criticité ≥ 17 → majeure ; couverture < 80 % → majeure', 'exposition couverte, risque critique traité', 'Registre de risques + choix paiement', 'XLSX · CSV', statutOf(n, 'L5'), statutOf(p, 'L5')],
      ['L6', 'Analyse post-opérationnelle', 'Direction / contrôle de gestion', 'Sortie L5', 'Σ lignes ≠ total → réconciliation refusée', 'coûts réconciliés', 'Tableau de bord + plan d’amélioration', 'XLSX · CSV', statutOf(n, 'L6'), statutOf(p, 'L6')],
    ],
  }

  const detail = STEPS.map((step) => ({
    name: step.code,
    widths: [30, 96],
    header: ['Champ', 'Valeur'],
    rows: ficheRows(step.code, n, p),
  }))

  return [synth, ...detail]
}

// ------------------------------------------------------ datasets (05)

export function datasetSheets(nominal: Result): SheetSpec[] {
  const ds = getDataset('nominal')
  const p = getDataset('perturbe')
  return [
    { name: 'Opération', widths: [34, 96], header: ['Champ', 'Valeur'], rows: operationRows(nominal) },
    {
      name: 'L0 critères',
      widths: [8, 40, 10, 12, 50],
      header: ['Id', 'Critère', 'Poids %', 'Type', 'Échelle'],
      rows: ds.criteria.map((c) => [c.id, c.label, c.weight, c.kind, c.scale]),
    },
    {
      name: 'L0 partenaires',
      widths: [8, 30, 14, 12, 13, 15, 11, 12, 12, 13],
      header: ['Id', 'Partenaire', 'Ville', 'Pays', 'Prix EUR', 'Volume annuel', 'Solidité', 'Conformité', 'Logistique', 'Notoriété'],
      rows: ds.partners.map((x) => [x.id, x.name, x.city, x.country, num(x.price), x.volume, x.ratings.solidite, x.ratings.conformite, x.ratings.logistique, x.ratings.notoriete]),
    },
    {
      name: 'L1 obligations',
      widths: [6, 46, 22, 30, 26, 13, 20, 13],
      header: ['Id', 'Obligation', 'Autorité', 'Document exigé', 'Source', 'Date source', 'Version', 'Statut'],
      rows: ds.compliance.map((c) => [c.id, c.obligation, c.authority, c.document, c.source, c.sourceDate || '—', c.version, c.status]),
    },
    {
      name: 'L1 pièces',
      widths: [6, 40, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.complianceDocs.map((x) => [x.id, x.label, x.required ? 'oui' : 'non', x.provided ? 'oui' : 'non', x.owner, x.note ?? '']),
    },
    {
      name: 'L2 cotations',
      widths: [6, 24, 34, 12, 12, 10, 24, 11],
      header: ['Id', 'Transporteur', 'Mode / itinéraire', 'Transit j', 'Validité j', 'Surcharge %', 'Surcharge', 'Assurance %'],
      rows: ds.quotes.map((q) => [q.id, q.carrier, `${q.mode} — ${q.routing}`, q.transitDays, q.validityDays, num(q.surchargeRate * 100, 2), q.surchargeLabel, num(q.insuranceRate * 100, 3)]),
    },
    {
      name: 'L2 lignes',
      widths: [24, 40, 12, 44],
      header: ['Transporteur', 'Ligne', 'Montant EUR', 'Note'],
      rows: ds.quotes.flatMap((q) => q.lines.map((l) => [q.carrier, l.label, num(l.amount), l.note ?? ''])),
    },
    {
      name: 'L2 pièces',
      widths: [6, 42, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.logisticsDocs.map((x) => [x.id, x.label, x.required ? 'oui' : 'non', x.provided ? 'oui' : 'non', x.owner, x.note ?? '']),
    },
    {
      name: 'L3 champs',
      widths: [18, 34, 34, 20, 14],
      header: ['Clé', 'Libellé', 'Valeur', 'Origine', 'Statut'],
      rows: ds.customs.map((f) => [f.key, f.label, f.value, f.origin, f.status]),
    },
    {
      name: 'L4 événements',
      widths: [10, 20, 30, 32, 14, 12, 40],
      header: ['Id', 'Horodatage', 'Lieu', 'Statut', 'Source', 'Type', 'Note'],
      rows: ds.events.map((e) => [e.id, e.at, e.place, e.status, e.source, e.kind, e.note ?? '']),
    },
    {
      name: 'L5 risques',
      widths: [7, 34, 16, 9, 10, 34, 13, 13],
      header: ['Id', 'Risque', 'Famille', 'Proba', 'Gravité', 'Mesure', 'Couverture', 'Propriétaire'],
      rows: ds.risks.map((k) => [k.id, k.label, k.family, k.probability, k.gravity, k.measure, k.coverage, k.owner]),
    },
    {
      name: 'L5 pièces',
      widths: [6, 42, 12, 12, 16, 44],
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Note'],
      rows: ds.paymentDocs.map((x) => [x.id, x.label, x.required ? 'oui' : 'non', x.provided ? 'oui' : 'non', x.owner, x.note ?? '']),
    },
    {
      name: 'L5 paiements',
      widths: [7, 40, 9, 10, 30, 50],
      header: ['Id', 'Instrument', 'Taux %', 'Sécurité', 'Délai', 'Note'],
      rows: ds.paymentOptions.map((o) => [o.id, o.label, num(o.costRate * 100, 3), o.security, o.delay, o.note]),
    },
    {
      name: 'L6 budget',
      widths: [6, 38, 12, 12, 40],
      header: ['Id', 'Poste', 'Budget EUR', 'Réel EUR / règle', 'Note'],
      rows: ds.budget.map((b) => [b.id, b.label, num(b.budget), b.actual === 'fromQuotes' ? 'offre retenue L2' : num(b.actual), b.note]),
    },
    {
      name: 'Perturbé — différences',
      widths: [34, 26, 26, 40],
      header: ['Objet', 'Nominal', 'Perturbé', 'Effet attendu'],
      rows: [
        ['Poids des critères', '100 %', `${p.criteria.reduce((s, c) => s + c.weight, 0)} %`, 'Score non calculé, L0 bloqué'],
        ['Prix partenaire P1', `${dec(ds.partners[0].price)} EUR`, `${dec(p.partners[0].price)} EUR`, 'Reclassement du sourcing'],
        ['Surcharge Atlas (BAF)', '4 %', '9 %', 'Écart < 2 % : Maghreb Logistique retenu'],
        ['Quantité colisage', `${ds.operation.packingQty}`, `${p.operation.packingQty}`, 'Contrôle bloquant L3'],
        ['Preuve d’origine EUR.1', 'au dossier', 'absente', 'Préférence tarifaire non invoquable'],
        ['Événements', `${ds.events.length}`, `${p.events.length} (un doublon)`, 'Doublon ignoré, anomalie mineure'],
        ['Réception', 'PV signé + photos', 'aucune preuve', 'Rapport de réception non opposable'],
        ['Paiement', '30 % + LC 70 %', 'virement 60 j sans LC', 'Criticité critique, couverture 75 %'],
        ['Risque RK1 (impayé)', 'proba 2 / couverture partielle', 'proba 4 / non couvert', 'LC recommandée, note de risque'],
      ],
    },
    {
      name: 'Dictionnaire des champs',
      widths: [30, 14, 16, 26, 10, 46],
      header: ['Champ', 'Type', 'Unité', 'Source', 'Étape', 'Règle'],
      rows: FIELDS.map((f) => [f.field, f.type, f.unit, f.source, f.step, f.rule]),
    },
    {
      name: 'Hypothèses',
      widths: [6, 120],
      header: ['#', 'Hypothèse'],
      rows: HYPOTHESES.map((h, i) => [i + 1, h]),
    },
  ]
}

// ------------------------------------------- prompts, règles, workflow (06)

export function automationSheets(n: Result, workflowNodes: { name: string; type: string }[]): SheetSpec[] {
  return [
    {
      name: 'Prompts',
      widths: [10, 7, 24, 110, 50],
      header: ['Id', 'Étape', 'Rôle', 'Prompt', 'Garde-fous'],
      rows: PROMPTS.map((p) => [p.id, p.step, p.role, p.prompt, p.guardrails]),
    },
    {
      name: 'Règles',
      widths: [12, 7, 13, 110, 12],
      header: ['Id', 'Étape', 'Type', 'Expression', 'Bloquante'],
      rows: RULES.map((r) => [r.id, r.step, r.type, r.expression, r.blocking ? 'oui' : 'non']),
    },
    {
      name: 'Paramètres',
      widths: [40, 20, 70],
      header: ['Paramètre', 'Valeur', 'Usage'],
      rows: [
        ['Taux de change', `${dec(n.dataset.operation.rate)} MAD/EUR`, 'Conversion de la valeur en douane (L3)'],
        ['Poids volumétrique', '333 kg/m³', 'Poids taxable L2'],
        ['Assurance ad valorem', '0,35 %', 'Coût complet L2, registre L5'],
        ['Coût de possession', '8 %/an', 'Immobilisation de la marchandise pendant le transit'],
        ['Frais de crédit documentaire', '0,25 %', 'Note de choix du paiement L5'],
        ['Seuil d’arbitrage transport', '2 %', 'RG-L2-03'],
        ['Seuil de criticité critique', '17', 'RG-L5-01 — probabilité × gravité'],
        ['Seuil de couverture des risques', '80 %', 'RG-L5-02'],
        ['Seuil de signalement budgétaire', '10 %', 'RG-L6-02'],
        ['Montant déclenchant la LC', '25 000 EUR', 'RG-L5-02'],
        ['Coût horaire chargé', '250 MAD/h', 'Comparatif manuel / automatisé (livrable 09)'],
        ['Délai contractuel', `${n.dataset.operation.deadlineDays} jours`, 'Éligibilité des offres L2 et calcul du retard L4'],
        ['Jeton d’API', 'ARGANIA_TOKEN (optionnel)', 'Sécurité du Worker — absent en démonstration'],
        ['Variables n8n', 'ARGANIA_API_URL · ARGANIA_SMTP_FROM · ARGANIA_VALIDATION_EMAIL', 'Workflow importable'],
      ],
    },
    {
      name: 'Workflow n8n',
      widths: [7, 46, 40],
      header: ['Ordre', 'Nœud', 'Type'],
      rows: workflowNodes.map((node, i) => [i + 1, node.name, node.type]),
    },
    {
      name: 'Statuts',
      widths: [14, 50, 46],
      header: ['Statut', 'Règle de calcul', 'Effet'],
      rows: [
        ['bloqué', 'Anomalie bloquante ou garde-fou du moteur', 'Arrêt du run, réponse 409, notification'],
        ['à valider', 'Au moins une anomalie majeure', 'Le run continue, validation humaine requise'],
        ['validé', 'Aucune anomalie bloquante ou majeure', 'Passage direct à l’étape suivante'],
      ],
    },
    {
      name: 'Fichiers exportables',
      widths: [56, 16, 60],
      header: ['Fichier', 'Format', 'Rôle'],
      rows: [
        ['docs/workflow/n8n/argania-export-7-etapes.json', 'JSON n8n', 'Workflow générique, 17 nœuds, 7 garde-fous — importable'],
        ['docs/workflow/n8n/argania-export-EXP-2026-014.json', 'JSON n8n', 'Workflow opérationnel de l’opération EXP-2026-014'],
        ['docs/workflow/n8n/build-workflow.py', 'Python', 'Générateur du workflow (reproductible)'],
        ['docs/workflow/n8n/datasets/*.json', 'JSON', 'Jeux de données d’entrée des étapes (L0, L2, L3, L4, L5)'],
        ['docs/workflow/etapes/L0.md … L6.md', 'Markdown', 'Fiches d’étape détaillées'],
        ['src/worker/index.ts', 'TypeScript', 'API Hono : POST /api/chain, GET /api/chain/:step'],
        ['src/lib/engine.ts', 'TypeScript', 'Moteur : 18 règles, anomalies, journal'],
        ['src/lib/dataset.ts', 'TypeScript', 'Jeux nominal et perturbé, dictionnaire, prompts, benchmark'],
      ],
    },
  ]
}

// ------------------------------------------------------- journaux (07)

export function journalSheets(r: Result): SheetSpec[] {
  return [
    {
      name: 'Journal',
      widths: [5, 20, 7, 44, 16, 9, 70],
      header: ['#', 'Horodatage', 'Étape', 'Action', 'Règle', 'Statut', 'Détail'],
      rows: r.logs.map((l) => [l.seq, dateFr(l.at), l.step, l.action, l.rule, l.status, l.detail]),
    },
    {
      name: 'Anomalies',
      widths: [14, 8, 10, 80, 14],
      header: ['Anomalie', 'Étape', 'Sévérité', 'Message', 'Règle'],
      rows: r.anomalies.map((a) => [a.id, a.step, a.severity, a.message, a.rule]),
    },
    {
      name: 'Alertes',
      widths: [10, 8, 10, 34, 60, 20],
      header: ['Alerte', 'Étape', 'Sévérité', 'Titre', 'Détail', 'Horodatage'],
      rows: r.alerts.map((a) => [a.id, a.step, a.severity, a.title, a.detail, dateFr(a.at)]),
    },
    {
      name: 'Synthèse',
      widths: [34, 30],
      header: ['Indicateur', 'Valeur'],
      rows: [
        ['Scénario', r.dataset.scenario],
        ['Run', r.runId],
        ['Exécuté le', dateFr(r.runAt)],
        ['Entrées de journal', String(r.logs.length)],
        ['Anomalies', String(r.anomalies.length)],
        ['dont bloquantes', String(blocking(r))],
        ['Alertes', String(r.alerts.length)],
        ['Règles mobilisées', String(new Set(r.logs.flatMap((l) => l.rule.split('/').map((x) => x.trim()))).size)],
      ],
    },
  ]
}

// ------------------------------------------------------ comparatif (09)

export function benchmarkSheets(n: Result): SheetSpec[] {
  const rate = 250
  const manualCost = n.l6.manualHours * rate
  const autoCost = Number((n.l6.autoHours * rate).toFixed(2))
  return [
    {
      name: 'Comparatif',
      widths: [8, 44, 20, 22, 50],
      header: ['Id', 'Mesure', 'Manuel', 'Automatisé', 'Commentaire'],
      rows: BENCHMARK.map((b) => [b.id, b.label, b.manual, b.automated, b.note]),
    },
    {
      name: 'Calculs',
      widths: [40, 20, 20, 20],
      header: ['Grandeur', 'Manuel', 'Automatisé', 'Écart'],
      rows: [
        ['Temps de production (heures)', dec(n.l6.manualHours, 1), dec(n.l6.autoHours, 1), `−${pct(n.l6.timeSavedPct)}`],
        [`Coût de production (${rate} MAD/h)`, `${int.format(manualCost)} MAD`, `${int.format(autoCost)} MAD`, `−${pct(((manualCost - autoCost) / manualCost) * 100)}`],
        ['Régénération après changement', '2 à 4 h', 'moins d’une seconde', 'immédiat'],
        ['Contrôles bloquants', '0 systématique', '5 contrôles', 'systématique'],
        ['Règles tracées', 'partielle', `${RULES.length} règles versionnées`, 'exportable'],
        ['Livrables produits', '7 documents séparés', '7 fichiers natifs, un run', 'reproductible'],
      ],
    },
    {
      name: 'Hypothèses',
      widths: [6, 120],
      header: ['#', 'Hypothèse'],
      rows: HYPOTHESES.map((h, i) => [i + 1, h]),
    },
    {
      name: 'Protocole',
      widths: [34, 26, 60],
      header: ['Élément', 'Statut', 'Précision'],
      rows: [
        ['Temps manuel de 16 h', 'Estimation', 'Rédaction, tableurs, contrôles et exports pour sept livrables'],
        ['Temps automatisé de 2,1 h', 'Estimation', 'Collecte des pièces et relecture humaine restantes'],
        ['Régénération < 1 s', 'Mesuré', 'Bascule de scénario dans le cockpit, recalcul complet'],
        ['Taux d’erreur 0 %', 'Propriété du moteur', 'Calcul déterministe et contrôles bloquants ; ne mesure pas les erreurs de saisie'],
        ['Gain de 86,9 %', 'Calculé', '(16 − 2,1) / 16 — dépend des deux estimations ci-dessus'],
        ['Coût horaire 250 MAD/h', 'Hypothèse', 'Coût chargé d’un profil export au Maroc'],
      ],
    },
    {
      name: 'Scénarios',
      widths: [16, 70, 50],
      header: ['Scénario', 'Description', 'Attendu'],
      rows: SCENARIOS.map((s) => [s.id, s.note, s.id === 'nominal' ? '7 livrables, aucune anomalie bloquante' : 'arrêt sur garde-fou, aucune diffusion']),
    },
  ]
}
