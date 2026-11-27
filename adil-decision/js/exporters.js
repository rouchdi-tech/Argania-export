/** ADIL Décision — exports JSON, CSV et bulletin imprimable. */

import { DOC_STATUS, ROLES, roleLabel } from './data.js';
import { fmtDateTime, fmtMoney } from './engine.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

const docStatusLabel = (status) => DOC_STATUS[status]?.label || status;

export function download(filename, content, mime = 'application/json;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows) {
  const cell = (value) => {
    const text = String(value ?? '');
    return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(';')).join('\r\n')}`;
}

export function dossierJson(result, log = [], generatedAt = new Date().toISOString()) {
  return {
    outil: 'ADIL Décision — cockpit du circuit export',
    genereLe: generatedAt,
    avertissement: 'Démonstrateur pédagogique non affilié à l’ADII. Aucune déclaration déposée, aucun paiement exécuté.',
    dossier: result.dossier,
    synthese: {
      circuit: result.circuit,
      circuitLabel: result.circuitMeta.label,
      decision: result.decision.label,
      effect: result.decision.effect,
      reference: result.decision.reference,
      score: result.risk.score,
      completeness: result.completeness,
      slaHours: result.decision.slaHours,
      costMad: result.decision.costMad,
      deadline: result.decision.deadline,
    },
    documents: result.documents.map((doc) => ({
      id: doc.id, label: doc.label, required: doc.required, status: doc.status,
      owner: roleLabel(doc.owner), impact: doc.impact,
    })),
    actions: result.actions,
    rules: result.rules,
    timeline: result.timeline,
    journal: log,
  };
}

export function documentsCsv(result) {
  return toCsv([
    ['Dossier', result.dossier.id],
    ['Circuit', result.circuitMeta.label],
    ['Décision', result.decision.label],
    ['Référence', result.decision.reference],
    ['Score de risque', `${result.risk.score}/100`],
    ['Complétude', `${result.completeness} %`],
    [],
    ['Pièce', 'Régime', 'Propriétaire', 'Statut', 'Impact', 'Justification'],
    ...result.documents.map((doc) => [
      doc.label,
      doc.required ? (doc.always ? 'Obligatoire' : 'Conditionnel requis') : 'Non requis',
      roleLabel(doc.owner),
      docStatusLabel(doc.status),
      doc.impact,
      doc.reason,
    ]),
    [],
    ['Actions'],
    ['Acteur', 'Action', 'Priorité', 'Échéance'],
    ...result.actions.map((action) => [roleLabel(action.role), action.label, action.priority, action.deadline]),
  ]);
}

export function queueCsv(results) {
  return toCsv([
    ['ID-DOSSIER', 'Exportateur', 'Produit', 'Destination', 'Circuit', 'Score', 'Complétude', 'Décision', 'SLA (h)', 'Actions'],
    ...results.map((result) => [
      result.dossier.id,
      result.dossier.exporter,
      result.dossier.product,
      result.dossier.destination,
      result.circuitMeta.label,
      result.risk.score,
      `${result.completeness} %`,
      result.decision.label,
      result.decision.slaHours,
      result.actions.length,
    ]),
  ]);
}

export function decisionPrintHtml(result) {
  const dossier = result.dossier;
  const docs = result.documents.filter((doc) => doc.required);
  const triggeredRules = result.rules.filter((rule) => rule.triggered);
  const actionsByRole = ROLES
    .map((role) => ({ role, actions: result.actionsByRole[role.id] }))
    .filter((entry) => entry.actions.length);

  return `<div class="print-doc">
    <header class="print-head">
      <div>
        <span class="print-brand">ADIL Décision</span>
        <span class="print-sub">Cockpit du circuit export — Maroc</span>
      </div>
      <div class="print-id">${esc(result.decision.reference)}<br>${esc(fmtDateTime(new Date()))}</div>
    </header>

    <div class="print-title">
      <div>
        <p class="print-kicker">Bulletin de décision — simulation</p>
        <h1>${esc(result.decision.label)}</h1>
        <p class="print-effect">${esc(result.decision.effect)}</p>
      </div>
      <span class="print-circuit">${esc(result.circuitMeta.label)}</span>
    </div>

    <section class="print-section">
      <h2>Dossier ${esc(dossier.id)}</h2>
      <table class="print-kv"><tbody>
        <tr><th>Exportateur</th><td>${esc(dossier.exporter)}</td></tr>
        <tr><th>Importateur</th><td>${esc(dossier.importer)} — ${esc(dossier.destination)}</td></tr>
        <tr><th>Produit</th><td>${esc(dossier.product)}</td></tr>
        <tr><th>Espèce tarifaire</th><td>${esc(dossier.hs)}</td></tr>
        <tr><th>Régime</th><td>${esc(dossier.regime)}</td></tr>
        <tr><th>Valeur déclarée</th><td>${esc(fmtMoney(dossier.value, dossier.currency))}</td></tr>
        <tr><th>Incoterm / préférence</th><td>${esc(dossier.incoterm)} · ${esc(dossier.preference)}</td></tr>
        <tr><th>Score de risque</th><td>${result.risk.score}/100 · complétude ${result.completeness} %</td></tr>
        <tr><th>Échéance</th><td>${esc(fmtDateTime(result.decision.deadline))} (${result.decision.slaHours} h)</td></tr>
        <tr><th>Frais simulés</th><td>${esc(fmtMoney(result.decision.costMad))}</td></tr>
      </tbody></table>
    </section>

    <section class="print-section">
      <h2>Motifs de la décision</h2>
      <ul>${result.decision.rationale.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
    </section>

    <section class="print-section">
      <h2>Règles déclenchées</h2>
      ${triggeredRules.length ? `<table>
        <thead><tr><th>Règle</th><th>Détail</th></tr></thead>
        <tbody>${triggeredRules.map((rule) => `<tr>
          <td><strong>${esc(rule.id)}</strong> — ${esc(rule.label)}</td>
          <td>${esc(rule.detail)}</td>
        </tr>`).join('')}</tbody>
      </table>` : '<p>Aucune règle déclenchée.</p>'}
    </section>

    <section class="print-section">
      <h2>Pièces requises</h2>
      <table>
        <thead><tr><th>Pièce</th><th>Propriétaire</th><th>Statut</th><th>Impact</th></tr></thead>
        <tbody>${docs.map((doc) => `<tr>
          <td>${esc(doc.label)}</td>
          <td>${esc(roleLabel(doc.owner))}</td>
          <td>${esc(docStatusLabel(doc.status))}</td>
          <td>${doc.impact > 0 ? `+${doc.impact}` : '—'}</td>
        </tr>`).join('')}</tbody>
      </table>
    </section>

    <section class="print-section">
      <h2>Actions par acteur</h2>
      <table>
        <thead><tr><th>Acteur</th><th>Action attendue</th><th>Priorité</th><th>Échéance</th></tr></thead>
        <tbody>${actionsByRole.flatMap((entry) => entry.actions.map((action) => `<tr>
          <td>${esc(entry.role.label)}</td>
          <td>${esc(action.label)}</td>
          <td>${esc(action.priority)}</td>
          <td>${esc(action.deadline)}</td>
        </tr>`)).join('')}</tbody>
      </table>
    </section>

    <div class="print-sign">
      <div><span>Décision produite automatiquement par le moteur</span><strong>${esc(result.decision.reference)}</strong></div>
      <div><span>Visa du bureau (simulé)</span><strong>____________________</strong></div>
    </div>

    <footer class="print-foot">
      Démonstrateur pédagogique non affilié à l’ADII ni à la douane marocaine. Aucune DUM déposée, aucune quittance émise,
      aucun paiement exécuté. Les seuils, circuits et frais sont simulés et doivent être vérifiés par un expert.
    </footer>
  </div>`;
}
