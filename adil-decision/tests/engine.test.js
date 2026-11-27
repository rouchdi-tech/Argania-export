/**
 * Tests du moteur ADIL Décision.
 * Exécution : npm run test:adil  (node --test "adil-decision/tests/*.test.js")
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { computeDossier, computeQueue } from '../js/engine.js';
import { DOCUMENTS, DOSSIERS, RULES_CATALOGUE, rebaseFiledAt } from '../js/data.js';
import {
  decisionPrintHtml, documentsCsv, dossierJson, queueCsv, toCsv,
} from '../js/exporters.js';

const [cosmetique, agro, matiere] = DOSSIERS;
const a = computeDossier(cosmetique);
const b = computeDossier(agro);
const c = computeDossier(matiere);
const queue = computeQueue(DOSSIERS);

test('trois dossiers, trois circuits et trois décisions', () => {
  assert.equal(a.circuit, 'vert');
  assert.equal(b.circuit, 'orange');
  assert.equal(c.circuit, 'rouge');
  assert.equal(a.decision.label, 'Mainlevée automatique');
  assert.equal(b.decision.label, 'Contrôle documentaire');
  assert.equal(c.decision.label, 'Visite physique et expertise');
  assert.deepEqual([a.risk.score, b.risk.score, c.risk.score], [10, 50, 100]);
  assert.deepEqual([a.completeness, b.completeness, c.completeness], [100, 80, 62.5]);
  assert.deepEqual(queue.map((result) => result.dossier.id), [matiere.id, agro.id, cosmetique.id]);
});

test('dossier vert — complétude, pièces et actions', () => {
  assert.equal(a.requiredDocs.length, 9);
  assert.equal(a.missingDocs.length, 0);
  assert.equal(a.rules.filter((rule) => rule.triggered).length, 1);
  assert.equal(a.rules.find((rule) => rule.id === 'RG-ADIL-10').triggered, true);
  assert.ok(a.actions.every((action) => action.kind !== 'document'));
  assert.ok(a.actions.some((action) => action.role === 'exportateur' && /Archiver/.test(action.label)));
  assert.ok(a.actions.some((action) => action.role === 'adil' && /mainlevée/i.test(action.label)));
  assert.equal(a.decision.slaHours, 2);
  assert.equal(a.decision.costMad, 250);
  assert.ok(a.decision.rationale.length >= 3);
  assert.ok(a.stages.every((stage) => stage.status === 'terminé'));
});

test('dossier orange — pièce expirée et pièce manquante', () => {
  const codes = b.missingDocs.map((doc) => doc.id).sort();
  assert.deepEqual(codes, ['assurance', 'sanitaire']);
  assert.equal(b.missingDocs.find((doc) => doc.id === 'sanitaire').status, 'expire');
  assert.equal(b.rules.find((rule) => rule.id === 'RG-ADIL-02').triggered, true);
  assert.equal(b.rules.find((rule) => rule.id === 'RG-ADIL-09').triggered, true);
  assert.equal(b.decision.slaHours, 12);
  assert.equal(b.decision.costMad, 650);
  assert.equal(b.actionsByRole.transitaire.some((action) => action.doc === 'assurance'), true);
  assert.equal(b.actionsByRole.exportateur.some((action) => action.doc === 'sanitaire'), true);
  assert.equal(b.stages.find((stage) => stage.id === 'mainlevee').status, 'à venir');
});

test('dossier rouge — blocages cumulés et actions par acteur', () => {
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-01').triggered, true);
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-03').triggered, true);
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-04').triggered, true);
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-06').triggered, true);
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-07').triggered, true);
  assert.equal(c.rules.find((rule) => rule.id === 'RG-ADIL-08').triggered, true);
  assert.ok(c.decision.rationale.some((line) => /CITES/i.test(line)));
  assert.ok(c.decision.rationale.some((line) => /6 chiffres/i.test(line)));
  assert.ok(c.actionsByRole.exportateur.some((action) => action.doc === 'cites'));
  assert.ok(c.actionsByRole.exportateur.some((action) => /écart de valeur/i.test(action.label)));
  assert.ok(c.actionsByRole.declarant.some((action) => action.doc === 'dum'));
  assert.ok(c.actionsByRole.declarant.some((action) => action.kind === 'sh'));
  assert.ok(c.actionsByRole.transitaire.some((action) => action.kind === 'agrement'));
  assert.ok(c.actionsByRole.adil.some((action) => /visite physique/i.test(action.label)));
  assert.equal(c.stages.find((stage) => stage.id === 'declaration').status, 'bloqué');
  assert.equal(c.decision.slaHours, 48);
});

test('régulariser un dossier orange le fait basculer en vert', () => {
  const fixed = computeDossier({
    ...agro,
    inspection: 'none',
    docs: { ...agro.docs, sanitaire: 'fourni', assurance: 'fourni' },
  });
  assert.equal(fixed.missingDocs.length, 0);
  assert.equal(fixed.completeness, 100);
  assert.equal(fixed.risk.score, 10);
  assert.equal(fixed.circuit, 'vert');
  assert.equal(fixed.decision.label, 'Mainlevée automatique');
});

test('une pièce critique manquante bloque immédiatement', () => {
  const variant = computeDossier({ ...cosmetique, docs: { ...cosmetique.docs, dum: 'manquant' } });
  assert.equal(variant.circuit, 'rouge');
  assert.equal(variant.rules.find((rule) => rule.id === 'RG-ADIL-01').triggered, true);
  assert.ok(variant.actionsByRole.declarant.some((action) => action.doc === 'dum'));
  assert.equal(variant.completeness, 88.9);
});

test('espèce tarifaire et écart de valeur bloquent le circuit', () => {
  const shortSh = computeDossier({ ...cosmetique, hs: '1515' });
  assert.equal(shortSh.circuit, 'rouge');
  assert.equal(shortSh.rules.find((rule) => rule.id === 'RG-ADIL-03').triggered, true);
  assert.ok(shortSh.actionsByRole.declarant.some((action) => action.kind === 'sh'));

  const gap = computeDossier({ ...cosmetique, value: 40000, referenceValue: 28000 });
  assert.equal(gap.circuit, 'rouge');
  assert.equal(gap.rules.find((rule) => rule.id === 'RG-ADIL-04').triggered, true);
  assert.ok(gap.risk.gapPercent > 30);
});

test('préférence sans preuve d’origine — règle et action', () => {
  const variant = computeDossier({ ...cosmetique, checks: { ...cosmetique.checks, originProof: false } });
  assert.equal(variant.rules.find((rule) => rule.id === 'RG-ADIL-05').triggered, true);
  assert.equal(variant.circuit, 'orange');
  assert.ok(variant.actionsByRole.exportateur.some((action) => action.kind === 'origine'));
});

test('contrôles valeur et étiquetage — une règle chacun', () => {
  const value = computeDossier({ ...cosmetique, checks: { ...cosmetique.checks, valueCoherent: false } });
  assert.equal(value.rules.find((rule) => rule.id === 'RG-ADIL-11').triggered, true);
  assert.equal(value.rules.find((rule) => rule.id === 'RG-ADIL-12').triggered, false);
  assert.equal(value.circuit, 'orange');
  assert.ok(value.decision.rationale.some((line) => /valeur/i.test(line)));

  const labeling = computeDossier({ ...cosmetique, checks: { ...cosmetique.checks, labelingOk: false } });
  assert.equal(labeling.rules.find((rule) => rule.id === 'RG-ADIL-12').triggered, true);
  assert.equal(labeling.rules.find((rule) => rule.id === 'RG-ADIL-11').triggered, false);
  assert.equal(labeling.circuit, 'orange');
  assert.ok(labeling.actionsByRole.exportateur.some((action) => action.kind === 'etiquetage'));
});

test('échéances de démonstration relatives à l’ouverture, jamais périmées', () => {
  const now = Date.now();
  DOSSIERS.forEach((dossier) => {
    const filed = new Date(dossier.filedAt);
    const result = computeDossier(dossier);
    assert.ok(filed.getTime() <= now, 'dépôt dans le passé');
    assert.ok(result.decision.deadline.getTime() > now, 'échéance encore à venir');
    assert.equal(result.decision.deadline.getTime() - filed.getTime(), result.decision.slaHours * 3_600_000);
  });
});

test('recalage de l’onglet ouvert — échéances encore à venir', () => {
  const later = Date.now() + 6 * 3_600_000;
  const before = DOSSIERS.map((dossier) => dossier.filedAt);
  const rebased = rebaseFiledAt(DOSSIERS, later);
  rebased.forEach((dossier, index) => {
    assert.equal(dossier.filedMinutesAgo, DOSSIERS[index].filedMinutesAgo);
    assert.equal(dossier.filedAt, new Date(later - dossier.filedMinutesAgo * 60_000).toISOString());
    assert.ok(computeDossier(dossier).decision.deadline.getTime() > later);
  });
  assert.deepEqual(DOSSIERS.map((dossier) => dossier.filedAt), before, 'source non mutée');
});

test('catalogue de règles cohérent avec le moteur', () => {
  assert.equal(DOCUMENTS.length, 12);
  assert.equal(RULES_CATALOGUE.length, 12);
  assert.equal(a.rules.length, 12);
  assert.deepEqual(a.rules.map((rule) => rule.id), RULES_CATALOGUE.map((rule) => rule.id));
  assert.equal(new Set(a.rules.map((rule) => rule.id)).size, 12);
  assert.ok(a.rules.every((rule) => typeof rule.triggered === 'boolean' && rule.label && rule.detail));
});

test('la sévérité du catalogue pilote l’arbitrage du circuit', () => {
  const levelOf = { information: 0, majeure: 1, bloquante: 2 };
  const worst = (result) => Math.max(0, ...result.rules.filter((rule) => rule.triggered).map((rule) => levelOf[rule.severity]));

  [a, b, c].forEach((result) => {
    const level = worst(result);
    if (level === 2) assert.equal(result.circuit, 'rouge', `${result.dossier.id} : règle bloquante`);
    if (level === 1) assert.notEqual(result.circuit, 'vert', `${result.dossier.id} : règle majeure`);
    if (level === 0) assert.equal(result.circuit, 'vert', `${result.dossier.id} : règles informatives seules`);
  });

  // RG-ADIL-04 (majeure) déclenché suffit à sortir du vert, même sous le seuil de score 30.
  const mid = computeDossier({ ...cosmetique, value: 35000, referenceValue: 28000 });
  assert.ok(mid.risk.gapPercent > 20 && mid.risk.gapPercent < 30);
  assert.equal(mid.rules.find((rule) => rule.id === 'RG-ADIL-04').triggered, true);
  assert.equal(mid.circuit, 'orange');
  assert.ok(mid.decision.rationale.some((line) => /Écart de valeur/i.test(line)));

  // Au-delà de 30 %, le seuil gradué l’emporte sur la sévérité majeure de la règle.
  const strong = computeDossier({ ...cosmetique, value: 40000, referenceValue: 28000 });
  assert.equal(strong.circuit, 'rouge');
  assert.ok(strong.decision.rationale.some((line) => /30 %/.test(line)));
});

test('pureté — deux exécutions identiques, saisie non mutée', () => {
  const before = JSON.parse(JSON.stringify(cosmetique));
  const again = computeDossier(cosmetique);
  assert.deepEqual(cosmetique, before);
  assert.deepEqual(again.decision, a.decision);
  assert.deepEqual(again.documents, a.documents);
  assert.deepEqual(again.stages, a.stages);
  assert.deepEqual(again.actions, a.actions);
});

test('exports — CSV documentaire et CSV de la file', () => {
  const csv = documentsCsv(b);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Pièce;Régime;Propriétaire;Statut;Impact;Justification'));
  assert.ok(csv.includes('EXP-MA-2026-015'));
  assert.ok(csv.includes('Sanitaire'));
  assert.ok(csv.includes('Expiré'));
  assert.ok(!csv.includes('undefined'));
  assert.ok(csv.split('\r\n').length > 20);

  const queueExport = queueCsv(queue);
  assert.ok(queueExport.startsWith('\uFEFF'));
  const lines = queueExport.split('\r\n').filter(Boolean);
  assert.equal(lines.length, 4);
  assert.ok(lines[1].startsWith('EXP-MA-2026-016'));

  assert.equal(toCsv([['a;b', 'c"d']]), '\uFEFF"a;b";"c""d"');
});

test('exports — JSON complet et sérialisable', () => {
  const payload = dossierJson(a, [{ at: 'x', dossier: a.dossier.id, type: 'calcul', label: 'test', detail: '' }], '2026-11-25T12:00:00.000Z');
  assert.equal(payload.genereLe, '2026-11-25T12:00:00.000Z');
  assert.equal(payload.synthese.circuit, 'vert');
  assert.equal(payload.synthese.decision, 'Mainlevée automatique');
  assert.equal(payload.documents.length, 12);
  assert.equal(payload.rules.length, 12);
  assert.equal(payload.actions.length, 2);
  assert.equal(payload.journal.length, 1);
  const parsed = JSON.parse(JSON.stringify(payload));
  assert.equal(parsed.dossier.id, 'EXP-MA-2026-014');
  assert.equal(parsed.synthese.score, 10);
});

test('impression — bulletin complet et échappement', () => {
  const html = decisionPrintHtml(c);
  assert.ok(html.includes('Bulletin de décision'));
  assert.ok(html.includes('ADIL Décision'));
  assert.ok(html.includes(c.decision.reference));
  assert.ok(html.includes('Visite physique et expertise'));
  assert.ok(html.includes('Motifs de la décision'));
  assert.ok(html.includes('Règles déclenchées'));
  assert.ok(html.includes('RG-ADIL-08'));
  assert.ok(html.includes('Visite physique demandée.'));
  assert.ok(html.includes('Actions par acteur'));
  assert.ok(html.includes('Aucune DUM déposée'));
  assert.ok(!decisionPrintHtml(a).includes('RG-ADIL-08'));
  assert.ok(decisionPrintHtml(a).includes('RG-ADIL-10'));

  const evil = computeDossier({ ...cosmetique, exporter: '<script>alert(1)</script>' });
  const escaped = decisionPrintHtml(evil);
  assert.ok(!escaped.includes('<script>'));
  assert.ok(escaped.includes('&lt;script&gt;'));
});
