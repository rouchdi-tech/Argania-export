export type StepMeta = {
  code: string
  path: string
  short: string
  title: string
  owner: string
  deliverable: string
  format: string
  indicator: string
}

export const STEPS: StepMeta[] = [
  {
    code: 'L0',
    path: 'l0',
    short: 'Sourcing',
    title: 'Sourcing et sélection des partenaires',
    owner: 'Responsable achats / développement international',
    deliverable: 'Matrice de sélection scorée + note de marché',
    format: 'XLSX + PDF',
    indicator: 'Exactitude des scores, temps de création',
  },
  {
    code: 'L1',
    path: 'l1',
    short: 'Conformité',
    title: 'Vérification des réglementations',
    owner: 'Responsable conformité / import',
    deliverable: 'Fiche réglementaire sourcée + check-list',
    format: 'DOCX/PDF + XLSX',
    indicator: 'Part de contrôles sourcés, oublis détectés',
  },
  {
    code: 'L2',
    path: 'l2',
    short: 'Logistique',
    title: 'Organisation logistique et documentaire',
    owner: 'Responsable transport',
    deliverable: 'Comparateur de cotations + dossier logistique',
    format: 'XLSX + PDF',
    indicator: 'Écart de coût, taux de pièces complètes',
  },
  {
    code: 'L3',
    path: 'l3',
    short: 'Douane',
    title: 'Préparation douanière',
    owner: 'Déclarant / responsable douane',
    deliverable: 'Fiche préparatoire espèce, valeur, origine',
    format: 'DOCX/PDF + JSON',
    indicator: 'Taux de champs corrects, contradictions bloquées',
  },
  {
    code: 'L4',
    path: 'l4',
    short: 'Suivi',
    title: 'Expédition et traçabilité',
    owner: 'Exploitant logistique',
    deliverable: 'Journal d’événements + rapport d’alertes',
    format: 'CSV/XLSX + PDF',
    indicator: 'Délais d’alerte, nombre d’anomalies',
  },
  {
    code: 'L5',
    path: 'l5',
    short: 'Financement',
    title: 'Financement et gestion des risques',
    owner: 'Responsable financier / risk manager',
    deliverable: 'Registre de risques + contrôle paiement',
    format: 'XLSX + PDF',
    indicator: 'Risques couverts, documents manquants',
  },
  {
    code: 'L6',
    path: 'l6',
    short: 'Performance',
    title: 'Analyse post-opérationnelle',
    owner: 'Direction logistique / management',
    deliverable: 'Tableau de bord + rapport d’écarts',
    format: 'XLSX / dashboard + PDF',
    indicator: 'Gain de temps, taux d’erreur, coût / opération',
  },
]

export const stepByCode = (code: string) => STEPS.find((s) => s.code === code)
