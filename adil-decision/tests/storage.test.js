/**
 * Tests de la persistance locale ADIL Décision.
 * Exécution : npm run test:adil
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { DOSSIERS } from '../js/data.js';
import { STORAGE_KEY, clearState, restoreState, saveState } from '../js/storage.js';

const clone = (value) => JSON.parse(JSON.stringify(value));

function fakeStorage() {
  const map = new Map();
  return {
    getItem: (key) => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)); },
    removeItem: (key) => { map.delete(key); },
    size: () => map.size,
  };
}

test('aller-retour — pièces, contrôles, dossier courant et journal', () => {
  const storage = fakeStorage();
  const dossiers = clone(DOSSIERS);
  dossiers[1].docs.sanitaire = 'fourni';
  dossiers[2].checks.valueCoherent = false;
  const log = [{
    at: '2026-11-25T12:00:00.000Z', dossier: dossiers[0].id, actor: 'Exportateur',
    type: 'document', label: 'Pièce fournie', detail: 'Facture commerciale',
  }];

  saveState(storage, { currentId: dossiers[2].id, dossiers, log });

  const fresh = clone(DOSSIERS);
  const restored = restoreState(storage, fresh);
  assert.equal(restored.currentId, dossiers[2].id);
  assert.equal(fresh[1].docs.sanitaire, 'fourni');
  assert.equal(fresh[2].checks.valueCoherent, false);
  assert.deepEqual(restored.log, log);
  assert.equal(fresh[0].filedAt, DOSSIERS[0].filedAt, 'les dépôts ne sont pas persistés');
});

test('données invalides ignorées au rechargement', () => {
  const storage = fakeStorage();
  storage.setItem(STORAGE_KEY, '{ corrompu');
  assert.equal(restoreState(storage, clone(DOSSIERS)), null);

  saveState(storage, {
    currentId: 'EXP-MA-9999-999',
    dossiers: [
      { id: 'EXP-MA-9999-999', docs: { facture: 'manquant' }, checks: { labelingOk: false } },
      { id: DOSSIERS[0].id, docs: { facture: 'bidon', inconnue: 'manquant', dum: 'constructor' }, checks: { labelingOk: 'oui', inconnu: false } },
    ],
    log: [
      { label: 42 },
      { at: 'pas-une-date', type: 'système', label: 'invalide' },
      { at: '2026-11-25T12:00:00.000Z', type: 'système', label: 'valide' },
    ],
  });

  const fresh = clone(DOSSIERS);
  const restored = restoreState(storage, fresh);
  assert.equal(restored.currentId, null);
  assert.equal(fresh[0].docs.facture, 'fourni', 'statut inconnu ignoré');
  assert.equal(fresh[0].docs.dum, 'fourni', 'clé héritée (« constructor ») refusée');
  assert.equal('inconnue' in fresh[0].docs, false, 'pièce inconnue ignorée');
  assert.equal(fresh[0].checks.labelingOk, true, 'contrôle non booléen ignoré');
  assert.equal(restored.log.length, 1);
  assert.equal(restored.log[0].label, 'valide');
});

test('stockage indisponible ou en erreur — aucun plantage', () => {
  const broken = {
    getItem() { throw new Error('refusé'); },
    setItem() { throw new Error('refusé'); },
    removeItem() { throw new Error('refusé'); },
  };
  assert.equal(restoreState(broken, clone(DOSSIERS)), null);
  assert.doesNotThrow(() => saveState(broken, { currentId: DOSSIERS[0].id, dossiers: DOSSIERS, log: [] }));
  assert.doesNotThrow(() => clearState(broken));
  assert.equal(restoreState(null, clone(DOSSIERS)), null);
});

test('effacement et plafond du journal', () => {
  const storage = fakeStorage();
  const log = Array.from({ length: 260 }, (_, index) => ({
    at: '2026-11-25T12:00:00.000Z', dossier: DOSSIERS[0].id, actor: 'Système', type: 'calcul', label: `Entrée ${index}`,
  }));
  saveState(storage, { currentId: DOSSIERS[0].id, dossiers: DOSSIERS, log });
  assert.equal(JSON.parse(storage.getItem(STORAGE_KEY)).log.length, 200, 'écriture déjà plafonnée');
  assert.equal(restoreState(storage, clone(DOSSIERS)).log.length, 200);

  clearState(storage);
  assert.equal(storage.size(), 0);
  assert.equal(restoreState(storage, clone(DOSSIERS)), null);
});

test('saveState signale l’échec d’écriture', () => {
  const broken = {
    getItem() { return null; },
    setItem() { throw new Error('stockage plein'); },
    removeItem() {},
  };
  assert.equal(saveState(broken, { currentId: DOSSIERS[0].id, dossiers: DOSSIERS, log: [] }), false);

  const working = fakeStorage();
  assert.equal(saveState(working, { currentId: DOSSIERS[0].id, dossiers: DOSSIERS, log: [] }), true);
});