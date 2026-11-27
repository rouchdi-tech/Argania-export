/**
 * Génère les neuf livrables du dossier dans docs/livrables/.
 *
 * Toutes les valeurs proviennent de src/lib/engine.ts exécuté ici : les
 * documents, classeurs et journaux sont donc strictement cohérents avec
 * l’application. Usage : bun run livrables
 */
import fs from 'node:fs'
import path from 'node:path'
import { runChain } from '../../src/lib/engine'
import { COMPANY, PROMPTS, RULES, getDataset } from '../../src/lib/dataset'
import { buildXlsx, type SheetSpec } from '../../src/lib/xlsx'
import { buildDocxRich, buildPdf, type Block, type DocMeta } from './kit'
import { GENERATED_AT } from './clock'
import { cartographieBlocks, preuvesBlocks, reportBlocks, VALUES } from './docs'
import {
  automationSheets,
  benchmarkSheets,
  datasetSheets,
  fichesSheets,
  journalSheets,
  l0Sheets,
  l1Sheets,
  l2Sheets,
  l3Json,
  l3Sheets,
  l4Csv,
  l4Sheets,
  l5Sheets,
  l6RegenerationSheets,
  l6Sheets,
} from './livrables'

const ROOT = process.cwd()
const OUT = path.join(ROOT, 'docs', 'livrables')
const SUB = path.join(OUT, '04_LIVRABLES')

const { eur, dec, int, pct, statutOf } = VALUES

// L'horodatage est ancré (voir clock.ts) : deux exécutions produisent des
// fichiers identiques, ce que la CI vérifie par `git diff --exit-code`.
const nominal = runChain('nominal', undefined, undefined, GENERATED_AT)
const perturbe = runChain('perturbe', undefined, undefined, GENERATED_AT)

// Rejeu à une seule entrée modifiée : le coût réalisé du poste B4 change.
const base = getDataset('nominal')
const ligneB4 = base.budget.find((b) => b.id === 'B4')!
const CHANGEMENT = {
  id: 'B4',
  label: `${ligneB4.label} — coût réalisé`,
  before: typeof ligneB4.actual === 'number' ? ligneB4.actual : 0,
  after: 178,
}
const variante = runChain(
  'nominal',
  {
    ...base,
    budget: base.budget.map((b) => (b.id === CHANGEMENT.id ? { ...b, actual: CHANGEMENT.after } : b)),
  },
  'V1',
  GENERATED_AT,
)
const op = nominal.dataset.operation
const RUN = nominal.runId

const written: { file: string; size: number; role: string }[] = []

function save(file: string, data: Uint8Array | string, role: string) {
  const buffer = typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data)
  fs.writeFileSync(file, buffer)
  written.push({ file: path.relative(ROOT, file).replace(/\\/g, '/'), size: buffer.length, role })
}

async function writeXlsx(file: string, sheets: SheetSpec[], role: string) {
  const blob = buildXlsx(sheets)
  save(file, new Uint8Array(await blob.arrayBuffer()), role)
}

const docMeta: DocMeta = {
  title: 'Chaîne IA export — livrables',
  operationId: op.id,
  mention: 'DONNÉES ESTIMATIVES',
  footerLeft: `${COMPANY.name} · chaîne IA export · document préparatoire`,
  generatedAt: GENERATED_AT,
}

function writeDocx(file: string, blocks: Block[], meta: DocMeta, role: string) {
  save(file, buildDocxRich(blocks, meta), role)
}

function writePdf(file: string, blocks: Block[], meta: DocMeta, role: string) {
  save(file, buildPdf(blocks, meta), role)
}

function csv(header: string[], rows: (string | number)[][]) {
  const quote = (v: string | number) => {
    const text = String(v ?? '')
    return /[";\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return `\uFEFF${[header.map(quote).join(';'), ...rows.map((r) => r.map(quote).join(';'))].join('\r\n')}`
}

// ------------------------------------------------------------ documents

const metaRapport: DocMeta = { ...docMeta, title: 'Rapport professionnel — chaîne IA export', mention: 'RAPPORT PROFESSIONNEL' }
const metaCarto: DocMeta = { ...docMeta, title: 'Cartographie des sept étapes', mention: 'CARTOGRAPHIE · 7 ÉTAPES' }
const metaPreuves: DocMeta = { ...docMeta, title: 'Dossier de preuves', mention: 'PREUVES · CAPTURES ET JOURNAUX', footerLeft: `${COMPANY.name} · dossier de preuves · ${RUN}` }

// ------------------------------------------------- livrables L1 et L3 (DOCX)

function l1Blocks(): Block[] {
  const r = nominal
  const ds = r.dataset
  return [
    { type: 'title', text: 'Fiche réglementaire sourcée' },
    { type: 'subtitle', text: `Étape L1 — conformité à l’import UE · ${op.id} · run ${RUN}` },
    {
      type: 'p',
      text:
        'Cette fiche liste les obligations applicables à la mise sur le marché française d’une huile d’argan cosmétique ' +
        `conditionnée en flacon de 100 ml. ${r.l1.sourced} obligations sur ${r.l1.applicable} sont sourcées et datées ` +
        `(${pct(r.l1.sourcedPct)}) ; ${r.l1.toVerify} restent à vérifier. Elle prépare une check-list, elle n’affirme aucune conformité.`,
    },
    {
      type: 'table',
      header: ['Id', 'Obligation', 'Autorité', 'Source et date', 'Statut'],
      widths: [6, 44, 20, 20, 10],
      size: 6.9,
      rows: ds.compliance
        .filter((c) => c.status !== 'non applicable')
        .map((c) => [c.id, c.obligation, c.authority, `${c.source}\n(${c.sourceDate || 'non datée'})`, c.status]),
    },
    { type: 'h2', text: 'Check-list documentaire' },
    {
      type: 'table',
      header: ['Id', 'Pièce', 'Obligatoire', 'Fournie', 'Propriétaire', 'Observation'],
      widths: [6, 34, 10, 9, 14, 27],
      size: 7,
      rows: ds.complianceDocs.map((d) => [
        d.id,
        d.label,
        d.required ? 'oui' : 'non',
        d.provided ? 'oui' : 'non',
        d.owner,
        d.note ?? '',
      ]),
    },
    { type: 'h2', text: 'Résultat du contrôle' },
    {
      type: 'table',
      header: ['Indicateur', 'Valeur'],
      widths: [60, 40],
      rows: [
        ['Obligations applicables', String(r.l1.applicable)],
        ['Obligations sourcées et datées', `${r.l1.sourced} (${pct(r.l1.sourcedPct)})`],
        ['Obligations confirmées', String(r.l1.confirmed)],
        ['Obligations à vérifier', String(r.l1.toVerify)],
        ['Pièces obligatoires disponibles', `${r.l1.docsProvided}/${r.l1.docsRequired}`],
        ['Pièces manquantes', r.l1.missingDocs.map((d) => d.label).join(' · ') || 'aucune'],
        ['Statut de l’étape', statutOf(r, 'L1')],
      ],
    },
    { type: 'h2', text: 'Ce que l’IA a fait, ce qu’elle n’a pas fait' },
    {
      type: 'bullets',
      items: [
        `Rédaction assistée (${PROMPTS[1].id}) : reformulation des obligations et des actions de vérification, à partir des extraits fournis.`,
        'Interdiction appliquée : aucune conformité affirmée, aucune source inventée ; une obligation sans source datée porte le statut « non sourcé ».',
        'Calculs et statuts produits par les règles RG-L1-01 et RG-L1-02, jamais par le modèle.',
      ],
    },
    {
      type: 'callout',
      text:
        'Validation humaine requise : le responsable conformité vise chaque obligation. Sans visa, la fiche reste un document ' +
        'de travail et ne peut pas être jointe au dossier d’expédition.',
    },
  ]
}

function l3Blocks(): Block[] {
  const r = nominal
  const ds = r.dataset
  return [
    { type: 'title', text: 'Fiche douanière préparatoire' },
    { type: 'subtitle', text: `Étape L3 — espèce, valeur, origine · ${op.id} · run ${RUN}` },
    {
      type: 'p',
      text:
        `Valeur en douane calculée : ${VALUES.mad(r.l3.customsValueMad)} (${eur(r.l3.invoiceTotal)} × ${dec(ds.operation.rate)} MAD/EUR). ` +
        `${r.l3.fieldsCorrect} champs sur ${r.l3.fieldsTotal} sont exploitables ; ` +
        `${r.l3.checks.filter((c) => c.status === 'conforme').length} contrôles sur ${r.l3.checks.length} sont conformes.`,
    },
    {
      type: 'callout',
      text:
        'Document de travail interne. Aucune déclaration en douane n’est déposée (RG-L3-03) ; l’espèce tarifaire et la base ' +
        'de taxation restent soumises au visa d’un expert.',
    },
    { type: 'h2', text: 'Champs déclaratifs préparés' },
    {
      type: 'table',
      header: ['Libellé', 'Valeur', 'Origine', 'Statut'],
      widths: [30, 38, 20, 12],
      size: 7,
      rows: ds.customs.map((f) => [f.label, f.value, f.origin, f.status]),
    },
    { type: 'h2', text: 'Contrôles de cohérence' },
    {
      type: 'table',
      header: ['Id', 'Contrôle', 'Statut', 'Détail', 'Règle'],
      widths: [6, 30, 9, 45, 10],
      size: 6.9,
      rows: r.l3.checks.map((c) => [c.id, c.label, c.status, c.detail, c.rule]),
    },
    { type: 'h2', text: 'Positions tarifaires candidates' },
    {
      type: 'table',
      header: ['Position', 'Statut', 'Commentaire'],
      widths: [22, 18, 60],
      rows: r.l3.hsCandidates.map((h) => [h, 'à valider', 'Arbitrage expert requis avant toute déclaration']),
    },
    { type: 'h2', text: 'Visa' },
    {
      type: 'table',
      header: ['Rôle', 'Nom', 'Date', 'Réserve éventuelle'],
      widths: [26, 26, 16, 32],
      rows: [
        ['Déclarant en douane', '', '', ''],
        ['Expert tarifaire', '', '', ''],
        ['Responsable export', '', '', ''],
      ],
    },
    {
      type: 'p',
      text: `Statut de l’étape : ${statutOf(r, 'L3')}. Anomalies : ${
        r.anomalies.filter((a) => a.step === 'L3').length
      } — voir le journal d’exécution (livrable 07).`,
      small: true,
    },
  ]
}

function l6Blocks(): Block[] {
  const r = nominal
  const p = perturbe
  const ds = r.dataset
  const surchargeFrom = ds.quotes.find((q) => {
    const after = p.dataset.quotes.find((x) => x.id === q.id)
    return after && after.surchargeRate !== q.surchargeRate
  })
  const surchargeTo = surchargeFrom ? p.dataset.quotes.find((x) => x.id === surchargeFrom.id) : undefined

  return [
    { type: 'title', text: 'Tableau de bord de performance' },
    { type: 'subtitle', text: `Étape L6 — coûts, délais, écarts et plan d’amélioration · ${op.id} · run ${RUN}` },
    {
      type: 'p',
      text:
        `Coûts réalisés ${eur(r.l6.actualTotal)} pour ${eur(r.l6.budgetTotal)} budgétés, soit un écart de ` +
        `${eur(r.l6.variance)} (${pct(r.l6.variancePct)}) ; coût par flacon ${eur(r.l6.costPerUnit)}, marge nette ` +
        `${pct(r.l6.marginPct)}. Transit réel de ${dec(r.l6.transitReal, 1)} jours pour ${r.l6.transitPlanned} prévus, ` +
        `${r.l6.incidents} incidents et ${r.l6.alertCount} alertes consolidés depuis les étapes L0 à L5.`,
    },
    {
      type: 'callout',
      text: r.l6.reconciled
        ? 'Réconciliation vérifiée : la somme des sept lignes de coût égale le total, au centime près. Le tableau de bord est régénéré à chaque exécution du moteur, avec le runId et la version du jeu de données, puis visé par la direction (RG-L6-01).'
        : 'Réconciliation refusée : la somme des lignes diffère du total, le tableau de bord n’est pas diffusé (RG-L6-01).',
    },
    { type: 'h2', text: 'KPI de coût, de délai et de performance' },
    {
      type: 'table',
      header: ['KPI', 'Valeur', 'Cible', 'Lecture'],
      widths: [30, 18, 14, 38],
      rows: [
        ['Coût total de l’opération', eur(r.l6.actualTotal), eur(r.l6.budgetTotal), 'Budget de référence issu du L2 et des postes fixes'],
        ['Écart budgétaire', pct(r.l6.variancePct), '≤ 10 %', 'Seuil RG-L6-02 ; au-delà, la ligne est signalée'],
        ['Marge nette', pct(r.l6.marginPct), '≥ 45 %', 'Après coût des marchandises et coûts logistiques'],
        ['Coût par flacon', eur(r.l6.costPerUnit), '≤ 3 EUR', 'Coûts logistiques rapportés à la quantité expédiée'],
        ['Transit réel', `${dec(r.l6.transitReal, 1)} j`, `${r.l6.transitPlanned} j`, 'Délai suivi au L4, écart repris au L6'],
        ['Incidents et alertes', `${r.l6.incidents} / ${r.l6.alertCount}`, '—', 'Événements du journal L4 et alertes du registre L5'],
        ['Gain de temps estimé', pct(r.l6.timeSavedPct), '—', `${dec(r.l6.manualHours, 1)} h → ${dec(r.l6.autoHours, 1)} h, hypothèse du livrable 09`],
      ],
    },
    { type: 'h2', text: 'Budget contre réalisé' },
    {
      type: 'table',
      header: ['Poste', 'Budget EUR', 'Réel EUR', 'Écart EUR', 'Écart %', 'Signalé'],
      widths: [34, 14, 14, 14, 10, 8],
      size: 7.4,
      rows: r.l6.lines.map((l) => [
        l.label,
        dec(l.budget, 2),
        dec(l.actual, 2),
        dec(l.variance, 2),
        dec(l.variancePct, 1),
        l.flagged ? 'oui' : '',
      ]),
    },
    {
      type: 'p',
      text: `Total : ${eur(r.l6.budgetTotal)} budgétés, ${eur(r.l6.actualTotal)} réalisés, ${eur(r.l6.variance)} d’écart. ` +
        `${r.l6.lines.filter((l) => l.flagged).length} ligne(s) dépassent le seuil de 10 % et portent une anomalie mineure (RG-L6-02).`,
      small: true,
    },
    { type: 'h2', text: 'Plan d’amélioration' },
    {
      type: 'table',
      header: ['Id', 'Levier', 'Action', 'Gain attendu', 'Responsable', 'Échéance'],
      widths: [5, 19, 40, 19, 9, 8],
      size: 6.9,
      rows: ds.improvement.map((a) => [a.id, a.lever, a.action, a.gain, a.owner, a.due]),
    },
    // Page 2 : la preuve de régénération reste groupée avec son tableau.
    { type: 'pagebreak' },
    { type: 'h2', text: 'Régénération après modification d’une donnée d’entrée' },
    {
      type: 'p',
      text:
        'Le même calcul rejoué sur le jeu perturbé — budgets identiques, ' +
        (surchargeFrom && surchargeTo
          ? `surcharge ${surchargeTo.carrier} portée de ${dec(surchargeFrom.surchargeRate * 100, 1)} % à ${dec(surchargeTo.surchargeRate * 100, 1)} %, colisage et suivi modifiés — `
          : '') +
        'produit un nouveau tableau de bord sans aucune saisie manuelle.',
    },
    {
      type: 'table',
      header: ['Indicateur', 'Run nominal', 'Run perturbé', 'Écart'],
      widths: [34, 22, 22, 22],
      rows: [
        ['Coûts réalisés', eur(r.l6.actualTotal), eur(p.l6.actualTotal), eur(p.l6.actualTotal - r.l6.actualTotal)],
        ['Écart budgétaire', pct(r.l6.variancePct), pct(p.l6.variancePct), `${dec(p.l6.variancePct - r.l6.variancePct, 1)} pt`],
        ['Marge nette', pct(r.l6.marginPct), pct(p.l6.marginPct), `${dec(p.l6.marginPct - r.l6.marginPct, 1)} pt`],
        ['Coût par flacon', eur(r.l6.costPerUnit), eur(p.l6.costPerUnit), eur(p.l6.costPerUnit - r.l6.costPerUnit)],
      ],
    },
    {
      type: 'p',
      text: 'Détail complet (entrées modifiées, avant/après, lignes recalculées, journal L6 des trois runs) : ' +
        `\`04_LIVRABLES/${op.id}_L6_regeneration.xlsx\`.`,
      small: true,
    },
    {
      type: 'p',
      text:
        'Variante plus stricte : une seule entrée change — ' +
        `${CHANGEMENT.id} ${CHANGEMENT.label} de ${eur(CHANGEMENT.before)} à ${eur(CHANGEMENT.after)} — ` +
        `et le tableau de bord se recalcule seul à ${eur(variante.l6.actualTotal)} de coûts réalisés ` +
        `(${pct(variante.l6.variancePct)} d’écart, ${pct(variante.l6.marginPct)} de marge). ` +
        'Feuille « Variante 1 entrée » du classeur de régénération.',
      small: true,
    },
    {
      type: 'p',
      text: `Statut de l’étape : ${statutOf(r, 'L6')}. Réconciliation : ${r.l6.reconciled ? 'vérifiée' : 'refusée'}. ` +
        'Versionning : chaque tableau de bord porte le runId et l’horodatage du moteur ; une modification d’entrée produit un nouveau run, jamais une correction à la main.',
      small: true,
    },
  ]
}

// ---------------------------------------------------------------- exécution

async function main() {
  fs.mkdirSync(SUB, { recursive: true })

  // 01 — rapport professionnel
  writeDocx(path.join(OUT, '01_RAPPORT_PROFESSIONNEL.docx'), reportBlocks(nominal, perturbe), metaRapport, 'Rapport professionnel (Word)')
  writePdf(path.join(OUT, '01_RAPPORT_PROFESSIONNEL.pdf'), reportBlocks(nominal, perturbe), metaRapport, 'Rapport professionnel (PDF)')

  // 02 — cartographie
  writeDocx(path.join(OUT, '02_CARTOGRAPHIE_7_ETAPES.docx'), cartographieBlocks(nominal, perturbe), metaCarto, 'Cartographie des sept étapes et flux')
  writePdf(path.join(OUT, '02_CARTOGRAPHIE_7_ETAPES.pdf'), cartographieBlocks(nominal, perturbe), metaCarto, 'Cartographie (PDF)')

  // 03 — fiches techniques d'automatisation
  await writeXlsx(path.join(OUT, '03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx'), fichesSheets(nominal, perturbe), 'Fiches techniques L0–L6')

  // 04 — sept livrables métier
  const stem = `${op.id}`
  await writeXlsx(path.join(SUB, `${stem}_L0_nominal.xlsx`), l0Sheets(nominal), 'L0 — sourcing scoré')
  await writeXlsx(path.join(SUB, `${stem}_L1_nominal.xlsx`), l1Sheets(nominal), 'L1 — conformité (classeur)')
  writeDocx(path.join(SUB, `${stem}_L1_nominal.docx`), l1Blocks(), { ...docMeta, title: 'Fiche réglementaire sourcée L1', mention: 'L1 · CONFORMITÉ' }, 'L1 — fiche réglementaire')
  await writeXlsx(path.join(SUB, `${stem}_L2_nominal.xlsx`), l2Sheets(nominal), 'L2 — comparateur transport')
  await writeXlsx(path.join(SUB, `${stem}_L3_nominal.xlsx`), l3Sheets(nominal), 'L3 — préparation douanière (classeur)')
  writeDocx(path.join(SUB, `${stem}_L3_nominal.docx`), l3Blocks(), { ...docMeta, title: 'Fiche douanière préparatoire L3', mention: 'L3 · DOUANE — PRÉPARATOIRE' }, 'L3 — fiche douanière')
  save(path.join(SUB, `${stem}_L3_nominal.json`), JSON.stringify(l3Json(nominal), null, 2), 'L3 — export JSON déclarant')
  await writeXlsx(path.join(SUB, `${stem}_L4_nominal.xlsx`), l4Sheets(nominal), 'L4 — journal d’expédition')
  const c = l4Csv(nominal)
  save(path.join(SUB, `${stem}_L4_nominal.csv`), csv(c.header, c.rows), 'L4 — journal CSV (Excel FR)')
  await writeXlsx(path.join(SUB, `${stem}_L5_nominal.xlsx`), l5Sheets(nominal), 'L5 — registre de risques')
  await writeXlsx(path.join(SUB, `${stem}_L6_nominal.xlsx`), l6Sheets(nominal), 'L6 — tableau de bord des coûts')
  writePdf(
    path.join(SUB, `${stem}_L6_nominal.pdf`),
    l6Blocks(),
    { ...docMeta, title: 'Tableau de bord de performance L6', mention: 'L6 · PERFORMANCE' },
    'L6 — tableau de bord (PDF)',
  )
  await writeXlsx(
    path.join(SUB, `${stem}_L6_regeneration.xlsx`),
    l6RegenerationSheets(nominal, perturbe, variante, CHANGEMENT),
    'L6 — preuve de régénération (entrée modifiée)',
  )

  // 05 — jeux de données
  await writeXlsx(path.join(OUT, '05_DATASETS_ENTREE.xlsx'), datasetSheets(nominal), 'Jeux nominal et perturbé + dictionnaire')

  // 06 — prompts, règles, workflow
  const workflowPath = path.join(ROOT, 'docs', 'workflow', 'n8n', 'argania-export-7-etapes.json')
  const workflow = JSON.parse(fs.readFileSync(workflowPath, 'utf8')) as { nodes: { name: string; type: string }[] }
  await writeXlsx(
    path.join(OUT, '06_PROMPTS_REGLES_WORKFLOW.xlsx'),
    automationSheets(nominal, workflow.nodes),
    'Prompts, règles, paramètres et workflow',
  )

  // 07 — preuves et journaux
  writeDocx(path.join(OUT, '07_PREUVES_CAPTURES_JOURNAUX.docx'), preuvesBlocks(nominal, perturbe), metaPreuves, 'Preuves : captures et journaux')
  await writeXlsx(path.join(OUT, '07_JOURNAL_nominal.xlsx'), journalSheets(nominal), 'Journal du run nominal')
  await writeXlsx(path.join(OUT, '07_JOURNAL_perturbe.xlsx'), journalSheets(perturbe), 'Journal du run perturbé')

  // 09 — comparatif manuel / automatisé
  await writeXlsx(path.join(OUT, '09_BENCHMARK_MANUEL_AUTOMATISE.xlsx'), benchmarkSheets(nominal), 'Comparatif et hypothèses')

  // index du dossier
  save(path.join(OUT, 'README.md'), indexMarkdown(), 'Index des livrables')

  // manifeste technique
  save(
    path.join(OUT, 'MANIFESTE.txt'),
    manifest(),
    'Manifeste de génération',
  )

  const total = written.reduce((s, w) => s + w.size, 0)
  console.log(`Livrables générés : ${written.length} fichiers, ${(total / 1024).toFixed(0)} Ko`)
  console.log(`Run nominal ${RUN} · ${nominal.anomalies.length} anomalies · ${nominal.logs.length} entrées de journal`)
  console.log(`Run perturbé ${perturbe.runId} · ${perturbe.anomalies.length} anomalies`)
  written.forEach((w) => console.log(`  ${w.file.padEnd(62)} ${String(w.size).padStart(8)} o  ${w.role}`))
}

function indexMarkdown() {
  const roles = written.filter((w) => w.file.startsWith('docs/livrables/'))
  const lines = [
    '# Livrables — chaîne IA export (Argania Cosmétique)',
    '',
    `Opération **${op.id}** · run nominal **${RUN}** · ${int.format(op.qty)} flacons · ${eur(op.invoiceQty * op.unitPrice)} · Casablanca → Lyon.`,
    '',
    'Ces fichiers sont **générés depuis le code** par `bun run livrables` : ils reprennent les résultats du moteur',
    'de règles (`src/lib/engine.ts`), pas une saisie manuelle. Les données sont estimatives et fictives ;',
    'aucun système officiel n’est connecté, aucun document n’est déposé.',
    '',
    '## Les neuf pièces du cahier des charges',
    '',
    '`bun run livrables` produit huit de ces neuf pièces (n° 1–7 et 9) ; la vidéo (n° 8)',
    'reste produite par la chaîne vidéo décrite plus haut.',
    '',
    '| # | Livrable | Fichiers |',
    '| --- | --- | --- |',
    '| 1 | Rapport professionnel : contexte, objectifs, diagnostic, architecture, technologies, méthode, résultats, limites, recommandations | `01_RAPPORT_PROFESSIONNEL.docx` · `.pdf` |',
    '| 2 | Cartographie complète des sept étapes et schéma des flux de données | `02_CARTOGRAPHIE_7_ETAPES.docx` · `.pdf` |',
    '| 3 | Fiches techniques d’automatisation L0 à L6 | `03_FICHES_TECHNIQUES_AUTOMATISATION.xlsx` |',
    '| 4 | Sept livrables métier effectivement générés | `04_LIVRABLES/` |',
    '| 5 | Jeux de données nominal et perturbé, dictionnaire des champs | `05_DATASETS_ENTREE.xlsx` |',
    '| 6 | Prompts, scripts, paramétrages, règles, workflow exportable | `06_PROMPTS_REGLES_WORKFLOW.xlsx` + `docs/workflow/n8n/` |',
    '| 7 | Captures d’écran et journaux d’exécution | `07_PREUVES_CAPTURES_JOURNAUX.docx` · `07_JOURNAL_*.xlsx` |',
    '| 8 | Vidéo de démonstration (produite séparément) | [`../video/chaine-ia-export.mp4`](../video/chaine-ia-export.mp4) |',
    '| 9 | Tableau comparatif manuel / automatisé et hypothèses | `09_BENCHMARK_MANUEL_AUTOMATISE.xlsx` |',
    '',
    '## Livrables métier (étape par étape)',
    '',
    '| Étape | Métier | Fichier | Statut nominal |',
    '| --- | --- | --- | --- |',
    `| L0 | Achats | \`04_LIVRABLES/${op.id}_L0_nominal.xlsx\` | ${statutOf(nominal, 'L0')} |`,
    `| L1 | Conformité | \`04_LIVRABLES/${op.id}_L1_nominal.docx\` + \`.xlsx\` | ${statutOf(nominal, 'L1')} |`,
    `| L2 | Transport | \`04_LIVRABLES/${op.id}_L2_nominal.xlsx\` | ${statutOf(nominal, 'L2')} |`,
    `| L3 | Douane | \`04_LIVRABLES/${op.id}_L3_nominal.docx\` + \`.xlsx\` + \`.json\` | ${statutOf(nominal, 'L3')} |`,
    `| L4 | Exploitation | \`04_LIVRABLES/${op.id}_L4_nominal.xlsx\` + \`.csv\` | ${statutOf(nominal, 'L4')} |`,
    `| L5 | Finance | \`04_LIVRABLES/${op.id}_L5_nominal.xlsx\` | ${statutOf(nominal, 'L5')} |`,
    `| L6 | Direction | \`04_LIVRABLES/${op.id}_L6_nominal.xlsx\` + \`.pdf\` + \`${op.id}_L6_regeneration.xlsx\` | ${statutOf(nominal, 'L6')} |`,
    '',
    '## Preuve de régénération — L6',
    '',
    'Le tableau de bord L6 est régénéré sans saisie manuelle : le même moteur, rejoué sur un jeu dont des données',
    'd’entrée changent, produit un second tableau de bord horodaté. Le détail est dans',
    `\`04_LIVRABLES/${op.id}_L6_regeneration.xlsx\` (entrées modifiées, avant/après, lignes recalculées, journal L6 des deux runs).`,
    '',
    '| Preuve exigée | Où elle se trouve |',
    '| --- | --- |',
    `| Fichier produit sur le jeu d’essai | \`04_LIVRABLES/${op.id}_L6_nominal.xlsx\` et \`.pdf\` |`,
    '| Capture d’écran du tableau de bord | `07_PREUVES_CAPTURES_JOURNAUX.docx` (écran L6 « analyse post-opérationnelle ») |',
    `| Export du workflow | \`06_PROMPTS_REGLES_WORKFLOW.xlsx\` et \`docs/workflow/n8n/argania-export-7-etapes.json\` |`,
    '| Journal d’exécution | `07_JOURNAL_nominal.xlsx` et `07_JOURNAL_perturbe.xlsx`, étape L6 |',
    `| Régénération après modification d’entrées | \`04_LIVRABLES/${op.id}_L6_regeneration.xlsx\` — ${eur(nominal.l6.actualTotal)} → ${eur(perturbe.l6.actualTotal)} |`,
    `| Rejeu à une seule entrée modifiée | même classeur, feuille « Variante 1 entrée » — ${CHANGEMENT.id} ${eur(CHANGEMENT.before)} → ${eur(CHANGEMENT.after)}, ${eur(nominal.l6.actualTotal)} → ${eur(variante.l6.actualTotal)} |`,
    '',
    '## Chiffres du run nominal',
    '',
    '| Indicateur | Valeur |',
    '| --- | --- |',
    `| Sourcing | ${nominal.l0.ranking.map((s) => `${s.name} ${dec(s.final ?? 0, 1)}`).join(' · ')} |`,
    `| Transport retenu | ${nominal.l2.recommended.carrier} — ${eur(nominal.l2.recommended.landed)} |`,
    `| Valeur en douane | ${VALUES.mad(nominal.l3.customsValueMad)} |`,
    `| Risques | couverture ${pct(nominal.l5.coveragePct)} · ${nominal.l5.recommendedOption.label} |`,
    `| Coûts | ${eur(nominal.l6.actualTotal)} réalisés pour ${eur(nominal.l6.budgetTotal)} budgétés · marge ${pct(nominal.l6.marginPct)} |`,
    `| Traçabilité | ${RULES.length} règles · ${PROMPTS.length} prompts · ${nominal.logs.length} entrées de journal |`,
    '',
    '## Régénérer',
    '',
    '```sh',
    'bun run livrables',
    '```',
    '',
    'Le script compile `scripts/livrables/` avec Vite, exécute le moteur sur les deux scénarios puis réécrit',
    'ces fichiers. Le journal, les anomalies et les montants suivent donc automatiquement toute évolution des règles.',
    '',
    '## Fichiers produits',
    '',
    '| Fichier | Rôle | Taille |',
    '| --- | --- | --- |',
    ...roles.map((w) => `| \`${w.file.replace('docs/livrables/', '')}\` | ${w.role} | ${(w.size / 1024).toFixed(1)} Ko |`),
    '',
  ]
  return lines.join('\n')
}

function manifest() {
  return [
    'Manifeste de génération — dossier de livrables',
    '',
    `Opération        : ${op.id}`,
    `Entreprise       : ${COMPANY.name}`,
    `Run nominal      : ${nominal.runId} (${nominal.runAt})`,
    `Run perturbé     : ${perturbe.runId} (${perturbe.runAt})`,
    `Généré le        : ${GENERATED_AT}`,
    `Source           : src/lib/engine.ts + src/lib/dataset.ts (compilés par Vite, exécutés par Node)`,
    '',
    `Anomalies nominal : ${nominal.anomalies.length} (${nominal.anomalies.filter((a) => a.severity === 'bloquant').length} bloquante(s))`,
    `Anomalies perturbé: ${perturbe.anomalies.length} (${perturbe.anomalies.filter((a) => a.severity === 'bloquant').length} bloquante(s))`,
    `Journal nominal   : ${nominal.logs.length} entrées`,
    '',
    'Fichiers :',
    ...written.map((w) => `  ${w.file}  ${w.size} o  — ${w.role}`),
    '',
    'Mention : données estimatives et fictives ; aucun système officiel connecté, aucun dépôt, aucun paiement.',
    '',
  ].join('\n')
}

await main()
