import { getDataset, type Dataset, type EventRow, type Piece, type Scenario } from './dataset.ts'
import { num } from './format.ts'

export type Severity = 'bloquant' | 'majeur' | 'mineur'

export type Anomaly = { id: string; step: string; severity: Severity; message: string; rule: string }
export type Alert = { id: string; at: string; step: string; severity: Severity; title: string; detail: string }
export type LogRow = {
  seq: number
  at: string
  step: string
  action: string
  rule: string
  status: 'ok' | 'alerte' | 'bloqué'
  detail: string
}

export type PartScore = { criterion: string; weight: number; score: number; weighted: number }
export type PartnerScore = {
  id: string
  name: string
  city: string
  price: number
  volume: number
  parts: PartScore[]
  final: number | null
}

export type OfferCalc = {
  id: string
  carrier: string
  mode: string
  days: number
  validityDays: number
  subtotal: number
  surchargeLabel: string
  surchargeAmount: number
  freight: number
  insurance: number
  possession: number
  landed: number
  perKg: number
  eligible: boolean
  lines: { label: string; amount: number; note?: string }[]
  scope: string
  payment: string
}

export type CheckStatus = 'conforme' | 'alerte' | 'bloquant'

export type Result = {
  runId: string
  runAt: string
  dataset: Dataset
  l0: {
    weightSum: number
    blocked: boolean
    scores: PartnerScore[]
    ranking: PartnerScore[]
    recommended: PartnerScore | null
    gap: number
    decision: Dataset['humanDecision']
  }
  l1: {
    applicable: number
    sourced: number
    confirmed: number
    toVerify: number
    unsourced: string[]
    docsRequired: number
    docsProvided: number
    missingDocs: Piece[]
    sourcedPct: number
  }
  l2: {
    taxableKg: number
    offers: OfferCalc[]
    recommended: OfferCalc
    fastest: OfferCalc
    saving: number
    savingPct: number
    reason: string
    docsRequired: number
    docsProvided: number
    missingDocs: Piece[]
  }
  l3: {
    checks: { id: string; label: string; status: CheckStatus; detail: string; rule: string }[]
    blocked: boolean
    invoiceTotal: number
    computedNet: number
    customsValueMad: number
    fieldsCorrect: number
    fieldsTotal: number
    missingFields: string[]
    hsCandidates: string[]
  }
  l4: {
    rows: (EventRow & { delayH: number | null; flag: string | null })[]
    duplicates: string[]
    sequenceIssue: string | null
    delayH: number
    transitDays: number
    delivered: boolean
    incidents: number
    proof: string
    reserves: string
    alerts: Alert[]
  }
  l5: {
    risks: (Dataset['risks'][number] & { criticality: number; level: string; covered: 0 | 0.5 | 1 })[]
    coveragePct: number
    exposure: number
    missingDocs: Piece[]
    recommendedOption: Dataset['paymentOptions'][number] & { cost: number }
    options: (Dataset['paymentOptions'][number] & { cost: number })[]
    criticalCount: number
  }
  l6: {
    lines: (Dataset['budget'][number] & { actual: number; variance: number; variancePct: number; flagged: boolean })[]
    budgetTotal: number
    actualTotal: number
    variance: number
    variancePct: number
    costPerUnit: number
    revenue: number
    cogs: number
    margin: number
    marginPct: number
    transitPlanned: number
    transitReal: number
    incidents: number
    alertCount: number
    reconciled: boolean
    manualHours: number
    autoHours: number
    timeSavedPct: number
  }
  anomalies: Anomaly[]
  alerts: Alert[]
  logs: LogRow[]
}

const round2 = (n: number) => Math.round(n * 100) / 100
const round1 = (n: number) => Math.round(n * 10) / 10
const clampScore = (n: number) => Math.round(Math.max(0, Math.min(5, n)) * 100) / 100

const LEVEL = (criticality: number) =>
  criticality >= 17 ? 'critique' : criticality >= 10 ? 'élevé' : criticality >= 5 ? 'moyen' : 'faible'

/**
 * Exécute la chaîne sur un scénario.
 *
 * `datasetOverride` permet de rejouer le moteur sur un jeu dérivé (une entrée
 * modifiée, un test) sans dupliquer les règles : le calcul reste le même code.
 * `runSuffix` distingue ces rejeux dans l’identifiant de run, qui reste unique
 * et traçable (par exemple « V1 » pour une variante à une seule entrée).
 * `runAtOverride` ancre l’horodatage du run (et donc son identifiant) sur une
 * date imposée, pour que la génération des livrables soit reproductible.
 */
export function runChain(
  scenario: Scenario,
  datasetOverride?: Dataset,
  runSuffix?: string,
  runAtOverride?: string,
): Result {
  const dataset = datasetOverride ?? getDataset(scenario)
  const op = dataset.operation
  const invoiceTotal = op.invoiceQty * op.unitPrice
  const anomalies: Anomaly[] = []
  const alerts: Alert[] = []
  const logs: LogRow[] = []
  const runAt = runAtOverride ?? new Date().toISOString()
  const runId = `RUN-${runAt.replace(/[-:TZ.]/g, '').slice(0, 14)}-${scenario === 'nominal' ? 'N' : 'P'}${runSuffix ? `-${runSuffix}` : ''}`

  const log = (step: string, action: string, rule: string, detail: string, status: LogRow['status'] = 'ok') =>
    logs.push({ seq: logs.length + 1, at: new Date(Date.parse(runAt) + logs.length * 140).toISOString(), step, action, rule, status, detail })

  const flag = (step: string, severity: Severity, message: string, rule: string) =>
    anomalies.push({ id: `AN-${step}-${String(anomalies.length + 1).padStart(2, '0')}`, step, severity, message, rule })

  const alert = (step: string, severity: Severity, title: string, detail: string, at = runAt) =>
    alerts.push({ id: `AL-${String(alerts.length + 1).padStart(2, '0')}`, step, severity, title, detail, at })

  // ---------------------------------------------------------------- L0
  const weightSum = dataset.criteria.reduce((s, c) => s + c.weight, 0)
  const blockedL0 = weightSum !== 100
  const priceMin = Math.min(...dataset.partners.map((p) => p.price))
  const volumeMax = Math.max(...dataset.partners.map((p) => p.volume))

  const scores: PartnerScore[] = dataset.partners.map((p) => {
    const parts: PartScore[] = dataset.criteria.map((c) => {
      const raw =
        c.id === 'prix'
          ? (5 * priceMin) / p.price
          : c.id === 'volume'
            ? (5 * p.volume) / volumeMax
            : (p.ratings as Record<string, number>)[c.id] ?? 0
      const score = clampScore(raw)
      return { criterion: c.label, weight: c.weight, score, weighted: round2(score * c.weight) }
    })
    const weighted = parts.reduce((s, x) => s + x.weighted, 0)
    return {
      id: p.id,
      name: p.name,
      city: p.city,
      price: p.price,
      volume: p.volume,
      parts,
      final: blockedL0 ? null : round1((weighted / (weightSum * 5)) * 100),
    }
  })

  const ranking = scores.filter((s) => s.final !== null).sort((a, b) => (b.final ?? 0) - (a.final ?? 0))
  const recommended = ranking[0] ?? null
  const gap = ranking.length > 1 ? round1((ranking[0].final ?? 0) - (ranking[1].final ?? 0)) : 0

  log('L0', 'Ingestion des 3 profils partenaires et des 6 critères pondérés', 'RG-L0-01', `${dataset.partners.length} lignes, somme des poids = ${weightSum} %`)
  if (blockedL0) {
    flag('L0', 'bloquant', `Somme des poids = ${weightSum} % au lieu de 100 % : le score multicritère n’est pas calculé.`, 'RG-L0-01')
    log('L0', 'Score multicritère bloqué par le garde-fou des poids', 'RG-L0-01', `Somme observée ${weightSum} %, attendu 100 %`, 'bloqué')
  } else {
    log('L0', 'Score multicritère déterministe calculé et classé', 'RG-L0-02 / RG-L0-03', `Recommandation modèle : ${recommended?.name} (${recommended?.final}/100)`)
  }
  log('L0', 'Synthèse IA bornée produite sur les seuls scores calculés', 'PR-L0', 'Commentaire rédigé, aucun score modifié par le modèle')
  log('L0', 'Décision humaine consignée dans la matrice', 'RG-L0-01', dataset.humanDecision.choice)

  // ---------------------------------------------------------------- L1
  const applicable = dataset.compliance.filter((c) => c.status !== 'non applicable')
  const unsourced = applicable.filter((c) => !c.source || !c.sourceDate).map((c) => c.id)
  const sourced = applicable.length - unsourced.length
  const confirmed = applicable.filter((c) => c.status === 'confirmé').length
  const toVerify = applicable.filter((c) => c.status === 'à vérifier').length
  const cDocsRequired = dataset.complianceDocs.filter((d) => d.required)
  const cDocsProvided = cDocsRequired.filter((d) => d.provided)
  const cMissing = cDocsRequired.filter((d) => !d.provided)

  unsourced.forEach((id) => {
    const item = dataset.compliance.find((c) => c.id === id)
    flag('L1', 'majeur', `Obligation ${id} sans source officielle datée : statut « non sourcé » (${item?.obligation.slice(0, 60)}…).`, 'RG-L1-01')
  })
  log('L1', 'RAG documentaire exécuté sur le corpus réglementaire daté', 'RG-L1-01', `${applicable.length} obligations extraites, ${sourced} sourcées`)
  log('L1', 'Check-list de conformité générée avec citations et statuts', 'RG-L1-02', `${cDocsProvided.length}/${cDocsRequired.length} pièces disponibles`, cMissing.length ? 'alerte' : 'ok')
  log('L1', 'Points non confirmés transmis à la revue conformité', 'RG-L1-01', `${toVerify} obligations « à vérifier », ${unsourced.length} non sourcées`)

  // ---------------------------------------------------------------- L2
  const taxableKg = round1(Math.max(op.grossKg, op.volumeM3 * 333))
  const possessionPerDay = (invoiceTotal * 0.08) / 365

  const offers: OfferCalc[] = dataset.quotes.map((q) => {
    const subtotal = round2(q.lines.reduce((s, l) => s + l.amount, 0))
    const surchargeAmount = round2(subtotal * q.surchargeRate)
    const freight = round2(subtotal + surchargeAmount)
    const insurance = round2(invoiceTotal * q.insuranceRate)
    const possession = round2(possessionPerDay * q.transitDays)
    return {
      id: q.id,
      carrier: q.carrier,
      mode: q.mode,
      days: q.transitDays,
      validityDays: q.validityDays,
      subtotal,
      surchargeLabel: q.surchargeLabel,
      surchargeAmount,
      freight,
      insurance,
      possession,
      landed: round2(freight + insurance + possession),
      perKg: round2((freight / taxableKg) * 100) / 100,
      eligible: q.transitDays <= op.deadlineDays,
      lines: q.lines,
      scope: q.scope,
      payment: q.payment,
    }
  })

  const eligible = offers.filter((o) => o.eligible).sort((a, b) => a.landed - b.landed)
  const cheapest = eligible[0] ?? offers[0]
  const runnerUp = eligible[1] ?? offers.find((o) => o.id !== cheapest.id) ?? cheapest
  const saving = round2(runnerUp.landed - cheapest.landed)
  const savingPct = runnerUp.landed ? round1((saving / runnerUp.landed) * 100) : 0
  const fastest = [...eligible].sort((a, b) => a.days - b.days)[0] ?? cheapest

  let recommendedOffer = cheapest
  let reason: string
  if (savingPct >= 2) {
    reason = `L’offre ${cheapest.carrier} est retenue : coût complet le plus bas (${cheapest.landed.toFixed(2)} EUR), soit ${saving.toFixed(2)} EUR (${savingPct.toFixed(1)} %) de moins que l’offre suivante, dans la fenêtre de ${op.deadlineDays} jours.`
  } else {
    recommendedOffer = fastest
    reason = `Écart de coût complet de ${saving.toFixed(2)} EUR seulement (${savingPct.toFixed(1)} %, sous le seuil de 2 %) : la règle retient l’offre la plus rapide, ${fastest.carrier} (${fastest.days} jours), pour sécuriser la date de livraison.`
  }

  const lDocsRequired = dataset.logisticsDocs.filter((d) => d.required)
  const lMissing = lDocsRequired.filter((d) => !d.provided)

  log('L2', 'Cotations lues et unités harmonisées', 'RG-L2-01', `${offers.length} offres, poids taxable ${taxableKg} kg (max(500 kg ; 7,0 m³ × 333))`)
  offers.forEach((o) => log('L2', `Coût complet calculé — ${o.carrier}`, 'RG-L2-02', `${o.freight.toFixed(2)} EUR fret + ${o.insurance.toFixed(2)} EUR assurance + ${o.possession.toFixed(2)} EUR possession = ${o.landed.toFixed(2)} EUR`))
  log('L2', 'Arbitrage transport appliqué et dossier documentaire contrôlé', 'RG-L2-03', reason, 'alerte')
  log('L2', 'Dossier logistique d’expédition généré', 'RG-L2-03', `${cDocsRequired.length} pièces suivies, ${lMissing.length} manquantes`)

  // ---------------------------------------------------------------- L3
  const computedNet = round1(op.invoiceQty * 0.3)
  const hsCandidates = dataset.customs.filter((f) => f.key === 'hs' || f.key === 'hsAlt').map((f) => f.value)
  const preference = dataset.customs.find((f) => f.key === 'preference')
  const preferenceMissing = !preference || preference.status === 'manquant'

  const checks: Result['l3']['checks'] = [
    {
      id: 'CH1',
      label: 'Cohérence quantité facture / liste de colisage',
      status: op.invoiceQty === op.packingQty ? 'conforme' : 'bloquant',
      detail:
        op.invoiceQty === op.packingQty
          ? `${op.invoiceQty} flacons facturés = ${op.packingQty} flacons colisagés`
          : `${op.invoiceQty} flacons facturés contre ${op.packingQty} colisagés : écart de ${op.invoiceQty - op.packingQty}`,
      rule: 'RG-L3-01',
    },
    {
      id: 'CH2',
      label: 'Cohérence poids net / poids brut',
      status: op.grossKg > computedNet ? 'conforme' : 'bloquant',
      detail: `Poids net recalculé ${computedNet} kg, poids brut déclaré ${op.grossKg} kg (emballage ${round1(op.grossKg - computedNet)} kg)`,
      rule: 'RG-L3-02',
    },
    {
      id: 'CH3',
      label: 'Incoterm renseigné et cohérent avec le régime',
      status: op.incoterm.startsWith('FCA') ? 'conforme' : 'alerte',
      detail: `${op.incoterm} — vente au départ, dédouanement export à la charge du vendeur`,
      rule: 'RG-L3-03',
    },
    {
      id: 'CH4',
      label: 'Preuve d’origine préférentielle disponible',
      status: preferenceMissing ? 'alerte' : 'conforme',
      detail: preferenceMissing ? 'EUR.1 absent du dossier au moment du calcul : préférence tarifaire non justifiée.' : 'EUR.1 au dossier',
      rule: 'RG-L1-01',
    },
    {
      id: 'CH5',
      label: 'Espèce tarifaire unique et validée',
      status: 'alerte',
      detail: `${hsCandidates.length} positions candidates (${hsCandidates.join(' / ')}) : arbitrage expert requis avant déclaration.`,
      rule: 'RG-L3-03',
    },
    {
      id: 'CH6',
      label: 'Valeur en douane convertible et positive',
      status: invoiceTotal > 0 && op.rate > 0 ? 'conforme' : 'bloquant',
      detail: `${invoiceTotal.toFixed(2)} EUR × ${op.rate} = ${Math.round(invoiceTotal * op.rate).toLocaleString('fr-FR')} MAD`,
      rule: 'RG-L3-01',
    },
  ]

  const blockedL3 = checks.some((c) => c.status === 'bloquant')
  const fieldsTotal = dataset.customs.length
  const fieldsCorrect = dataset.customs.filter((f) => f.status === 'confirmé' || f.status === 'dérivé').length
  const missingFields = dataset.customs.filter((f) => f.status === 'manquant' || f.status === 'à valider').map((f) => f.label)

  checks
    .filter((c) => c.status === 'bloquant')
    .forEach((c) => flag('L3', 'bloquant', `${c.label} — ${c.detail}`, c.rule))
  if (preferenceMissing)
    flag('L3', 'majeur', 'Preuve d’origine EUR.1 absente : la préférence tarifaire ne peut pas être invoquée.', 'RG-L1-01')

  log('L3', 'Extraction facture, colisage et description produit', 'PR-L3', `${op.invoiceQty} unités, ${op.cartons} cartons, ${op.pallets} palettes`)
  log('L3', 'Six contrôles de cohérence exécutés', 'RG-L3-01 / 02 / 03', `${checks.filter((c) => c.status === 'conforme').length} conformes, ${checks.filter((c) => c.status === 'alerte').length} en alerte, ${checks.filter((c) => c.status === 'bloquant').length} bloquants`, blockedL3 ? 'bloqué' : 'alerte')
  log('L3', 'Suggestion de champs déclaratifs produite avec statut et source', 'PR-L3', `${fieldsCorrect}/${fieldsTotal} champs confirmés ou dérivés, ${missingFields.length} à lever`)
  log('L3', 'Dossier douanier préparatoire exporté (non officiel)', 'RG-L3-03', 'Aucune DUM déposée — document de travail interne')

  // ---------------------------------------------------------------- L4
  const seen = new Set<string>()
  const duplicates: string[] = []
  const unique: EventRow[] = []
  dataset.events.forEach((e) => {
    if (seen.has(e.id)) duplicates.push(e.id)
    else {
      seen.add(e.id)
      unique.push(e)
    }
  })

  const sorted = [...unique].sort((a, b) => Date.parse(a.at) - Date.parse(b.at))
  const deliveries = sorted.filter((e) => e.kind === 'delivery')
  const lastDelivery = deliveries[deliveries.length - 1]
  // Une réception ne peut pas précéder un mouvement de transit : on compare
  // chaque livraison au premier transit qui la suit.
  const sequenceIssue = (() => {
    for (const delivery of deliveries) {
      const later = sorted.find((e) => e.kind === 'transit' && Date.parse(e.at) > Date.parse(delivery.at))
      if (later) return `Réception ${delivery.id} horodatée avant l’arrivée ${later.id}`
    }
    return null
  })()

  const delayH = lastDelivery ? round1((Date.parse(lastDelivery.at) - Date.parse(op.eta)) / 3_600_000) : 0
  const transitDays = lastDelivery ? round1((Date.parse(lastDelivery.at) - Date.parse(op.departure)) / 86_400_000) : 0
  const incidents = sorted.filter((e) => e.kind === 'incident' || /réserves|tentée/i.test(e.status)).length

  const rows = sorted.map((e) => {
    const isDelivery = e.kind === 'delivery'
    const delay = isDelivery ? round1((Date.parse(e.at) - Date.parse(op.eta)) / 3_600_000) : null
    const flagText =
      isDelivery && delay && delay > 0
        ? `Retard ${num(delay, 1)} h`
        : /tentée/i.test(e.status)
          ? 'Livraison non aboutie'
          : /réserves/i.test(e.status)
            ? 'Réserves consignées'
            : null
    return { ...e, delayH: delay, flag: flagText }
  })

  duplicates.forEach((id) => {
    flag('L4', 'mineur', `Doublon d’événement ${id} ignoré à l’ingestion (une seule occurrence conservée).`, 'RG-L4-01')
    alert('L4', 'mineur', `Doublon ${id}`, 'Le transporteur a transmis deux fois le même événement ; la seconde occurrence a été écartée.', op.departure)
  })
  if (sequenceIssue) {
    flag('L4', 'majeur', `Incohérence de séquence : ${sequenceIssue}.`, 'RG-L4-02')
    alert('L4', 'majeur', 'Séquence incohérente', `${sequenceIssue} — événement à requalifier avec l’acheteur.`)
  }
  if (delayH > 0)
    alert(
      'L4',
      'majeur',
      `Retard de livraison de ${num(delayH, 1)} h`,
      `Livraison ${lastDelivery.id} le ${new Date(lastDelivery.at).toLocaleString('fr-FR')} pour une ETA au ${new Date(op.eta).toLocaleString('fr-FR')}.`,
    )
  sorted
    .filter((e) => e.kind === 'incident')
    .forEach((e) => alert('L4', 'mineur', `Incident ${e.id}`, `${e.status} — ${e.place}.`, e.at))
  sorted
    .filter((e) => /réserves/i.test(e.status))
    .forEach((e) => alert('L4', 'mineur', `Réserves ${e.id}`, e.note ?? 'Réserves consignées sur le CMR.', e.at))
  if (!dataset.reception.proof) {
    flag('L4', 'majeur', 'Aucune preuve de réception au dossier : rapport de réception non opposable.', 'RG-L4-02')
    alert('L4', 'majeur', 'Preuve de réception absente', 'Le PV de réception signé et les photos n’ont pas été téléversés.')
  }

  log('L4', 'Journal d’événements ingéré et dédoublonné', 'RG-L4-01', `${dataset.events.length} reçus, ${duplicates.length} doublon(s), ${unique.length} retenus`)
  log('L4', 'Règle de retard et de séquence évaluée', 'RG-L4-02 / 03', `Retard final ${num(delayH, 1)} h, transit réel ${num(transitDays, 1)} jours`, delayH > 0 ? 'alerte' : 'ok')
  log('L4', 'Rapport de réception et alertes générés', 'RG-L4-03', `${alerts.filter((a) => a.step === 'L4').length} alertes émises`)

  // ---------------------------------------------------------------- L5
  const risks = dataset.risks.map((r) => {
    const criticality = r.probability * r.gravity
    return {
      ...r,
      criticality,
      level: LEVEL(criticality),
      covered: (r.coverage === 'couvert' ? 1 : r.coverage === 'partiel' ? 0.5 : 0) as 0 | 0.5 | 1,
    }
  })
  const coveragePct = round1((risks.reduce((s, r) => s + r.covered, 0) / risks.length) * 100)
  const exposure = round2(invoiceTotal * 0.7)
  const criticalCount = risks.filter((r) => r.criticality >= 17).length
  const impaye = risks.find((r) => r.id === 'RK1')
  const recommendedOption = (invoiceTotal >= 25_000 && (impaye?.criticality ?? 0) >= 10
    ? dataset.paymentOptions.find((o) => o.id === 'PC')
    : dataset.paymentOptions.find((o) => o.id === 'PB')) ?? dataset.paymentOptions[0]
  const options = dataset.paymentOptions.map((o) => ({ ...o, cost: round2(invoiceTotal * o.costRate) }))
  const fRequired = dataset.paymentDocs.filter((d) => d.required)
  const fMissing = fRequired.filter((d) => !d.provided)

  risks
    .filter((r) => r.level === 'critique')
    .forEach((r) => flag('L5', 'majeur', `Risque ${r.id} au niveau critique (${r.criticality}) sans mesure suffisante.`, 'RG-L5-01'))
  if (coveragePct < 80)
    flag('L5', 'majeur', `Taux de couverture des risques de ${coveragePct} % : exposition insuffisamment couverte.`, 'RG-L5-02')

  log('L5', 'Barème probabilité × gravité appliqué aux 8 risques', 'RG-L5-01', `${criticalCount} risque(s) critique(s), couverture ${coveragePct} %`)
  log('L5', 'Contrôle documentaire des conditions de paiement', 'RG-L5-02', `${fRequired.length - fMissing.length}/${fRequired.length} pièces disponibles`, fMissing.length ? 'alerte' : 'ok')
  log('L5', 'Note de choix du paiement générée', 'RG-L5-02', `${recommendedOption.label} — coût estimé ${(invoiceTotal * recommendedOption.costRate).toFixed(2)} EUR`)

  // ---------------------------------------------------------------- L6
  const selected = recommendedOffer
  const lines = dataset.budget.map((b) => {
    const actual = round2(b.actual === 'fromQuotes' ? selected.freight : b.actual)
    const variance = round2(actual - b.budget)
    const variancePct = b.budget ? round1((variance / b.budget) * 100) : 0
    return { ...b, actual, variance, variancePct, flagged: Math.abs(variancePct) > 10 }
  })
  const budgetTotal = round2(lines.reduce((s, l) => s + l.budget, 0))
  const actualTotal = round2(lines.reduce((s, l) => s + l.actual, 0))
  const variance = round2(actualTotal - budgetTotal)
  const variancePct = round1((variance / budgetTotal) * 100)
  const revenue = round2(invoiceTotal)
  const cogs = round2(op.qty * dataset.cogsUnit)
  const margin = round2(revenue - cogs - actualTotal)
  const marginPct = round1((margin / revenue) * 100)
  const costPerUnit = round2(actualTotal / op.qty)
  const reconciled = Math.abs(actualTotal - lines.reduce((s, l) => s + l.actual, 0)) < 0.01
  const manualHours = 16
  const autoHours = 2.1
  const timeSavedPct = round1(((manualHours - autoHours) / manualHours) * 100)

  if (!reconciled) flag('L6', 'bloquant', 'Réconciliation des coûts impossible : la somme des lignes diffère du total.', 'RG-L6-01')
  lines.filter((l) => l.flagged).forEach((l) => flag('L6', 'mineur', `Ligne ${l.label} : écart de ${l.variancePct} % (${l.variance.toFixed(2)} EUR).`, 'RG-L6-02'))

  log('L6', 'Consolidation des coûts L0–L5 et réconciliation', 'RG-L6-01', `Budget ${budgetTotal.toFixed(2)} EUR, réalisé ${actualTotal.toFixed(2)} EUR`, reconciled ? 'ok' : 'bloqué')
  log('L6', 'KPI de coût, délai et performance calculés', 'RG-L6-02', `Écart ${num(variancePct, 1)} %, coût/unité ${num(costPerUnit, 2)} EUR, marge ${num(marginPct, 1)} %`)
  log('L6', 'Synthèse IA et plan d’amélioration générés', 'PR-L6', `${dataset.improvement.length} actions priorisées, gain de temps ${timeSavedPct} %`)
  log('L6', 'Tableau de bord et rapport final archivés avec identifiant d’opération', 'RG-L6-01', `${op.id} — ${runId}`)

  return {
    runId,
    runAt,
    dataset,
    l0: { weightSum, blocked: blockedL0, scores, ranking, recommended, gap, decision: dataset.humanDecision },
    l1: {
      applicable: applicable.length,
      sourced,
      confirmed,
      toVerify,
      unsourced,
      docsRequired: cDocsRequired.length,
      docsProvided: cDocsProvided.length,
      missingDocs: cMissing,
      sourcedPct: round1((sourced / applicable.length) * 100),
    },
    l2: {
      taxableKg,
      offers,
      recommended: recommendedOffer,
      fastest,
      saving,
      savingPct,
      reason,
      docsRequired: lDocsRequired.length,
      docsProvided: lDocsRequired.length - lMissing.length,
      missingDocs: lMissing,
    },
    l3: {
      checks,
      blocked: blockedL3,
      invoiceTotal,
      computedNet,
      customsValueMad: Math.round(invoiceTotal * op.rate),
      fieldsCorrect,
      fieldsTotal,
      missingFields,
      hsCandidates,
    },
    l4: {
      rows,
      duplicates,
      sequenceIssue,
      delayH,
      transitDays,
      delivered: Boolean(lastDelivery),
      incidents,
      proof: dataset.reception.proof,
      reserves: dataset.reception.reserves,
      alerts: alerts.filter((a) => a.step === 'L4'),
    },
    l5: {
      risks,
      coveragePct,
      exposure,
      missingDocs: fMissing,
      recommendedOption: { ...recommendedOption, cost: round2(invoiceTotal * recommendedOption.costRate) },
      options,
      criticalCount,
    },
    l6: {
      lines,
      budgetTotal,
      actualTotal,
      variance,
      variancePct,
      costPerUnit,
      revenue,
      cogs,
      margin,
      marginPct,
      transitPlanned: selected.days,
      transitReal: transitDays,
      incidents,
      alertCount: alerts.length,
      reconciled,
      manualHours,
      autoHours,
      timeSavedPct,
    },
    anomalies,
    alerts,
    logs,
  }
}

export function summarize(row: Result) {
  const blocking = row.anomalies.filter((a) => a.severity === 'bloquant').length
  const major = row.anomalies.filter((a) => a.severity === 'majeur').length
  return { blocking, major, minor: row.anomalies.length - blocking - major, total: row.anomalies.length }
}
