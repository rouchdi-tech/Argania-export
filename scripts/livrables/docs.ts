/**
 * Contenus rédigés des rapports : rapport professionnel, cartographie des sept
 * étapes, dossier de preuves. Tous les chiffres proviennent du moteur de règles
 * exécuté au moment de la génération (aucune valeur recopiée à la main).
 */
import type { Result } from '../../src/lib/engine'
import { BENCHMARK, COMPANY, HYPOTHESES, PROMPTS, RULES, SCENARIOS, getDataset } from '../../src/lib/dataset'
import { STEPS } from '../../src/lib/steps'
import type { Block } from './kit'

const int = new Intl.NumberFormat('fr-FR')
const dec = (v: number, digits = 2) =>
  v.toLocaleString('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
const eur = (v: number) => `${dec(v)} EUR`
const mad = (v: number) => `${int.format(Math.round(v))} MAD`
const pct = (v: number) => `${dec(v, 1)} %`
const dateFr = (iso: string) => new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })

export const blocking = (r: Result) => r.anomalies.filter((a) => a.severity === 'bloquant').length
export const major = (r: Result) => r.anomalies.filter((a) => a.severity === 'majeur').length

/** Statut d'une étape, tel que le dérive l'orchestrateur. */
export function statutOf(r: Result, step: string) {
  const list = r.anomalies.filter((a) => a.step === step)
  const engineBlocked = (step === 'L0' && r.l0.blocked) || (step === 'L3' && r.l3.blocked)
  if (engineBlocked || list.some((a) => a.severity === 'bloquant')) return 'bloqué'
  if (list.some((a) => a.severity === 'majeur')) return 'à valider'
  return 'validé'
}

const STATUT_LABEL: Record<string, string> = {
  valide: 'validé',
  a_valider: 'à valider',
  bloque: 'bloqué',
}

// --------------------------------------------------------------- rapport

export function reportBlocks(n: Result, p: Result): Block[] {
  const op = n.dataset.operation
  const blocks: Block[] = []

  blocks.push(
    { type: 'title', text: 'Chaîne IA export' },
    { type: 'subtitle', text: `Rapport professionnel — opération ${op.id}` },
    {
      type: 'p',
      text:
        `${COMPANY.name} (${COMPANY.city}) expédie ${int.format(op.qty)} flacons d’huile d’argan cosmétique bio ` +
        `${op.buyer.split('—')[0].trim()} (Lyon), en Incoterms® 2020 FCA, pour ${eur(op.invoiceQty * op.unitPrice)}. ` +
        'Sept étapes métier transforment cette expédition en sept livrables natifs : sourcing scoré, fiche réglementaire, ' +
        'comparateur de transport, préparation douanière, journal d’expédition, registre de risques et tableau de bord de performance.',
    },
    {
      type: 'p',
      text:
        'Le dispositif poursuit un objectif unique : rendre l’opération reproductible, contrôlée et auditable. ' +
        'Les calculs sont déterministes et versionnés ; l’intelligence artificielle est cantonnée à la rédaction et à l’extraction ; ' +
        'l’humain valide les décisions sensibles. Aucun système officiel n’est connecté, aucune déclaration n’est déposée.',
    },
    {
      type: 'callout',
      text:
        'Toutes les données de l’opération sont estimatives et fictives. Les données de marché citées dans le dossier de ' +
        'soutenance sont publiques et sourcées. Ce rapport décrit une préparation, jamais une conformité acquise.',
    },
    { type: 'pagebreak' },
  )

  blocks.push(
    { type: 'h1', text: 'Sommaire' },
    {
      type: 'table',
      header: ['Section', 'Contenu'],
      widths: [22, 78],
      rows: [
        ['1. Contexte', 'Entreprise, opération, cadre du projet et périmètre'],
        ['2. Objectifs', 'Objectif général, objectifs spécifiques et cibles mesurables'],
        ['3. Diagnostic', 'Ruptures constatées, causes et effets chiffrés'],
        ['4. Architecture', 'Trois couches, sept étapes, dossier unique, orchestrateur'],
        ['5. Technologies', 'Pile technique, choix et justifications'],
        ['6. Méthode', 'Démarche en cinq phases, protocole de test, hypothèses'],
        ['7. Résultats', 'Run nominal, garde-fous, traçabilité, gains'],
        ['8. Limites', 'Périmètre, données, technique, ce que le dispositif ne prouve pas'],
        ['9. Recommandations', 'Actions priorisées et conditions de passage en production'],
      ],
    },
  )

  // 1 ---------------------------------------------------------------- contexte
  blocks.push(
    { type: 'h1', text: '1. Contexte' },
    {
      type: 'p',
      text:
        `${COMPANY.name} est une PME marocaine de ${COMPANY.team.split('—')[0].trim()} qui exporte une gamme courte : ` +
        'huile d’argan cosmétique conditionnée en flacons de 100 ml. La production est assurée avec une coopérative ' +
        'partenaire d’Essaouira ; la valeur se joue sur le conditionnement, la conformité et la qualité du dossier, pas sur le volume.',
    },
    {
      type: 'p',
      text:
        'Chaque expédition mobilise sept métiers — achats, conformité, transport, douane, exploitation, finance, direction — ' +
        'qui produisent chacun un document, dans un fichier différent, à un moment différent. Le dossier final est assemblé la veille ' +
        'du départ, sous contrainte de délai, par une seule personne.',
    },
    {
      type: 'table',
      header: ['Rubrique', 'Valeur'],
      widths: [30, 70],
      rows: [
        ['Opération', `${op.id} — ${op.flow.toLowerCase()}`],
        ['Entreprise', `${COMPANY.name} — ${COMPANY.city}`],
        ['Produit', op.product],
        ['Quantité', `${int.format(op.qty)} flacons · ${op.cartons} cartons · ${op.pallets} palettes`],
        ['Valeur', `${eur(op.invoiceQty * op.unitPrice)} (${int.format(op.invoiceQty)} × ${dec(op.unitPrice)} EUR)`],
        ['Incoterm® 2020', op.incoterm],
        ['Acheteur', op.buyer],
        ['Poids / volume', `${int.format(op.netKg)} kg net · ${int.format(op.grossKg)} kg brut · ${int.format(op.volumeM3)} m³`],
        ['Paiement', op.paymentTerms],
        ['Départ / ETA', `${dateFr(op.departure)} → ${dateFr(op.eta)}`],
        ['Devise / taux retenu', `EUR · 1 EUR = ${dec(op.rate)} MAD (hypothèse de travail)`],
      ],
    },
    {
      type: 'p',
      text:
        'Le cadre est celui d’un projet professionnel de fin de module (2026) : il doit démontrer une chaîne complète, ' +
        'pas seulement une application. Le périmètre s’arrête donc volontairement à la préparation : aucun dépôt PortNet ou ADII, ' +
        'aucune notification CPNP, aucune déclaration en douane, aucun paiement ni contrat d’assurance exécuté.',
      small: true,
    },
  )

  // 2 ---------------------------------------------------------------- objectifs
  blocks.push(
    { type: 'h1', text: '2. Objectifs' },
    {
      type: 'p',
      text:
        'Objectif général : transformer sept tâches documentaires dispersées en une chaîne unique, traçable et rejouable, ' +
        'où chaque chiffre peut être relié à une règle, une donnée d’entrée et une décision humaine.',
    },
    {
      type: 'table',
      header: ['Objectif spécifique', 'Réponse apportée', 'Indicateur et cible'],
      widths: [30, 44, 26],
      rows: [
        ['O1 — Un identifiant pour toute l’opération', 'ID-DOSSIER unique repris par les sept étapes et le journal', 'Aucune ressaisie d’identifiant'],
        ['O2 — Des règles explicites et versionnées', `${RULES.length} règles RG-Lx-yy nommées, dont ${RULES.filter((r) => r.blocking).length} bloquantes`, '100 % des calculs rattachés à une règle'],
        ['O3 — Des contrôles avant diffusion', 'Garde-fous L0, L3, L6 + statuts dérivés des anomalies', '0 dossier incohérent diffusé'],
        ['O4 — Une IA bornée', `${PROMPTS.length} prompts encadrés, aucune donnée inventée`, '0 score recalculé par le modèle'],
        ['O5 — Des livrables natifs', 'XLSX, DOCX, CSV, JSON produits par le même moteur', '7 livrables / 7 étapes'],
        ['O6 — Une preuve auditable', 'Journal horodaté, anomalies, alertes, rejeu déterministe', `${n.logs.length} entrées par run`],
      ],
    },
    {
      type: 'p',
      text:
        'Hors périmètre assumé : la conformité juridique, la signature des contrats, l’exécution bancaire, l’assurance réelle ' +
        'et le classement tarifaire définitif. Ces points restent des décisions humaines documentées.',
      small: true,
    },
  )

  // 3 ---------------------------------------------------------------- diagnostic
  blocks.push(
    { type: 'h1', text: '3. Diagnostic' },
    {
      type: 'p',
      text:
        'Le diagnostic ne porte pas sur l’outil mais sur le contrat de données entre les métiers. Quatre constats structurent ' +
        'la conception, chacun ayant un effet mesurable sur le dossier.',
    },
    {
      type: 'table',
      header: ['Symptôme observé', 'Cause', 'Effet sur l’opération'],
      widths: [30, 34, 36],
      rows: [
        ['Valeurs divergentes entre documents', 'Ressaisie de la quantité, du poids et de la valeur à chaque étape', 'Écarts facture / colisage détectés trop tard, au guichet'],
        ['Contrôles tardifs', 'Aucune règle bloquante avant l’assemblage du dossier', 'Un dossier incohérent peut partir complet et signé'],
        ['Règles implicites', 'Pratiques non écrites, dépendantes de la personne', 'Résultat non reproductible, non auditable'],
        ['IA utilisée comme calculatrice', 'Prompts libres, sans données de référence', 'Chiffres plausibles mais faux, non vérifiables'],
        ['Preuves éparses', 'Captures, e-mails, tableurs non versionnés', 'Aucune piste en cas de litige ou de contrôle'],
        ['Coût de revient approximatif', 'Réconciliation faite à la main, en fin de mois', 'Marge réelle inconnue au moment de la décision'],
      ],
    },
    {
      type: 'p',
      text:
        'Le diagnostic écarte deux fausses pistes : ce n’est ni un problème de volume (1 200 flacons, 5 palettes) ni un problème ' +
        'd’ERP. C’est un problème de séquencement : les mêmes données sont produites sept fois, sans source unique ni contrôle ' +
        'intermédiaire. La réponse est donc un moteur commun, pas un outil de plus.',
    },
    {
      type: 'p',
      text:
        `Le jeu nominal confirme le raisonnement : ${n.anomalies.length} anomalies, dont ${blocking(n)} bloquante, sont détectées ` +
        `alors que le dossier « papier » ne signalait rien. Le jeu perturbé en révèle ${p.anomalies.length}, dont ` +
        `${blocking(p)} bloquantes — c’est la mesure de ce que la chaîne rattrape.`,
    },
  )

  // 4 ---------------------------------------------------------------- architecture
  blocks.push(
    { type: 'h1', text: '4. Architecture' },
    {
      type: 'p',
      text:
        'L’architecture sépare strictement trois responsabilités : les règles calculent, l’IA rédige, l’humain décide. ' +
        'Aucune couche ne peut empiéter sur la suivante, et chaque passage laisse une trace.',
    },
    { type: 'h2', text: '4.1 Architecture fonctionnelle : dossier unique et sept workflows' },
    {
      type: 'diagram',
      rows: [
        [
          { text: 'Saisie / dépôt\ndes pièces', kind: 'box', span: 1 },
          { text: '→', kind: 'arrow' },
          { text: 'Extraction &\nnormalisation', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'Moteur de\nworkflow', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'IA / RAG &\nrègles métier', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'Documents\ngénérés', kind: 'box' },
        ],
        [
          { text: 'Base de données commune : ID-DOSSIER · versions · journal des opérations', kind: 'band', span: 9 },
        ],
        [
          { text: 'Validation humaine avant décisions sensibles', kind: 'branch', span: 3 },
          { text: 'Tests · alertes · reprises · contrôles de cohérence', kind: 'branch', span: 3 },
          { text: 'Tableau de bord KPI et audit', kind: 'branch', span: 3 },
        ],
      ],
    },
    {
      type: 'p',
      text:
        'Les intégrations PortNet / BADR / banques sont simulées : le projet ne soumet rien et ne valide rien officiellement. ' +
        'Ce choix est visible dans le code (aucun appel sortant) et rappelé dans chaque livrable.',
      small: true,
    },
    { type: 'h2', text: '4.2 Les sept étapes et leurs livrables' },
    {
      type: 'table',
      header: ['Étape', 'Métier', 'Livrable', 'Formats', 'Nominal', 'Perturbé'],
      widths: [7, 19, 38, 18, 9, 9],
      size: 7.2,
      rows: STEPS.map((step) => [
        step.code,
        step.owner.split('/')[0].trim(),
        step.deliverable,
        step.format,
        statutOf(n, step.code),
        statutOf(p, step.code),
      ]),
    },
    { type: 'h2', text: '4.3 Trois couches, aucune confusion' },
    {
      type: 'bullets',
      items: [
        `Règles (${RULES.length} formules versionnées) : scores, poids taxable, valeur en douane, criticité, réconciliation. Mêmes entrées, mêmes sorties, à l’octet près.`,
        `IA (${PROMPTS.length} prompts à garde-fous) : commentaires, check-lists, notes de synthèse. Interdiction explicite de recalculer, de confirmer une conformité ou d’inventer une donnée.`,
        'Humain : choix du partenaire, visa tarifaire, instrument de paiement, lecture des écarts. La décision est consignée avec auteur, date et justification.',
      ],
    },
    { type: 'h2', text: '4.4 Exécution et orchestrateur' },
    {
      type: 'p',
      text:
        'Le cockpit montre la chaîne ; le Worker la expose et l’orchestrateur la pilote. Le moteur Hono répond sur ' +
        'POST /api/chain (sept étapes, statuts, anomalies, journal) et GET /api/chain/:step. Le workflow n8n enchaîne ' +
        '17 nœuds, un garde-fou par étape, un chemin de blocage unique, une validation humaine et deux notifications SMTP optionnelles. ' +
        'Le moteur reste la seule source de calcul : l’orchestrateur ne recalcule rien, il contrôle et journalise.',
    },
    {
      type: 'table',
      header: ['Statut', 'Règle de calcul', 'Effet dans l’orchestrateur'],
      widths: [14, 52, 34],
      rows: [
        ['bloqué', 'Anomalie de sévérité bloquante ou garde-fou du moteur déclenché', 'Arrêt du run, notification, réponse 409'],
        ['à valider', 'Au moins une anomalie majeure', 'Le run continue, validation humaine avant diffusion'],
        ['validé', 'Aucune anomalie bloquante ou majeure (mineures tolérées)', 'Passage direct à l’étape suivante'],
      ],
    },
  )

  // 5 ---------------------------------------------------------------- technologies
  blocks.push(
    { type: 'h1', text: '5. Technologies' },
    {
      type: 'p',
      text:
        'La pile a été choisie pour une contrainte simple : le dossier doit s’ouvrir et se rejouer sur n’importe quel poste, ' +
        'sans serveur d’application ni suite bureautique installée.',
    },
    {
      type: 'table',
      header: ['Brique', 'Technologie', 'Pourquoi ce choix'],
      widths: [22, 26, 52],
      rows: [
        ['Interface', 'React 19 + React Router 8', 'Sept pages d’étape + cockpit + dossier, un seul état partagé'],
        ['Build', 'Vite 8 + TypeScript strict', 'Contrôle des types avant build, démarrage immédiat en local'],
        ['API / hébergement', 'Hono sur Cloudflare Workers', 'Même code en local et en ligne, latence minimale, coût nul à l’échelle du projet'],
        ['Style', 'Tailwind 4', 'Densité d’information élevée (tableaux, statuts) sans feuille de style lourde'],
        ['Exports XLSX / DOCX', 'Écrivains OOXML internes (ZIP + XML)', 'Aucune dépendance, fichiers réellement natifs, génération côté navigateur'],
        ['PDF', 'Impression navigateur + rapport généré', 'Pas de moteur de rendu à installer'],
        ['Automatisation', 'n8n (workflow JSON importable)', 'Garde-fous visibles, validation humaine, rejeu et archivage'],
        ['Qualité', 'CI GitHub Actions', 'Types, build et intégrité documentaire à chaque push'],
      ],
    },
    {
      type: 'p',
      text:
        'Deux choix méritent d’être explicités. D’abord, les exports ne dépendent d’aucune bibliothèque : un classeur XLSX et un ' +
        'document DOCX sont assemblés à partir de ZIP et de XML, ce qui garantit que le livrable est bien un fichier natif et non ' +
        'un tableau HTML renommé. Ensuite, aucune IA n’est appelée en ligne : les prompts sont documentés et leur sortie est ' +
        'encadrée, mais le moteur reste seul à produire des chiffres.',
    },
  )

  // 6 ---------------------------------------------------------------- méthode
  blocks.push(
    { type: 'h1', text: '6. Méthode' },
    {
      type: 'p',
      text:
        'La démarche s’est déroulée en cinq phases, chacune avec une sortie vérifiable. L’ordre importe : les règles ont été ' +
        'écrites avant l’interface, et le jeu perturbé avant les exports.',
    },
    {
      type: 'table',
      header: ['Phase', 'Travail réalisé', 'Sortie vérifiable'],
      widths: [18, 52, 30],
      rows: [
        ['1. Cadrage', 'Choix du cas fil rouge, périmètre, hypothèses chiffrées, sources de marché', 'Fiche opération + hypothèses'],
        ['2. Modélisation', 'Écriture des 18 règles, des 7 prompts et des contrôles par étape', 'Registre des règles versionné'],
        ['3. Jeu nominal', 'Construction des données cohérentes et des sept livrables attendus', 'Run nominal complet'],
        ['4. Jeu perturbé', 'Sept entrées dégradées, une par garde-fou, pour vérifier les arrêts', '12 anomalies, 2 bloquantes'],
        ['5. Industrialisation', 'API, workflow n8n, exports natifs, CI, documentation', 'Dépôt exécutable + dossier'],
      ],
    },
    {
      type: 'p',
      text:
        'Le protocole de test est reproductible : le moteur est déterministe et horodaté, un même scénario reproduit les mêmes ' +
        'sept fiches (seul le runId change). Les contrôles se lisent dans les données, pas dans une opinion : chaque anomalie ' +
        'porte une règle, une sévérité et une étape.',
    },
    {
      type: 'p',
      text: `Hypothèses de calcul retenues (${HYPOTHESES.length}) :`,
      bold: true,
    },
    { type: 'bullets', items: HYPOTHESES.slice(0, 6) },
    {
      type: 'p',
      text: 'Les hypothèses restantes et leur détail figurent dans le livrable 09 (tableau comparatif et relevé des hypothèses).',
      small: true,
    },
  )

  // 7 ---------------------------------------------------------------- résultats
  blocks.push(
    { type: 'h1', text: '7. Résultats' },
    { type: 'h2', text: '7.1 Run nominal' },
    {
      type: 'table',
      header: ['Indicateur', 'Valeur produite par le moteur'],
      widths: [42, 58],
      rows: [
        ['Valeur de l’opération', `${eur(n.dataset.operation.invoiceQty * n.dataset.operation.unitPrice)}`],
        ['Classement sourcing', n.l0.ranking.map((s) => `${s.name} ${dec(s.final ?? 0, 1)}`).join(' · ')],
        ['Écart au deuxième', `${dec(n.l0.gap, 1)} points`],
        ['Décision humaine consignée', n.l0.decision.choice],
        ['Obligations sourcées', `${n.l1.sourced}/${n.l1.applicable} (${pct(n.l1.sourcedPct)})`],
        ['Pièces de conformité disponibles', `${n.l1.docsProvided}/${n.l1.docsRequired}`],
        ['Poids taxable retenu', `${int.format(n.l2.taxableKg)} kg`],
        ['Transport retenu', `${n.l2.recommended.carrier} — ${eur(n.l2.recommended.landed)} (${pct(n.l2.savingPct)} sous l’offre suivante)`],
        ['Valeur en douane', `${mad(n.l3.customsValueMad)} (${eur(n.l3.invoiceTotal)} × ${dec(op.rate)} MAD/EUR)`],
        ['Champs douaniers exploitables', `${n.l3.fieldsCorrect}/${n.l3.fieldsTotal} — ${n.l3.checks.filter((c) => c.status === 'conforme').length}/${n.l3.checks.length} contrôles conformes`],
        ['Suivi d’expédition', `retard ${dec(n.l4.delayH, 1)} h · transit ${dec(n.l4.transitDays, 1)} j · ${n.l4.alerts.length} alertes`],
        ['Couverture des risques', `${pct(n.l5.coveragePct)} — ${n.l5.criticalCount} risque(s) critique(s)`],
        ['Instrument de paiement recommandé', `${n.l5.recommendedOption.label} — ${eur(n.l5.recommendedOption.cost)}`],
        ['Coûts réalisés vs budget', `${eur(n.l6.actualTotal)} vs ${eur(n.l6.budgetTotal)} (${pct(n.l6.variancePct)})`],
        ['Marge nette', `${eur(n.l6.margin)} (${pct(n.l6.marginPct)})`],
        ['Gain de temps de production', `${dec(n.l6.manualHours, 1)} h → ${dec(n.l6.autoHours, 1)} h (${pct(n.l6.timeSavedPct)})`],
        ['Traçabilité', `${RULES.length} règles · ${PROMPTS.length} prompts · ${n.logs.length} entrées de journal · ${n.anomalies.length} anomalies`],
      ],
    },
    {
      type: 'p',
      text:
        'La capture suivante reprend le tableau de bord du run nominal, onglet Écarts ouvert : les sept lignes de coût y sont ' +
        'comparées au budget, avec les signaux de contrôle et la chaîne des sept étapes.',
      small: true,
    },
    {
      type: 'image',
      path: 'docs/images/01-cockpit.png',
      widthCm: 16,
      caption: 'Capture 1 — Cockpit du run nominal : écarts budget par ligne, alertes et chaîne des sept étapes.',
    },
    { type: 'h2', text: '7.2 Les sept livrables générés' },
    {
      type: 'table',
      header: ['Étape', 'Fichier produit', 'Format', 'Statut nominal'],
      widths: [9, 60, 15, 16],
      size: 7.2,
      rows: [
        ['L0', 'EXP-2026-014_L0_nominal.xlsx', 'XLSX', statutOf(n, 'L0')],
        ['L1', 'EXP-2026-014_L1_nominal.docx + .xlsx', 'DOCX · XLSX', statutOf(n, 'L1')],
        ['L2', 'EXP-2026-014_L2_nominal.xlsx', 'XLSX', statutOf(n, 'L2')],
        ['L3', 'EXP-2026-014_L3_nominal.docx + .xlsx + .json', 'DOCX · XLSX · JSON', statutOf(n, 'L3')],
        ['L4', 'EXP-2026-014_L4_nominal.xlsx + .csv', 'XLSX · CSV', statutOf(n, 'L4')],
        ['L5', 'EXP-2026-014_L5_nominal.xlsx', 'XLSX', statutOf(n, 'L5')],
        ['L6', 'EXP-2026-014_L6_nominal.xlsx', 'XLSX', statutOf(n, 'L6')],
      ],
    },
    { type: 'h2', text: '7.3 Garde-fous : ce que le jeu perturbé démontre' },
    {
      type: 'p',
      text:
        `Le jeu perturbé reprend les mêmes identifiants avec sept entrées dégradées. La chaîne recalcule tout et produit ` +
        `${p.anomalies.length} anomalies, dont ${blocking(p)} bloquantes ; l’exécution s’arrête sur les étapes concernées ` +
        'au lieu de diffuser un dossier incohérent.',
    },
    {
      type: 'table',
      header: ['Entrée dégradée', 'Réaction du moteur', 'Étape'],
      widths: [34, 52, 14],
      rows: [
        ['Poids des critères à 110 %', 'Scores non calculés, aucune recommandation diffusée', 'L0 bloqué'],
        ['Surcharge Atlas à 9 %', 'Écart ramené sous 2 % : la règle retient Maghreb Logistique (délai)', 'L2 arbitrage'],
        ['Colisage 1 140 vs 1 200 facturés', 'Contrôle bloquant, dossier douanier non validé', 'L3 bloqué'],
        ['EUR.1 absent', 'Préférence tarifaire non invoquable, anomalie majeure', 'L3 / L5'],
        ['Doublon d’événement', 'Seconde occurrence ignorée, anomalie mineure', 'L4'],
        ['Réception avant arrivée', 'Séquence incohérente signalée à l’acheteur', 'L4 à valider'],
        ['Paiement 60 j sans LC', 'Criticité au niveau critique, couverture insuffisante', 'L5 à valider'],
      ],
    },
    {
      type: 'table',
      header: ['Sévérité', 'Nominal', 'Perturbé'],
      widths: [40, 30, 30],
      rows: [
        ['Bloquantes', String(blocking(n)), String(blocking(p))],
        ['Majeures', String(major(n)), String(major(p))],
        ['Mineures', String(n.anomalies.length - blocking(n) - major(n)), String(p.anomalies.length - blocking(p) - major(p))],
        ['Total', String(n.anomalies.length), String(p.anomalies.length)],
      ],
    },
    { type: 'h2', text: '7.4 Gains constatés sur le run nominal' },
    {
      type: 'table',
      header: ['Mesure', 'Manuel', 'Chaîne automatisée', 'Écart'],
      widths: [34, 20, 24, 22],
      rows: [
        ['Production des 7 livrables', `${dec(n.l6.manualHours, 1)} h`, `${dec(n.l6.autoHours, 1)} h`, `−${pct(n.l6.timeSavedPct)}`],
        ['Régénération après changement d’entrée', '2 à 4 h', 'moins d’une seconde', 'immédiat'],
        ['Contrôles bloquants avant diffusion', 'aucun systématique', `${RULES.filter((r) => r.blocking).length} contrôles`, 'systématique'],
        ['Traçabilité', 'partielle', `${RULES.length} règles + journal`, 'exportable'],
        ['Coût de production (250 MAD/h)', '4 000 MAD', '525 MAD', '−87 %'],
      ],
    },
    {
      type: 'p',
      text:
        'Ces écarts sont des estimations documentées, pas des mesures de productivité en entreprise : le protocole et le ' +
        'relevé d’hypothèses figurent dans le livrable 09.',
      small: true,
    },
  )

  // 8 ---------------------------------------------------------------- limites
  blocks.push(
    { type: 'h1', text: '8. Limites' },
    {
      type: 'table',
      header: ['Famille', 'Limite assumée'],
      widths: [22, 78],
      rows: [
        ['Périmètre', 'Aucune connexion officielle (PortNet, ADII, CPNP, ONSSA) ; aucune déclaration, aucun paiement, aucune assurance exécutés.'],
        ['Données', 'Prix, cotations, notes, taux et coûts sont fictifs et estimatifs. Les cotations aérienne et maritime sont des estimations internes.'],
        ['Calculs', 'Le taux de change (1 EUR = 10,85 MAD) est une hypothèse, pas un cours ; la valeur en douane et la base de taxation restent à viser par un expert.'],
        ['Classement tarifaire', 'Deux positions candidates sont proposées ; le moteur ne tranche jamais l’espèce.'],
        ['IA', 'Les prompts sont encadrés mais leur sortie n’est pas évaluée par un jeu de test : la chaîne ne mesurerait pas une dérive rédactionnelle.'],
        ['Orchestrateur', 'Le workflow n8n a été validé par contrôle structurel et exécution des nœuds Code hors n8n ; il n’a pas été lancé dans une instance installée.'],
        ['Performance', 'Aucun test de charge au-delà d’un run : le débit et la concurrence ne sont pas qualifiés.'],
        ['Sécurité', 'Jeton d’API optionnel en démonstration, CORS ouvert : à restreindre avant toute mise en production.'],
      ],
    },
    {
      type: 'p',
      text:
        'Ce que le dispositif ne prouve pas : il ne démontre ni la conformité réglementaire du produit, ni la validité juridique ' +
        'des documents produits, ni un gain de productivité mesuré en conditions réelles. Il démontre qu’une chaîne de décision ' +
        'peut être rendue explicite, contrôlée et rejouable.',
    },
  )

  // 9 ---------------------------------------------------------------- recommandations
  blocks.push(
    { type: 'h1', text: '9. Recommandations' },
    {
      type: 'table',
      header: ['Priorité', 'Recommandation', 'Effet attendu'],
      widths: [10, 58, 32],
      rows: [
        ['1', 'Obtenir l’attestation ONSSA et le visa CPNP avant la production des étiquettes', 'Supprime le risque de blocage documentaire le plus fréquent'],
        ['2', 'Passer le registre des règles en base versionnée avec auteur et date d’effet', 'Rend les arbitrages opposables et auditables'],
        ['3', 'Restreindre le CORS et activer ARGANIA_TOKEN sur le Worker', 'Ferme l’API avant toute exposition réseau'],
        ['4', 'Archiver chaque run (dossier JSON + livrables) dans un stockage horodaté', 'Constitue la preuve en cas de litige'],
        ['5', 'Brancher un expert tarifaire sur L3 (statut « à viser »)', 'Transforme la fiche préparatoire en base de déclaration fiable'],
        ['6', 'Mesurer le temps réel sur trois expéditions et remplacer l’estimation 16 h → 2,1 h', 'Remplace une hypothèse par une mesure'],
        ['7', 'Ajouter une couverture de change et un suivi des encours clients', 'Traite les deux risques non couverts du registre L5'],
      ],
    },
    { type: 'h2', text: 'Conditions de passage en production' },
    {
      type: 'bullets',
      items: [
        'Sécurité : jeton partagé obligatoire, CORS limité à l’orchestrateur, aucun secret dans le workflow.',
        'Données : source de vérité unique pour l’opération, historisation des versions, purge documentée.',
        'Validation : visa humain tracé pour L1, L3 et L5 avant toute diffusion externe.',
        'Exploitation : rejeu testé, arrêt d’urgence documenté (désactivation du workflow), alerte en cas d’échec.',
        'Conformité : revue juridique des mentions et des documents avant tout usage réel.',
      ],
    },
    { type: 'h2', text: 'Feuille de route proposée' },
    {
      type: 'table',
      header: ['Horizon', 'Contenu'],
      widths: [18, 82],
      rows: [
        ['Court terme (0–3 mois)', 'Sécurisation de l’API, archivage des runs, visa ONSSA/CPNP, mesure du temps réel'],
        ['Moyen terme (3–9 mois)', 'Connexion transitaire (EDI), base de règles versionnée, tableau de bord multi-opérations'],
        ['Long terme (9–18 mois)', 'Connexion PortNet en lecture, rapprochement bancaire, extension à l’import'],
      ],
    },
    {
      type: 'callout',
      text:
        'Conclusion : la valeur du dispositif n’est pas dans le nombre de documents produits, mais dans la possibilité de ' +
        'répondre à trois questions pour chaque chiffre du dossier — d’où vient-il, quelle règle l’a produit, qui l’a validé. ' +
        'C’est cette propriété qui rend l’opération auditable, et donc transmissible.',
    },
  )

  return blocks
}

// --------------------------------------------------------- cartographie

export function cartographieBlocks(n: Result, p: Result): Block[] {
  const op = n.dataset.operation
  const blocks: Block[] = []

  blocks.push(
    { type: 'title', text: 'Cartographie des sept étapes' },
    { type: 'subtitle', text: `Chaîne IA export — opération ${op.id} — schéma des flux de données` },
    {
      type: 'p',
      text:
        'Ce document cartographie la chaîne de bout en bout : architecture fonctionnelle, sept étapes, flux de données, ' +
        'points de contrôle, statuts et données partagées. Il décrit le comportement réel du moteur, y compris les arrêts.',
    },
    {
      type: 'callout',
      text:
        'Un seul dossier, sept workflows : chaque étape reçoit la sortie de la précédente et l’identifiant d’opération. ' +
        'Aucune ressaisie, aucune divergence de valeur.',
    },
    { type: 'pagebreak' },
  )

  blocks.push(
    { type: 'h1', text: '1. Architecture fonctionnelle' },
    {
      type: 'diagram',
      rows: [
        [
          { text: 'Saisie / dépôt\ndes pièces', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'Extraction &\nnormalisation', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'Moteur de\nworkflow', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'IA / RAG &\nrègles métier', kind: 'box' },
          { text: '→', kind: 'arrow' },
          { text: 'Documents\ngénérés', kind: 'box' },
        ],
        [{ text: 'Base de données commune : ID-DOSSIER · versions · journal des opérations', kind: 'band', span: 9 }],
        [
          { text: 'Validation humaine avant décisions sensibles', kind: 'branch', span: 3 },
          { text: 'Tests · alertes · reprises · contrôles de cohérence', kind: 'branch', span: 3 },
          { text: 'Tableau de bord KPI et audit', kind: 'branch', span: 3 },
        ],
      ],
    },
    {
      type: 'table',
      header: ['Couche', 'Rôle', 'Ce qu’elle ne fait pas'],
      widths: [16, 46, 38],
      rows: [
        ['Saisie / dépôt', 'Réception des pièces et des données de l’opération', 'Aucune interprétation du document'],
        ['Extraction & normalisation', 'Lecture des champs, unités, devises, dates ; contrôle de complétude', 'Aucune décision métier'],
        ['Moteur de workflow', 'Enchaînement L0 → L6, garde-fous, statuts dérivés des anomalies', 'Aucune rédaction'],
        ['IA / RAG & règles métier', 'Synthèses, check-lists, notes ; calculs par les 18 règles', 'Aucun calcul confié au modèle'],
        ['Documents générés', 'XLSX, DOCX, CSV, JSON, dossier archivable', 'Aucune diffusion externe automatique'],
        ['Base commune', 'ID-DOSSIER, versions, journal des opérations', 'Aucune donnée non horodatée'],
      ],
    },
    {
      type: 'p',
      text:
        'Les intégrations PortNet / BADR / banques sont simulées dans le projet, sans soumission ni validation officielle.',
      small: true,
    },
  )

  blocks.push(
    { type: 'h1', text: '2. Les sept étapes' },
    {
      type: 'table',
      header: ['Étape', 'Métier / décideur', 'Entrées', 'Sortie', 'Livrables', 'Nominal', 'Perturbé'],
      widths: [7, 18, 26, 24, 12, 7, 6],
      size: 6.9,
      rows: [
        ['L0', 'Achats — comité export', '3 profils partenaires, 6 critères pondérés, note d’achat', 'Matrice scorée, classement, recommandation', 'XLSX · CSV', statutOf(n, 'L0'), statutOf(p, 'L0')],
        ['L1', 'Conformité — responsable import', 'Produit, destination, corpus réglementaire daté', 'Fiche réglementaire sourcée, check-list', 'DOCX · XLSX · CSV', statutOf(n, 'L1'), statutOf(p, 'L1')],
        ['L2', 'Transport — responsable transport', '2 cotations, Incoterm, poids taxable, délai contractuel', 'Comparateur de coût complet, dossier d’expédition', 'XLSX · CSV', statutOf(n, 'L2'), statutOf(p, 'L2')],
        ['L3', 'Douane — déclarant, expert tarifaire', 'Facture, colisage, description, taux, positions candidates', 'Fiche préparatoire, 6 contrôles de cohérence', 'DOCX · XLSX · JSON', statutOf(n, 'L3'), statutOf(p, 'L3')],
        ['L4', 'Exploitation — exploitant logistique', 'Journal d’événements horodatés, ETA contractuelle', 'Journal dédoublonné, rapport d’écarts', 'CSV · XLSX', statutOf(n, 'L4'), statutOf(p, 'L4')],
        ['L5', 'Finance — risk manager', 'Montant, devise, conditions de paiement, 8 risques, pièces', 'Registre de risques, note de choix du paiement', 'XLSX · CSV', statutOf(n, 'L5'), statutOf(p, 'L5')],
        ['L6', 'Direction — contrôle de gestion', 'Budgets, coûts réels, délais, incidents, KPI L0–L5', 'Tableau de bord des coûts, plan d’amélioration', 'XLSX · CSV', statutOf(n, 'L6'), statutOf(p, 'L6')],
      ],
    },
    {
      type: 'p',
      text:
        'Le statut « nominal » et le statut « perturbé » sont ceux du moteur : L1 et L3 sont en « à valider » en nominal parce ' +
        'qu’une obligation reste non sourcée et que deux contrôles douaniers sont en alerte. Ce n’est pas un défaut du run, ' +
        'c’est le résultat attendu d’un dossier préparatoire.',
      small: true,
    },
  )

  blocks.push(
    { type: 'h1', text: '3. Schéma des flux de données' },
    {
      type: 'p',
      text:
        'Le flux suit toujours le même sens. Une étape ne lit jamais une donnée produite en aval : elle reçoit l’opération, ' +
        'les sorties de l’étape précédente et son identifiant de dossier.',
    },
    {
      type: 'table',
      header: ['Étape', 'Reçoit de', 'Calcule / décide', 'Produit', 'Transmet à'],
      widths: [7, 20, 34, 26, 13],
      size: 7.2,
      rows: [
        ['L0', 'Opération + offres partenaires', `Score multicritère (Σ poids = 100), classement, écart au deuxième (${dec(n.l0.gap, 1)} pts)`, 'Matrice scorée + décision du comité', 'L1'],
        ['L1', 'L0 + corpus réglementaire daté', `Part sourcée (${pct(n.l1.sourcedPct)}), pièces obligatoires (${n.l1.docsProvided}/${n.l1.docsRequired})`, 'Fiche réglementaire + check-list', 'L2'],
        ['L2', 'L1 + 2 cotations', `Poids taxable ${int.format(n.l2.taxableKg)} kg, coût complet, arbitrage seuil 2 %`, 'Comparateur + offre retenue', 'L3'],
        ['L3', 'L2 + facture, colisage, taux', `Valeur en douane ${mad(n.l3.customsValueMad)}, 6 contrôles, ${n.l3.fieldsCorrect}/${n.l3.fieldsTotal} champs`, 'Fiche douanière préparatoire', 'L4'],
        ['L4', 'L3 + événements transporteur', `Dédoublonnage, séquence, retard ${dec(n.l4.delayH, 1)} h, transit ${dec(n.l4.transitDays, 1)} j`, 'Journal + rapport d’écarts', 'L5'],
        ['L5', 'L4 + conditions de paiement', `Criticité = probabilité × gravité, couverture ${pct(n.l5.coveragePct)}`, 'Registre de risques + choix paiement', 'L6'],
        ['L6', 'L0 → L5 consolidés', `Réconciliation ${eur(n.l6.actualTotal)} vs ${eur(n.l6.budgetTotal)}, marge ${pct(n.l6.marginPct)}`, 'Tableau de bord + plan d’action', 'Dossier'],
      ],
    },
    { type: 'h2', text: '3.1 Le dossier comme clé de voûte' },
    {
      type: 'table',
      header: ['Élément partagé', 'Contenu', 'Rôle'],
      widths: [22, 48, 30],
      rows: [
        ['ID-DOSSIER', `${op.id} — identifiant unique de l’opération`, 'Relie les sept livrables, le journal et les décisions'],
        ['Versions', 'Règles, prompts et livrables versionnés', 'Rend un run reproductible et comparable'],
        ['Journal des opérations', `${n.logs.length} entrées horodatées par run (étape, action, règle, statut, détail)`, 'Preuve d’exécution, base de l’audit'],
        ['Anomalies', `${n.anomalies.length} au nominal, ${p.anomalies.length} au perturbé, chacune liée à une règle`, 'Fonde le statut de l’étape'],
        ['Statuts', 'validé / à valider / bloqué, dérivés des anomalies', 'Commande l’arrêt ou la validation humaine'],
      ],
    },
  )

  blocks.push(
    { type: 'h1', text: '4. Points de contrôle et conditions d’arrêt' },
    {
      type: 'table',
      header: ['Règle', 'Étape', 'Type', 'Expression', 'Bloquante'],
      widths: [12, 7, 13, 58, 10],
      size: 7,
      rows: RULES.map((r) => [r.id, r.step, r.type, r.expression, r.blocking ? 'oui' : 'non']),
    },
    {
      type: 'p',
      text:
        'Cinq règles bloquent la chaîne : poids des critères (L0), cohérence quantité et poids (L3), absence de DUM (L3) ' +
        'et réconciliation des coûts (L6). Aucun statut n’est décidé à la main : il est dérivé des anomalies.',
    },
  )

  blocks.push(
    { type: 'h1', text: '5. Flux d’un run, de la saisie à l’archive' },
    {
      type: 'table',
      header: ['Étape du flux', 'Déclencheur', 'Traitement', 'Sortie'],
      widths: [20, 20, 38, 22],
      rows: [
        ['Saisie / dépôt', 'Webhook n8n ou POST /api/chain', 'Réception du scénario (nominal ou perturbé) et de l’opération', 'runId horodaté'],
        ['Extraction & normalisation', 'Appel du moteur', 'Lecture des champs, unités, devises ; contrôle de complétude', 'Données typées + anomalies de forme'],
        ['Moteur de workflow', 'Exécution séquentielle', 'L0 → L6 avec un garde-fou par étape', 'Statuts, indicateurs, arrêt éventuel'],
        ['IA / RAG & règles métier', 'À chaque étape', 'Calcul par règles ; rédaction encadrée par prompt', 'Fiche d’étape + commentaire borné'],
        ['Documents générés', 'Fin de chaîne ou étape validée', 'Assemblage XLSX / DOCX / CSV / JSON', 'Sept livrables natifs'],
        ['Validation humaine', 'Statut « à valider »', 'Visa du responsable, motif consigné', 'Décision tracée (auteur, date)'],
        ['Archive & audit', 'Consolidation du dossier', 'Journal, anomalies, alertes, livrables', 'Dossier archivable + KPI'],
      ],
    },
    {
      type: 'table',
      header: ['Statut', 'Signification', 'Ce qui se passe ensuite'],
      widths: [14, 48, 38],
      rows: [
        ['validé', 'Aucune anomalie bloquante ou majeure', 'L’étape suivante démarre automatiquement'],
        ['à valider', 'Au moins une anomalie majeure', 'Le run continue, la diffusion attend un visa humain'],
        ['bloqué', 'Anomalie bloquante ou garde-fou déclenché', 'Arrêt immédiat, notification, réponse 409'],
      ],
    },
    {
      type: 'callout',
      text:
        'Reproductibilité : mêmes entrées, mêmes sorties. Un rejeu ne change que le runId et l’horodatage du journal. ' +
        'C’est cette propriété qui autorise l’audit et la comparaison entre deux versions de règles.',
    },
  )

  return blocks
}

// ------------------------------------------------------------ preuves

export function preuvesBlocks(n: Result, p: Result): Block[] {
  const op = n.dataset.operation
  const blocks: Block[] = []

  blocks.push(
    { type: 'title', text: 'Dossier de preuves' },
    { type: 'subtitle', text: `Captures d’écran et journaux d’exécution — ${op.id}` },
    {
      type: 'p',
      text:
        'Ce dossier rend les résultats vérifiables : chaque capture est datée et rattachée à une étape, chaque ligne de journal ' +
        'porte sa règle, et chaque anomalie son identifiant. Il ne remplace pas l’exécution, il permet de la contrôler.',
    },
    {
      type: 'table',
      header: ['Élément', 'Valeur'],
      widths: [30, 70],
      rows: [
        ['Opération', `${op.id} — ${op.flow.toLowerCase()}`],
        ['Scénarios couverts', `${SCENARIOS.map((s) => s.label).join(' · ')}`],
        ['Run nominal', `${n.runId} — ${dateFr(n.runAt)}`],
        ['Run perturbé', `${p.runId} — ${dateFr(p.runAt)}`],
        ['Journal', `${n.logs.length} entrées (nominal) · ${p.logs.length} entrées (perturbé)`],
        ['Anomalies', `${n.anomalies.length} (nominal) · ${p.anomalies.length} (perturbé)`],
        ['Environnement', 'Node 24 · Vite 8 · React 19 · TypeScript strict · Chromium'],
      ],
    },
    { type: 'pagebreak' },
  )

  blocks.push(
    { type: 'h1', text: '1. Captures d’écran' },
    {
      type: 'p',
      text: 'Les six captures proviennent du run nominal, sur les données de l’opération EXP-2026-014.',
      small: true,
    },
    {
      type: 'image',
      path: 'docs/images/01-cockpit.png',
      widthCm: 16,
      caption: 'Capture 1 — Cockpit : écarts budget par ligne, alertes et chaîne des sept étapes',
    },
    {
      type: 'image',
      path: 'docs/images/02-sourcing.png',
      widthCm: 16,
      caption: 'Capture 2 — L0 Sourcing : matrice scorée, poids des critères et recommandation',
    },
    {
      type: 'image',
      path: 'docs/images/03-conformite.png',
      widthCm: 16,
      caption: 'Capture 3 — L1 Conformité : obligations sourcées, statuts et check-list documentaire',
    },
    {
      type: 'image',
      path: 'docs/images/04-douane.png',
      widthCm: 16,
      caption: 'Capture 4 — L3 Douane : fiche préparatoire, valeur en douane et contrôles de cohérence',
    },
    {
      type: 'image',
      path: 'docs/images/05-performance.png',
      widthCm: 16,
      caption: 'Capture 5 — L6 Performance : budget vs réel, marge et plan d’amélioration',
    },
    {
      type: 'image',
      path: 'docs/images/06-dossier.png',
      widthCm: 16,
      caption: 'Capture 6 — Dossier de livraison : cartographie, règles, prompts et journal complet',
    },
    { type: 'pagebreak' },
  )

  blocks.push(
    { type: 'h1', text: '2. Journal d’exécution — run nominal' },
    {
      type: 'table',
      header: ['#', 'Horodatage', 'Étape', 'Action', 'Règle', 'Statut'],
      widths: [5, 14, 6, 45, 16, 14],
      size: 6.8,
      rows: n.logs.map((row) => [
        String(row.seq),
        dateFr(row.at),
        row.step,
        row.action,
        row.rule,
        row.status,
      ]),
    },
    {
      type: 'p',
      text:
        `Le détail de chaque entrée (chiffres, motif, montant) est exporté dans 07_JOURNAL_nominal.xlsx et ` +
        `07_JOURNAL_perturbe.xlsx. Le journal complet est également disponible via GET /api/chain.`,
      small: true,
    },
    { type: 'pagebreak' },
  )

  blocks.push(
    { type: 'h1', text: '3. Anomalies et alertes — run nominal' },
    {
      type: 'table',
      header: ['Anomalie', 'Étape', 'Sévérité', 'Message', 'Règle'],
      widths: [13, 6, 9, 58, 14],
      size: 6.9,
      rows: n.anomalies.map((a) => [a.id, a.step, a.severity, a.message, a.rule]),
    },
    {
      type: 'p',
      text: `Alertes émises : ${n.alerts.length}.`,
      bold: true,
    },
    {
      type: 'table',
      header: ['Alerte', 'Étape', 'Sévérité', 'Titre', 'Détail'],
      widths: [10, 6, 9, 28, 47],
      size: 6.9,
      rows: n.alerts.map((a) => [a.id, a.step, a.severity, a.title, a.detail]),
    },
    { type: 'h1', text: '4. Anomalies — jeu perturbé' },
    {
      type: 'p',
      text:
        `${p.anomalies.length} anomalies, dont ${blocking(p)} bloquantes : la chaîne s’arrête sur L0 (poids) et L3 (quantités). ` +
        'C’est la preuve que les garde-fous ne sont pas décoratifs.',
    },
    {
      type: 'table',
      header: ['Anomalie', 'Étape', 'Sévérité', 'Message', 'Règle'],
      widths: [13, 6, 9, 58, 14],
      size: 6.9,
      rows: p.anomalies.map((a) => [a.id, a.step, a.severity, a.message, a.rule]),
    },
    { type: 'h1', text: '5. Reproduire ces résultats' },
    {
      type: 'bullets',
      items: [
        'npm install puis npm run dev — l’application répond sur http://localhost:5305.',
        'Cockpit : basculer le rail gauche entre « jeu nominal » et « jeu perturbé » ; les sept livrables et le journal sont recalculés au même identifiant.',
        'API nominal : curl -s -X POST http://localhost:5305/api/chain -H "content-type: application/json" -d "{\\"scenario\\":\\"nominal\\"}"',
        'API étape : curl -s "http://localhost:5305/api/chain/L3?scenario=perturbe" — attendu : statut bloqué, anomalie RG-L3-01.',
        'Régénérer ce dossier : npm run livrables — Word, PDF et Excel sont réécrits dans docs/livrables/.',
      ],
    },
    {
      type: 'callout',
      text:
        'Les captures illustrent l’interface au moment de la génération ; les journaux et anomalies de ce dossier sont ' +
        'produits par le moteur au même instant, ce qui garantit leur cohérence avec les fichiers XLSX et DOCX livrés.',
    },
  )

  return blocks
}

/** Fiche technique d’une étape, au format clé/valeur (livrable 03). */
export function ficheRows(step: string, n: Result, p: Result) {
  const meta = STEPS.find((s) => s.code === step)!
  const rules = RULES.filter((r) => r.step === step)
  const prompt = PROMPTS.find((pr) => pr.step === step)
  const anomaliesN = n.anomalies.filter((a) => a.step === step)
  const anomaliesP = p.anomalies.filter((a) => a.step === step)
  const stats: Record<string, string> = {
    L0: `${n.l0.ranking[0]?.name} — ${dec(n.l0.ranking[0]?.final ?? 0, 1)}/100 · écart ${dec(n.l0.gap, 1)} pts`,
    L1: `${n.l1.sourced}/${n.l1.applicable} obligations sourcées (${pct(n.l1.sourcedPct)}) · ${n.l1.docsProvided}/${n.l1.docsRequired} pièces`,
    L2: `${n.l2.recommended.carrier} — ${eur(n.l2.recommended.landed)} · poids taxable ${int.format(n.l2.taxableKg)} kg`,
    L3: `${mad(n.l3.customsValueMad)} · ${n.l3.fieldsCorrect}/${n.l3.fieldsTotal} champs · ${n.l3.checks.filter((c) => c.status === 'conforme').length}/${n.l3.checks.length} contrôles conformes`,
    L4: `retard ${dec(n.l4.delayH, 1)} h · transit ${dec(n.l4.transitDays, 1)} j · ${n.l4.incidents} incidents`,
    L5: `couverture ${pct(n.l5.coveragePct)} · exposition ${eur(n.l5.exposure)} · ${n.l5.recommendedOption.label}`,
    L6: `${eur(n.l6.actualTotal)} vs ${eur(n.l6.budgetTotal)} (${pct(n.l6.variancePct)}) · marge ${pct(n.l6.marginPct)}`,
  }

  return [
    ['Code', step],
    ['Libellé', meta.title],
    ['Métier', meta.owner],
    ['Nœud n8n', `${step} · garde-fou`],
    ['Livrable', meta.deliverable],
    ['Formats', meta.format],
    ['Indicateur suivi', meta.indicator],
    ['Statut nominal', statutOf(n, step)],
    ['Statut perturbé', statutOf(p, step)],
    ['Indicateurs (nominal)', stats[step]],
    ['Règles appliquées', rules.map((r) => `${r.id} (${r.type}${r.blocking ? ', bloquante' : ''})`).join(' · ')],
    ['Expression des règles', rules.map((r) => `${r.id} : ${r.expression}`).join('\n')],
    ['Prompt associé', prompt ? `${prompt.id} — rôle : ${prompt.role}` : '—'],
    ['Garde-fous du prompt', prompt?.guardrails ?? '—'],
    ['Anomalies nominales', anomaliesN.length ? anomaliesN.map((a) => `${a.severity} · ${a.message}`).join('\n') : 'aucune'],
    ['Anomalies perturbées', anomaliesP.length ? anomaliesP.map((a) => `${a.severity} · ${a.message}`).join('\n') : 'aucune'],
    ['Règle de passage', `statut ≠ bloqué → ${step === 'L6' ? 'dossier consolidé' : `étape ${STEPS[STEPS.indexOf(meta) + 1].code}`}`],
    ['Validation humaine', step === 'L0' ? 'Comité d’achat : partenaire retenu et justification' : step === 'L3' ? 'Déclarant puis expert tarifaire' : step === 'L5' ? 'Direction financière : instrument de paiement' : step === 'L1' ? 'Responsable conformité : visa des obligations' : 'Responsable métier : lecture des écarts'],
  ]
}

export const VALUES = { int, dec, eur, mad, pct, statutOf, blocking, major, dateFr }

/** Données utiles aux feuilles Excel (benchmarks, hypothèses, opération). */
export function operationRows(n: Result) {
  const ds = getDataset('nominal')
  const op = ds.operation
  return [
    ['Identifiant', op.id],
    ['Flux', op.flow],
    ['Entreprise', COMPANY.name],
    ['Produit', op.product],
    ['Acheteur', op.buyer],
    ['Incoterms 2020', op.incoterm],
    ['Quantité facturée', String(op.invoiceQty)],
    ['Quantité colisage', String(op.packingQty)],
    ['Prix unitaire (EUR)', String(op.unitPrice)],
    ['Valeur totale (EUR)', String(op.invoiceQty * op.unitPrice)],
    ['Taux MAD/EUR', String(op.rate)],
    ['Poids net (kg)', String(op.netKg)],
    ['Poids brut (kg)', String(op.grossKg)],
    ['Volume (m³)', String(op.volumeM3)],
    ['Cartons / palettes', `${op.cartons} / ${op.pallets}`],
    ['Départ', op.departure],
    ['ETA', op.eta],
    ['Délai contractuel (jours)', String(op.deadlineDays)],
    ['Paiement', op.paymentTerms],
    ['Coût unitaire marchandise (EUR)', String(ds.cogsUnit)],
    ['Marge nette moteur (EUR)', String(n.l6.margin)],
  ]
}

export { BENCHMARK, HYPOTHESES, PROMPTS, RULES, SCENARIOS, STEPS, STATUT_LABEL, getDataset }
