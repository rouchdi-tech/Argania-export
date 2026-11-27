/**
 * ADIL Décision — référentiel, dossiers et règles du cockpit export.
 * Démonstrateur pédagogique, sans affiliation ni connexion officielle.
 */

export const ROLES = [
  {
    id: 'exportateur',
    label: 'Exportateur',
    org: 'PME exportatrice',
    initials: 'EX',
    mission: 'Produire les pièces commerciales, la preuve d’origine et la conformité produit.',
  },
  {
    id: 'declarant',
    label: 'Déclarant',
    org: 'Déclarant en douane',
    initials: 'DE',
    mission: 'Classifier la marchandise, déclarer et sécuriser la cohérence de la DUM.',
  },
  {
    id: 'transitaire',
    label: 'Transitaire',
    org: 'Commissionnaire de transport',
    initials: 'TR',
    mission: 'Fournir le titre de transport, l’assurance et les agréments logistiques.',
  },
  {
    id: 'adil',
    label: 'Agent ADIL',
    org: 'Bureau de douane (simulé)',
    initials: 'AD',
    mission: 'Orienter le circuit, instruire les contrôles et notifier la décision.',
  },
];

export const roleLabel = (id) => ROLES.find((role) => role.id === id)?.label || id;

export const CIRCUITS = {
  vert: {
    label: 'Circuit vert',
    short: 'Vert',
    decision: 'Mainlevée automatique',
    effect: 'Enlèvement direct autorisé',
    slaHours: 2,
    costMad: 250,
    description: 'Dossier complet, risque faible : la mainlevée est prononcée sans contrôle supplémentaire.',
  },
  orange: {
    label: 'Circuit orange',
    short: 'Orange',
    decision: 'Contrôle documentaire',
    effect: 'Mainlevée après complément et vérification des pièces',
    slaHours: 12,
    costMad: 650,
    description: 'Pièces manquantes ou expirées, ou risque modéré : contrôle documentaire avant mainlevée.',
  },
  rouge: {
    label: 'Circuit rouge',
    short: 'Rouge',
    decision: 'Visite physique et expertise',
    effect: 'Mainlevée suspendue jusqu’à décision',
    slaHours: 48,
    costMad: 1500,
    description: 'Incohérence bloquante ou marchandise sensible : visite physique et expertise requises.',
  },
};

/** Pièces du dossier export. `when` conditionne l'exigence, `critical` bloque le circuit. */
export const DOCUMENTS = [
  { id: 'facture', label: 'Facture commerciale', short: 'Facture', owner: 'exportateur', critical: true, weight: 20, always: true, reason: 'Base de la valeur en douane et du règlement.' },
  { id: 'packing', label: 'Liste de colisage', short: 'Colisage', owner: 'exportateur', critical: true, weight: 14, always: true, reason: 'Contrôle des quantités, poids et marquages.' },
  { id: 'dum', label: 'Déclaration en douane (DUM simulée)', short: 'DUM', owner: 'declarant', critical: true, weight: 26, always: true, reason: 'Support déclaratif préparatoire, non déposé officiellement.' },
  { id: 'transport', label: 'Titre de transport (B/L, AWB, CMR)', short: 'Titre transport', owner: 'transitaire', critical: true, weight: 18, always: true, reason: 'Preuve du contrat de transport et de la remise.' },
  { id: 'domiciliation', label: 'Domiciliation bancaire', short: 'Domiciliation', owner: 'exportateur', weight: 12, always: true, reason: 'Traçabilité du règlement et du rapatriement des devises.' },
  { id: 'procuration', label: 'Procuration du déclarant', short: 'Procuration', owner: 'declarant', weight: 6, always: true, reason: 'Mandat de représentation auprès du bureau de douane.' },
  { id: 'origine', label: 'Certificat d’origine EUR.1 visé', short: 'EUR.1', owner: 'exportateur', weight: 14, when: (d) => d.preference !== 'Aucune', reason: 'Preuve de l’origine préférentielle invoquée.' },
  { id: 'assurance', label: 'Attestation d’assurance transport', short: 'Assurance', owner: 'transitaire', weight: 10, when: (d) => ['CIF', 'CIP'].includes(d.incoterm) || d.value >= 20000, reason: 'Couverture de la marchandise pendant le transport.' },
  { id: 'sanitaire', label: 'Certificat sanitaire ONSSA', short: 'Sanitaire', owner: 'exportateur', weight: 18, when: (d) => ['agroalimentaire', 'perissable'].includes(d.family), reason: 'Contrôle sanitaire des produits destinés à la consommation.' },
  { id: 'phyto', label: 'Certificat phytosanitaire', short: 'Phyto', owner: 'exportateur', weight: 12, when: (d) => d.family === 'agroalimentaire', reason: 'Exigence phytosanitaire pour les végétaux et dérivés.' },
  { id: 'conformite', label: 'Dossier de conformité / CPNP', short: 'Conformité', owner: 'exportateur', weight: 14, when: (d) => d.family === 'cosmetique' && d.region === 'UE', reason: 'Conformité cosmétique européenne (règlement 1223/2009).' },
  { id: 'cites', label: 'Permis CITES', short: 'CITES', owner: 'exportateur', critical: true, weight: 26, when: (d) => d.family === 'matiere', reason: 'Autorisation d’exportation d’une espèce protégée.' },
];

export const CHECKS = [
  { id: 'originProof', label: 'Preuve d’origine vérifiée', owner: 'exportateur', hint: 'EUR.1 visé par la chambre de commerce et le bureau de douane.' },
  { id: 'valueCoherent', label: 'Valeur déclarée cohérente', owner: 'declarant', hint: 'Valeur alignée sur la référence produit et les Incoterms.' },
  { id: 'transporterAuthorized', label: 'Transporteur agréé', owner: 'transitaire', hint: 'Agrément et assurance de responsabilité du commissionnaire.' },
  { id: 'labelingOk', label: 'Étiquetage conforme', owner: 'exportateur', hint: 'Mentions obligatoires du marché de destination.' },
];

export const RULES_CATALOGUE = [
  { id: 'RG-ADIL-01', label: 'Pièce critique manquante → circuit rouge', severity: 'bloquante', expression: 'facture, colisage, DUM, transport ou CITES absent' },
  { id: 'RG-ADIL-02', label: 'Pièce expirée → régularisation', severity: 'majeure', expression: 'certificat expiré ou non renouvelé (pièce critique : RG-ADIL-01)' },
  { id: 'RG-ADIL-03', label: 'Espèce tarifaire insuffisante → blocage', severity: 'bloquante', expression: 'SH < 6 chiffres' },
  { id: 'RG-ADIL-04', label: 'Écart de valeur significatif → justification', severity: 'majeure', expression: '|valeur − référence| / référence > 20 % ; > 30 % : blocage' },
  { id: 'RG-ADIL-05', label: 'Préférence sans preuve d’origine', severity: 'majeure', expression: 'préférence invoquée et preuve non vérifiée' },
  { id: 'RG-ADIL-06', label: 'Marchandise sensible sans autorisation', severity: 'bloquante', expression: 'famille matière et permis CITES absent' },
  { id: 'RG-ADIL-07', label: 'Transitaire non agréé', severity: 'majeure', expression: 'agrément transporteur non vérifié' },
  { id: 'RG-ADIL-08', label: 'Visite physique programmée → circuit rouge', severity: 'bloquante', expression: 'inspection physique demandée' },
  { id: 'RG-ADIL-09', label: 'Document conditionnel manquant → orange', severity: 'majeure', expression: 'pièce requise par le produit ou l’Incoterm absente' },
  { id: 'RG-ADIL-10', label: 'Dossier complet → mainlevée automatique', severity: 'information', expression: 'toutes les pièces fournies, contrôles au vert' },
  { id: 'RG-ADIL-11', label: 'Valeur déclarée incohérente → justification', severity: 'majeure', expression: 'contrôle valueCoherent en alerte' },
  { id: 'RG-ADIL-12', label: 'Étiquetage non conforme → régularisation', severity: 'majeure', expression: 'contrôle labelingOk en alerte' },
];

export const PROCEDURES = [
  {
    tag: 'Régime',
    title: 'Régime 100 — exportation définitive',
    points: [
      'DUM préparatoire établie sous le régime 100, sans dépôt officiel dans ce démonstrateur.',
      'Bureau compétent selon le point de sortie : Casablanca, Tanger Med ou aéroport.',
      'Conservation des pièces justificatives pour les contrôles a posteriori.',
    ],
  },
  {
    tag: 'Valeur',
    title: 'Valeur en douane et cohérence',
    points: [
      'Valeur transactionnelle déclarée, hors fret et assurance selon l’Incoterm.',
      'Écart supérieur à 20 % avec la référence produit : justification écrite exigée.',
      'Conversion en dirhams au taux de démonstration pour le chiffrage des droits.',
    ],
  },
  {
    tag: 'Origine',
    title: 'Origine préférentielle et EUR.1',
    points: [
      'Certificat EUR.1 visé avant expédition si une préférence est invoquée.',
      'Sans preuve, l’avantage tarifaire n’est pas mobilisable et le risque augmente.',
      'Traçabilité des lots et des transformations à conserver.',
    ],
  },
  {
    tag: 'Contrôles',
    title: 'SPS, OTC et marchandises sensibles',
    points: [
      'Certificat sanitaire ONSSA pour les produits agroalimentaires et périssables.',
      'Dossier de conformité cosmétique (CPNP) pour l’Union européenne.',
      'Permis CITES obligatoire pour les matières réglementées.',
    ],
  },
  {
    tag: 'Circuit',
    title: 'Orientation vert / orange / rouge',
    points: [
      'Vert : dossier complet et risque faible, mainlevée automatique simulée.',
      'Orange : contrôle documentaire, complément sous 24 heures.',
      'Rouge : visite physique, expertise et suspension de la mainlevée.',
    ],
  },
  {
    tag: 'Sortie',
    title: 'Mainlevée, quittance et archivage',
    points: [
      'Bulletin de décision horodaté et archivé avec le dossier.',
      'Frais de dossier, de contrôle ou de visite chiffrés en dirhams.',
      'Aucune quittance officielle ni paiement réel produit par l’outil.',
    ],
  },
];

const ALL_PROVIDED = Object.fromEntries(DOCUMENTS.map((doc) => [doc.id, 'fourni']));

const filedAtFrom = (minutesAgo, now = Date.now()) => new Date(now - minutesAgo * 60_000).toISOString();

function makeDossier(minutesAgo, overrides) {
  return {
    filedMinutesAgo: minutesAgo,
    filedAt: filedAtFrom(minutesAgo),
    exporter: 'Exportateur SARL',
    importer: 'Acheteur & Co',
    product: 'Marchandise',
    hs: '0000.00.00.00',
    family: 'industriel',
    destination: 'France',
    region: 'UE',
    regime: '100 — Exportation définitive',
    value: 20000,
    referenceValue: 20000,
    currency: 'EUR',
    incoterm: 'CIF',
    preference: 'Aucune',
    urgency: 'normale',
    inspection: 'none',
    ...overrides,
    checks: { originProof: true, valueCoherent: true, transporterAuthorized: true, labelingOk: true, ...(overrides.checks || {}) },
    docs: { ...ALL_PROVIDED, ...(overrides.docs || {}) },
  };
}

/**
 * Recale les dépôts de démonstration sur `now` : un onglet resté ouvert affiche toujours
 * des échéances à venir. Fonction pure, la file d'origine n'est pas mutée.
 */
export const rebaseFiledAt = (dossiers, now = Date.now()) =>
  dossiers.map((dossier) => ({
    ...dossier,
    filedAt: filedAtFrom(dossier.filedMinutesAgo, now),
  }));

export const DOSSIERS = [
  makeDossier(90, {
    id: 'EXP-MA-2026-014',
    exporter: 'Argania Cosmétique SARL',
    importer: 'Botanique & Co',
    product: 'Huile d’argan cosmétique bio — 1 200 flacons',
    hs: '1515.90.90.00',
    family: 'cosmetique',
    destination: 'France',
    value: 28800,
    referenceValue: 28800,
    preference: 'UE-Maroc (EUR.1)',
  }),
  makeDossier(60, {
    id: 'EXP-MA-2026-015',
    exporter: 'Atlas Olive SARL',
    importer: 'Sahel Distribution',
    product: 'Huile d’olive vierge extra — 2 000 bouteilles',
    hs: '1509.10.00.00',
    family: 'agroalimentaire',
    destination: 'Sénégal',
    region: 'Afrique',
    value: 18400,
    referenceValue: 19200,
    preference: 'ZLECAf (certificat d’origine)',
    inspection: 'documentary',
    docs: { sanitaire: 'expire', assurance: 'manquant' },
  }),
  makeDossier(30, {
    id: 'EXP-MA-2026-016',
    exporter: 'Cèdre Essences SARL',
    importer: 'Shanghai Aroma Trading',
    product: 'Huile essentielle de cèdre de l’Atlas — 40 fûts',
    hs: '3301',
    family: 'matiere',
    destination: 'Chine',
    region: 'Asie',
    value: 42000,
    referenceValue: 55000,
    preference: 'Aucune',
    urgency: 'urgent',
    inspection: 'physical',
    checks: { transporterAuthorized: false },
    docs: { dum: 'manquant', assurance: 'manquant', cites: 'manquant' },
  }),
];

export const DOC_STATUS = {
  fourni: { label: 'Fourni', tone: 'ok' },
  manquant: { label: 'Manquant', tone: 'danger' },
  expire: { label: 'Expiré', tone: 'warn' },
};
