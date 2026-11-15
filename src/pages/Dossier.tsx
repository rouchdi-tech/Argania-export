import type { ReactNode } from 'react'

import { useChain } from '../components/ChainContext'
import { Callout, DataTable, Eyebrow, Kpi, PageTitle, Panel, Pill, SectionHeading } from '../components/ui'
import { BENCHMARK, COMPANY, FIELDS, HYPOTHESES, PROMPTS, RULES, type Dataset } from '../lib/dataset'
import { fileStem, saveCsv, saveJson, saveMarkdown, saveXlsx } from '../lib/exports'
import { decimal, money, num, pct, stamp } from '../lib/format'
import { STEPS } from '../lib/steps'

const REPORT_SECTIONS: { title: string; body: string[] }[] = [
  {
    title: '1. Contexte',
    body: [
      'Argania Cosmétique est une PME marocaine de Casablanca qui conditionne de l’huile d’argan cosmétique bio issue d’une coopérative d’Essaouira. L’entreprise mène une opération unique d’exportation de 1 200 flacons de 100 ml vers le distributeur français Botanique & Co, en Incoterms® 2020 FCA Casablanca, pour 28 800 EUR.',
      'Les informations de l’opération vivent d’ordinaire dans des classeurs, des courriels de transitaires et des pièces jointes. Le projet transforme ces entrées dispersées en une chaîne de traitement unique, avec un identifiant d’opération, des règles vérifiables et des livrables produits par le workflow.',
    ],
  },
  {
    title: '2. Problématique et objectifs',
    body: [
      'Comment concevoir un système associant IA, automatisation et règles métier pour transformer les données d’une opération en livrables fiables, traçables et exploitables, de la phase préparatoire à l’évaluation finale ?',
      'Sept objectifs opérationnels en découlent : sélectionner les partenaires, vérifier la réglementation, arbitrer la logistique, préparer la douane, suivre l’expédition, couvrir les risques et mesurer la performance. Chaque objectif donne un livrable natif, un journal et une validation humaine.',
    ],
  },
  {
    title: '3. Diagnostic de départ',
    body: [
      'La production manuelle des sept livrables est estimée à 16 heures de travail, avec un risque d’oubli élevé sur la conformité et les pièces documentaires. Les contrôles reposent sur la mémoire des personnes, sans versionnement ni journal.',
      'Les données sont hétérogènes : cotations en périmètres différents, unités non harmonisées (poids réel contre poids taxable), sources réglementaires non datées, événements de suivi transmis plusieurs fois. Le diagnostic justifie une architecture hybride : calculs déterministes, IA bornée, validation humaine.',
    ],
  },
  {
    title: '4. Architecture et technologies',
    body: [
      'L’application reprend l’architecture hybride préconisée par le support (option C) : un jeu de données unique, un moteur de règles, des traitements IA ciblés, des points de validation et une génération de fichiers. Elle est implémentée en TypeScript avec React et Vite, servie par un Worker Cloudflare, sans dépendance à un système officiel.',
      'Le moteur de règles (18 règles versionnées) effectue les scores, les conversions, les contrôles et les arbitrages. Les sept prompts encadrent la rédaction et l’extraction, avec interdiction explicite de recalculer un montant. Les exports XLSX, CSV, JSON et l’impression PDF sont produits localement, octet par octet, sans service externe.',
      'Transposition possible : les mêmes règles s’implémentent dans n8n ou Make avec Google Sheets et un nœud LLM ; Python/pandas remplace le moteur TypeScript sans changer les livrables.',
    ],
  },
  {
    title: '5. Méthode',
    body: [
      'Un jeu nominal cohérent sert de référence. Un jeu perturbé dégrade volontairement les entrées : somme des poids à 110 %, surcharge carburant à 9 %, écart facture/colisage de 60 unités, EUR.1 absent, doublon d’événement, réception antérieure à l’arrivée, paiement à 60 jours sans garantie.',
      'Chaque exécution produit un identifiant de run, un journal horodaté et des anomalies qualifiées (bloquante, majeure, mineure). Les livrables conservent l’anomalie au lieu de la masquer : c’est la preuve de reproductibilité exigée par le cahier des charges.',
    ],
  },
  {
    title: '6. Résultats',
    body: [
      'Les sept livrables sont produits et régénérés en moins d’une seconde à partir du même identifiant EXP-2026-014. Le score de sourcing classe Naturelle Distribution en tête (93,5/100), tandis que la décision humaine retient Botanique & Co pour la commande pilote : le livrable conserve les deux niveaux d’information.',
      'Le comparateur retient Atlas Freight (2 350,40 EUR de fret, 4,5 % moins cher) dans le jeu nominal, puis bascule sur Maghreb Logistique quand la surcharge carburant passe à 9 % : l’écart tombe à 0,15 %, sous le seuil de 2 %, et la règle privilégie le délai. La préparation douanière convertit 28 800 EUR en 312 480 MAD, signale deux positions tarifaires candidates et bloque toute contradiction de quantités.',
      'Le suivi détecte un retard de 17,8 heures et deux incidents. Le registre de risques couvre 81,25 % des risques. La performance finale affiche une marge nette de 50,2 % et un écart de coût de 1,17 % sur le budget nominal.',
    ],
  },
  {
    title: '7. Limites',
    body: [
      'Toutes les données sont estimatives et pédagogiques : prix, cotations, notes de partenaires, taux de change, coûts et délais. Aucun système officiel (PortNet, ADII, CPNP, ONSSA) n’est connecté et aucune déclaration, aucun paiement, aucun contrat d’assurance n’est exécuté.',
      'Les sources réglementaires citées doivent être re-téléchargées, datées et validées avant tout dépôt réel. L’espèce tarifaire et la base de taxation restent soumises à un expert. Les gains de temps du comparatif sont des estimations déclarées, non des mesures instrumentées hors de la chaîne.',
    ],
  },
  {
    title: '8. Recommandations',
    body: [
      'Industrialiser d’abord la conformité documentaire : visa CPNP et attestation ONSSA avant production des étiquettes, car ce sont les deux pièces qui bloquent à la fois l’expédition et la levée bancaire.',
      'Négocier un contrat cadre transitaire avec BAF plafonné et départ camion ferme après débarquement, puis instrumenter les délais d’alerte du L4 pour mesurer le gain réel. Enfin, conserver chaque run avec son journal comme preuve d’audit et versionner les règles dès qu’une décision métier les modifie.',
    ],
  },
]

const CARTOGRAPHY = [
  {
    code: 'L0',
    activity: 'Étude de marché, sourcing, sélection partenaires',
    problem: 'Comparer des partenaires fiables',
    data: 'Profils, prix, volumes, critères pondérés',
    solution: 'Score multicritère déterministe + synthèse LLM',
    tools: 'Moteur TS · prompt PR-L0 · XLSX',
    workflow: 'CSV → contrôler poids → scorer → commenter → exporter',
    deliverable: 'Matrice de sélection + note de marché',
    format: 'XLSX / PDF',
    validation: 'Achats — somme des poids = 100',
    kpi: 'Score, temps de création',
  },
  {
    code: 'L1',
    activity: 'Restrictions, licences, normes, étiquetage',
    problem: 'Éviter l’omission d’une obligation',
    data: 'Produit, destination, corpus officiel daté',
    solution: 'RAG à citations + règle de complétude',
    tools: 'Prompt PR-L1 · base documentaire',
    workflow: 'Sources → extraction → check-list → revue',
    deliverable: 'Fiche réglementaire sourcée + check-list',
    format: 'PDF / XLSX',
    validation: 'Conformité — chaque règle sourcée et datée',
    kpi: 'Part sourcée, oublis détectés',
  },
  {
    code: 'L2',
    activity: 'Incoterms, transport, logistique documentaire',
    problem: 'Choisir une cotation justifiée',
    data: 'FCA, colis, poids, volume, délais, cotations',
    solution: 'Harmonisation d’unités + coût complet + arbitrage',
    tools: 'Prompt PR-L2 · règles RG-L2',
    workflow: 'Offres → normaliser → comparer → dossier',
    deliverable: 'Comparatif + dossier transport',
    format: 'XLSX / PDF',
    validation: 'Transitaire — périmètre et surcharges',
    kpi: 'Écart de coût, pièces complètes',
  },
  {
    code: 'L3',
    activity: 'Espèce, valeur, origine, régime, contrôles',
    problem: 'Réduire les incohérences déclaratives',
    data: 'Facture, colisage, origine, positions SH',
    solution: 'Extraction + suggestion bornée + contrôles',
    tools: 'Prompt PR-L3 · règles RG-L3',
    workflow: 'Pièces → champs → anomalies → fiche JSON',
    deliverable: 'Dossier douanier préparatoire',
    format: 'PDF / JSON',
    validation: 'Expert douane — aucune DUM déposée',
    kpi: 'Champs corrects, contradictions bloquées',
  },
  {
    code: 'L4',
    activity: 'Transport local, chargement, suivi, réception',
    problem: 'Détecter incident et retard à temps',
    data: 'Journal horodaté, ETA, incidents',
    solution: 'Règles de doublon, séquence et retard + classification',
    tools: 'Prompt PR-L4 · règles RG-L4',
    workflow: 'Événement → dédoublonner → retard → alerter',
    deliverable: 'Journal + rapport d’alertes/réception',
    format: 'CSV / XLSX / PDF',
    validation: 'Exploitant — chronologie et incidents',
    kpi: 'Délais d’alerte, anomalies',
  },
  {
    code: 'L5',
    activity: 'Paiement international, assurance, litiges',
    problem: 'Contrôler exposition et pièces',
    data: 'Montant, devise, clauses, pièces, offres',
    solution: 'Barème P×G + contrôle documentaire + note LLM',
    tools: 'Prompt PR-L5 · règles RG-L5',
    workflow: 'Importer → contrôler → scorer → synthèse',
    deliverable: 'Registre risques + contrôle paiement',
    format: 'XLSX / PDF',
    validation: 'Finance — aucune exécution réelle',
    kpi: 'Risques couverts, documents manquants',
  },
  {
    code: 'L6',
    activity: 'Coûts, performance, optimisation, archivage',
    problem: 'Piloter les écarts et l’amélioration',
    data: 'Budgets, réalisés, délais, incidents, L0–L5',
    solution: 'Consolidation + KPI + synthèse générative',
    tools: 'Prompt PR-L6 · règles RG-L6',
    workflow: 'Consolider → calculer → visualiser → archiver',
    deliverable: 'Tableau de bord + rapport d’écarts',
    format: 'XLSX / dashboard + PDF',
    validation: 'Direction — réconciliation vérifiée',
    kpi: 'Écart %, gain de temps, coût/unité',
  },
]

function datasetSheets(dataset: Dataset) {
  return [
    {
      name: 'Opération',
      header: ['Champ', 'Valeur'],
      rows: [
        ['Identifiant', dataset.operation.id],
        ['Flux', dataset.operation.flow],
        ['Produit', dataset.operation.product],
        ['Acheteur', dataset.operation.buyer],
        ['Incoterm 2020', dataset.operation.incoterm],
        ['Quantité', dataset.operation.qty],
        ['Prix unitaire EUR', dataset.operation.unitPrice],
        ['Taux MAD/EUR', dataset.operation.rate],
        ['Poids net kg', dataset.operation.netKg],
        ['Poids brut kg', dataset.operation.grossKg],
        ['Volume m³', dataset.operation.volumeM3],
        ['Cartons', dataset.operation.cartons],
        ['Palettes', dataset.operation.pallets],
        ['ETA', dataset.operation.eta],
        ['Conditions de paiement', dataset.operation.paymentTerms],
        ['Scénario', dataset.scenario],
      ],
      widths: [30, 80],
    },
    {
      name: 'Partenaires',
      header: ['ID', 'Partenaire', 'Ville', 'Prix EUR', 'Volume annuel', 'Solidité', 'Conformité', 'Logistique', 'Notoriété'],
      rows: dataset.partners.map((p) => [p.id, p.name, p.city, p.price, p.volume, p.ratings.solidite, p.ratings.conformite, p.ratings.logistique, p.ratings.notoriete]),
      widths: [6, 26, 12, 12, 14, 10, 11, 11, 11],
    },
    {
      name: 'Critères',
      header: ['Critère', 'Poids (%)', 'Sens', 'Échelle'],
      rows: dataset.criteria.map((c) => [c.label, c.weight, c.kind, c.scale]),
      widths: [32, 12, 12, 60],
    },
    {
      name: 'Cotations',
      header: ['Offre', 'Transporteur', 'Ligne', 'Montant EUR', 'Note'],
      rows: dataset.quotes.flatMap((q) => q.lines.map((l) => [q.id, q.carrier, l.label, l.amount, l.note ?? ''])),
      widths: [7, 22, 32, 13, 34],
    },
    {
      name: 'Événements',
      header: ['ID', 'Horodatage', 'Lieu', 'Statut', 'Source', 'Note'],
      rows: dataset.events.map((e) => [e.id, e.at, e.place, e.status, e.source, e.note ?? '']),
      widths: [10, 22, 30, 50, 14, 40],
    },
    {
      name: 'Risques',
      header: ['ID', 'Risque', 'Famille', 'Probabilité', 'Gravité', 'Mesure', 'Couverture'],
      rows: dataset.risks.map((r) => [r.id, r.label, r.family, r.probability, r.gravity, r.measure, r.coverage]),
      widths: [7, 36, 15, 12, 10, 46, 14],
    },
    {
      name: 'Budget',
      header: ['Ligne', 'Budget EUR', 'Réalisé EUR', 'Commentaire'],
      rows: dataset.budget.map((b) => [b.label, b.budget, b.actual === 'fromQuotes' ? 'issu du L2' : b.actual, b.note]),
      widths: [36, 13, 13, 50],
    },
  ]
}

export function Dossier() {
  const { result, scenario } = useChain()
  const { dataset, anomalies, alerts, logs } = result
  const op = dataset.operation
  const stem = fileStem(op.id, 'DOSSIER', scenario)

  const reportMd = () =>
    [
      `# ${COMPANY.name} — Chaîne IA import-export`,
      '',
      `Opération ${op.id} · ${scenario === 'nominal' ? 'jeu nominal' : 'jeu perturbé'} · run ${result.runId}`,
      '',
      ...REPORT_SECTIONS.flatMap((s) => [`## ${s.title}`, '', ...s.body.flatMap((p) => [p, ''])]),
      '## Annexes',
      '',
      `- Livrables : ${STEPS.map((s) => `${s.code} ${s.deliverable}`).join(' ; ')}`,
      `- Journal d’exécution : ${logs.length} entrées`,
      `- Anomalies : ${anomalies.length} · Alertes : ${alerts.length}`,
      `- KPI : marge nette ${pct(result.l6.marginPct)} · écart budget ${decimal(result.l6.variancePct)} % · couverture risques ${pct(result.l5.coveragePct)}`,
      '',
      '## Hypothèses',
      '',
      ...HYPOTHESES.map((h) => `- ${h}`),
    ].join('\n')

  const fullDossier = () => ({
    meta: { company: COMPANY.name, operation: op.id, scenario, run: result.runId, generatedAt: result.runAt },
    kpis: {
      margePct: result.l6.marginPct,
      ecartBudgetPct: result.l6.variancePct,
      couvertureRisquesPct: result.l5.coveragePct,
      retardH: result.l4.delayH,
      champsCorrects: `${result.l3.fieldsCorrect}/${result.l3.fieldsTotal}`,
      piecesManquantes: result.l5.missingDocs.length,
    },
    steps: STEPS,
    deliverables: {
      l0: result.l0,
      l1: result.l1,
      l2: result.l2,
      l3: result.l3,
      l4: result.l4,
      l5: result.l5,
      l6: result.l6,
    },
    rules: RULES,
    prompts: PROMPTS,
    fields: FIELDS,
    anomalies,
    alerts,
    logs,
    hypotheses: HYPOTHESES,
    benchmark: BENCHMARK,
  })

  const exportDataset = () => saveXlsx(`${op.id}_jeu-de-donnees_${scenario}.xlsx`, datasetSheets(dataset))

  return (
    <>
      <Panel>
        <Eyebrow>Dossier à remettre · cas fil rouge</Eyebrow>
        <PageTitle lead="Rapport professionnel, cartographie des sept étapes, fiches techniques, jeux de données, prompts, règles et preuves d’exécution. Chaque pièce est exportable pour la soutenance.">
          {COMPANY.name}
          <br />
          dossier de livraison
        </PageTitle>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Livrables métier" value={`${STEPS.length}`} hint="Un fichier natif par étape, régénérable" tone="ok" />
          <Kpi label="Règles versionnées" value={`${RULES.length}`} hint={`${RULES.filter((r) => r.blocking).length} garde-fous bloquants`} />
          <Kpi label="Prompts encadrés" value={`${PROMPTS.length}`} hint="Rôle, contexte, interdictions, format de sortie" />
          <Kpi label="Entrées de journal" value={`${logs.length}`} hint={`${anomalies.length} anomalies · ${alerts.length} alertes`} />
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="1" aside="Huit sections, chiffres du run courant">
          Rapport professionnel
        </SectionHeading>
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
          {REPORT_SECTIONS.map((s) => (
            <div key={s.title}>
              <h3 className="text-[15px] font-medium tracking-[-0.02em]">{s.title}</h3>
              {s.body.map((p, i) => (
                <p key={i} className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                  {p}
                </p>
              ))}
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="2" aside="Identifiant unique de bout en bout">
          Flux de données
        </SectionHeading>
        <div className="rounded-[var(--radius-card-sm)] bg-night p-4 text-white">
          <p className="caps text-violet-light">Entrée unique</p>
          <p className="mt-1 text-[14px]">
            {op.id} — partenaires, cotations, facture, colisage, événements, risques, budgets ({scenario === 'nominal' ? 'nominal' : 'perturbé'})
          </p>
          <div className="mt-4 flex flex-wrap items-stretch gap-1.5">
            {STEPS.map((s, i) => (
              <div key={s.code} className="flex items-center gap-1.5">
                <div className="rounded-[10px] border border-white/20 px-3 py-2">
                  <p className="text-[11px] text-violet-light tabular-nums">{s.code}</p>
                  <p className="text-[12px] leading-snug">{s.short}</p>
                </div>
                {i < STEPS.length - 1 && <span className="text-white/40">→</span>}
              </div>
            ))}
            <span className="text-white/40">→</span>
            <div className="rounded-[10px] bg-white px-3 py-2 text-ink">
              <p className="text-[11px] text-violet tabular-nums">Export</p>
              <p className="text-[12px] leading-snug">XLSX · CSV · JSON · PDF</p>
            </div>
          </div>
          <p className="mt-3 text-[11.5px] text-night-muted">
            Chaque étape réécrit son livrable sans ressaisie ; le journal, les anomalies et l’identifiant de run sont propagés jusqu’à
            l’archivage.
          </p>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="3" aside="Matrice métier — IA — workflow — livrable">
          Cartographie des sept étapes
        </SectionHeading>
        <DataTable
          dense
          rows={CARTOGRAPHY}
          columns={[
            {
              key: 'code',
              label: 'Étape',
              width: '11rem',
              render: (r) => (
                <span>
                  <span className="text-[11px] text-violet tabular-nums">{r.code}</span>
                  <span className="block text-[12.5px] leading-snug">{r.activity}</span>
                </span>
              ),
            },
            { key: 'problem', label: 'Problème', width: '10rem', render: (r) => <span className="text-[12px] leading-snug">{r.problem}</span> },
            { key: 'data', label: 'Données d’entrée', width: '11rem', render: (r) => <span className="text-[12px] text-muted">{r.data}</span> },
            {
              key: 'solution',
              label: 'IA / automatisation',
              render: (r) => (
                <span>
                  <span className="block text-[12px] leading-snug">{r.solution}</span>
                  <span className="block text-[11.5px] text-muted">{r.tools}</span>
                </span>
              ),
            },
            { key: 'workflow', label: 'Workflow', width: '13rem', render: (r) => <span className="text-[12px] leading-snug text-muted">{r.workflow}</span> },
            {
              key: 'deliverable',
              label: 'Livrable',
              render: (r) => (
                <span>
                  <span className="block text-[12px] leading-snug">{r.deliverable}</span>
                  <span className="block text-[11.5px] text-muted">{r.format}</span>
                </span>
              ),
            },
            {
              key: 'validation',
              label: 'Validation / KPI',
              width: '12rem',
              render: (r) => (
                <span>
                  <span className="block text-[12px] leading-snug">{r.validation}</span>
                  <span className="block text-[11.5px] text-muted">{r.kpi}</span>
                </span>
              ),
            },
          ]}
        />
      </Panel>

      <Panel>
        <SectionHeading index="4" aside="Ce qui est produit, contrôlé et régénéré">
          Fiches techniques d’automatisation
        </SectionHeading>
        <DataTable
          dense
          rows={STEPS}
          columns={[
            { key: 'code', label: 'Étape', width: '5.5rem', render: (s) => <span className="text-violet tabular-nums">{s.code}</span> },
            { key: 'title', label: 'Titre', render: (s) => <span className="leading-snug">{s.title}<span className="block text-[11.5px] text-muted">{s.owner}</span></span> },
            { key: 'deliverable', label: 'Livrable', render: (s) => <span className="text-[12px] leading-snug">{s.deliverable}</span> },
            { key: 'format', label: 'Format', width: '8rem', render: (s) => <span className="text-[12px] text-muted">{s.format}</span> },
            {
              key: 'proof',
              label: 'Preuve',
              width: '12rem',
              render: () => (
                <span className="flex flex-wrap gap-1">
                  <Pill tone="ok">fichier</Pill>
                  <Pill tone="ok">journal</Pill>
                  <Pill tone="ok">régénération</Pill>
                </span>
              ),
            },
            { key: 'kpi', label: 'Indicateur', width: '13rem', render: (s) => <span className="text-[12px] text-muted">{s.indicator}</span> },
          ]}
        />
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="5" aside="Nominal et perturbé, mêmes règles">
            Jeux de données d’entrée
          </SectionHeading>
          <p className="text-[13px] leading-relaxed text-ink-2">
            Le jeu nominal décrit une opération cohérente. Le jeu perturbé dégrade sept entrées pour démontrer les garde-fous :
            poids à 110 %, BAF à 9 %, quantité colisagée à 1 140, EUR.1 absent, doublon EVT-006, réception avant arrivée, paiement à
            60 jours sans garantie.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportDataset}
              className="round inline-flex h-10 items-center rounded-full bg-ink px-4 text-[13px] font-medium text-white transition-colors hover:bg-violet"
            >
              Télécharger le jeu {scenario === 'nominal' ? 'nominal' : 'perturbé'} (XLSX)
            </button>
            <button
              type="button"
              onClick={() =>
                saveCsv(
                  `${op.id}_evenements_${scenario}.csv`,
                  ['ID', 'Horodatage', 'Lieu', 'Statut', 'Source'],
                  dataset.events.map((e) => [e.id, e.at, e.place, e.status, e.source]),
                )
              }
              className="round inline-flex h-10 items-center rounded-full border border-ink/80 px-4 text-[13px] font-medium transition-colors hover:bg-ink hover:text-white"
            >
              Événements (CSV)
            </button>
          </div>
          <div className="mt-4">
            <p className="caps mb-2 text-muted">Dictionnaire des champs ({FIELDS.length})</p>
            <DataTable
              dense
              rows={FIELDS}
              columns={[
                { key: 'field', label: 'Champ', render: (f) => <span className="font-mono text-[11.5px]">{f.field}</span> },
                { key: 'type', label: 'Type', width: '7rem', render: (f) => <span className="text-[12px] text-muted">{f.type} · {f.unit}</span> },
                { key: 'rule', label: 'Règle', render: (f) => <span className="text-[11.5px] leading-snug">{f.rule}</span> },
                { key: 'step', label: 'Étape', width: '4.5rem', render: (f) => <span className="text-[11px] text-muted">{f.step}</span> },
              ]}
            />
          </div>
        </Panel>

        <Panel>
          <SectionHeading index="6" aside="18 règles exportables en JSON">
            Moteur de règles
          </SectionHeading>
          <DataTable
            dense
            rows={RULES}
            columns={[
              { key: 'id', label: 'Règle', width: '5.5rem', render: (r) => <span className="text-[11.5px] text-violet tabular-nums">{r.id}</span> },
              { key: 'type', label: 'Type', width: '6rem', render: (r) => <span className="text-[11.5px] text-muted">{r.type}</span> },
              { key: 'expression', label: 'Expression', render: (r) => <span className="text-[11.5px] leading-snug">{r.expression}</span> },
              { key: 'blocking', label: 'Bloquant', width: '4.5rem', render: (r) => <Pill tone={r.blocking ? 'danger' : 'neutral'}>{r.blocking ? 'oui' : 'non'}</Pill> },
            ]}
          />
        </Panel>
      </div>

      <Panel>
        <SectionHeading index="7" aside="Un prompt par étape, avec interdictions explicites">
          Prompts structurés
        </SectionHeading>
        <div className="grid gap-2 lg:grid-cols-2">
          {PROMPTS.map((p) => (
            <details key={p.id} className="rounded-[var(--radius-card-sm)] bg-soft p-4">
              <summary className="cursor-pointer text-[13px] font-medium">
                <span className="text-violet tabular-nums">{p.id}</span> · {p.step} · {p.role}
              </summary>
              <p className="mt-2 text-[12.5px] leading-relaxed text-ink-2">{p.prompt}</p>
              <p className="mt-2 text-[11.5px] text-muted">Garde-fou : {p.guardrails}</p>
            </details>
          ))}
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="8" aside={`${logs.length} entrées · run ${result.runId}`}>
          Journal d’exécution complet
        </SectionHeading>
        <DataTable
          dense
          rows={logs}
          columns={[
            { key: 'seq', label: '#', width: '2.5rem', render: (l) => <span className="text-muted tabular-nums">{l.seq}</span> },
            { key: 'at', label: 'Horodatage', width: '6rem', render: (l) => <span className="tabular-nums text-muted">{stamp(l.at)}</span> },
            { key: 'step', label: 'Étape', width: '3.5rem', render: (l) => <span className="text-violet tabular-nums">{l.step}</span> },
            { key: 'action', label: 'Action', render: (l) => l.action },
            { key: 'rule', label: 'Règle', width: '8rem', render: (l) => <span className="text-[11.5px] text-muted">{l.rule}</span> },
            {
              key: 'status',
              label: 'Statut',
              width: '5rem',
              render: (l) => <Pill tone={l.status === 'bloqué' ? 'danger' : l.status === 'alerte' ? 'warn' : 'ok'}>{l.status}</Pill>,
            },
          ]}
        />
      </Panel>

      <Panel>
        <SectionHeading index="9" aside="Ce que la soutenance doit pouvoir vérifier">
          Preuves et indicateurs
        </SectionHeading>
        <div className="grid gap-2 lg:grid-cols-2">
          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <p className="caps text-muted">Indicateurs du run</p>
            <ul className="mt-2 grid gap-1 text-[12.5px]">
              <li className="flex justify-between gap-2 border-b border-line pb-1"><span>Marge nette</span><span className="tabular-nums">{money(result.l6.margin)} · {pct(result.l6.marginPct)}</span></li>
              <li className="flex justify-between gap-2 border-b border-line pb-1"><span>Écart budget</span><span className="tabular-nums">{decimal(result.l6.variancePct)} %</span></li>
              <li className="flex justify-between gap-2 border-b border-line pb-1"><span>Retard de livraison</span><span className="tabular-nums">{num(result.l4.delayH, 1)} h</span></li>
              <li className="flex justify-between gap-2 border-b border-line pb-1"><span>Couverture des risques</span><span className="tabular-nums">{pct(result.l5.coveragePct)}</span></li>
              <li className="flex justify-between gap-2"><span>Gain de temps estimé</span><span className="tabular-nums">{pct(result.l6.timeSavedPct)}</span></li>
            </ul>
          </div>
          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <p className="caps text-muted">Comparatif manuel / automatisé</p>
            <ul className="mt-2 grid gap-1 text-[12.5px]">
              {BENCHMARK.map((b) => (
                <li key={b.id} className="flex justify-between gap-2 border-b border-line pb-1 last:border-0">
                  <span>{b.label}</span>
                  <span className="shrink-0 tabular-nums text-muted">
                    {b.manual} → <span className="text-ink">{b.automated}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-3">
          <Callout tone="warn" title="Ce que la démonstration ne prouve pas">
            Aucun livrable n’a de valeur officielle : pas de DUM, pas de paiement, pas d’assurance, pas de certification. Les sources
            réglementaires et les positions tarifaires doivent être revérifiées par les experts avant usage réel.
          </Callout>
        </div>
      </Panel>

      <Panel id="exports">
        <SectionHeading index="10" aside="Fichiers de la chaîne, prêts à joindre au dossier">
          Exports du dossier
        </SectionHeading>
        <div className="flex flex-wrap gap-2">
          <ExportButtonLight onClick={() => saveJson(`${stem}-complet.json`, fullDossier())}>Dossier complet (JSON)</ExportButtonLight>
          <ExportButtonLight onClick={() => saveJson(`${stem}-regles.json`, { operation: op.id, scenario, rules: RULES })}>Règles (JSON)</ExportButtonLight>
          <ExportButtonLight onClick={() => saveMarkdown(`${stem}-prompts.md`, PROMPTS.map((p) => `## ${p.id} — ${p.step} · ${p.role}\n\n${p.prompt}\n\n**Garde-fou :** ${p.guardrails}\n`).join('\n'))}>
            Prompts (Markdown)
          </ExportButtonLight>
          <ExportButtonLight onClick={() => saveMarkdown(`${stem}-rapport.md`, reportMd())}>Rapport (Markdown)</ExportButtonLight>
          <ExportButtonLight onClick={exportDataset}>Jeu de données (XLSX)</ExportButtonLight>
          <ExportButtonLight onClick={() => saveCsv(`${stem}-anomalies.csv`, ['ID', 'Étape', 'Sévérité', 'Message', 'Règle'], anomalies.map((a) => [a.id, a.step, a.severity, a.message, a.rule]))}>
            Anomalies (CSV)
          </ExportButtonLight>
          <ExportButtonLight onClick={() => saveCsv(`${stem}-journal.csv`, ['Séquence', 'Horodatage', 'Étape', 'Action', 'Règle', 'Statut', 'Détail'], logs.map((l) => [l.seq, l.at, l.step, l.action, l.rule, l.status, l.detail]))}>
            Journal (CSV)
          </ExportButtonLight>
          <ExportButtonLight onClick={() => window.print()}>Version PDF</ExportButtonLight>
        </div>
        <p className="mt-3 text-[12px] text-muted">
          Les fichiers XLSX et DOCX (L1, L3) sont écrits sans service externe ; les autres livrables s’obtiennent en PDF par
          l’impression du navigateur (destination « Enregistrer au format PDF »).
        </p>
      </Panel>
    </>
  )
}

function ExportButtonLight({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="round inline-flex h-10 items-center rounded-full border border-ink/80 px-4 text-[12.5px] font-medium transition-colors hover:bg-ink hover:text-white"
    >
      {children}
    </button>
  )
}

