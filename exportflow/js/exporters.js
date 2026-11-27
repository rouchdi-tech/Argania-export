/** Exports réels : JSON, CSV et vue d'impression. Aucune dépendance. */

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);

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

export function deliverableCsv(step, result) {
  const rows = [
    ['Livrable', step.id],
    ['Titre', step.title],
    ['ID-DOSSIER', result.input.dossierId],
    ['Version', result.input.version],
    ['Statut', step.status],
    ['Responsable', step.owner],
    ['Objectif', step.objective],
    [],
    ['Contrôles de cohérence'],
    ['Contrôle', 'Résultat', 'Détail'],
    ...step.checks.map((check) => [check.label, check.ok ? 'Conforme' : 'Alerte', check.detail || '']),
    [],
  ];
  step.sections.forEach((section) => {
    rows.push([section.heading]);
    if (section.columns) rows.push(section.columns);
    (section.rows || []).forEach((row) => rows.push(row));
    (section.list || []).forEach((item) => rows.push(['', item]));
    rows.push([]);
  });
  return toCsv(rows);
}

export function deliverableJson(step, result, validation = null, generatedAt = new Date().toISOString()) {
  return {
    outil: 'ExportFlow AI — Maroc & International',
    genereLe: generatedAt,
    gardeFous: 'Simulation pédagogique — document préparatoire, aucun dépôt officiel.',
    dossier: result.input,
    livrable: {
      ...step,
      statutAffiche: validation ? 'validé' : step.status,
      validation: validation || null,
    },
  };
}

export function dossierJson(result, { validations = {}, log = [] } = {}, generatedAt = new Date().toISOString()) {
  return {
    outil: 'ExportFlow AI — Maroc & International',
    genereLe: generatedAt,
    gardeFous: ['Simulation pédagogique', 'Aucun dépôt officiel', 'Aucun paiement ni contrat exécuté'],
    saisie: result.input,
    synthese: result.summary,
    incoterms: result.incoterms,
    recommandation: result.recommended,
    anomalies: result.anomalies,
    livrables: result.steps.map((step) => ({
      ...step,
      statutAffiche: validations[step.id] ? 'validé' : step.status,
      validation: validations[step.id] || null,
    })),
    referentiels: result.referentials,
    journal: log,
  };
}

export function journalCsv(log) {
  return toCsv([
    ['Horodatage', 'ID-DOSSIER', 'Type', 'Événement', 'Détail'],
    ...log.map((entry) => [entry.at, entry.dossier, entry.type, entry.label, entry.detail]),
  ]);
}

export function printDocumentHtml({ title, body, dossierId = '', version = '', generatedAt = '' }) {
  return `<div class="print-doc">
    <header class="print-head">
      <div><span class="print-brand">ExportFlow AI</span><span class="print-sub">Maroc &amp; International</span></div>
      <div class="print-id">${esc(dossierId)} · ${esc(version)}<br>${esc(generatedAt)}</div>
    </header>
    <h1>${esc(title)}</h1>
    ${body}
    <footer class="print-foot">
      Simulation pédagogique — document préparatoire. Aucune déclaration déposée, aucun paiement ni contrat exécuté.
      Référentiels ADIL, OMD et OMC simulés ; vérification experte obligatoire.
    </footer>
  </div>`;
}

export function printDossierHtml(result, statuses = {}) {
  const intro = `<section class="print-section"><h2>Synthèse de l’opération</h2>
    <table><tbody>
      <tr><th>Exportateur</th><td>${esc(result.input.company)}</td></tr>
      <tr><th>Acheteur</th><td>${esc(result.input.buyer)} — ${esc(result.input.country)}</td></tr>
      <tr><th>Produit</th><td>${esc(result.input.product)} · SH ${esc(result.input.hs)}</td></tr>
      <tr><th>Incoterm recommandé</th><td>${esc(result.recommended.code)} — ${esc(result.recommended.name)} (${esc(result.recommended.score)}/100)</td></tr>
      <tr><th>Coût total</th><td>${esc(result.costs.total.toFixed(2))} EUR · part exportateur ${esc(result.summary.sellerShare)} %</td></tr>
      <tr><th>Anomalies</th><td>${result.anomalies.length} dont ${result.summary.blockers} bloquante(s)</td></tr>
    </tbody></table>
  </section>`;
  return intro + result.steps
    .map((step) => printStepHtml(step, result, statuses[step.id] || step.status))
    .join('');
}

export function printStepHtml(step, result, displayStatus) {
  const sections = step.sections.map((section) => {
    let body = '';
    if (section.list) {
      body = `<ul>${section.list.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
    } else if (section.rows) {
      const head = section.columns
        ? `<thead><tr>${section.columns.map((col) => `<th>${esc(col)}</th>`).join('')}</tr></thead>`
        : '';
      const rows = section.rows.map((row) => `<tr>${row.map((cell, index) => (section.columns ? `<td>${esc(cell)}</td>` : index === 0 ? `<th scope="row">${esc(cell)}</th>` : `<td>${esc(cell)}</td>`)).join('')}</tr>`).join('');
      body = `<table>${head}<tbody>${rows}</tbody></table>`;
    }
    return `<section class="print-section"><h3>${esc(section.heading)}</h3>${body}</section>`;
  }).join('');

  const checks = step.checks.map((check) => `<li>${check.ok ? '✓' : '!'} ${esc(check.label)}${check.detail ? ` — ${esc(check.detail)}` : ''}</li>`).join('');

  return `
    <article class="print-step">
      <header class="print-step-head">
        <div><span class="print-code">${esc(step.id)}</span>
          <h2>${esc(step.title)}</h2></div>
        <span class="print-status">${esc(displayStatus)}</span>
      </header>
      <p class="print-meta">ID-DOSSIER ${esc(result.input.dossierId)} · ${esc(result.input.version)} · Responsable : ${esc(step.owner)}<br>
        ${esc(step.objective)}</p>
      <section class="print-section"><h3>Contrôles de cohérence</h3><ul class="print-checks">${checks}</ul></section>
      ${sections}
      <p class="print-meta">Simulation pédagogique — document préparatoire, sans dépôt officiel ni engagement financier.</p>
    </article>`;
}
