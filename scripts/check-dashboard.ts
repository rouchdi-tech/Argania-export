/**
 * Vérifie que le tableau de bord autonome (`docs/dashboard/index.html`) reste
 * aligné sur le moteur : les 18 règles et les chiffres affichés sont recopiés
 * dans la page (elle est servie sans build), donc rien ne les relie
 * automatiquement à `src/lib/dataset.ts` et `src/lib/engine.ts`.
 *
 * Le contrôle lit le bloc de données de la page, l'évalue sans navigateur, puis
 * compare :
 *  - les 18 règles, champ par champ ;
 *  - les 10 KPI et leurs écarts, pour les deux scénarios ;
 *  - les séries des graphiques (transport, coûts, risques, douane, temps) ;
 *  - la décomposition de la valeur et le résumé de coûts ;
 *  - le registre des risques ;
 *  - les six lignes du comparateur nominal / perturbé.
 *
 * Il échoue avec le libellé exact de la valeur divergente.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { RULES } from '../src/lib/dataset.ts'
import { runChain } from '../src/lib/engine.ts'

type Result = ReturnType<typeof runChain>
type DashboardRule = { id: string; step: string; type: string; expression: string; blocking: boolean }
type Dashboard = {
  RULES: DashboardRule[]
  CHAIN: { code: string; job: string; deliverable: string }[]
  COMPARE: string[][]
  DATA: Record<
    'nominal' | 'perturbe',
    {
      kpis: { label: string; value: string; delta: string; cls: string; vs?: string }[]
      transport: { offers: { label: string; value: number; retained: boolean }[]; note: string }
      costs: { labels: string[]; budget: number[]; actual: number[] }
      costSummary: string
      risk: { covered: number; exposed: number }
      douane: { ok: number; nok: number }
      time: { manuel: number; auto: number }
      events: string[][]
      risks: (string | number)[][]
      value: { achat: number; logistique: number; marge: number }
    }
  >
}

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const PAGE = join(ROOT, 'docs', 'dashboard', 'index.html')

/** Formate comme la page : espace insécable remplacé par une espace simple, virgule décimale. */
const fr = (n: number, digits = 2): string =>
  n.toFixed(digits).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const signed = (value: number, reference: number, digits = 2): string =>
  `${value >= reference ? '+' : '−'}${fr(Math.abs(value - reference), digits)}`

/** Les tableaux du registre stockent les nombres en texte ; les libellés varient d’une police à l’autre. */
const numeral = (value: string | number): number => (typeof value === 'number' ? value : Number(value))
const normalize = (value: string): string => value.replace(/[’']/g, "'").replace(/\s*\/\s*/g, '/')

function loadDashboard(html: string): Dashboard {
  const start = html.indexOf('const RULES = [')
  const end = html.indexOf("let current = 'nominal';")
  if (start < 0 || end < 0 || end <= start) {
    throw new Error(
      'Bloc de données introuvable dans docs/dashboard/index.html : ' +
        'le script doit contenir « const RULES = [ » puis « let current = \'nominal\'; ».',
    )
  }
  const source = html.slice(start, end)
  const factory = new Function(`${source}\nreturn { RULES, CHAIN, COMPARE, DATA };`) as unknown as () => Dashboard
  return factory()
}

const failures: string[] = []
let checks = 0

function check(label: string, actual: unknown, expected: unknown): void {
  checks += 1
  if (JSON.stringify(actual) === JSON.stringify(expected)) return
  failures.push(`${label}\n    attendu : ${JSON.stringify(expected)}\n    trouvé  : ${JSON.stringify(actual)}`)
}

function kpis(r: Result, nominal: Result, kind: 'nominal' | 'perturbe') {
  const rec = r.l2.recommended
  const blocked = r.anomalies.filter((a) => a.severity === 'bloquant').length
  const alertCount = r.alerts.length
  const rows: { value: string; delta: string; vs?: string }[] = [
    {
      value: `${fr(r.l6.revenue, 0)} EUR`,
      delta: `${fr(r.dataset.operation.qty, 0)} × ${fr(r.dataset.operation.unitPrice)} EUR`,
    },
    {
      value: `${fr(r.l2.taxableKg, 0)} kg`,
      delta: `max(${fr(r.dataset.operation.grossKg, 0)} ; ${r.dataset.operation.volumeM3} m³ × 333)`,
    },
    { value: `${fr(rec.landed)} EUR`, delta: `${rec.carrier} retenu` },
    { value: `${fr(r.l4.transitDays, 1)} j`, delta: `retard ${fr(r.l4.delayH, 1)} h` },
    { value: `${fr(r.l3.customsValueMad, 0)} MAD`, delta: `${fr(r.l6.revenue, 0)} × ${fr(r.dataset.operation.rate, 2)}` },
    { value: `${r.l3.fieldsCorrect} / ${r.l3.fieldsTotal}`, delta: `${r.l3.checks.filter((c) => c.status === 'conforme').length} contrôles sur 6` },
    { value: `${fr(r.l5.coveragePct, 1)} %`, delta: `exposition ${fr(r.l5.exposure, 0)} EUR` },
    { value: `${fr(r.l6.marginPct, 1)} %`, delta: `${fr(r.l6.margin)} EUR` },
    { value: `−${fr(r.l6.timeSavedPct, 1)} %`, delta: `${r.l6.manualHours} h → ${fr(r.l6.autoHours, 1)} h` },
    {
      value: `${r.anomalies.length}`,
      delta: blocked === 0 ? `${blocked} bloquante · ${alertCount} alertes` : `${blocked} bloquantes`,
    },
  ]
  if (kind === 'perturbe') {
    rows[2].vs = `${signed(rec.landed, nominal.l2.recommended.landed)} EUR vs nominal`
    rows[5].vs = `${signed(r.l3.fieldsCorrect, nominal.l3.fieldsCorrect, 0)} champs vs nominal`
    rows[6].vs = `${signed(r.l5.coveragePct, nominal.l5.coveragePct, 1)} pts vs nominal`
    if (r.l6.marginPct !== nominal.l6.marginPct) {
      rows[7].vs = `${signed(r.l6.marginPct, nominal.l6.marginPct, 1)} pt vs nominal`
    }
    rows[9].vs = `${signed(r.anomalies.length, nominal.anomalies.length, 0)} vs nominal`
  }
  return rows
}

function compareValues(r: Result): string[] {
  const rec = r.l2.recommended
  const blocked = r.anomalies.filter((a) => a.severity === 'bloquant').length
  return [
    `${rec.carrier} — ${fr(rec.landed)} EUR`,
    `${fr(r.l6.actualTotal)} EUR (+${fr(r.l6.variancePct, 1)} %)`,
    `${r.l3.fieldsCorrect} / ${r.l3.fieldsTotal}`,
    `${fr(r.l5.coveragePct, 1)} % — exposition ${fr(r.l5.exposure, 0)} EUR`,
    `${fr(r.l6.marginPct, 1)} % — ${fr(r.l6.margin)} EUR`,
    `${r.anomalies.length} — ${blocked} bloquante${blocked > 1 ? 's' : ''}`,
  ]
}

const html = readFileSync(PAGE, 'utf8')
const page = loadDashboard(html)

// ---------------------------------------------------------------- règles
check('nombre de règles', page.RULES.length, RULES.length)
RULES.forEach((rule, i) => {
  const shown = page.RULES[i]
  const label = `règle ${i + 1} (${rule.id})`
  if (!shown) {
    check(label, null, rule)
    return
  }
  check(`${label} · identifiant`, shown.id, rule.id)
  check(`${label} · étape`, shown.step, rule.step)
  check(`${label} · type`, shown.type, rule.type)
  check(`${label} · expression`, shown.expression, rule.expression)
  check(`${label} · portée`, shown.blocking, rule.blocking)
})
check(
  'chaîne : sept étapes L0–L6',
  page.CHAIN.map((s) => s.code),
  ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6'],
)

// ---------------------------------------------------------------- scénarios
const nominal = runChain('nominal', undefined, undefined, '2026-11-01T00:00:00Z')
const perturbe = runChain('perturbe', undefined, undefined, '2026-11-01T00:00:00Z')
const results = { nominal, perturbe }

for (const kind of ['nominal', 'perturbe'] as const) {
  const r = results[kind]
  const shown = page.DATA[kind]
  const expectedKpis = kpis(r, nominal, kind)

  check(`KPI ${kind} : nombre`, shown.kpis.length, expectedKpis.length)
  expectedKpis.forEach((expected, i) => {
    const actual = shown.kpis[i]
    const label = `KPI ${kind} ${i + 1} « ${actual?.label ?? expected.value} »`
    if (!actual) {
      check(label, null, expected)
      return
    }
    check(`${label} · valeur`, actual.value, expected.value)
    check(`${label} · précision`, actual.delta, expected.delta)
    check(`${label} · écart au nominal`, actual.vs ?? null, expected.vs ?? null)
  })

  // Série du comparateur transport : même offre, même montant, même rang.
  const offers = r.l2.offers.map((o) => ({
    label: o.carrier,
    value: o.landed,
    retained: o.id === r.l2.recommended.id,
  }))
  check(
    `transport ${kind} : offres`,
    shown.transport.offers.map((o) => o.label).sort(),
    offers.map((o) => o.label).sort(),
  )
  for (const expected of offers) {
    const actual = shown.transport.offers.find((o) => o.label === expected.label)
    check(`transport ${kind} · ${expected.label}`, actual ? { value: actual.value, retained: actual.retained } : null, {
      value: expected.value,
      retained: expected.retained,
    })
  }

  // Budget vs réalisé : les montants par ligne, dans l'ordre du moteur.
  check(`coûts ${kind} : nombre de lignes`, shown.costs.budget.length, r.l6.lines.length)
  check(`coûts ${kind} : libellés`, shown.costs.labels.length, r.l6.lines.length)
  check(`coûts ${kind} : budget`, shown.costs.budget, r.l6.lines.map((l) => l.budget))
  check(`coûts ${kind} : réalisé`, shown.costs.actual, r.l6.lines.map((l) => l.actual))
  for (const fragment of [
    fr(r.l6.actualTotal),
    signed(r.l6.variance, 0),
    `${fr(r.l6.variancePct, 1)} % du budget`,
  ]) {
    checks += 1
    if (!shown.costSummary.includes(fragment)) {
      failures.push(`coûts ${kind} · résumé : « ${fragment} » absent de « ${shown.costSummary} »`)
    }
  }

  check(`risques ${kind} : couverture`, shown.risk.covered, r.l5.coveragePct)
  check(`risques ${kind} : exposition`, shown.risk.exposed, Math.round((100 - r.l5.coveragePct) * 10) / 10)
  check(`douane ${kind} : champs exploitables`, shown.douane.ok, r.l3.fieldsCorrect)
  check(`douane ${kind} : champs manquants`, shown.douane.nok, r.l3.fieldsTotal - r.l3.fieldsCorrect)
  check(`temps ${kind} : manuel`, shown.time.manuel, r.l6.manualHours)
  check(`temps ${kind} : automatisé`, shown.time.auto, r.l6.autoHours)
  check(`valeur ${kind} : achat`, shown.value.achat, r.l6.cogs)
  check(`valeur ${kind} : logistique`, shown.value.logistique, r.l6.actualTotal)
  check(`valeur ${kind} : marge`, shown.value.marge, r.l6.margin)

  // Registre des risques : identifiant, libellé, barème, niveau et couverture.
  check(`registre des risques ${kind} : nombre`, shown.risks.length, r.l5.risks.length)
  r.l5.risks.forEach((risk, i) => {
    const row = shown.risks[i]
    const label = `risque ${kind} ${risk.id}`
    if (!row) {
      check(label, null, risk.id)
      return
    }
    check(`${label} · identifiant`, row[0], risk.id)
    check(`${label} · libellé`, normalize(String(row[1])), normalize(risk.label))
    check(`${label} · probabilité`, numeral(row[2]), risk.probability)
    check(`${label} · gravité`, numeral(row[3]), risk.gravity)
    check(`${label} · criticité`, numeral(row[4]), risk.criticality)
    check(`${label} · niveau`, row[5], risk.level)
    check(`${label} · couverture`, row[6], risk.coverage)
  })
}

// ---------------------------------------------------------------- comparateur
const expectedCompare = [compareValues(nominal), compareValues(perturbe)]
check('comparateur : nombre de lignes', page.COMPARE.length, expectedCompare[0].length)
expectedCompare[0].forEach((_, i) => {
  check(`comparateur ligne ${i + 1} · nominal`, page.COMPARE[i]?.[1], expectedCompare[0][i])
  check(`comparateur ligne ${i + 1} · perturbé`, page.COMPARE[i]?.[2], expectedCompare[1][i])
})

// ---------------------------------------------------------------- résultat
if (failures.length > 0) {
  console.error(
    `Tableau de bord désaligné du moteur : ${failures.length} valeur(s) divergente(s) sur ${checks} contrôles.\n` +
      'Corriger docs/dashboard/index.html (ou le moteur, si c’est lui qui a raison), puis relancer.\n',
  )
  failures.forEach((failure) => console.error(`  ✗ ${failure}`))
  process.exit(1)
}

console.log(
  `Tableau de bord aligné sur le moteur : ${RULES.length} règles, 2 scénarios, ` +
    `${checks} contrôles de valeurs (KPI, graphiques, risques, comparateur).`,
)
