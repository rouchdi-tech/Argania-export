/**
 * Vérifie que les documents publiés qui recopient le moteur restent alignés
 * sur lui : `docs/dashboard/index.html` (servi sans build),
 * `docs/presentation/index.html` (support de soutenance) et la documentation
 * qui cite ses comptes.
 *
 * Tableau de bord : le contrôle lit son bloc de données, l'évalue sans
 * navigateur, puis compare les 18 règles, les 10 KPI et leurs écarts pour les
 * deux scénarios, les séries des graphiques, la décomposition de la valeur, le
 * résumé de coûts, le registre des risques et les six lignes du comparateur.
 *
 * Support : le texte des 25 diapositives est aplati (balises retirées, entités
 * décodées, espaces supprimés) puis confronté aux mêmes chiffres du moteur :
 * volumes, scores, offres, douane, couverture, coûts, benchmark, décision
 * humaine, identifiants de règles cités, comptes de règles, d'étapes, de
 * contrôles, de nœuds n8n et durées de la vidéo et du guide.
 *
 * Documentation publiée : `docs/README.md`, `docs/conformite/README.md`,
 * `docs/conformite/PARCOURS-JURY.md`, `docs/demonstration/GUIDE-DEMONSTRATION.md`,
 * `docs/video/README.md`, `docs/workflow/` (README, guides n8n, fiche L6),
 * `docs/livrables/README.md` et `docs/dossier-export/README.md` sont relus de
 * la même façon ; leurs comptes sont
 * confrontés à `RULES`, `PROMPTS`, au journal du run, au workflow n8n, au
 * support, aux livrables métier et aux séquences vidéo, et leurs durées à
 * `docs/video/durees.json` et au guide.
 *
 * Il échoue avec le libellé exact de la valeur divergente.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { BENCHMARK, PROMPTS, RULES, getDataset } from '../src/lib/dataset.ts'
import { runChain } from '../src/lib/engine.ts'

type Result = ReturnType<typeof runChain>
type DashboardRule = { id: string; step: string; type: string; expression: string; blocking: boolean }
type Dashboard = {
  RULES: DashboardRule[]
  CHAIN: { code: string; job: string; deliverable: string }[]
  COMPARE: string[][]
  BLOCKED: Record<'nominal' | 'perturbe', Record<string, string>>
  ruleTexts: (rules?: DashboardRule[]) => {
    nav: string
    title: string
    note: string
    chainNominal: string
    caption: string
  }
  chainTexts: (chain?: Dashboard['CHAIN']) => { title: string }
  scenarioTexts: (data?: Record<string, unknown>) => { note: string }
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
const PRESENTATION = join(ROOT, 'docs', 'presentation', 'index.html')
const WORKFLOW = join(ROOT, 'docs', 'workflow', 'n8n', 'argania-export-7-etapes.json')
const VIDEO_META = join(ROOT, 'docs', 'video', 'durees.json')
const GUIDE = join(ROOT, 'docs', 'demonstration', 'GUIDE-DEMONSTRATION.md')

/** Formate comme la page : espace insécable remplacé par une espace simple, virgule décimale. */
const fr = (n: number, digits = 2): string =>
  n.toFixed(digits).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')

const signed = (value: number, reference: number, digits = 2): string =>
  `${value >= reference ? '+' : '−'}${fr(Math.abs(value - reference), digits)}`

/** Les tableaux du registre stockent les nombres en texte ; les libellés varient d’une police à l’autre. */
const numeral = (value: string | number): number => (typeof value === 'number' ? value : Number(value))
const normalize = (value: string): string => value.replace(/[’']/g, "'").replace(/\s*\/\s*/g, '/')

/** Retire les balises et tous les espaces : la comparaison ignore la mise en page du support. */
const decode = (text: string): string =>
  text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&euro;/g, '€')
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))

const flat = (text: string): string =>
  decode(text.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, '')

/** Texte aplati des 25 diapositives, indexé par leur numéro. */
function loadDeck(html: string): Map<string, string> {
  const pages = new Map<string, string>()
  for (const section of html.split(/<section class="slide/).slice(1)) {
    const no = section.match(/class="page-no">\s*(\d{2})\s*\/\s*25/)
    if (no) pages.set(no[1], flat(section))
  }
  if (pages.size !== 25) {
    throw new Error(
      `Support introuvable : ${pages.size} diapositive(s) repérée(s) sur 25 ` +
        'dans docs/presentation/index.html (class="slide" + page-no « NN / 25 » attendus).',
    )
  }
  return pages
}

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
  const factory = new Function(
    `${source}\nreturn { RULES, CHAIN, COMPARE, BLOCKED, DATA, ruleTexts, chainTexts, scenarioTexts };`,
  ) as unknown as () => Dashboard
  return factory()
}

const failures: string[] = []
let checks = 0

function check(label: string, actual: unknown, expected: unknown): void {
  checks += 1
  if (JSON.stringify(actual) === JSON.stringify(expected)) return
  failures.push(`${label}\n    attendu : ${JSON.stringify(expected)}\n    trouvé  : ${JSON.stringify(actual)}`)
}

/** Le support cite un extrait : on vérifie sa présence dans la page aplatie. */
function claim(page: string, fragment: string, label = fragment): void {
  checks += 1
  const text = deck.get(page)
  if (!text) {
    failures.push(`support page ${page} · diapositive introuvable`)
    return
  }
  if (!text.includes(flat(fragment))) {
    failures.push(`support page ${page} · « ${label} »\n    attendu : ${fragment}\n    absent du texte de la diapositive`)
  }
}

/** Même vérification, mais les extraits doivent se suivre après une ancre (ligne d'un tableau). */
function claimAfter(page: string, anchor: string, fragments: string[], label: string): void {
  checks += 1
  const text = deck.get(page)
  if (!text) {
    failures.push(`support page ${page} · diapositive introuvable`)
    return
  }
  const start = text.indexOf(flat(anchor))
  if (start < 0) {
    failures.push(`support page ${page} · ${label} : ancre « ${anchor} » absente`)
    return
  }
  let cursor = start
  for (const fragment of fragments) {
    const at = text.indexOf(flat(fragment), cursor)
    if (at < 0) {
      failures.push(`support page ${page} · ${label} : « ${fragment} » absent après « ${anchor} »`)
      return
    }
    cursor = at + flat(fragment).length
  }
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

// ------------------------------------------------- comptes de règles du texte
const rulesTotal = page.RULES.length
const rulesBlocking = page.RULES.filter((r) => r.blocking).length
const ruleText = page.ruleTexts()
const augmented = [...page.RULES, { ...page.RULES[0], id: 'RG-TEST-01', blocking: true }]
const shifted = page.ruleTexts(augmented)
check('textes · lien de navigation', ruleText.nav, `${rulesTotal} règles`)
check('textes · titre de section', ruleText.title, `Les ${rulesTotal} règles versionnées`)
check(
  'textes · note de section',
  ruleText.note.startsWith(`${rulesBlocking} règles sont bloquantes`),
  true,
)
check(
  'textes · note de la chaîne nominale',
  ruleText.chainNominal.includes(`${rulesBlocking} règles peuvent arrêter la chaîne`),
  true,
)
check('textes · légende du tableau', ruleText.caption, `Les ${rulesTotal} règles versionnées du moteur`)
check('textes · total dérivé de RULES', shifted.nav, `${rulesTotal + 1} règles`)
check(
  'textes · note dérivée de RULES',
  shifted.note.startsWith(`${rulesBlocking + 1} règles sont bloquantes`),
  true,
)
check(
  'textes · note de chaîne dérivée de RULES',
  shifted.chainNominal.includes(`${rulesBlocking + 1} règles peuvent arrêter la chaîne`),
  true,
)
const chainText = page.chainTexts()
const extendedChain = [...page.CHAIN, { code: 'L7', job: 'Test', deliverable: 'Test' }]
check(
  'textes · titre de la chaîne',
  chainText.title,
  `Chaîne des ${page.CHAIN.length} étapes — ${page.CHAIN[0].code} à ${page.CHAIN[page.CHAIN.length - 1].code}`,
)
check(
  'textes · titre de chaîne dérivé de CHAIN',
  page.chainTexts(extendedChain).title,
  `Chaîne des ${extendedChain.length} étapes — L0 à L7`,
)
const scenarioText = page.scenarioTexts()
const scenarioCount = Object.keys(page.DATA).length
check('textes · note des scénarios', scenarioText.note.includes(`${scenarioCount} jeux`), true)
check(
  'textes · note des scénarios dérivée',
  page.scenarioTexts({ ...page.DATA, extra: page.DATA.nominal }).note.includes(`${scenarioCount + 1} jeux`),
  true,
)
check(
  'textes · plus aucun compte figé',
  [
    '18 règles',
    'dix-huit règles',
    'Cinq règles',
    'cinq règles',
    'sept étapes',
    'deux jeux',
    'deux scénarios',
  ].filter((s) => html.includes(s)),
  [],
)

// ------------------------------------------------- chaîne bloquée (scénario)
const l3Blocking = perturbe.l3.checks.filter((c) => c.status === 'bloquant').length
check(
  'chaîne perturbée · L3 : contrôles bloquants déclenchés',
  page.BLOCKED.perturbe?.L3,
  `${l3Blocking} contrôle${l3Blocking > 1 ? 's' : ''} bloquant${l3Blocking > 1 ? 's' : ''}`,
)
check('chaîne nominale · aucune étape bloquée', Object.keys(page.BLOCKED.nominal), [])
check(
  'chaîne perturbée · étapes bloquées',
  Object.keys(page.BLOCKED.perturbe ?? {}).sort(),
  [...new Set(perturbe.anomalies.filter((a) => a.severity === 'bloquant').map((a) => a.step))].sort(),
)

// ---------------------------------------------------------------- comparateur
const expectedCompare = [compareValues(nominal), compareValues(perturbe)]
check('comparateur : nombre de lignes', page.COMPARE.length, expectedCompare[0].length)
expectedCompare[0].forEach((_, i) => {
  check(`comparateur ligne ${i + 1} · nominal`, page.COMPARE[i]?.[1], expectedCompare[0][i])
  check(`comparateur ligne ${i + 1} · perturbé`, page.COMPARE[i]?.[2], expectedCompare[1][i])
})

// ------------------------------------------------- support de soutenance
const deckHtml = readFileSync(PRESENTATION, 'utf8')
const deck = loadDeck(deckHtml)
const source = getDataset('nominal')
const op = source.operation
const insurance = nominal.l2.recommended.insurance
const lc = nominal.l5.recommendedOption
const remise = nominal.l5.options.find((o) => o.id === 'PB')!
const lcGap = Math.round((lc.cost - remise.cost) * 100) / 100
const lcPct = Math.round((lc.cost / nominal.l5.exposure) * 10000) / 100
const deckBlocked = nominal.anomalies.filter((a) => a.severity === 'bloquant').length
const conforme = nominal.l3.checks.filter((c) => c.status === 'conforme').length
const decision = nominal.l0.decision
const chosen = decision.choice.match(/—\s*(.+?)\s+pour/)![1]
const decidedAt = decision.at.split('-').reverse().join('/')
const ranking = nominal.l0.ranking.map((row) => {
  if (row.final === null) {
    throw new Error(
      `L0 nominal : aucun score final pour ${row.name} — le support ne peut pas être contrôlé.`,
    )
  }
  return { ...row, final: row.final }
})
const partner = (name: string) => source.partners.find((p) => p.name === name)!
const benchmark = (id: string) => BENCHMARK.find((row) => row.id === id)!
const NUMBER_WORDS = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']

/** Compte d’étapes de la chaîne : une seule source, les étapes des règles du moteur. */
const chainSteps = new Set(RULES.map((rule) => rule.step)).size

/** Nombre de contrôles bloquants : une seule source, `RULES`, citée partout pareil. */
const blockingRules = RULES.filter((rule) => rule.blocking).length
const blockingWord = NUMBER_WORDS[blockingRules] ?? String(blockingRules)
const blockingWordCap = blockingWord.charAt(0).toUpperCase() + blockingWord.slice(1)

const criteriaLabels: Record<string, string> = {
  prix: 'prix',
  volume: 'volume',
  solidite: 'solidité',
  conformite: 'conformité bio',
  logistique: 'logistique France',
  notoriete: 'référence marché',
}

// --- comptes du support : chiffres et nombres en lettres confrontés au moteur
const slidesTotal = deck.size
const readable = (fragment: string): string =>
  decode(
    fragment
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ')
const headerText = readable(deckHtml.slice(0, deckHtml.indexOf('<section class="slide')))
const deckSections = deckHtml.split(/<section class="slide/).slice(1)
const countCorpus: [string, string][] = [
  ['en-tête', headerText],
  ...deckSections.map((section, i): [string, string] => [
    section.match(/class="page-no">\s*(\d{2})/)?.[1] ?? `#${i + 1}`,
    readable(section),
  ]),
]
const COUNT_WORDS: Record<string, number> = {
  zéro: 0,
  un: 1,
  deux: 2,
  trois: 3,
  quatre: 4,
  cinq: 5,
  six: 6,
  sept: 7,
  huit: 8,
  neuf: 9,
  dix: 10,
  'dix-huit': 18,
  vingt: 20,
  'vingt-cinq': 25,
}
const countPattern =
  /\b(\d+|[Zz]éro|[Uu]n|[Dd]eux|[Tt]rois|[Qq]uatre|[Cc]inq|[Ss]ix|[Ss]ept|[Hh]uit|[Nn]euf|[Dd]ix|[Dd]ix-huit|[Vv]ingt-cinq)\s+(règles|étapes|diapositives|prompts|contrôles)\b/g
const allowedCounts: Record<string, number[]> = {
  règles: [RULES.length],
  étapes: [chainSteps],
  diapositives: [slidesTotal],
  prompts: [PROMPTS.length],
  contrôles: [blockingRules, conforme, nominal.l3.checks.length],
}
const parseCount = (token: string): number =>
  /^\d+$/.test(token) ? Number(token) : COUNT_WORDS[token.toLowerCase()]
const wrongCounts: string[] = []
for (const [pageNo, text] of countCorpus) {
  countPattern.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = countPattern.exec(text))) {
    const [, token, noun] = match
    if (!allowedCounts[noun].includes(parseCount(token))) {
      wrongCounts.push(`page ${pageNo} · « ${match[0]} »`)
    }
  }
}
check('support · comptes figés (règles, étapes, contrôles, diapositives, prompts)', wrongCounts, [])
for (const [pageNo, text] of deck) {
  check(`support page ${pageNo} · numéro de diapositive`, text.includes(flat(`${pageNo} / ${slidesTotal}`)), true)
}

// --- contrôles bloquants : benchmark et toutes les mentions du support
check('benchmark BM6 · contrôles bloquants', benchmark('BM6').automated, `${blockingRules} contrôles`)
claim('01', `${blockingWordCap} contrôles bloquants`)
claim('08', `${blockingWord} sont bloquantes`)

// --- diapositive 01 : identité de l'opération et volumétrie des preuves
claim('01', op.id)
claim('01', `${fr(op.qty, 0)} flacons · ${fr(nominal.l6.revenue, 0)} EUR`)
claim('01', `${RULES.length} versionnées`)
claim('01', `${PROMPTS.length} prompts encadrés`)
claim('01', `${nominal.logs.length} entrées de journal`)

// --- diapositive 03 : hypothèses du comparatif manuel
claim('03', benchmark('BM1').manual)
claim('03', benchmark('BM3').manual)

// --- diapositive 04 : cas fil rouge
claim('04', `${fr(op.qty, 0)} flacons · ${fr(op.cartons, 0)} cartons · ${fr(op.pallets, 0)} palettes`)
claim('04', `${fr(op.netKg, 0)} kg net · ${fr(op.grossKg, 0)} kg brut · ${op.volumeM3} m³`)
claim('04', `${fr(nominal.l6.revenue, 0)} EUR (${fr(op.qty, 0)} × ${fr(op.unitPrice)})`)

// --- diapositive 06 : arbitrage transport et assurance
claim('06', nominal.l2.recommended.carrier)
claim('06', `${fr(nominal.l2.recommended.landed)} €`)
claim('06', `${fr(insurance)} EUR sur ${fr(nominal.l6.revenue, 0)} EUR`)

// --- diapositive 07 : arbitrage paiement
claim('07', `${fr(nominal.l5.exposure, 0)} EUR`)
claim('07', `${fr(lc.cost)} €`)
claim('07', `${fr(remise.cost)} €`)
claim('07', `${fr(lcPct)} % de l'exposition`)
claim('07', `${fr(lc.costRate * 100)} % du montant`)
claim('07', `${fr(lcGap)} EUR de plus`)
claim('07', 'RG-L5-02')

// --- diapositive 08 : répartition règles / IA / humain
claim('08', `${RULES.length} règles identifiées RG-L0-01 … RG-L6-02`)
claim('08', `${PROMPTS.length} prompts`)

// --- diapositive 10 : la chaîne en sept étapes
claim('10', ranking.map((row) => fr(row.final, 1)).join(' / '))
claim('10', `${nominal.l1.applicable} obligations`)
claim('10', `${nominal.l1.sourced} sourcées · ${fr(nominal.l1.sourcedPct, 1)} %`)
claim('10', `${nominal.l2.offers.length} cotations`)
claim('10', `${fr(nominal.l2.recommended.landed)} EUR`)
claim('10', `${fr(nominal.l3.customsValueMad, 0)} MAD`)
claim('10', `${nominal.l3.fieldsCorrect}/${nominal.l3.fieldsTotal} champs`)
claim('10', `retard ${fr(nominal.l4.delayH, 1)} h`)
claim('10', `${nominal.alerts.length} alertes`)
claim('10', `${fr(nominal.l5.coveragePct, 1)} % couvert`)
claim('10', `${fr(nominal.l5.exposure, 0)} EUR`)
claim('10', `+${fr(nominal.l6.variancePct, 1)} % budget`)
claim('10', `marge ${fr(nominal.l6.marginPct, 1)} %`)
claim('10', `${blockingWordCap} contrôles bloquants`)

// --- diapositive 11 : indicateur clé par livrable
claim('11', `${fr(ranking[0].final, 1)}/100`)
claim('11', `${fr(nominal.l1.sourcedPct, 1)} % sourcé`)
claim('11', `${fr(nominal.l2.taxableKg, 0)} kg`)
claim('11', `${fr(nominal.l3.customsValueMad, 0)} MAD`)
claim('11', `${fr(nominal.l4.delayH, 1)} h de retard`)
claim('11', `${fr(nominal.l5.coveragePct, 1)} % couvert`)
claim('11', `marge ${fr(nominal.l6.marginPct, 1)} %`)

// --- diapositive 12 : partenaires, critères et décision du comité
for (const row of ranking) {
  const p = partner(row.name)
  claimAfter(
    '12',
    row.name,
    [`${fr(p.price)} €`, `${fr(p.volume, 0)}`, `${fr(row.final, 1)}`],
    `partenaire ${row.name}`,
  )
}
claim(
  '12',
  source.criteria.map((c) => `${criteriaLabels[c.id]} ${fr(c.weight, 0)} %`).join(', '),
)
claim('12', `${fr(nominal.l0.gap, 1)} points`)
claim('12', `Le comité a retenu ${chosen} le ${decidedAt}.`)

// --- diapositive 13 : conformité et douane
claim(
  '13',
  `${nominal.l1.applicable} applicables · ${nominal.l1.sourced} sourcées (${fr(nominal.l1.sourcedPct, 1)} %) · ` +
    `${nominal.l1.confirmed} confirmées · ${nominal.l1.toVerify} à vérifier`,
)
claim('13', `${fr(nominal.l3.customsValueMad, 0)} MAD`)
claim('13', `${fr(nominal.l6.revenue, 0)} EUR × ${fr(op.rate)}`)
claim(
  '13',
  `${nominal.l3.fieldsCorrect} champs sur ${nominal.l3.fieldsTotal} exploitables, ${conforme} contrôles conformes sur ${nominal.l3.checks.length}`,
)

// --- diapositive 13 : volumétrie des contrôles L3 (six contrôles de cohérence)
claim('13', `${nominal.l3.checks.length} contrôles`)

// --- orchestration n8n : compte réel des nœuds du workflow publié
const workflow = JSON.parse(readFileSync(WORKFLOW, 'utf8')) as {
  nodes: { name: string; type: string }[]
}
const workflowNodes = workflow.nodes.length
const smtpNodes = workflow.nodes.filter((node) => node.type === 'n8n-nodes-base.emailSend').length
const respondNodes = workflow.nodes.filter(
  (node) => node.type === 'n8n-nodes-base.respondToWebhook',
).length
const guardNodes = workflow.nodes.filter((node) => /garde-fou/.test(node.name)).length
const codeNodes = workflow.nodes.filter((node) => node.type === 'n8n-nodes-base.code').length
const inWords = (value: number): string => NUMBER_WORDS[value] ?? String(value)
check('workflow n8n · un garde-fou par étape', guardNodes, chainSteps)
claim('09', `${workflowNodes} nœuds`)
claim('17', `${workflowNodes} nœuds`)
claim('22', `workflow n8n de ${workflowNodes} nœuds`)
claim('17', `${smtpNodes} nœuds SMTP`)
claim('17', `${inWords(guardNodes)} garde-fous`)
claim('17', `${inWords(respondNodes)} réponses HTTP`)
claim('03', `${nominal.l6.manualHours} h par opération`)
claim('06', `${op.deadlineDays} jours`)

// --- diapositive 14 : comparateur L2 et suivi L4
for (const carrier of ['Atlas Freight', 'Maghreb Logistique']) {
  const offer = nominal.l2.offers.find((o) => o.carrier === carrier)!
  claimAfter(
    '14',
    carrier,
    [fr(offer.freight), fr(offer.insurance), fr(offer.possession), fr(offer.landed)],
    `offre ${carrier}`,
  )
}
claim('14', `${fr(nominal.l2.taxableKg, 0)} kg`)
claim('14', `${fr(nominal.l2.saving)} EUR (−${fr(nominal.l2.savingPct, 1)} %)`)
claim('14', `${fr(nominal.l4.delayH, 1)} h`)
claim('14', `${fr(nominal.l4.transitDays, 1)} j`)
claim('14', `Alertes ${nominal.alerts.length}`)
claim('14', `${nominal.l4.incidents} incidents`)
claim('14', `Doublons ${nominal.l4.duplicates.length}`)

// --- diapositive 15 : finance et performance
claim('15', `Exposition ${fr(nominal.l5.exposure, 0)} €`)
claim('15', `Couverture ${fr(nominal.l5.coveragePct, 1)} %`)
claim('15', `${nominal.l5.risks.length} risques, ${nominal.l5.criticalCount} critique`)
claim('15', `coût ${fr(lc.cost, 0)} EUR (${fr(lc.costRate * 100)} %)`)
claim(
  '15',
  `Marge nette ${fr(nominal.l6.marginPct, 1)} % ${fr(nominal.l6.margin)} EUR`,
)
claim(
  '15',
  `Coût complet ${fr(nominal.l6.actualTotal)} EUR pour ${fr(nominal.l6.budgetTotal, 0)} EUR budgétés : ` +
    `+${fr(nominal.l6.variance)} EUR (+${fr(nominal.l6.variancePct, 1)} %), soit ${fr(nominal.l6.costPerUnit)} EUR par flacon`,
)
claim(
  '15',
  `Gain de temps ${nominal.l6.manualHours} h → ${fr(nominal.l6.autoHours, 1)} h (−${fr(nominal.l6.timeSavedPct, 1)} %)`,
)

// --- diapositive 16 : jeu perturbé
claim(
  '16',
  `${perturbe.anomalies.length} anomalies dont ` +
    `${perturbe.anomalies.filter((a) => a.severity === 'bloquant').length} bloquantes, ${perturbe.alerts.length} alertes`,
)
const deckGapPct =
  Math.round(
    (Math.abs(perturbe.l2.offers[0].landed - perturbe.l2.offers[1].landed) /
      Math.max(perturbe.l2.offers[0].landed, perturbe.l2.offers[1].landed)) *
      10000,
  ) / 100
claim('16', `${fr(deckGapPct)} % d'écart`)
claim('16', `${perturbe.l3.fieldsCorrect}/${perturbe.l3.fieldsTotal} champs`)
claim('16', `${perturbe.l4.duplicates.length} doublons`)
claim(
  '16',
  `Criticité ${perturbe.l5.risks[0].criticality} « ${perturbe.l5.risks[0].level} », couverture ${fr(perturbe.l5.coveragePct, 0)} %`,
)

// --- diapositive 20 : traçabilité
claim('20', `Règles versionnées ${RULES.length}`)
claim('20', `Prompts encadrés ${PROMPTS.length}`)
claim('20', `Journal ${nominal.logs.length}`)
claim('20', `Anomalies ${nominal.anomalies.length}`)
claim('20', `${nominal.anomalies.length} dont ${deckBlocked} bloquante`)
claim('20', `${benchmark('BM1').manual} de production manuelle → ${benchmark('BM1').automated}`)
claim('20', `${benchmark('BM4').manual} → ${benchmark('BM4').automated}`)

// --- diapositive 21 : comparatif manuel / automatisé, ligne par ligne
claim(
  '21',
  `Production des 7 livrables ${benchmark('BM1').manual} ${benchmark('BM1').automated} ` +
    `−${fr(nominal.l6.timeSavedPct, 1)} %`,
)
claim(
  '21',
  `Régénération après changement d'entrée ${benchmark('BM2').manual} ${benchmark('BM2').automated}`,
)
claim(
  '21',
  `Taux d'erreur de calcul ${benchmark('BM3').manual} ${benchmark('BM3').automated}`,
)
claim(
  '21',
  `Coût de production (250 MAD/h) ${benchmark('BM4').manual} ${benchmark('BM4').automated}`,
)
claim(
  '21',
  `Traçabilité des règles partielle, mémoire ${benchmark('BM5').automated}`,
)
claim(
  '21',
  `Contrôles bloquants avant diffusion aucun systématique ${blockingRules} contrôles`,
)

// --- diapositive 22 : durées de la vidéo et du guide, lues dans leurs sources
const videoSeconds = Math.round(
  (JSON.parse(readFileSync(VIDEO_META, 'utf8')) as { total_s: number }).total_s,
)
const videoLabel = `${Math.floor(videoSeconds / 60)} min ${String(videoSeconds % 60).padStart(2, '0')}`
const guideDuration = readFileSync(GUIDE, 'utf8').match(/Parcours de démonstration \((\d+) minutes\)/)
if (!guideDuration) {
  throw new Error(
    'Durée du guide introuvable dans docs/demonstration/GUIDE-DEMONSTRATION.md : ' +
      'la section doit s’intituler « Parcours de démonstration (N minutes) ».',
  )
}
const guideMinutes = Number(guideDuration[1])
claim('22', `${videoLabel}`)
claim('22', `guide de démonstration de ${guideMinutes} minutes`)

// --- autres documents publiés : comptes cités confrontés à leurs sources
const livrablesCount = readdirSync(join(ROOT, 'docs', 'livrables', '04_LIVRABLES')).length
const videoScenes = (
  JSON.parse(readFileSync(join(ROOT, 'docs', 'video', 'script.json'), 'utf8')) as {
    segments: unknown[]
  }
).segments.length
const DOCUMENTS: [string, string, Record<string, number[]>?][] = [
  ['docs/README.md', 'README docs'],
  ['docs/conformite/README.md', 'conformité'],
  ['docs/conformite/PARCOURS-JURY.md', 'parcours jury'],
  ['docs/demonstration/GUIDE-DEMONSTRATION.md', 'guide de démonstration'],
  ['docs/video/README.md', 'README vidéo'],
  // Ces guides citent aussi des sous-ensembles de nœuds (SMTP, Code, un par étape).
  ['docs/workflow/README.md', 'README workflow', { nœuds: [workflowNodes, smtpNodes] }],
  [
    'docs/workflow/n8n/README.md',
    'README n8n',
    { nœuds: [workflowNodes, smtpNodes, codeNodes, chainSteps] },
  ],
  ['docs/workflow/n8n/README-IMPORT.md', 'import n8n', { nœuds: [workflowNodes, smtpNodes] }],
  ['docs/workflow/n8n/IMPORT-CHECKLIST.md', 'checklist import n8n', { nœuds: [workflowNodes, smtpNodes] }],
  ['docs/workflow/etapes/L6.md', 'fiche L6'],
  ['docs/livrables/README.md', 'README livrables'],
  // Le dossier d'export décrit sa propre chaîne documentaire en 11 étapes,
  // distincte des sept étapes L0–L6 du moteur.
  ['docs/dossier-export/README.md', 'README dossier export', { étapes: [11] }],
]
const docCounts: Record<string, number[]> = {
  règles: [RULES.length],
  bloquantes: [blockingRules],
  prompts: [PROMPTS.length],
  entrées: [nominal.logs.length],
  nœuds: [workflowNodes],
  'garde-fous': [guardNodes],
  diapositives: [slidesTotal],
  étapes: [chainSteps],
  fichiers: [livrablesCount],
  séquences: [videoScenes],
}
const countWords = Object.keys(COUNT_WORDS)
  .sort((a, b) => b.length - a.length)
  .map((word) => word.replace('-', '\\-'))
  .join('|')
const docPattern = new RegExp(
  `\\b(\\d+|${countWords})\\s+(règles|bloquantes|prompts|entrées|nœuds|garde-fous|diapositives|étapes|fichiers|séquences)\\b`,
  'gi',
)
const wrongDocCounts: string[] = []
for (const [path, label, extra] of DOCUMENTS) {
  for (const line of readFileSync(join(ROOT, path), 'utf8').split('\n')) {
    // « 5 étapes validées » et « chaîne documentaire en 11 étapes » ne comptent
    // pas les étapes du moteur.
    const skip = /valid|documentaire/i.test(line)
    docPattern.lastIndex = 0
    let match: RegExpExecArray | null
    while ((match = docPattern.exec(line))) {
      const [, token, noun] = match
      const value = /^\d+$/.test(token) ? Number(token) : COUNT_WORDS[token.toLowerCase()]
      if (skip && noun === 'étapes') continue
      const allowed = extra?.[noun] ?? docCounts[noun]
      if (!allowed.includes(value)) {
        wrongDocCounts.push(`${label} · « ${match[0]} »`)
      }
    }
    for (const minutes of line.match(/\b(\d+) minutes\b/g) ?? []) {
      if (Number(minutes.split(' ')[0]) !== guideMinutes) {
        wrongDocCounts.push(`${label} · « ${minutes} »`)
      }
    }
    const video = line.match(/\b\d+ min \d{2}\b/)
    if (video && video[0] !== videoLabel) wrongDocCounts.push(`${label} · « ${video[0]} »`)
  }
}
check('documents publiés · comptes cités et durées', wrongDocCounts, [])

// --- diapositive 25 : conclusion
claim('25', benchmark('BM2').automated)
claim('25', `Auditable ${nominal.logs.length}`)
claim('25', `Contrôlé ${blockingRules} contrôles bloquants`)

// --- identifiants de règles cités : chacun doit exister dans le moteur
const knownRules = new Set(RULES.map((rule) => rule.id))
const citedRules = [...new Set(deckHtml.match(/RG-L\d-\d\d/g) ?? [])]
for (const id of citedRules) {
  checks += 1
  if (!knownRules.has(id)) failures.push(`support · règle citée inconnue du moteur : ${id}`)
}
checks += 1
if (citedRules.length < 6) {
  failures.push(`support · ${citedRules.length} identifiant(s) de règle cité(s), au moins 6 attendus`)
}

// ---------------------------------------------------------------- résultat
if (failures.length > 0) {
  console.error(
    `Documents désalignés du moteur : ${failures.length} valeur(s) divergente(s) sur ${checks} contrôles.\n` +
      'Corriger docs/dashboard/index.html ou docs/presentation/index.html (ou le moteur, si c’est lui qui a raison), puis relancer.\n',
  )
  failures.forEach((failure) => console.error(`  ✗ ${failure}`))
  process.exit(1)
}

console.log(
  `Tableau de bord et support alignés sur le moteur : ${RULES.length} règles, ${PROMPTS.length} prompts, ` +
    `2 scénarios, ${checks} contrôles (KPI, graphiques, risques, comparateur, diapositives 01–25).`,
)
