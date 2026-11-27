/**
 * ADIL Décision — moteur du circuit export.
 * Entrée identique ⇒ décision identique. Aucun appel réseau, aucune IA dans la décision.
 */

import { CHECKS, CIRCUITS, DOCUMENTS, ROLES, RULES_CATALOGUE, roleLabel } from './data.js';

/** Seuils de la démonstration — une seule source, partagée avec l'interface. */
export const THRESHOLDS = {
  shMinDigits: 6,
  shNationalDigits: 10,
  valueWarn: 0.1,
  valueEscalate: 0.2,
  valueBlock: 0.3,
  scoreOrange: 30,
  scoreRed: 65,
};

const round = (value, digits = 1) => Math.round(value * 10 ** digits) / 10 ** digits;
const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export const fmtMoney = (value, currency = 'MAD', digits = 0) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency,
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);

export const fmtDateTime = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(date);

const percent = (value) => `${String(round(value * 100, 1)).replace('.', ',')} %`;

export function computeDossier(dossier) {
  const shDigits = String(dossier.hs || '').replace(/\D/g, '');

  const documents = DOCUMENTS.map((definition) => {
    const required = Boolean(definition.always || definition.when?.(dossier));
    const status = dossier.docs?.[definition.id] || 'manquant';
    const provided = status === 'fourni';
    return {
      ...definition,
      required,
      status,
      provided,
      missing: required && !provided,
      expired: required && status === 'expire',
      impact: required && !provided ? definition.weight + (status === 'expire' ? 4 : 0) : 0,
    };
  });

  const requiredDocs = documents.filter((doc) => doc.required);
  const missingDocs = documents.filter((doc) => doc.missing);
  const completeness = requiredDocs.length
    ? round((requiredDocs.filter((doc) => doc.provided).length / requiredDocs.length) * 100, 1)
    : 100;

  const valueGap = dossier.referenceValue > 0
    ? Math.abs(dossier.value - dossier.referenceValue) / dossier.referenceValue
    : 0;
  const originMissing = !dossier.checks.originProof;
  const preferenceWithoutProof = dossier.preference !== 'Aucune' && originMissing;
  const valueIncoherent = !dossier.checks.valueCoherent;
  const transporterNotAuthorized = !dossier.checks.transporterAuthorized;
  const labelingOff = !dossier.checks.labelingOk;

  const contributors = [{ label: 'Socle de risque documentaire', points: 10 }];
  let score = 10;
  const add = (label, points) => {
    score += points;
    contributors.push({ label, points });
  };

  missingDocs.forEach((doc) => add(`${doc.short} ${doc.status === 'expire' ? 'expiré' : 'manquant'}`, doc.impact));
  if (shDigits.length < THRESHOLDS.shMinDigits) add(`Espèce tarifaire incomplète (< ${THRESHOLDS.shMinDigits} chiffres)`, 24);
  else if (shDigits.length < THRESHOLDS.shNationalDigits) add('Précision nationale du SH à confirmer', 7);
  if (valueGap > THRESHOLDS.valueEscalate) add(`Écart de valeur ${percent(valueGap)}`, 20);
  else if (valueGap > THRESHOLDS.valueWarn) add(`Écart de valeur ${percent(valueGap)}`, 9);
  if (preferenceWithoutProof) add('Preuve d’origine non vérifiée', 18);
  if (valueIncoherent) add('Cohérence de valeur à justifier', 6);
  if (transporterNotAuthorized) add('Transporteur non agréé', 12);
  if (labelingOff) add('Étiquetage non conforme', 8);
  if (dossier.family === 'matiere') add('Marchandise sensible (CITES)', 8);
  if (dossier.urgency === 'urgent') add('Traitement urgent demandé', 4);
  if (dossier.inspection === 'documentary') add('Contrôle documentaire programmé', 8);
  if (dossier.inspection === 'physical') add('Visite physique programmée', 14);

  score = clamp(Math.round(score), 0, 100);

  const criticalMissing = documents.filter((doc) => doc.required && doc.critical && !doc.provided);
  const citesMissing = documents.some((doc) => doc.id === 'cites' && doc.required && !doc.provided);
  const shBlocking = shDigits.length < THRESHOLDS.shMinDigits;
  const valueBlocking = valueGap > THRESHOLDS.valueBlock;
  const physical = dossier.inspection === 'physical';

  const blockers = [];
  if (criticalMissing.length) blockers.push(`Pièce(s) critique(s) manquante(s) : ${criticalMissing.map((doc) => doc.short).join(', ')}`);
  if (shBlocking) blockers.push(`Espèce tarifaire inexploitable (moins de ${THRESHOLDS.shMinDigits} chiffres)`);
  if (valueBlocking) blockers.push(`Écart de valeur supérieur à ${percent(THRESHOLDS.valueBlock)} (${percent(valueGap)})`);
  if (physical) blockers.push('Visite physique programmée');
  if (score >= THRESHOLDS.scoreRed) blockers.push(`Score de risque élevé (${score}/100)`);

  const orangeReasons = [];
  if (missingDocs.length) orangeReasons.push(`${missingDocs.length} pièce(s) requise(s) manquante(s) ou expirée(s)`);
  if (dossier.inspection === 'documentary') orangeReasons.push('Contrôle documentaire programmé');
  if (originMissing) orangeReasons.push('Preuve d’origine non vérifiée');
  if (valueIncoherent) orangeReasons.push('Cohérence de valeur à justifier');
  if (valueGap > THRESHOLDS.valueEscalate) orangeReasons.push(`Écart de valeur ${percent(valueGap)} à justifier`);
  if (transporterNotAuthorized) orangeReasons.push('Transporteur non agréé');
  if (labelingOff) orangeReasons.push('Étiquetage non conforme');
  if (score >= THRESHOLDS.scoreOrange) orangeReasons.push(`Score de risque ${score}/100 au-dessus du seuil de ${THRESHOLDS.scoreOrange}`);

  // États des règles, sauf RG-ADIL-10 qui constate la mainlevée calculée juste après.
  const ruleStates = {
    'RG-ADIL-01': [criticalMissing.length > 0, criticalMissing.map((doc) => doc.short).join(', ') || 'Toutes les pièces critiques sont fournies.'],
    'RG-ADIL-02': [documents.some((doc) => doc.expired), documents.filter((doc) => doc.expired).map((doc) => doc.short).join(', ') || 'Aucune pièce expirée.'],
    'RG-ADIL-03': [shBlocking, `SH saisi : ${dossier.hs || '—'} (${shDigits.length} chiffres).`],
    'RG-ADIL-04': [valueGap > THRESHOLDS.valueEscalate, `Écart valeur/référence : ${percent(valueGap)}.`],
    'RG-ADIL-05': [preferenceWithoutProof, dossier.preference === 'Aucune' ? 'Aucune préférence invoquée.' : `Préférence « ${dossier.preference} » sans preuve vérifiée.`],
    'RG-ADIL-06': [citesMissing, dossier.family === 'matiere' ? 'Permis CITES requis et non fourni.' : 'Famille non soumise à CITES.'],
    'RG-ADIL-07': [transporterNotAuthorized, transporterNotAuthorized ? 'Agrément transporteur absent.' : 'Agrément transporteur vérifié.'],
    'RG-ADIL-08': [physical, physical ? 'Visite physique demandée.' : 'Aucune visite physique.'],
    'RG-ADIL-09': [missingDocs.length > 0, missingDocs.map((doc) => doc.short).join(', ') || 'Toutes les pièces requises sont présentes.'],
    'RG-ADIL-11': [valueIncoherent, valueIncoherent ? 'Valeur déclarée à justifier (référence produit, Incoterm).' : 'Valeur déclarée jugée cohérente.'],
    'RG-ADIL-12': [labelingOff, labelingOff ? 'Étiquetage non conforme : mentions obligatoires incomplètes.' : 'Étiquetage conforme au marché de destination.'],
  };

  /**
   * Arbitrage : la sévérité du catalogue pilote le circuit — bloquante → rouge,
   * majeure → orange, information → simple constat. Deux seuils gradués s'ajoutent
   * au même niveau : score ≥ 30 / ≥ 65 et écart de valeur > 30 %. Le plus haut
   * niveau l'emporte ; `blockers` et `orangeReasons` ne servent plus qu'à expliquer.
   */
  const SEVERITY_LEVEL = { information: 0, majeure: 1, bloquante: 2 };
  const LEVEL_CIRCUIT = ['vert', 'orange', 'rouge'];
  const levels = RULES_CATALOGUE
    .filter((rule) => ruleStates[rule.id]?.[0])
    .map((rule) => SEVERITY_LEVEL[rule.severity] ?? 0);
  if (score >= THRESHOLDS.scoreOrange) levels.push(1);
  if (score >= THRESHOLDS.scoreRed) levels.push(2);
  if (valueBlocking) levels.push(2);

  const circuit = LEVEL_CIRCUIT[Math.max(0, ...levels)];
  ruleStates['RG-ADIL-10'] = [circuit === 'vert', circuit === 'vert' ? 'Mainlevée automatique simulée.' : 'Mainlevée non prononcée.'];

  const meta = CIRCUITS[circuit];
  const filed = new Date(dossier.filedAt);
  const deadline = new Date(filed.getTime() + meta.slaHours * 3_600_000);

  const rationale = [];
  if (circuit === 'vert') {
    rationale.push(`${requiredDocs.length}/${requiredDocs.length} pièces obligatoires fournies et contrôlées.`);
    rationale.push('Aucun contrôle documentaire ou physique n’est programmé.');
    rationale.push(`Score de risque ${score}/100, sous le seuil d’orientation de 30.`);
  } else {
    rationale.push(...(circuit === 'rouge' ? blockers : orangeReasons));
    if (missingDocs.length) {
      rationale.push(`Pièces à régulariser : ${missingDocs.map((doc) => `${doc.short} (${roleLabel(doc.owner)})`).join(', ')}.`);
    }
    if (circuit === 'orange') rationale.push('La mainlevée reste possible après vérification documentaire.');
    if (circuit === 'rouge') rationale.push('La mainlevée est suspendue jusqu’à la décision du bureau.');
  }

  const rules = RULES_CATALOGUE.map((rule) => {
    const [triggered, detail] = ruleStates[rule.id];
    return { ...rule, triggered, detail };
  });

  const actions = [];
  missingDocs.forEach((doc) => {
    actions.push({
      id: `doc-${doc.id}`,
      role: doc.owner,
      kind: 'document',
      doc: doc.id,
      label: `${doc.status === 'expire' ? 'Renouveler' : 'Fournir'} la pièce « ${doc.short} »`,
      reason: doc.reason,
      priority: doc.critical || doc.status === 'expire' ? 'haute' : 'moyenne',
      deadline: doc.critical ? 'Immédiat' : doc.status === 'expire' ? 'Sous 12 h' : 'Sous 24 h',
    });
  });

  if (valueGap > THRESHOLDS.valueEscalate) {
    actions.push({
      id: 'valeur', role: 'exportateur', kind: 'valeur',
      label: `Justifier l’écart de valeur (${percent(valueGap)})`,
      reason: 'La valeur déclarée s’écarte de la référence produit : note de justification exigée.',
      priority: 'haute', deadline: 'Sous 24 h',
    });
  }
  if (shDigits.length < THRESHOLDS.shNationalDigits) {
    actions.push({
      id: 'sh', role: 'declarant', kind: 'sh',
      label: `Préciser l’espèce tarifaire à ${THRESHOLDS.shNationalDigits} chiffres`,
      reason: 'Le classement national conditionne les droits et les contrôles.',
      priority: shDigits.length < THRESHOLDS.shMinDigits ? 'haute' : 'moyenne', deadline: 'Sous 24 h',
    });
  }
  if (preferenceWithoutProof && !documents.some((doc) => doc.id === 'origine' && doc.missing)) {
    actions.push({
      id: 'origine-visa', role: 'exportateur', kind: 'origine',
      label: 'Faire viser le certificat EUR.1',
      reason: 'Sans visa, la préférence tarifaire n’est pas mobilisable.',
      priority: 'haute', deadline: 'Avant expédition',
    });
  }
  if (transporterNotAuthorized) {
    actions.push({
      id: 'agrement', role: 'transitaire', kind: 'agrement',
      label: 'Communiquer l’agrément transporteur',
      reason: 'Le commissionnaire doit justifier son agrément et son assurance.',
      priority: 'haute', deadline: 'Sous 24 h',
    });
  }
  if (labelingOff) {
    actions.push({
      id: 'etiquetage', role: 'exportateur', kind: 'etiquetage',
      label: 'Mettre à jour l’étiquetage',
      reason: 'Les mentions obligatoires du marché de destination sont incomplètes.',
      priority: 'moyenne', deadline: 'Sous 48 h',
    });
  }

  if (circuit === 'vert') {
    actions.push({
      id: 'archive', role: 'exportateur', kind: 'archive',
      label: 'Archiver le bulletin de mainlevée',
      reason: 'Conserver la décision simulée et les pièces pour le suivi et l’audit.',
      priority: 'normale', deadline: 'Sous 2 h',
    });
  }

  actions.push({
    id: 'decision',
    role: 'adil',
    kind: 'decision',
    label: circuit === 'vert'
      ? 'Notifier la mainlevée et archiver le bulletin'
      : circuit === 'orange'
        ? 'Instruire le contrôle documentaire'
        : 'Programmer la visite physique et l’expertise',
    reason: meta.description,
    priority: circuit === 'vert' ? 'normale' : 'haute',
    deadline: circuit === 'vert' ? 'Sous 2 h' : `${meta.slaHours} h`,
  });

  const actionsByRole = Object.fromEntries(ROLES.map((role) => [role.id, actions.filter((action) => action.role === role.id)]));

  const docById = Object.fromEntries(documents.map((doc) => [doc.id, doc]));
  const stages = [
    {
      id: 'domiciliation', label: 'Domiciliation & change',
      status: docById.domiciliation.provided ? 'terminé' : 'bloqué',
      detail: docById.domiciliation.provided ? 'Domiciliation bancaire enregistrée.' : 'Domiciliation bancaire manquante.',
    },
    {
      id: 'preparation', label: 'Préparation documentaire',
      status: missingDocs.length ? 'en cours' : 'terminé',
      detail: `${completeness} % des pièces requises fournies (${missingDocs.length} à régulariser).`,
    },
    {
      id: 'declaration', label: 'Déclaration (simulée)',
      status: !docById.dum.provided ? 'bloqué' : missingDocs.length ? 'en cours' : 'terminé',
      detail: docById.dum.provided ? 'DUM préparatoire renseignée, non déposée.' : 'DUM préparatoire absente.',
    },
    {
      id: 'controle', label: 'Contrôle automatisé',
      status: 'terminé',
      detail: `${documents.length} pièces analysées · risque ${score}/100.`,
    },
    {
      id: 'circuit', label: 'Circuit & décision',
      status: circuit === 'vert' ? 'terminé' : 'en cours',
      detail: `${meta.label} — ${meta.decision}.`,
    },
    {
      id: 'mainlevee', label: 'Mainlevée & suivi',
      status: circuit === 'vert' ? 'terminé' : circuit === 'orange' ? 'à venir' : 'bloqué',
      detail: meta.effect,
    },
  ];

  const at = (hours) => new Date(filed.getTime() + hours * 3_600_000);
  const timeline = [
    { at: filed, label: 'Déclaration simulée enregistrée', actor: 'Déclarant', type: 'Dépôt' },
    { at: at(0.5), label: 'Contrôle automatisé des pièces', actor: 'ADIL (simulé)', type: 'Automatisation' },
    { at: at(1), label: `Orientation ${meta.label.toLowerCase()}`, actor: 'ADIL (simulé)', type: 'Décision' },
    { at: deadline, label: circuit === 'vert' ? 'Mainlevée notifiée' : 'Échéance de la décision', actor: 'ADIL (simulé)', type: 'Échéance' },
    { at: at(meta.slaHours + 2), label: 'Enlèvement / mise à quai', actor: 'Transitaire', type: 'Sortie' },
  ];

  return {
    dossier,
    documents,
    requiredDocs,
    missingDocs,
    completeness,
    risk: { score, gapPercent: round(valueGap * 100, 1), contributors },
    checks: CHECKS.map((check) => ({ ...check, ok: Boolean(dossier.checks[check.id]) })),
    circuit,
    circuitMeta: meta,
    decision: {
      label: meta.decision,
      effect: meta.effect,
      circuit,
      reference: `DEC-${dossier.id}-${circuit.toUpperCase()}`,
      slaHours: meta.slaHours,
      costMad: meta.costMad,
      deadline,
      rationale,
      score,
      completeness,
    },
    rules,
    actions,
    actionsByRole,
    stages,
    timeline,
  };
}

export function computeQueue(dossiers) {
  return dossiers
    .map((dossier) => computeDossier(dossier))
    .sort((a, b) => b.risk.score - a.risk.score || a.dossier.id.localeCompare(b.dossier.id));
}

