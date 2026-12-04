/**
 * Jeu de données transactionnel unique du cas fil rouge.
 * Entreprise marocaine, une seule opération d'exportation, données estimatives.
 * Tout est fictif et pédagogique : aucun système officiel n'est connecté.
 */

export type Scenario = 'nominal' | 'perturbe'

export type Criterion = {
  id: string
  label: string
  weight: number
  kind: 'lower' | 'higher' | 'scale'
  scale: string
}

export type Partner = {
  id: string
  name: string
  city: string
  country: string
  price: number
  volume: number
  ratings: { solidite: number; conformite: number; logistique: number; notoriete: number }
  note: string
}

export type QuoteLine = { label: string; amount: number; note?: string }

export type Quote = {
  id: string
  carrier: string
  mode: string
  routing: string
  transitDays: number
  validityDays: number
  lines: QuoteLine[]
  surchargeLabel: string
  surchargeRate: number
  insuranceRate: number
  scope: string
  payment: string
}

export type Piece = { id: string; label: string; required: boolean; provided: boolean; owner: string; note?: string }

export type ComplianceItem = {
  id: string
  obligation: string
  authority: string
  document: string
  source: string
  sourceDate: string
  version: string
  status: 'confirmé' | 'à vérifier' | 'non applicable'
  action: string
}

export type CustomsField = {
  key: string
  label: string
  value: string
  origin: string
  status: 'confirmé' | 'dérivé' | 'à valider' | 'manquant'
}

export type EventRow = {
  id: string
  at: string
  place: string
  status: string
  source: string
  kind: 'pickup' | 'transit' | 'customs' | 'delivery' | 'incident'
  note?: string
}

export type Risk = {
  id: string
  label: string
  family: string
  probability: number
  gravity: number
  measure: string
  coverage: 'couvert' | 'partiel' | 'non couvert'
  owner: string
}

export type PaymentOption = {
  id: string
  label: string
  costRate: number
  security: 'faible' | 'moyen' | 'élevé'
  delay: string
  note: string
}

export type BudgetLine = {
  id: string
  label: string
  budget: number
  actual: number | 'fromQuotes'
  note: string
}

export type ActionLine = { id: string; lever: string; action: string; gain: string; owner: string; due: string }

export type Rule = { id: string; step: string; type: 'calcul' | 'contrôle' | 'validation' | 'garde-fou'; expression: string; blocking: boolean }

export type FieldSpec = { field: string; type: string; unit: string; source: string; step: string; rule: string }

export type PromptSpec = { id: string; step: string; role: string; prompt: string; guardrails: string }

export type BenchmarkRow = { id: string; label: string; manual: string; automated: string; note: string }

export type Operation = {
  id: string
  flow: string
  product: string
  buyer: string
  incoterm: string
  qty: number
  invoiceQty: number
  packingQty: number
  unitPrice: number
  currency: 'EUR'
  rate: number
  netKg: number
  grossKg: number
  volumeM3: number
  cartons: number
  pallets: number
  eta: string
  departure: string
  paymentTerms: string
  deadlineDays: number
}

export type Dataset = {
  scenario: Scenario
  operation: Operation
  criteria: Criterion[]
  partners: Partner[]
  quotes: Quote[]
  logisticsDocs: Piece[]
  compliance: ComplianceItem[]
  complianceDocs: Piece[]
  customs: CustomsField[]
  events: EventRow[]
  risks: Risk[]
  paymentDocs: Piece[]
  paymentOptions: PaymentOption[]
  budget: BudgetLine[]
  cogsUnit: number
  improvement: ActionLine[]
  humanDecision: { choice: string; justification: string; by: string; at: string }
  reception: { proof: string; reserves: string }
}

export const SCENARIOS: { id: Scenario; label: string; note: string }[] = [
  {
    id: 'nominal',
    label: 'Jeu nominal',
    note: 'Données cohérentes : la chaîne produit les sept livrables sans blocage, avec trois alertes de suivi.',
  },
  {
    id: 'perturbe',
    label: 'Jeu perturbé',
    note: 'Poids de critères à 110, BAF à 9 %, écart facture/colisage, EUR.1 manquant, doublon d’événement, paiement non sécurisé.',
  },
]

export const COMPANY = {
  name: 'Argania Cosmétique SARL',
  short: 'Argania',
  city: 'Casablanca — Aïn Sebaâ, Maroc',
  activity: 'Huile d’argan cosmétique bio — coopérative partenaire d’Essaouira',
  team: '34 personnes — direction export, achats, qualité, logistique',
  legal: 'SARL au capital de 1 200 000 MAD — identifiants et données fictifs (démonstration pédagogique)',
  contact: 'Nadia El Amrani — responsable export',
}

const OPERATION: Operation = {
  id: 'EXP-2026-014',
  flow: 'Exportation',
  product: 'Huile d’argan cosmétique bio — flacon verre ambré 100 ml',
  buyer: 'Botanique & Co — Lyon, France',
  incoterm: 'FCA Casablanca (Aïn Sebaâ) — Incoterms® 2020',
  qty: 1200,
  invoiceQty: 1200,
  packingQty: 1200,
  unitPrice: 24,
  currency: 'EUR',
  rate: 10.85,
  netKg: 360,
  grossKg: 500,
  volumeM3: 7,
  cartons: 100,
  pallets: 5,
  eta: '2026-11-09T18:00:00Z',
  departure: '2026-11-02T09:15:00Z',
  paymentTerms: '30 % à la commande — 70 % crédit documentaire irrévocable confirmé à vue',
  deadlineDays: 8,
}

const CRITERIA: Criterion[] = [
  { id: 'prix', label: 'Prix d’achat offert', weight: 25, kind: 'lower', scale: 'EUR / flacon — normalisé sur le meilleur prix' },
  { id: 'volume', label: 'Volume annuel garanti', weight: 20, kind: 'higher', scale: 'unités / an — normalisé sur le meilleur volume' },
  { id: 'solidite', label: 'Solidité financière', weight: 20, kind: 'scale', scale: 'note 0–5 (analyse interne, estimative)' },
  { id: 'conformite', label: 'Conformité bio & étiquetage UE', weight: 15, kind: 'scale', scale: 'note 0–5 (revue documentaire)' },
  { id: 'logistique', label: 'Capacité logistique France', weight: 10, kind: 'scale', scale: 'note 0–5 (entrepôt, couverture)' },
  { id: 'notoriete', label: 'Référence marché', weight: 10, kind: 'scale', scale: 'note 0–5 (portefeuille, notoriété)' },
]

const PARTNERS: Partner[] = [
  {
    id: 'P1',
    name: 'Botanique & Co',
    city: 'Lyon',
    country: 'France',
    price: 24,
    volume: 14400,
    ratings: { solidite: 4, conformite: 5, logistique: 4, notoriete: 4 },
    note: 'Acheteur actuel (commande pilote), réseau de boutiques spécialisées, exigence documentaire élevée.',
  },
  {
    id: 'P2',
    name: 'Naturelle Distribution',
    city: 'Paris',
    country: 'France',
    price: 26.5,
    volume: 21600,
    ratings: { solidite: 5, conformite: 4, logistique: 5, notoriete: 5 },
    note: 'Grossiste national, volumes les plus élevés, prix d’achat moins favorable, entrée en référencement 6 mois.',
  },
  {
    id: 'P3',
    name: 'Maison du Levant',
    city: 'Marseille',
    country: 'France',
    price: 22.8,
    volume: 7200,
    ratings: { solidite: 3, conformite: 3, logistique: 3, notoriete: 2 },
    note: 'Meilleur prix mais volumes et garanties les plus faibles, conformité bio à consolider.',
  },
]

const QUOTES: Quote[] = [
  {
    id: 'QA',
    carrier: 'Maghreb Logistique',
    mode: 'Groupage routier — Tanger Med / Algeciras',
    routing: 'Casablanca → Tanger Med → Algeciras → Lyon',
    transitDays: 6,
    validityDays: 15,
    surchargeLabel: 'Surcharge carburant incluse',
    surchargeRate: 0,
    insuranceRate: 0.0035,
    scope: 'Enlèvement FCA, dédouanement export, traversée, livraison Lyon entrepôt, BAF inclus, assurance en option.',
    payment: '30 jours fin de mois',
    lines: [
      { label: 'Fret groupage routier', amount: 1850, note: '2 331 kg taxables — 7,0 m³' },
      { label: 'Manutention terminal (THC)', amount: 240 },
      { label: 'Frais documentaires', amount: 90 },
      { label: 'Livraison Lyon', amount: 300 },
    ],
  },
  {
    id: 'QB',
    carrier: 'Atlas Freight',
    mode: 'Groupage routier — Tanger Med / Algeciras',
    routing: 'Casablanca → Tanger Med → Algeciras → Lyon',
    transitDays: 8,
    validityDays: 10,
    surchargeLabel: 'Surcharge carburant (BAF) non incluse',
    surchargeRate: 0.04,
    insuranceRate: 0.0035,
    scope: 'Enlèvement FCA, dédouanement export, traversée, livraison Lyon, BAF en sus, assurance en option.',
    payment: 'Comptant à l’enlèvement',
    lines: [
      { label: 'Fret groupage routier', amount: 1700, note: '2 331 kg taxables — 7,0 m³' },
      { label: 'Manutention terminal (THC)', amount: 210 },
      { label: 'Frais documentaires', amount: 80 },
      { label: 'Livraison Lyon', amount: 270 },
    ],
  },
]

const LOGISTICS_DOCS: Piece[] = [
  { id: 'D1', label: 'Facture commerciale', required: true, provided: true, owner: 'Export' },
  { id: 'D2', label: 'Liste de colisage', required: true, provided: true, owner: 'Logistique' },
  { id: 'D3', label: 'Certificat d’origine EUR.1', required: true, provided: false, owner: 'Transitaire', note: 'À obtenir avant enlèvement' },
  { id: 'D4', label: 'Attestation ONSSA export cosmétiques', required: true, provided: false, owner: 'Qualité', note: 'Demande déposée, accusé non reçu' },
  { id: 'D5', label: 'Certificat bio (Ecocert)', required: true, provided: true, owner: 'Qualité' },
  { id: 'D6', label: 'Lettre de voiture CMR', required: true, provided: true, owner: 'Transitaire' },
  { id: 'D7', label: 'Attestation d’assurance ad valorem', required: true, provided: true, owner: 'Finance' },
  { id: 'D8', label: 'Fiche de données de sécurité (FSDS)', required: false, provided: true, owner: 'Qualité' },
]

const COMPLIANCE: ComplianceItem[] = [
  {
    id: 'R1',
    obligation: 'Désignation d’un responsable de la mise sur le marché UE (personne établie dans l’Union)',
    authority: 'Commission européenne',
    document: 'Mandat écrit du responsable UE + coordonnées sur l’étiquette',
    source: 'Règlement (CE) n° 1223/2009, art. 4 et 5',
    sourceDate: '2026-01-15',
    version: 'Version consolidée 01/2026',
    status: 'confirmé',
    action: 'Mandat signé avec le distributeur français — copie au dossier',
  },
  {
    id: 'R2',
    obligation: 'Notification du produit au portail CPNP avant mise sur le marché',
    authority: 'CPNP — Commission européenne',
    document: 'Accusé de notification CPNP + numéro de notification',
    source: 'Règlement (CE) n° 1223/2009, art. 13',
    sourceDate: '2026-01-15',
    version: 'Version consolidée 01/2026',
    status: 'à vérifier',
    action: 'Compte CPNP du responsable UE à confirmer ; capture de notification à joindre',
  },
  {
    id: 'R3',
    obligation: 'Dossier d’information produit (DIP) et rapport de sécurité disponibles 10 ans',
    authority: 'Autorités de surveillance nationales',
    document: 'DIP + évaluation de sécurité par un expert qualifié',
    source: 'Règlement (CE) n° 1223/2009, art. 10 et 11, annexe I',
    sourceDate: '2026-01-15',
    version: 'Version consolidée 01/2026',
    status: 'à vérifier',
    action: 'Évaluation de sécurité à faire viser pour le format 100 ml export',
  },
  {
    id: 'R4',
    obligation: 'Étiquetage : liste INCI, contenance, lot, PAO, précautions, nom et adresse du responsable',
    authority: 'DGCCRF (contrôle France)',
    document: 'Maquette d’étiquette validée en français',
    source: 'Règlement (CE) n° 1223/2009, art. 19',
    sourceDate: '2026-01-15',
    version: 'Version consolidée 01/2026',
    status: 'confirmé',
    action: 'Maquette validée le 2026-10-08 — mention « bio » limitée au label privé',
  },
  {
    id: 'R5',
    obligation: 'Usage du terme « bio » : le règlement bio UE ne couvre pas les cosmétiques',
    authority: 'Commission européenne / organismes certificateurs privés',
    document: 'Certificat Cosmos Organic + règles d’usage du label',
    source: 'Règlement (UE) 2018/848 (champ d’application) + référentiel Cosmos',
    sourceDate: '2026-03-01',
    version: 'Référentiel Cosmos V4',
    status: 'à vérifier',
    action: 'Vérifier que la mention « bio » de l’étiquette renvoie au label privé, pas au règlement UE',
  },
  {
    id: 'R6',
    obligation: 'Contrôle sanitaire à l’export des produits cosmétiques marocains',
    authority: 'ONSSA — Maroc',
    document: 'Attestation / certificat sanitaire export',
    source: 'Procédure ONSSA export produits cosmétiques (portail ONSSA)',
    sourceDate: '',
    version: 'Procédure non datée au dossier',
    status: 'à vérifier',
    action: 'Source officielle à re-télécharger et dater avant dépôt du dossier',
  },
  {
    id: 'R7',
    obligation: 'Preuve d’origine préférentielle pour l’exonération de droits à l’import UE',
    authority: 'Douane marocaine (ADII) / douane française',
    document: 'Certificat d’origine EUR.1 visé',
    source: 'Accord d’association Maroc–UE (protocole d’origine)',
    sourceDate: '2026-02-10',
    version: 'Protocole d’origine applicable 2026',
    status: 'à vérifier',
    action: 'Règles d’origine à confirmer avec le transitaire avant visa',
  },
  {
    id: 'R8',
    obligation: 'Emballages : exigences essentielles et information de tri',
    authority: 'Ministère de la Transition écologique (FR) / Citeo',
    document: 'Attestation de contribution emballages + logo Info-tri',
    source: 'Directive 94/62/CE modifiée — transposition française (loi AGEC)',
    sourceDate: '2026-04-01',
    version: 'Texte consolidé 2026',
    status: 'à vérifier',
    action: 'Vérifier qui, du producteur marocain ou de l’importateur, porte la contribution',
  },
]

const COMPLIANCE_DOCS: Piece[] = [
  { id: 'C1', label: 'Fiche technique produit + composition INCI', required: true, provided: true, owner: 'Qualité' },
  { id: 'C2', label: 'Rapport de sécurité (DIP)', required: true, provided: false, owner: 'Qualité', note: 'À faire viser' },
  { id: 'C3', label: 'Preuve de notification CPNP', required: true, provided: false, owner: 'Distributeur FR', note: 'En attente du responsable UE' },
  { id: 'C4', label: 'Certificat bio Cosmos', required: true, provided: true, owner: 'Qualité' },
  { id: 'C5', label: 'Attestation ONSSA export', required: true, provided: false, owner: 'Qualité', note: 'Demande en cours' },
  { id: 'C6', label: 'Maquette d’étiquette FR validée', required: true, provided: true, owner: 'Marketing' },
]

const CUSTOMS: CustomsField[] = [
  { key: 'operation', label: 'Identifiant d’opération', value: 'EXP-2026-014', origin: 'Référentiel interne', status: 'confirmé' },
  { key: 'regime', label: 'Régime douanier', value: 'Exportation définitive', origin: 'Choix métier', status: 'confirmé' },
  { key: 'office', label: 'Bureau de douane', value: 'Casablanca — Aïn Sebaâ', origin: 'Lieu d’enlèvement FCA', status: 'confirmé' },
  { key: 'incoterm', label: 'Incoterm® 2020', value: 'FCA Casablanca (Aïn Sebaâ)', origin: 'Contrat de vente', status: 'confirmé' },
  { key: 'hs', label: 'Espèce tarifaire proposée', value: '1515 90 90 — autres huiles végétales', origin: 'Suggestion assistée, à revoir', status: 'à valider' },
  { key: 'hsAlt', label: 'Position alternative examinée', value: '3304 99 00 — préparations de beauté', origin: 'Suggestion assistée', status: 'à valider' },
  { key: 'origin', label: 'Origine déclarée', value: 'Maroc (MA)', origin: 'Fiche produit / coopérative', status: 'confirmé' },
  { key: 'preference', label: 'Preuve d’origine préférentielle', value: 'EUR.1 — à obtenir', origin: 'Transitaire', status: 'manquant' },
  { key: 'invoiceValue', label: 'Valeur facture (FCA)', value: '28 800,00 EUR', origin: 'Facture commerciale', status: 'dérivé' },
  { key: 'rate', label: 'Taux de conversion retenu', value: '10,85 MAD / EUR (estimatif)', origin: 'Hypothèse de travail', status: 'à valider' },
  { key: 'customsValue', label: 'Valeur en douane', value: '312 480 MAD', origin: 'Calcul : valeur FCA × taux', status: 'dérivé' },
  { key: 'qty', label: 'Quantité déclarée', value: '1 200 flacons', origin: 'Facture + liste de colisage', status: 'dérivé' },
  { key: 'netWeight', label: 'Poids net', value: '360 kg', origin: 'Calcul : quantité × poids unitaire', status: 'dérivé' },
  { key: 'grossWeight', label: 'Poids brut', value: '500 kg', origin: 'Liste de colisage', status: 'dérivé' },
  { key: 'packages', label: 'Colis', value: '100 cartons sur 5 palettes', origin: 'Liste de colisage', status: 'dérivé' },
  { key: 'destination', label: 'Pays de destination', value: 'France (FR)', origin: 'Commande', status: 'confirmé' },
]

const EVENTS: EventRow[] = [
  { id: 'EVT-001', at: '2026-11-02T09:15:00Z', place: 'Casablanca — Aïn Sebaâ', status: 'Enlèvement effectué, scellés posés', source: 'Transitaire', kind: 'pickup' },
  { id: 'EVT-002', at: '2026-11-02T14:40:00Z', place: 'Casablanca — Port Tanger Med', status: 'Arrivée terminal, mise à quai', source: 'Transitaire', kind: 'transit' },
  { id: 'EVT-003', at: '2026-11-03T08:05:00Z', place: 'Tanger Med', status: 'Départ ferry, embarquement confirmé', source: 'Armateur', kind: 'transit' },
  { id: 'EVT-004', at: '2026-11-03T21:30:00Z', place: 'Algeciras', status: 'Arrivée port, débarquement', source: 'Armateur', kind: 'transit' },
  { id: 'EVT-005', at: '2026-11-04T11:20:00Z', place: 'Algeciras', status: 'Attente de départ camion', source: 'Transitaire', kind: 'transit', note: 'Attente de 4 h 20 au terminal' },
  { id: 'EVT-006', at: '2026-11-05T06:50:00Z', place: 'Algeciras', status: 'Chargement camion, départ vers Lyon', source: 'Transporteur', kind: 'transit' },
  { id: 'EVT-007', at: '2026-11-06T19:10:00Z', place: 'Burgos (Espagne)', status: 'Passage relais chauffeur', source: 'Transporteur', kind: 'transit' },
  { id: 'EVT-008', at: '2026-11-08T08:30:00Z', place: 'Lyon — entrepôt transporteur', status: 'Arrivée entrepôt, déchargement', source: 'Transporteur', kind: 'transit' },
  { id: 'EVT-009', at: '2026-11-09T10:00:00Z', place: 'Lyon — Botanique & Co', status: 'Livraison tentée, réceptionnaire absent', source: 'Transporteur', kind: 'incident' },
  { id: 'EVT-010', at: '2026-11-10T11:45:00Z', place: 'Lyon — Botanique & Co', status: 'Livraison effective, réserves mineures', source: 'Acheteur', kind: 'delivery', note: '2 cartons écrasés — réserves consignées sur le CMR' },
]

const RISKS: Risk[] = [
  { id: 'RK1', label: 'Impayé du solde (70 %)', family: 'Commercial', probability: 2, gravity: 5, measure: 'Crédit documentaire irrévocable confirmé à vue', coverage: 'partiel', owner: 'Finance' },
  { id: 'RK2', label: 'Retard de règlement (45 jours)', family: 'Trésorerie', probability: 3, gravity: 3, measure: 'Clause de pénalité + relance J+15', coverage: 'couvert', owner: 'Finance' },
  { id: 'RK3', label: 'Variation EUR/MAD', family: 'Change', probability: 3, gravity: 3, measure: 'Couverture à terme à mettre en place', coverage: 'non couvert', owner: 'Finance' },
  { id: 'RK4', label: 'Avarie / casse en transport', family: 'Logistique', probability: 2, gravity: 3, measure: 'Assurance ad valorem 0,35 % + calage renforcé', coverage: 'couvert', owner: 'Logistique' },
  { id: 'RK5', label: 'Non-conformité étiquetage / CPNP', family: 'Réglementaire', probability: 2, gravity: 5, measure: 'Revue conformité L1 + visa du responsable UE', coverage: 'couvert', owner: 'Qualité' },
  { id: 'RK6', label: 'Document d’origine absent au départ', family: 'Documentaire', probability: 2, gravity: 4, measure: 'Contrôle documentaire bloquant avant enlèvement', coverage: 'couvert', owner: 'Export' },
  { id: 'RK7', label: 'Retard transitaire > 8 jours', family: 'Logistique', probability: 3, gravity: 3, measure: 'Pénalité contractuelle + suivi L4', coverage: 'couvert', owner: 'Logistique' },
  { id: 'RK8', label: 'Litige sur réserves de réception', family: 'Commercial', probability: 3, gravity: 2, measure: 'PV de réception contradictoire + photos', coverage: 'couvert', owner: 'Export' },
]

const PAYMENT_DOCS: Piece[] = [
  { id: 'F1', label: 'Facture commerciale signée', required: true, provided: true, owner: 'Export' },
  { id: 'F2', label: 'Liste de colisage', required: true, provided: true, owner: 'Logistique' },
  { id: 'F3', label: 'Certificat d’origine EUR.1', required: true, provided: false, owner: 'Transitaire', note: 'Pièce exigée par la banque' },
  { id: 'F4', label: 'Certificat bio Cosmos', required: true, provided: true, owner: 'Qualité' },
  { id: 'F5', label: 'Attestation ONSSA', required: true, provided: false, owner: 'Qualité', note: 'Sans elle, la banque refuse la levée' },
  { id: 'F6', label: 'CMR signé', required: true, provided: true, owner: 'Transitaire' },
  { id: 'F7', label: 'Certificat d’assurance', required: true, provided: true, owner: 'Finance' },
]

const PAYMENT_OPTIONS: PaymentOption[] = [
  { id: 'PA', label: 'Virement à 30 jours', costRate: 0, security: 'faible', delay: 'J+30 après expédition', note: 'Aucun frais mais aucun engagement de la banque de l’acheteur.' },
  { id: 'PB', label: 'Remise documentaire', costRate: 0.0015, security: 'moyen', delay: 'À vue, après remise des documents', note: 'Coût faible, risque conservé en cas de refus de paiement.' },
  { id: 'PC', label: 'Crédit documentaire irrévocable confirmé', costRate: 0.0025, security: 'élevé', delay: 'À vue, contre documents conformes', note: 'Coût 0,25 % estimé, exige un dossier documentaire strictement conforme.' },
]

const BUDGET: BudgetLine[] = [
  { id: 'B1', label: 'Fret et frais logistiques', budget: 2400, actual: 'fromQuotes', note: 'Offre retenue au L2, surcharges incluses' },
  { id: 'B2', label: 'Assurance ad valorem', budget: 100, actual: 100.8, note: '0,35 % de la valeur marchandise' },
  { id: 'B3', label: 'Emballage et palettisation', budget: 180, actual: 196, note: 'Cartons double cannelure, 5 palettes traitées' },
  { id: 'B4', label: 'Transport local Casablanca', budget: 120, actual: 145, note: 'Attente au terminal facturée' },
  { id: 'B5', label: 'Formalités douane et transitaire', budget: 90, actual: 110, note: 'Frais documentaires supplémentaires' },
  { id: 'B6', label: 'Certification bio et ONSSA', budget: 300, actual: 320, note: 'Renouvellement de certificat' },
  { id: 'B7', label: 'Frais bancaires (LC)', budget: 72, actual: 78, note: '0,25 % + commissions fixes' },
]

const IMPROVEMENT: ActionLine[] = [
  { id: 'A1', lever: 'Surcharge carburant', action: 'Négocier un BAF plafonné à 3 % dans le contrat cadre transitaire', gain: '≈ 45 EUR / expédition', owner: 'Logistique', due: '2027-01-31' },
  { id: 'A2', lever: 'Délai Algeciras', action: 'Réserver un départ camion ferme sous 6 h après débarquement', gain: '1 à 2 jours de transit', owner: 'Transitaire', due: '2026-12-15' },
  { id: 'A3', lever: 'Conformité documentaire', action: 'Obtenir l’attestation ONSSA et le visa CPNP avant la production des étiquettes', gain: 'Suppression du risque de blocage', owner: 'Qualité', due: '2027-02-28' },
]

const HUMAN_DECISION = {
  choice: 'P1 — Botanique & Co pour la commande pilote',
  justification:
    'Le score multicritère place P2 en tête sur le potentiel annuel, mais le comité retient P1 pour la commande pilote de 1 200 flacons : conformité 5/5, délai de mise en marché le plus court et relation commerciale existante. P2 reste le candidat prioritaire du contrat annuel 2027, sous réserve d’un référencement confirmé par écrit.',
  by: 'Comité export — N. El Amrani, K. Bennis, S. Idrissi',
  at: '2026-10-06',
}

const RECEPTION = { proof: 'PV de réception signé + photos', reserves: '2 cartons écrasés sur 100 (2 % des colis), produit intact' }

export const FIELDS: FieldSpec[] = [
  { field: 'id_operation', type: 'texte', unit: '—', source: 'Référentiel interne', step: 'L0 → L6', rule: 'Clé unique de bout en bout (exigence du guide)' },
  { field: 'partenaire_prix', type: 'décimal', unit: 'EUR / flacon', source: 'Offre partenaire', step: 'L0', rule: 'Score prix = 5 × prix min / prix' },
  { field: 'partenaire_volume', type: 'entier', unit: 'unités / an', source: 'Offre partenaire', step: 'L0', rule: 'Score volume = 5 × volume / volume max' },
  { field: 'critere_poids', type: 'entier', unit: '%', source: 'Comité achats', step: 'L0', rule: 'Somme = 100, sinon calcul bloqué' },
  { field: 'obligation_statut', type: 'liste', unit: '—', source: 'Workflow conformité', step: 'L1', rule: 'Sans source datée : statut « non sourcé »' },
  { field: 'offre_lignes', type: 'décimal', unit: 'EUR', source: 'Cotation transitaire', step: 'L2', rule: 'Sous-total = somme des lignes' },
  { field: 'baf_taux', type: 'pourcentage', unit: '%', source: 'Cotation transitaire', step: 'L2', rule: 'Fret total = sous-total × (1 + BAF)' },
  { field: 'poids_taxable', type: 'décimal', unit: 'kg', source: 'Calcul', step: 'L2 / L3', rule: 'max(poids brut ; volume × 333)' },
  { field: 'assurance_taux', type: 'pourcentage', unit: '%', source: 'Hypothèse', step: 'L2 / L5', rule: '0,35 % de la valeur marchandise' },
  { field: 'delai_transit', type: 'entier', unit: 'jours', source: 'Cotation', step: 'L2 / L4', rule: 'Retard = date réelle − ETA' },
  { field: 'valeur_facture', type: 'décimal', unit: 'EUR', source: 'Facture', step: 'L3', rule: 'Quantité × prix unitaire' },
  { field: 'taux_change', type: 'décimal', unit: 'MAD / EUR', source: 'Hypothèse', step: 'L3', rule: 'Valeur douane = valeur FCA × taux' },
  { field: 'espece_tarifaire', type: 'texte', unit: 'code SH', source: 'Suggestion IA + expert', step: 'L3', rule: 'Statut « à valider » tant que non visé' },
  { field: 'evenement_horodatage', type: 'date-heure', unit: 'ISO 8601', source: 'Transitaire / armateur', step: 'L4', rule: 'Doublon si identifiant déjà ingéré' },
  { field: 'risque_proba', type: 'entier', unit: '1–5', source: 'Atelier risques', step: 'L5', rule: 'Criticité = probabilité × gravité' },
  { field: 'budget_vs_reel', type: 'décimal', unit: 'EUR', source: 'Comptabilité analytique', step: 'L6', rule: 'Écart % = (réel − budget) / budget' },
]

export const RULES: Rule[] = [
  { id: 'RG-L0-01', step: 'L0', type: 'garde-fou', expression: 'Σ poids critères = 100 ; sinon scores non calculés et statut « bloqué »', blocking: true },
  { id: 'RG-L0-02', step: 'L0', type: 'calcul', expression: 'score_prix = 5 × min(prix) / prix ; score_volume = 5 × volume / max(volume)', blocking: false },
  { id: 'RG-L0-03', step: 'L0', type: 'calcul', expression: 'score_final = Σ(poids × note) / (Σ poids × 5) × 100', blocking: false },
  { id: 'RG-L1-01', step: 'L1', type: 'contrôle', expression: 'obligation sans source ou sans date → statut « non sourcé » + anomalie majeure', blocking: false },
  { id: 'RG-L1-02', step: 'L1', type: 'calcul', expression: 'part sourcée = obligations sourcées / obligations applicables', blocking: false },
  { id: 'RG-L2-01', step: 'L2', type: 'calcul', expression: 'poids taxable = max(poids brut ; volume × 333 kg/m³)', blocking: false },
  { id: 'RG-L2-02', step: 'L2', type: 'calcul', expression: 'coût complet = fret × (1 + BAF) + assurance + (valeur × 8 % / 365 × jours)', blocking: false },
  { id: 'RG-L2-03', step: 'L2', type: 'validation', expression: 'offre éligible si délai ≤ 8 jours ; écart < 2 % → retenir la plus rapide', blocking: false },
  { id: 'RG-L3-01', step: 'L3', type: 'contrôle', expression: 'quantité facture ≠ quantité colisage → contrôle bloquant, dossier non validé', blocking: true },
  { id: 'RG-L3-02', step: 'L3', type: 'contrôle', expression: 'poids brut ≤ poids net → incohérence bloquante', blocking: true },
  { id: 'RG-L3-03', step: 'L3', type: 'garde-fou', expression: 'aucune DUM déposée : sortie « dossier préparatoire, non officiel »', blocking: true },
  { id: 'RG-L4-01', step: 'L4', type: 'contrôle', expression: 'identifiant d’événement déjà ingéré → doublon ignoré + anomalie', blocking: false },
  { id: 'RG-L4-02', step: 'L4', type: 'contrôle', expression: 'livraison horodatée avant l’arrivée → incohérence de séquence (majeure)', blocking: false },
  { id: 'RG-L4-03', step: 'L4', type: 'calcul', expression: 'retard = horodatage − ETA ; alerte si > 0', blocking: false },
  { id: 'RG-L5-01', step: 'L5', type: 'calcul', expression: 'criticité = probabilité × gravité ; niveau : ≤4 faible, 5–9 moyen, 10–16 élevé, ≥17 critique', blocking: false },
  { id: 'RG-L5-02', step: 'L5', type: 'validation', expression: 'montant ≥ 25 000 EUR et risque d’impayé ≥ 10 → crédit documentaire recommandé', blocking: false },
  { id: 'RG-L6-01', step: 'L6', type: 'contrôle', expression: 'Σ lignes de coût = total ; sinon réconciliation refusée', blocking: true },
  { id: 'RG-L6-02', step: 'L6', type: 'calcul', expression: 'écart % > 10 % → ligne signalée au plan d’amélioration', blocking: false },
]

export const PROMPTS: PromptSpec[] = [
  {
    id: 'PR-L0',
    step: 'L0',
    role: 'Analyste sourcing',
    prompt:
      'Rôle : analyste achats export. Contexte : [fiche entreprise], [3 profils partenaires], [critères et poids validés]. Tâche : rédige 120 mots de synthèse comparant les partenaires. Contraintes : ne recalcule aucun score, ne cite que les scores fournis, distingue explicitement les données estimées, termine par une recommandation conditionnelle. Sortie : paragraphe + 3 puces de vigilance. Si une donnée manque, écris « à confirmer » au lieu d’inventer.',
    guardrails: 'Scores et classement calculés hors LLM ; le modèle ne fait que commenter.',
  },
  {
    id: 'PR-L1',
    step: 'L1',
    role: 'Veille réglementaire',
    prompt:
      'Rôle : responsable conformité cosmétique. Contexte : produit « huile d’argan 100 ml », destination France, sources officielles fournies en contexte [extraits + URL + date]. Tâche : liste les obligations applicables sous forme de tableau (obligation, autorité, document, citation, version, statut). Règle : chaque ligne doit citer un extrait fourni ; si l’extrait ne couvre pas le point, statut = « à vérifier » et action de vérification. N’affirme jamais une conformité : tu prépares une check-list à valider.',
    guardrails: 'RAG fermé sur le corpus fourni, citations obligatoires, aucune conclusion de conformité.',
  },
  {
    id: 'PR-L2',
    step: 'L2',
    role: 'Responsable transport',
    prompt:
      'Rôle : responsable transport international. Contexte : deux cotations harmonisées [tableau], Incoterm FCA, poids taxable, délais. Tâche : explique en 100 mots l’écart de coût et de délai, et précise ce qui n’est pas comparable (périmètre, surcharges, validité). Contrainte : reprends les montants calculés, ne les modifie pas. Sortie : analyse + 3 points à faire confirmer par le transitaire.',
    guardrails: 'Calculs réalisés par le moteur de règles ; montants non recalculés par le modèle.',
  },
  {
    id: 'PR-L3',
    step: 'L3',
    role: 'Assistant déclarant',
    prompt:
      'Rôle : assistant de préparation douanière. Contexte : facture, liste de colisage, description produit, positions candidates [1515 90 90 / 3304 99 00]. Tâche : propose les champs de la fiche préparatoire et signale les incohérences. Interdictions : ne dépose aucune déclaration, ne confirme ni l’espèce tarifaire ni la base de taxation, ne calcule aucun droit. Chaque champ reçoit un statut (confirmé, dérivé, à valider, manquant) et sa source.',
    guardrails: 'Aucune DUM, espèce tarifaire et taxation soumises à revue experte.',
  },
  {
    id: 'PR-L4',
    step: 'L4',
    role: 'Exploitant logistique',
    prompt:
      'Rôle : exploitant suivi d’expédition. Contexte : journal d’événements horodatés [CSV], ETA contractuelle. Tâche : classe chaque incident (retard, douane, avarie, réception) et rédige le rapport d’écarts en 80 mots. Contrainte : n’invente aucun événement, reprends les horodatages, signale les doublons et les séquences incohérentes. Sortie : tableau d’alertes + synthèse destinée au client.',
    guardrails: 'Classification et détection de retard par règles ; le modèle rédige seulement.',
  },
  {
    id: 'PR-L5',
    step: 'L5',
    role: 'Risk manager',
    prompt:
      'Rôle : risk manager export. Contexte : montant, devise, conditions de paiement, matrice probabilité/gravité, pièces disponibles. Tâche : rédige la note de choix du paiement (150 mots) et propose deux mesures de réduction du risque. Contrainte : n’exécute aucun paiement, ne souscris aucune assurance, ne présente pas la LC comme acquise tant que la banque n’a pas confirmé.',
    guardrails: 'Aucune opération bancaire ou d’assurance réelle ; criticité calculée par barème.',
  },
  {
    id: 'PR-L6',
    step: 'L6',
    role: 'Contrôleur de gestion',
    prompt:
      'Rôle : contrôleur de gestion logistique. Contexte : budgets, coûts réalisés, délais, incidents, KPI calculés. Tâche : rédige la synthèse de performance (150 mots) avec trois actions d’amélioration chiffrées. Contrainte : ne recalcule pas les KPI, cite les montants fournis, distingue gains estimés et gains mesurés.',
    guardrails: 'KPI calculés par règles ; synthèse et priorisation proposées à la direction.',
  },
]

export const BENCHMARK: BenchmarkRow[] = [
  { id: 'BM1', label: 'Temps de production des 7 livrables', manual: '16 h', automated: '2,1 h', note: 'Estimation : rédaction, tableurs, contrôles, exports' },
  { id: 'BM2', label: 'Délai de régénération après changement d’entrée', manual: '2 à 4 h', automated: '< 1 s', note: 'Mesuré au clic sur le scénario perturbé' },
  { id: 'BM3', label: 'Taux d’erreur de calcul', manual: '≈ 6 %', automated: '0 %', note: 'Moteur déterministe + contrôles bloquants (hypothèse de départ)' },
  { id: 'BM4', label: 'Coût de production (250 MAD/h)', manual: '4 000 MAD', automated: '525 MAD', note: 'Hypothèse de coût horaire chargé' },
  { id: 'BM5', label: 'Traçabilité des règles', manual: 'Partielle (mémoire)', automated: '18 règles versionnées', note: 'Journal d’exécution + export JSON' },
  { id: 'BM6', label: 'Contrôles bloquants avant diffusion', manual: 'Aucun systématique', automated: '5 contrôles', note: 'Poids des critères, quantités, cohérence des poids, absence de DUM, réconciliation' },
]

export const HYPOTHESES: string[] = [
  'Toutes les valeurs sont estimatives et pédagogiques : prix, cotations, coûts, délais et notes de partenaires sont fictifs.',
  'Taux de change retenu : 1 EUR = 10,85 MAD (hypothèse de travail, non un cours officiel).',
  'Poids taxable routier : 1 m³ = 333 kg ; poids taxable = max(poids brut ; volume × 333).',
  'Assurance ad valorem : 0,35 % de la valeur marchandise ; coût de possession : 8 % par an de la valeur immobilisée.',
  'Frais bancaires du crédit documentaire : 0,25 % du montant, hors commissions fixes.',
  'Coût horaire chargé pour le comparatif manuel/automatisé : 250 MAD/h.',
  'Les sources réglementaires citées doivent être re-téléchargées et datées avant tout dépôt réel.',
  'Aucun système officiel (PortNet, ADII, CPNP, ONSSA) n’est connecté : les livrables sont préparatoires.',
  'Le classement tarifaire, la valeur en douane et la base de taxation restent soumis à revue d’un expert.',
  'L’IA intervient en rédaction, extraction et synthèse ; les calculs et contrôles sont déterministes.',
]

export function getDataset(scenario: Scenario): Dataset {
  if (scenario === 'nominal') {
    return {
      scenario,
      operation: OPERATION,
      criteria: CRITERIA,
      partners: PARTNERS,
      quotes: QUOTES,
      logisticsDocs: LOGISTICS_DOCS,
      compliance: COMPLIANCE,
      complianceDocs: COMPLIANCE_DOCS,
      customs: CUSTOMS,
      events: EVENTS,
      risks: RISKS,
      paymentDocs: PAYMENT_DOCS,
      paymentOptions: PAYMENT_OPTIONS,
      budget: BUDGET,
      cogsUnit: 9.2,
      improvement: IMPROVEMENT,
      humanDecision: HUMAN_DECISION,
      reception: RECEPTION,
    }
  }

  const customFields: CustomsField[] = CUSTOMS.map((f) => {
    if (f.key === 'qty') return { ...f, value: '1 140 flacons (colisage)', status: 'à valider' }
    if (f.key === 'invoiceValue') return { ...f, value: '28 800,00 EUR (1 200 × 24,00)', status: 'à valider' }
    if (f.key === 'preference') return { ...f, value: 'EUR.1 absent', status: 'manquant' }
    return f
  })

  return {
    scenario,
    operation: {
      ...OPERATION,
      packingQty: 1140,
      paymentTerms: 'Virement à 60 jours, sans crédit documentaire ni garantie',
    },
    criteria: CRITERIA.map((c) =>
      c.id === 'conformite' ? { ...c, weight: 20 } : c.id === 'logistique' ? { ...c, weight: 15 } : c,
    ),
    partners: PARTNERS.map((p) => (p.id === 'P1' ? { ...p, price: 26 } : p)),
    quotes: QUOTES.map((q) => (q.id === 'QB' ? { ...q, surchargeRate: 0.09 } : q)),
    logisticsDocs: LOGISTICS_DOCS.map((d) =>
      d.id === 'D4' ? { ...d, note: 'Accusé ONSSA non reçu — expédition non couverte' } : d,
    ),
    compliance: COMPLIANCE.map((c) => (c.id === 'R6' ? { ...c, sourceDate: '' } : c)),
    complianceDocs: COMPLIANCE_DOCS,
    customs: customFields,
    events: [
      ...EVENTS.slice(0, 5),
      { ...EVENTS[5], note: 'Événement transmis deux fois par le transporteur' },
      ...EVENTS.slice(4, 8),
      {
        id: 'EVT-011',
        at: '2026-11-08T07:30:00Z',
        place: 'Lyon — Botanique & Co',
        status: 'Réception signée sans réserve',
        source: 'Acheteur',
        kind: 'delivery',
      },
      ...EVENTS.slice(8),
    ],
    risks: RISKS.map((r) =>
      r.id === 'RK1'
        ? { ...r, probability: 4, measure: 'Aucune garantie bancaire — relance manuelle', coverage: 'non couvert' }
        : r,
    ),
    paymentDocs: PAYMENT_DOCS.map((d) => (d.id === 'F4' ? { ...d, provided: false, note: 'Certificat bio expiré' } : d)),
    paymentOptions: PAYMENT_OPTIONS,
    budget: BUDGET,
    cogsUnit: 9.2,
    improvement: IMPROVEMENT,
    humanDecision: HUMAN_DECISION,
    reception: { proof: '', reserves: 'Aucune réserve consignée au CMR' },
  }
}
