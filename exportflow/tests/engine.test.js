/**
 * Tests du moteur ExportFlow AI.
 * Exécution : npm run test:exportflow  (node --test exportflow/tests/)
 */

import test from 'node:test';
import assert from 'node:assert/strict';

import { computeDossier } from '../js/engine.js';
import { INCOTERMS, SCENARIOS } from '../js/data.js';
import {
  deliverableCsv, deliverableJson, dossierJson, journalCsv,
  printDocumentHtml, printDossierHtml, printStepHtml, toCsv,
} from '../js/exporters.js';

const nominal = computeDossier(SCENARIOS.nominal);
const perturbe = computeDossier(SCENARIOS.perturbe);
const airFob = computeDossier({ ...SCENARIOS.nominal, mode: 'aerien', incotermVise: 'FOB' });

const close = (actual, expected, tolerance = 0.01) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≠ ${expected} (±${tolerance})`);

test('nominal — aucun blocage et sept livrables prêts', () => {
  assert.equal(nominal.anomalies.length, 0);
  assert.deepEqual(nominal.steps.map((step) => step.id), ['L0', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6']);
  assert.deepEqual(nominal.steps.map((step) => step.status), Array(7).fill('prêt'));
  nominal.steps.forEach((step) => {
    assert.ok(step.checks.length > 0, `${step.id} sans contrôle`);
    assert.ok(step.sections.length > 0, `${step.id} sans contenu`);
    assert.equal(step.anomalies.length, 0);
  });
  assert.equal(nominal.input.dossierId, 'EXP-MA-2026-001');
});

test('nominal — recommandation, coûts et indicateurs déterministes', () => {
  assert.equal(nominal.recommended.code, 'FCA');
  close(nominal.recommended.score, 76.3, 0.05);
  close(nominal.recommended.sellerTotal, 1424.22);
  close(nominal.costs.total, 6776.86);
  assert.equal(nominal.chargeable, 2331);
  assert.equal(nominal.co2, 97);
  assert.equal(nominal.costs.lines.length, 9);
  assert.equal(nominal.recommended.documents.length, 9);
  assert.equal(nominal.summary.applicablePoints, 25);
  close(nominal.summary.sellerShare, 21, 0.05);
  close(nominal.summary.margin, 76.5, 0.05);
  assert.equal(nominal.summary.blockers, 0);
});

test('perturbé — anomalies, sévérités et statuts attendus', () => {
  assert.deepEqual(
    perturbe.anomalies.map((anomaly) => anomaly.id).sort(),
    ['A-CO2-01', 'A-COUT-01', 'A-MODE-01', 'A-ORIG-01', 'A-PAIEMENT-01', 'A-POIDS-01', 'A-SH-01'],
  );
  assert.equal(perturbe.summary.blockers, 3);
  assert.equal(perturbe.summary.majors, 2);
  assert.equal(perturbe.summary.minors, 2);
  assert.deepEqual(
    perturbe.steps.map((step) => step.status),
    ['prêt', 'bloqué', 'bloqué', 'bloqué', 'bloqué', 'à vérifier', 'à vérifier'],
  );
  assert.equal(perturbe.imposed.code, 'FOB');
  assert.equal(perturbe.imposedIncompatible, true);
  assert.ok(perturbe.imposed.alerts.some((alert) => alert.level === 'bloquante'));
});

test('incompatibilité modale — les quatre Incoterms maritimes sont bloqués en aérien', () => {
  assert.equal(airFob.imposedIncompatible, true);
  assert.ok(airFob.anomalies.some((anomaly) => anomaly.id === 'A-MODE-01'));
  const byCode = Object.fromEntries(airFob.incoterms.map((item) => [item.code, item]));
  ['FAS', 'FOB', 'CFR', 'CIF'].forEach((code) => {
    assert.equal(byCode[code].seaOnly, true, `${code} devrait être maritime`);
    assert.ok(byCode[code].alerts.some((alert) => alert.level === 'bloquante'), `${code} sans alerte bloquante`);
  });
  ['FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP', 'EXW'].forEach((code) => {
    assert.ok(!byCode[code].alerts.some((alert) => alert.level === 'bloquante'), `${code} ne devrait pas bloquer`);
  });
  assert.equal(INCOTERMS.filter((item) => item.seaOnly).length, 4);
});

test('documents — la liste suit le mode et l’Incoterm retenu', () => {
  const seaIds = nominal.recommended.documents.map((doc) => doc.id);
  const airIds = airFob.recommended.documents.map((doc) => doc.id);
  assert.ok(seaIds.includes('bl'));
  assert.ok(!seaIds.includes('awb'));
  assert.ok(airIds.includes('awb'));
  assert.ok(!airIds.includes('bl'));
  assert.ok(seaIds.includes('cpnp'), 'cosmétique UE : notification CPNP attendue');
  assert.ok(seaIds.includes('origine'), 'préférence EUR.1 : certificat d’origine attendu');
});

test('coûts — total, répartition et absence de valeurs aberrantes', () => {
  assert.equal(nominal.incoterms.length, 11);
  const sumLines = nominal.costs.lines.reduce((sum, line) => sum + line.amount, 0);
  close(sumLines, nominal.costs.total);
  nominal.costs.lines.forEach((line) => {
    assert.ok(Number.isFinite(line.amount) && line.amount >= 0, `montant invalide : ${line.label}`);
  });
  nominal.incoterms.forEach((item) => {
    close(item.sellerTotal + item.buyerTotal, nominal.costs.total);
    const expected = nominal.costs.lines
      .filter((line) => item.sellerLines.includes(line.id))
      .reduce((sum, line) => sum + line.amount, 0);
    close(item.sellerTotal, expected);
    assert.ok(item.score >= 0 && item.score <= 100, `${item.code} : score hors bornes`);
    assert.ok(item.compliance >= 0 && item.compliance <= 100, `${item.code} : conformité hors bornes`);
  });
  const exw = nominal.incoterms.find((item) => item.code === 'EXW');
  const ddp = nominal.incoterms.find((item) => item.code === 'DDP');
  assert.equal(exw.sellerTotal, 0);
  close(ddp.sellerTotal, nominal.costs.total);
});

test('pureté — deux exécutions donnent le même résultat', () => {
  const before = JSON.parse(JSON.stringify(SCENARIOS.nominal));
  const again = computeDossier(SCENARIOS.nominal);
  assert.deepEqual(SCENARIOS.nominal, before, 'la saisie ne doit pas être mutée');
  assert.deepEqual(again.costs, nominal.costs);
  assert.deepEqual(again.incoterms, nominal.incoterms);
  assert.deepEqual(again.anomalies, nominal.anomalies);
  assert.deepEqual(again.kpis, nominal.kpis);
});

test('CSV — livrable complet, séparateur et échappement', () => {
  const csv = deliverableCsv(nominal.steps[2], nominal);
  assert.ok(csv.startsWith('\uFEFF'), 'BOM Excel attendu');
  assert.ok(csv.includes('\r\n'));
  assert.ok(csv.includes('Livrable;L2'));
  assert.ok(csv.includes('ID-DOSSIER;EXP-MA-2026-001'));
  assert.ok(csv.includes('Incoterm recommandé'));
  assert.ok(!csv.includes('undefined'));
  assert.ok(csv.split('\r\n').length > 30);
  assert.equal(toCsv([['a;b', 'c"d']]), '\uFEFF"a;b";"c""d"');
});

test('CSV — journal horodaté', () => {
  const log = [{ at: '2026-11-25T10:00:00.000Z', dossier: 'EXP-MA-2026-001', type: 'calcul', label: 'Moteur exécuté', detail: '11 Incoterms' }];
  const csv = journalCsv(log);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('Horodatage;ID-DOSSIER;Type;Événement;Détail'));
  assert.ok(csv.includes('Moteur exécuté'));
});

test('JSON — livrable et dossier complets et sérialisables', () => {
  const validation = { at: '2026-11-25T11:00:00.000Z', by: 'Comité conformité (humain)' };
  const single = deliverableJson(nominal.steps[2], nominal, validation, '2026-11-25T12:00:00.000Z');
  assert.equal(single.genereLe, '2026-11-25T12:00:00.000Z');
  assert.equal(single.livrable.id, 'L2');
  assert.equal(single.livrable.statutAffiche, 'validé');
  assert.deepEqual(single.livrable.validation, validation);
  assert.equal(single.dossier.dossierId, 'EXP-MA-2026-001');

  const dossier = dossierJson(nominal, { validations: { L2: validation }, log: [{ at: 'x', dossier: 'EXP-MA-2026-001', type: 'export', label: 'test', detail: '' }] }, '2026-11-25T12:00:00.000Z');
  assert.equal(dossier.livrables.length, 7);
  assert.equal(dossier.incoterms.length, 11);
  assert.equal(dossier.referentiels.length, 9);
  assert.equal(dossier.journal.length, 1);
  assert.equal(dossier.livrables[2].statutAffiche, 'validé');
  assert.equal(dossier.livrables[0].statutAffiche, 'prêt');
  const parsed = JSON.parse(JSON.stringify(dossier));
  assert.equal(parsed.saisie.dossierId, 'EXP-MA-2026-001');
  assert.equal(parsed.recommandation.code, 'FCA');
});

test('impression — un livrable, le dossier complet et l’échappement HTML', () => {
  const step = nominal.steps[2];
  const html = printStepHtml(step, nominal, 'prêt');
  assert.ok(html.includes('class="print-step"'));
  assert.ok(html.includes('Contrôles de cohérence'));
  assert.ok(html.includes('Simulation pédagogique'));
  assert.ok(html.includes('L2'));

  const full = printDossierHtml(nominal);
  assert.equal((full.match(/class="print-step"/g) || []).length, 7);
  assert.ok(full.includes('Synthèse de l’opération'));
  assert.ok(full.includes('ID-DOSSIER'));

  const doc = printDocumentHtml({ title: 'Dossier test', body: full, dossierId: 'EXP-MA-2026-001', version: 'v1.0', generatedAt: '25/11/2026 12:00' });
  assert.ok(doc.includes('print-brand'));
  assert.ok(doc.includes('ExportFlow AI'));
  assert.ok(doc.includes('EXP-MA-2026-001 · v1.0'));
  assert.ok(doc.includes('Référentiels ADIL'));
  assert.equal((doc.match(/class="print-step"/g) || []).length, 7);

  const evil = printStepHtml({
    id: 'L2',
    title: '<script>alert(1)</script>',
    owner: 'test',
    objective: '<img src=x onerror=1>',
    checks: [],
    sections: [{ heading: '<b>Grille</b>', list: ['<svg onload=1>'] }],
    status: 'prêt',
  }, { input: { dossierId: 'X', version: 'v' } }, 'prêt');
  assert.ok(!evil.includes('<script>'));
  assert.ok(!evil.includes('<img src=x'));
  assert.ok(evil.includes('&lt;script&gt;'));
});

test('perturbé — les livrables restent complets malgré les blocages', () => {
  assert.equal(perturbe.steps.length, 7);
  perturbe.steps.forEach((step) => {
    assert.ok(step.checks.length > 0);
    assert.ok(step.sections.length > 0);
  });
  assert.ok(perturbe.steps[2].sections.some((section) => section.heading.includes('Comparateur des 11 Incoterms')));
  assert.ok(perturbe.steps[5].sections.some((section) => section.heading.includes('Matrice gravité')));
});
