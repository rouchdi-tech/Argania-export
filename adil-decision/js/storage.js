/**
 * ADIL Décision — persistance locale du cockpit.
 * Seules les données modifiables sont conservées : statuts de pièces, contrôles,
 * dossier courant et journal. Les dépôts (`filedAt`) restent relatifs à l'ouverture.
 */

import { DOC_STATUS } from './data.js';

export const STORAGE_KEY = 'adil-decision:etat:v1';
export const MAX_LOG = 200;

const isObject = (value) => value !== null && typeof value === 'object';

const isLogEntry = (entry) =>
  isObject(entry)
  && typeof entry.label === 'string'
  && typeof entry.type === 'string'
  && !Number.isNaN(new Date(entry.at).getTime());

/** Entrées de journal valides, champs recopiés, plafond appliqué. */
const sanitizeLog = (entries) => (Array.isArray(entries) ? entries : [])
  .filter(isLogEntry)
  .slice(0, MAX_LOG)
  .map(({ at, dossier, actor, type, label, detail }) => ({ at, dossier, actor, type, label, detail }));

function read(storage) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Réapplique l'état sauvegardé sur `dossiers` (mutés en place).
 * Renvoie le dossier courant et le journal validés, ou null si rien d'exploitable.
 */
export function restoreState(storage, dossiers) {
  const saved = read(storage);
  if (!saved) return null;

  const byId = new Map(dossiers.map((dossier) => [dossier.id, dossier]));
  (Array.isArray(saved.dossiers) ? saved.dossiers : []).forEach((entry) => {
    const dossier = isObject(entry) ? byId.get(entry.id) : null;
    if (!dossier) return;
    Object.entries(isObject(entry.docs) ? entry.docs : {}).forEach(([id, status]) => {
      // hasOwn : un statut « constructor » ou « toString » ne doit pas passer pour valide
      if (Object.hasOwn(dossier.docs, id) && Object.hasOwn(DOC_STATUS, status)) dossier.docs[id] = status;
    });
    Object.entries(isObject(entry.checks) ? entry.checks : {}).forEach(([id, ok]) => {
      if (Object.hasOwn(dossier.checks, id) && typeof ok === 'boolean') dossier.checks[id] = ok;
    });
  });

  return {
    currentId: byId.has(saved.currentId) ? saved.currentId : null,
    log: sanitizeLog(saved.log),
  };
}

export function saveState(storage, { currentId, dossiers, log = [] }) {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify({
      currentId,
      dossiers: dossiers.map(({ id, docs, checks }) => ({ id, docs, checks })),
      log: sanitizeLog(log),
    }));
    return true;
  } catch {
    /* stockage plein, interdit ou absent : la session reste utilisable, rien n'est persisté */
    return false;
  }
}

export function clearState(storage) {
  try {
    if (!storage) return false;
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    /* idem : l'effacement est sans effet, la démonstration reste fonctionnelle */
    return false;
  }
}
