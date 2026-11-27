/**
 * ExportFlow AI — référentiels, dictionnaire de champs et jeux de données.
 * Aucune dépendance, aucun build : ces objets sont la source unique de l'interface.
 */

export const CURRENCIES = {
  EUR: { label: 'EUR — euro', rate: 1 },
  MAD: { label: 'MAD — dirham marocain', rate: 1 / 10.85 },
  USD: { label: 'USD — dollar américain', rate: 1 / 1.08 },
};

export const COUNTRIES = {
  France: {
    region: 'UE', port: 'Le Havre', duty: 6.5,
    distance: { maritime: 2600, routier: 2100, aerien: 1900, multimodal: 2400 },
  },
  Espagne: {
    region: 'UE', port: 'Algeciras / Barcelone', duty: 6.5,
    distance: { maritime: 1400, routier: 1250, aerien: 1100, multimodal: 1300 },
  },
  Allemagne: {
    region: 'UE', port: 'Hambourg', duty: 6.5,
    distance: { maritime: 3100, routier: 2800, aerien: 2300, multimodal: 2900 },
  },
  Italie: {
    region: 'UE', port: 'Gênes', duty: 6.5,
    distance: { maritime: 2200, routier: 2400, aerien: 2000, multimodal: 2200 },
  },
  'Sénégal': {
    region: 'Afrique', port: 'Dakar', duty: 12,
    distance: { maritime: 2900, routier: 3200, aerien: 2800, multimodal: 3000 },
  },
  "Côte d'Ivoire": {
    region: 'Afrique', port: 'Abidjan', duty: 12,
    distance: { maritime: 3900, routier: 4600, aerien: 4200, multimodal: 4100 },
  },
  'Émirats arabes unis': {
    region: 'Moyen-Orient', port: 'Jebel Ali', duty: 7,
    distance: { maritime: 6400, routier: 7200, aerien: 5900, multimodal: 6200 },
  },
  'États-Unis': {
    region: 'Amérique', port: 'New York', duty: 8,
    distance: { maritime: 6800, routier: 7000, aerien: 6200, multimodal: 6600 },
  },
  Canada: {
    region: 'Amérique', port: 'Montréal', duty: 8,
    distance: { maritime: 6200, routier: 6800, aerien: 6000, multimodal: 6400 },
  },
  Japon: {
    region: 'Asie', port: 'Yokohama', duty: 9,
    distance: { maritime: 11800, routier: 12000, aerien: 10600, multimodal: 11300 },
  },
  Chine: {
    region: 'Asie', port: 'Shanghai', duty: 9,
    distance: { maritime: 10500, routier: 10800, aerien: 9400, multimodal: 10100 },
  },
};

export const REGION_FACTOR = { UE: 1, Afrique: 0.92, 'Moyen-Orient': 1.15, 'Amérique': 1.45, 'Asie': 1.6 };

export const MODES = {
  maritime: 'Maritime (conteneur / groupage)',
  routier: 'Routier TIR / CMR',
  aerien: 'Aérien',
  multimodal: 'Multimodal (terre + mer)',
};

export const FAMILIES = {
  cosmetique: 'Cosmétique',
  agroalimentaire: 'Agroalimentaire',
  textile: 'Textile / artisanal',
  industriel: 'Industriel',
  perissable: 'Périssable',
  matiere: 'Matière réglementée',
};

export const RISK_LEVELS = { faible: 'Faible', modere: 'Modéré', eleve: 'Élevé' };
export const ORGANIZERS = { exportateur: 'Exportateur', acheteur: 'Acheteur', partage: 'Partagé / négociable' };
export const PAYMENTS = {
  LC: 'Crédit documentaire (L/C)',
  DP: 'Remise documentaire (D/P – D/A)',
  virement: 'Virement / paiement sécurisé',
};
export const PREFERENCES = {
  'Aucune': 'Aucune préférence invoquée',
  'UE-Maroc (EUR.1)': 'Accord UE – Maroc (EUR.1)',
  'ZLECAf': 'ZLECAf (certificat d’origine)',
  'Déclaration sur facture': 'Déclaration d’origine sur facture',
};

export const COST_LINES = [
  { id: 1, label: 'Pré-acheminement Maroc (usine → terminal)', short: 'Pré-acheminement' },
  { id: 2, label: 'Formalités export, DUM préparatoire & magasinage', short: 'Formalités export' },
  { id: 3, label: 'Terminal et mise à bord à l’origine', short: 'Terminal origine' },
  { id: 4, label: 'Fret international principal', short: 'Fret principal' },
  { id: 5, label: 'Assurance transport (110 % de la valeur)', short: 'Assurance' },
  { id: 6, label: 'Acheminement à destination', short: 'Acheminement' },
  { id: 7, label: 'Déchargement à destination', short: 'Déchargement' },
  { id: 8, label: 'Dédouanement à l’import', short: 'Dédouanement import' },
  { id: 9, label: 'Droits et taxes à l’import', short: 'Droits & taxes' },
];

export const INCOTERMS = [
  {
    code: 'EXW', name: 'Ex Works', group: 'E — départ', risk: 62, seaOnly: false,
    seller: [], transfer: 'À la mise à disposition dans l’usine du vendeur.',
    note: 'Contrôle logistique et documentaire faible pour l’exportateur ; chargement à la charge de l’acheteur.',
  },
  {
    code: 'FCA', name: 'Free Carrier', group: 'F — départ', risk: 34, seaOnly: false,
    seller: [1, 2], transfer: 'À la remise au transporteur désigné par l’acheteur.',
    note: 'Adapté au conteneur et au multimodal ; preuve de remise à conserver.',
  },
  {
    code: 'FAS', name: 'Free Alongside Ship', group: 'F — maritime', risk: 36, seaOnly: true,
    seller: [1, 2], transfer: 'Le long du navire au port de chargement.',
    note: 'Réservé au maritime conventionnel ; inadapté au conteneur et à l’aérien.',
  },
  {
    code: 'FOB', name: 'Free On Board', group: 'F — maritime', risk: 38, seaOnly: true,
    seller: [1, 2, 3], transfer: 'À la mise à bord au port de chargement.',
    note: 'Réservé au maritime ; écart de coût faible avec FCA mais risque de litige à la mise à bord.',
  },
  {
    code: 'CFR', name: 'Cost and Freight', group: 'C — maritime', risk: 40, seaOnly: true,
    seller: [1, 2, 3, 4], transfer: 'À la mise à bord ; le fret est payé jusqu’à destination.',
    note: 'Le vendeur paie le fret mais le risque transfère au départ.',
  },
  {
    code: 'CIF', name: 'Cost, Insurance and Freight', group: 'C — maritime', risk: 30, seaOnly: true,
    seller: [1, 2, 3, 4, 5], transfer: 'À la mise à bord ; fret et assurance payés par le vendeur.',
    note: 'Couverture ICC(C) minimale : vérifier l’adéquation avec la valeur et la nature du produit.',
  },
  {
    code: 'CPT', name: 'Carriage Paid To', group: 'C — tous modes', risk: 42, seaOnly: false,
    seller: [1, 2, 3, 4], transfer: 'À la remise au premier transporteur.',
    note: 'Alternative non maritime à CFR ; assurance à la charge de l’acheteur.',
  },
  {
    code: 'CIP', name: 'Carriage and Insurance Paid To', group: 'C — tous modes', risk: 32, seaOnly: false,
    seller: [1, 2, 3, 4, 5], transfer: 'À la remise au premier transporteur ; fret et assurance payés.',
    note: 'Couverture ICC(A) : plus protectrice que CIF pour les produits à forte valeur.',
  },
  {
    code: 'DAP', name: 'Delivered At Place', group: 'D — arrivée', risk: 46, seaOnly: false,
    seller: [1, 2, 3, 4, 5, 6], transfer: 'À la mise à disposition au lieu convenu, non déchargé.',
    note: 'Bonne maîtrise de la chaîne ; dédouanement import et taxes restent à l’acheteur.',
  },
  {
    code: 'DPU', name: 'Delivered at Place Unloaded', group: 'D — arrivée', risk: 50, seaOnly: false,
    seller: [1, 2, 3, 4, 5, 6, 7], transfer: 'Après déchargement au lieu convenu.',
    note: 'Seul Incoterm où le vendeur décharge ; vérifier les moyens et l’assurance du site.',
  },
  {
    code: 'DDP', name: 'Delivered Duty Paid', group: 'D — arrivée', risk: 70, seaOnly: false,
    seller: [1, 2, 3, 4, 5, 6, 7, 8, 9], transfer: 'À la mise à disposition dédouanée et taxes payées.',
    note: 'Risque fiscal et douanier à l’import : représentant fiscal souvent requis.',
  },
];

export const RISK_TRANSFER = Object.fromEntries(INCOTERMS.map((i) => [i.code, i.transfer]));

export const STATUS_ORDER = { 'bloqué': 0, 'à vérifier': 1, 'prêt': 2, 'validé': 3 };

export const FAMILY_DOCS = {
  cosmetique: { cpnp: true, fds: true, bio: true },
  agroalimentaire: { sanitaire: true, phyto: true, bio: true },
  textile: { textile: true },
  industriel: { fds: true },
  perissable: { sanitaire: true },
  matiere: { cites: true },
};

export const DOC_RULES = [
  { id: 'facture', label: 'Facture commerciale (3 originaux, Incoterm et devise)', step: 'L2', regime: 'Obligatoire', always: true, reason: 'Base de la valeur en douane et du règlement.' },
  { id: 'packing', label: 'Liste de colisage (packing list)', step: 'L2', regime: 'Obligatoire', always: true, reason: 'Contrôle du colisage, des poids et du marquage.' },
  { id: 'transport', label: 'Instruction de transport / booking', step: 'L2', regime: 'Obligatoire', always: true, reason: 'Réservation et responsabilités de transport.' },
  { id: 'origine', label: 'Certificat d’origine / EUR.1', step: 'L1', regime: 'Conditionnel', when: (i) => i.preference !== 'Aucune', reason: 'Preuve de l’origine préférentielle invoquée.' },
  { id: 'dum', label: 'Fiche douanière export (préparatoire, non déposée)', step: 'L3', regime: 'Obligatoire', always: true, reason: 'Préparation du régime export, sans dépôt officiel.' },
  { id: 'assurance', label: 'Attestation d’assurance transport (110 %)', step: 'L2', regime: 'Conditionnel', when: (i, c) => ['CIF', 'CIP'].includes(c), reason: 'Obligation d’assurance du vendeur sous CIF/CIP.' },
  { id: 'bl', label: 'Connaissement maritime (B/L)', step: 'L4', regime: 'Conditionnel', when: (i, c, m) => m === 'maritime', reason: 'Titre de transport maritime et preuve de mise à bord.' },
  { id: 'awb', label: 'Lettre de transport aérien (AWB)', step: 'L4', regime: 'Conditionnel', when: (i, c, m) => m === 'aerien', reason: 'Titre de transport aérien.' },
  { id: 'cmr', label: 'Lettre de voiture CMR / TIR', step: 'L4', regime: 'Conditionnel', when: (i, c, m) => m === 'routier', reason: 'Preuve du contrat de transport routier.' },
  { id: 'livraison', label: 'Preuve de livraison signée', step: 'L4', regime: 'Conditionnel', when: (i, c) => ['DAP', 'DPU', 'DDP'].includes(c), reason: 'Justifie la fin de la responsabilité du vendeur.' },
  { id: 'quittance', label: 'Quittance de droits et taxes import', step: 'L3', regime: 'Conditionnel', when: (i, c) => c === 'DDP', reason: 'Preuve du paiement des droits sous DDP.' },
  { id: 'cpnp', label: 'Notification CPNP et dossier d’information produit', step: 'L1', regime: 'Conditionnel', when: (i) => i.family === 'cosmetique' && COUNTRIES[i.country]?.region === 'UE', reason: 'Règlement (CE) 1223/2009 pour les cosmétiques en UE.' },
  { id: 'fds', label: 'Fiche de données de sécurité (FDS)', step: 'L1', regime: 'Conditionnel', when: (i) => ['cosmetique', 'industriel'].includes(i.family), reason: 'Information de sécurité du produit.' },
  { id: 'bio', label: 'Certificat bio (Ecocert / CCPB)', step: 'L1', regime: 'Conditionnel', when: (i) => ['cosmetique', 'agroalimentaire'].includes(i.family), reason: 'Allégation biologique à documenter.' },
  { id: 'sanitaire', label: 'Certificat sanitaire ONSSA', step: 'L1', regime: 'Conditionnel', when: (i) => ['agroalimentaire', 'perissable'].includes(i.family), reason: 'Contrôle sanitaire à l’export.' },
  { id: 'phyto', label: 'Certificat phytosanitaire', step: 'L1', regime: 'Conditionnel', when: (i) => i.family === 'agroalimentaire', reason: 'Exigence SPS pour les végétaux et dérivés.' },
  { id: 'textile', label: 'Attestation de composition textile', step: 'L1', regime: 'Conditionnel', when: (i) => i.family === 'textile', reason: 'Étiquetage et composition (OTC).' },
  { id: 'cites', label: 'Permis CITES', step: 'L1', regime: 'Conditionnel', when: (i) => i.family === 'matiere', reason: 'Matière réglementée par la convention CITES.' },
];

export const FIELD_GROUPS = [
  {
    id: 'identification',
    title: 'Identification du dossier',
    caption: 'Le même ID-DOSSIER relie la saisie, les 7 livrables, le journal et les exports.',
    fields: [
      { key: 'dossierId', label: 'ID-DOSSIER', type: 'text', required: true, hint: 'Identifiant unique de l’opération, repris sur chaque livrable et chaque ligne de journal.', example: 'EXP-MA-2026-001' },
      { key: 'version', label: 'Version du dossier', type: 'text', hint: 'Version courante ; incrémentée à chaque régénération validée.', example: 'v1.0' },
      { key: 'company', label: 'Société exportatrice', type: 'text', required: true, hint: 'Raison sociale de l’exportateur marocain.', example: 'Argania Cosmétique SARL' },
      { key: 'companyId', label: 'ICE / RC (indicatif)', type: 'text', hint: 'Identifiants légaux indicatifs pour la démonstration.', example: 'ICE 002458796 / RC 458 231' },
      { key: 'buyer', label: 'Acheteur / destinataire', type: 'text', required: true, hint: 'Partie contractante à destination.', example: 'Botanique & Co' },
      { key: 'country', label: 'Pays de destination', type: 'select', options: Object.keys(COUNTRIES), required: true, hint: 'Détermine la région, le tarif à l’import et la distance de transport.' },
      { key: 'destinationPort', label: 'Port / aéroport / frontière', type: 'text', hint: 'Point d’entrée retenu à destination.', example: 'Le Havre' },
      { key: 'departureDate', label: 'Date d’expédition prévue', type: 'date', hint: 'Point de départ de la chronologie et de l’ETA simulée.', example: '2026-11-02' },
    ],
  },
  {
    id: 'produit',
    title: 'Produit & conformité',
    caption: 'L’espèce tarifaire, la famille et l’origine conditionnent les contrôles et les pièces.',
    fields: [
      { key: 'product', label: 'Désignation du produit', type: 'text', required: true, hint: 'Désignation commerciale et conditionnement.', example: 'Huile d’argan cosmétique biologique — flacon 100 ml' },
      { key: 'hs', label: 'Code SH (6 à 10 chiffres)', type: 'text', required: true, hint: 'Nomenclature harmonisée OMD. Un code à 6 chiffres est un minimum ; la précision nationale reste à vérifier.', example: '1515.90.90.00' },
      { key: 'family', label: 'Famille produit', type: 'select', options: Object.entries(FAMILIES).map(([v, l]) => ({ value: v, label: l })), required: true, hint: 'Déclenche les contrôles réglementaires et les pièces attendues.' },
      { key: 'origin', label: 'Origine', type: 'text', hint: 'Origine déclarée de la marchandise.', example: 'Maroc — Souss-Massa' },
      { key: 'preference', label: 'Préférence tarifaire invoquée', type: 'select', options: Object.keys(PREFERENCES).map((v) => ({ value: v, label: PREFERENCES[v] })), hint: 'Accord commercial mobilisé pour réduire les droits à l’import.' },
      { key: 'originProof', label: 'Preuve d’origine disponible', type: 'select', options: [{ value: 'oui', label: 'Oui — EUR.1 / certificat visé' }, { value: 'non', label: 'Non — preuve à obtenir' }], hint: 'Sans preuve, la préférence n’est pas invocable.' },
      { key: 'labeling', label: 'Étiquetage & conditionnement', type: 'textarea', hint: 'Mentions obligatoires, langue, INCI, lot, DLUO, marquage colis.', example: 'INCI, mention BIO, numéro de lot, DLUO, mentions CPNP ; cartons 12 flacons.' },
    ],
  },
  {
    id: 'logistique',
    title: 'Logistique & finances',
    caption: 'Poids taxable, volume et valeur alimentent les coûts et la fiche douanière.',
    fields: [
      { key: 'packages', label: 'Nombre de colis', type: 'number', min: 0, step: 1, hint: 'Colis physiques expédiés (cartons, fûts, palettes).', example: '100' },
      { key: 'unitType', label: 'Unité de charge', type: 'select', options: ['Cartons', 'Palettes', 'Fûts', 'Conteneur 20 pieds', 'Conteneur 40 pieds', 'Vrac'].map((v) => ({ value: v, label: v })), hint: 'Unité dominante de l’expédition.' },
      { key: 'grossKg', label: 'Poids brut (kg)', type: 'number', min: 0, step: 1, hint: 'Poids emballé, utilisé pour le poids taxable.', example: '500' },
      { key: 'netKg', label: 'Poids net (kg)', type: 'number', min: 0, step: 1, hint: 'Poids de la marchandise hors emballage.', example: '460' },
      { key: 'volumeM3', label: 'Volume (m³)', type: 'number', min: 0, step: 0.1, hint: 'Volume total, base du ratio poids/volume.', example: '7' },
      { key: 'value', label: 'Valeur de la marchandise', type: 'number', min: 0, step: 1, hint: 'Valeur commerciale facturée, hors fret et assurance.', example: '28800' },
      { key: 'currency', label: 'Devise', type: 'select', options: Object.keys(CURRENCIES).map((v) => ({ value: v, label: CURRENCIES[v].label })), hint: 'Converti en EUR avec un taux fixe de démonstration.' },
      { key: 'mode', label: 'Mode de transport', type: 'select', options: Object.entries(MODES).map(([v, l]) => ({ value: v, label: l })), required: true, hint: 'Détermine la compatibilité des Incoterms et le coût du fret.' },
      { key: 'incotermVise', label: 'Incoterm visé / imposé', type: 'select', options: [{ value: 'auto', label: 'Aucun — laisser le moteur recommander' }, ...INCOTERMS.map((i) => ({ value: i.code, label: `${i.code} — ${i.name}` }))], hint: 'Permet de confronter un choix négocié à la recommandation et de signaler une incompatibilité modale.' },
    ],
  },
  {
    id: 'strategie',
    title: 'Stratégie, paiement & durabilité',
    caption: 'Ces paramètres pondèrent la recommandation et la matrice de risques.',
    fields: [
      { key: 'riskAversion', label: 'Aversion au risque', type: 'select', options: Object.entries(RISK_LEVELS).map(([v, l]) => ({ value: v, label: l })), hint: 'Oriente vers les Incoterms qui gardent la maîtrise de la chaîne.' },
      { key: 'organizer', label: 'Organisation du transport', type: 'select', options: Object.entries(ORGANIZERS).map(([v, l]) => ({ value: v, label: l })), hint: 'Qui doit piloter le transport principal ?' },
      { key: 'payment', label: 'Moyen de paiement envisagé', type: 'select', options: Object.entries(PAYMENTS).map(([v, l]) => ({ value: v, label: l })), hint: 'Le crédit documentaire sécurise les montants élevés.' },
      { key: 'co2Target', label: 'Objectif de réduction CO₂e (%)', type: 'number', min: 0, max: 100, step: 1, hint: 'Objectif déclaré ; l’empreinte estimée est calculée par mode et distance.' },
      { key: 'notes', label: 'Contraintes particulières', type: 'textarea', hint: 'Exigences client, fenêtre de livraison, contraintes de température.', example: 'Livraison avant le 09/11/2026, produit sensible à la chaleur.' },
    ],
  },
];

function scenario(overrides) {
  return {
    dossierId: 'EXP-MA-2026-001',
    version: 'v1.0',
    company: 'Argania Cosmétique SARL',
    companyId: 'ICE 002458796 / RC 458 231',
    buyer: 'Botanique & Co',
    country: 'France',
    destinationPort: 'Le Havre',
    departureDate: '2026-11-02',
    product: 'Huile d’argan cosmétique biologique — flacon verre ambré 100 ml',
    hs: '1515.90.90.00',
    family: 'cosmetique',
    origin: 'Maroc — Souss-Massa',
    preference: 'UE-Maroc (EUR.1)',
    originProof: 'oui',
    labeling: 'INCI, mention BIO, numéro de lot, DLUO, mentions CPNP ; cartons de 12 flacons.',
    packages: 100,
    unitType: 'Cartons',
    grossKg: 500,
    netKg: 460,
    volumeM3: 7,
    value: 28800,
    currency: 'EUR',
    mode: 'maritime',
    incotermVise: 'auto',
    riskAversion: 'modere',
    organizer: 'partage',
    payment: 'LC',
    co2Target: 20,
    notes: 'Livraison avant le 09/11/2026 ; produit sensible à la chaleur.',
    ...overrides,
  };
}

export const SCENARIOS = {
  nominal: scenario({}),
  perturbe: scenario({
    hs: '1515',
    grossKg: 450,
    netKg: 460,
    currency: 'USD',
    mode: 'aerien',
    incotermVise: 'FOB',
    originProof: 'non',
    payment: 'virement',
    riskAversion: 'eleve',
    organizer: 'acheteur',
    co2Target: 35,
    notes: 'Commande urgente : l’acheteur impose FOB et un règlement à 60 jours.',
  }),
};

export const REFERENTIALS = [
  {
    source: 'ADIL',
    pillar: 'Juridique',
    title: 'Dédouanement export & régimes douaniers',
    points: [
      { text: 'DUM export préparée sous régime 100 (exportation définitive) — dépôt officiel hors outil.', when: () => true },
      { text: 'Certificat d’origine EUR.1 visé avant expédition pour la préférence UE-Maroc.', when: (i) => i.preference.includes('UE') },
      { text: 'Rapatriement des devises et pièces justificatives de change à constituer.', when: () => true },
    ],
  },
  {
    source: 'ADIL',
    pillar: 'Économique',
    title: 'Fluidité du passage et coûts portuaires',
    points: [
      { text: 'Passage par le guichet unique PortNet et anticipation des heures de bureau.', when: () => true },
      { text: 'Coûts de stationnement et surestaries : fenêtre de chargement à sécuriser.', when: (i) => i.mode === 'maritime' },
      { text: 'Régimes suspensifs (entrepôt, admission temporaire) à comparer si l’opération se répète.', when: () => true },
    ],
  },
  {
    source: 'ADIL',
    pillar: 'Environnemental',
    title: 'Contrôles produits et traçabilité',
    points: [
      { text: 'Contrôle sanitaire et phytosanitaire ONSSA selon la famille du produit.', when: (i) => ['agroalimentaire', 'perissable'].includes(i.family) },
      { text: 'Traçabilité documentaire des matières sensibles et des lots exportés.', when: (i) => ['matiere', 'cosmetique'].includes(i.family) },
      { text: 'Conservation des preuves de conformité pour les contrôles a posteriori.', when: () => true },
    ],
  },
  {
    source: 'OMD',
    pillar: 'Juridique',
    title: 'Système harmonisé et règles d’origine',
    points: [
      { text: 'Classement SH à 6 chiffres au minimum, puis précision nationale.', when: () => true },
      { text: 'Règles d’origine préférentielle : transformation suffisante à documenter.', when: (i) => i.preference !== 'Aucune' },
      { text: 'Normes SAFE : sécurisation de la chaîne et données d’expédition fiables.', when: () => true },
    ],
  },
  {
    source: 'OMD',
    pillar: 'Économique',
    title: 'Standardisation et facilitation',
    points: [
      { text: 'Nomenclature commune : base de comparaison tarifaire entre marchés.', when: () => true },
      { text: 'Facilitation des échanges (Bali) : documentation normalisée et prévisible.', when: () => true },
      { text: 'Réduction des frictions administratives par la qualité des données déclaratives.', when: () => true },
    ],
  },
  {
    source: 'OMD',
    pillar: 'Environnemental',
    title: 'Biens environnementaux et flux sensibles',
    points: [
      { text: 'Nomenclature des biens et technologies environnementaux.', when: () => true },
      { text: 'Contrôle des mouvements de déchets (Convention de Bâle) si applicable.', when: (i) => i.family === 'matiere' },
      { text: 'Programmes verts de l’OMD : empreinte et conformité des chaînes.', when: () => true },
    ],
  },
  {
    source: 'OMC',
    pillar: 'Juridique',
    title: 'Accords multilatéraux, OTC et SPS',
    points: [
      { text: 'Clause NPF et accords préférentiels applicables au marché de destination.', when: () => true },
      { text: 'Obstacles techniques au commerce (OTC) : étiquetage et allégations.', when: (i) => ['cosmetique', 'textile', 'industriel'].includes(i.family) },
      { text: 'Mesures sanitaires et phytosanitaires (SPS) et évaluation en douane.', when: (i) => ['agroalimentaire', 'perissable', 'cosmetique'].includes(i.family) },
    ],
  },
  {
    source: 'OMC',
    pillar: 'Économique',
    title: 'Accès aux marchés et transparence',
    points: [
      { text: 'Tarif NPF et préférentiel : chiffrer l’avantage de l’origine déclarée.', when: () => true },
      { text: 'Transparence des mesures commerciales : veille sur les mesures de sauvegarde.', when: () => true },
      { text: 'Réduction des barrières non tarifaires par la conformité documentaire.', when: () => true },
    ],
  },
  {
    source: 'OMC',
    pillar: 'Environnemental',
    title: 'Commerce, climat et durabilité',
    points: [
      { text: 'Exigences techniques et normes vertes du marché de destination.', when: () => true },
      { text: 'Durabilité des chaînes de valeur : critères d’achat responsable.', when: (i) => i.family === 'cosmetique' },
      { text: 'Mesures liées au climat et aux ressources : anticiper les coûts de conformité.', when: () => true },
    ],
  },
];
