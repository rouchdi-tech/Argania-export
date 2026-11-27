/**
 * ExportFlow AI — interface.
 * L'interface affiche et met en forme ; elle ne calcule ni score ni statut.
 */

import { FIELD_GROUPS, SCENARIOS, MODES } from './data.js';
import { computeDossier, fmtMoney, fmtNumber, fmtDateTime } from './engine.js';
import {
  esc, download, deliverableCsv, deliverableJson, dossierJson,
  journalCsv, printDocumentHtml, printDossierHtml, printStepHtml,
} from './exporters.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const FIELD_LABELS = Object.fromEntries(
  FIELD_GROUPS.flatMap((group) => group.fields.map((field) => [field.key, field.label])),
);

const STEP_SHORT = {
  L0: 'Sourcing', L1: 'Conformité', L2: 'Logistique', L3: 'Douane', L4: 'Suivi', L5: 'Financement', L6: 'Performance',
};
const STATUS_CLASS = { 'prêt': 'is-ok', 'validé': 'is-valid', 'à vérifier': 'is-warn', 'bloqué': 'is-danger' };
const LOG_TYPES = {
  système: 'Système', saisie: 'Saisie', scénario: 'Scénario', calcul: 'Calcul',
  validation: 'Validation', export: 'Export', gouvernance: 'Gouvernance',
};

const state = {
  input: { ...SCENARIOS.nominal },
  scenario: 'nominal',
  result: null,
  validations: {},
  log: [],
  view: 'saisie',
  source: 'all',
  pillar: 'all',
  logFilter: 'all',
  open: { L2: true },
};

/* ------------------------------------------------------------------ utils */

let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-visible'), 2600);
}

function log(type, label, detail = '') {
  state.log.unshift({
    at: new Date().toISOString(),
    dossier: state.result?.input.dossierId || state.input.dossierId,
    type, label, detail,
  });
  if (state.log.length > 250) state.log.length = 250;
  renderJournal();
}

function readValue(element) {
  if (element.type === 'number') return element.value === '' ? 0 : Number(element.value);
  return element.value;
}

function shortValue(value) {
  const text = String(value ?? '');
  return text.length > 90 ? `${text.slice(0, 87)}…` : text;
}

function clearValidations(reason) {
  if (!Object.keys(state.validations).length) return false;
  state.validations = {};
  log('gouvernance', 'Validations réinitialisées', reason);
  return true;
}

let refreshTimer;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, 140);
}

/* --------------------------------------------------------------- rendering */

function refresh() {
  state.result = computeDossier(state.input);
  renderHeader();
  renderKpis();
  renderIncoterms();
  renderReferentiels();
  renderChain();
  renderJournal();
}

function renderHeader() {
  const r = state.result;
  if (!r) return;
  $('#dossier-pill').textContent = r.input.dossierId;
  $('#version-pill').textContent = r.input.version;
  const total = r.anomalies.length;
  const pill = $('#anomaly-pill');
  pill.textContent = `${total} anomalie${total > 1 ? 's' : ''}`;
  pill.className = `pill ${r.summary.blockers ? 'pill-danger' : total ? 'pill-warn' : 'pill-ok'}`;
}

function renderKpis() {
  const r = state.result;
  if (!r) return;
  const validated = Object.keys(state.validations).length;
  const blockers = r.anomalies.filter((a) => a.severity === 'bloquante').length;
  const items = [
    { label: 'Incoterm recommandé', value: r.recommended.code, note: `${r.recommended.name} · score ${fmtNumber(r.recommended.score, 1)}/100`, tone: 'brand' },
    { label: 'Coût total de l’opération', value: fmtMoney(r.costs.total, 'EUR', 0), note: `Part exportateur ${fmtNumber(r.summary.sellerShare, 1)} %`, tone: '' },
    { label: 'Anomalies détectées', value: String(r.anomalies.length), note: `${blockers} bloquante(s) · ${r.summary.majors} majeure(s)`, tone: blockers ? 'danger' : r.anomalies.length ? 'warn' : 'ok' },
    { label: 'Empreinte CO₂e', value: `${fmtNumber(r.co2)} kg`, note: `Objectif déclaré ${fmtNumber(r.input.co2Target)} %`, tone: '' },
    { label: 'Livrables validés', value: `${validated}/7`, note: 'Validation humaine horodatée', tone: validated === 7 ? 'ok' : '' },
    { label: 'Points de contrôle', value: String(r.summary.applicablePoints), note: 'ADIL · OMD · OMC', tone: '' },
  ];
  $('#kpis').innerHTML = items.map((item) => `
    <div class="kpi ${item.tone ? `kpi-${item.tone}` : ''}">
      <span class="kpi-label">${esc(item.label)}</span>
      <strong>${esc(item.value)}</strong>
      <small>${esc(item.note)}</small>
    </div>`).join('');
}

/* ------------------------------------------------------------------- form */

function normalizeOptions(field) {
  if (!field.options) return [];
  if (typeof field.options[0] === 'string') return field.options.map((value) => ({ value, label: value }));
  return field.options;
}

function fieldMarkup(field) {
  const value = state.input[field.key] ?? '';
  const id = `f-${field.key}`;
  const common = `id="${id}" data-key="${field.key}"`;
  let control = '';
  if (field.type === 'select') {
    const options = normalizeOptions(field);
    control = `<select ${common}>${options.map((option) => `<option value="${esc(option.value)}"${String(option.value) === String(value) ? ' selected' : ''}>${esc(option.label)}</option>`).join('')}</select>`;
  } else if (field.type === 'textarea') {
    control = `<textarea ${common} rows="2" placeholder="${esc(field.example || '')}">${esc(value)}</textarea>`;
  } else {
    const min = field.min !== undefined ? ` min="${field.min}"` : '';
    const max = field.max !== undefined ? ` max="${field.max}"` : '';
    const step = field.step !== undefined ? ` step="${field.step}"` : '';
    control = `<input ${common} type="${field.type}" value="${esc(value)}" placeholder="${esc(field.example || '')}"${min}${max}${step}>`;
  }
  return `<div class="field ${field.type === 'textarea' ? 'field-wide' : ''}">
    <label for="${id}">${esc(field.label)}${field.required ? ' <span class="req-star" aria-hidden="true">*</span>' : ''}</label>
    ${control}
    <p class="hint">${esc(field.hint || '')}${field.example ? ` <span class="example">ex. ${esc(field.example)}</span>` : ''}</p>
  </div>`;
}

function renderForm() {
  $('#form').innerHTML = FIELD_GROUPS.map((group) => `
    <fieldset class="card form-card">
      <legend>${esc(group.title)}</legend>
      <p class="group-caption">${esc(group.caption)}</p>
      <div class="fields">${group.fields.map(fieldMarkup).join('')}</div>
    </fieldset>`).join('');
}

function renderDictionary() {
  $('#dictionary').innerHTML = `
    <div class="card dict-card">
      <h2>Dictionnaire des champs</h2>
      <p class="muted">Chaque champ est typé, documenté et repris tel quel dans les livrables et les exports.</p>
      ${FIELD_GROUPS.map((group, index) => `
        <details class="dict-group"${index === 0 ? ' open' : ''}>
          <summary>${esc(group.title)} <span>${group.fields.length} champs</span></summary>
          ${group.fields.map((field) => `
            <div class="dict-field">
              <div class="dict-key"><code>${esc(field.key)}</code> <span class="dict-type">${esc(field.type)}</span>${field.required ? ' <span class="dict-req">requis</span>' : ''}</div>
              <p>${esc(field.hint || '')}</p>
              ${field.example ? `<p class="example">Exemple : ${esc(field.example)}</p>` : ''}
            </div>`).join('')}
        </details>`).join('')}
    </div>
    <div class="card note-card">
      <h3>Deux jeux prêts à démontrer</h3>
      <p><strong>Nominal</strong> — dossier complet, cohérent, maritime, L/C. Tous les livrables sont calculés sans blocage.</p>
      <p><strong>Perturbé</strong> — SH incomplet, FOB imposé en aérien, poids inversés, preuve d’origine absente. Le moteur alerte et bloque ce qui doit l’être.</p>
      <p class="muted">Corriger un champ réinitialise les validations et régénère les 7 livrables sous le même ID-DOSSIER.</p>
    </div>`;
}

/* --------------------------------------------------------------- incoterms */

function renderIncoterms() {
  const r = state.result;
  if (!r) return;
  const rec = r.recommended;
  const sellerShare = r.costs.total ? (rec.sellerTotal / r.costs.total) * 100 : 0;
  const maxCost = Math.max(...r.incoterms.map((item) => item.sellerTotal), 1);

  let banner = '';
  if (r.imposed) {
    if (r.imposedIncompatible) {
      banner = `<div class="banner banner-danger">
        <strong>Incompatibilité modale bloquante — ${esc(r.imposed.code)}</strong>
        <p>${esc(r.imposed.alerts.find((a) => a.level === 'bloquante')?.text || '')}</p>
        <p>Recommandation du moteur : <strong>${esc(rec.code)}</strong> (${fmtNumber(rec.score, 1)}/100).</p>
      </div>`;
    } else if (r.imposed.code !== rec.code) {
      banner = `<div class="banner banner-info">
        <strong>Incoterm visé : ${esc(r.imposed.code)} (${fmtNumber(r.imposed.score, 1)}/100)</strong>
        <p>Le moteur recommande <strong>${esc(rec.code)}</strong> (${fmtNumber(rec.score, 1)}/100) : coût exportateur ${fmtMoney(rec.sellerTotal, 'EUR', 0)} contre ${fmtMoney(r.imposed.sellerTotal, 'EUR', 0)}, exposition au risque ${rec.riskExposure} contre ${r.imposed.riskExposure}.</p>
      </div>`;
    } else {
      banner = `<div class="banner banner-ok"><strong>Incoterm visé aligné sur la recommandation : ${esc(rec.code)}</strong>
        <p>Le choix négocié correspond au meilleur score du moteur.</p></div>`;
    }
  }

  const bars = r.incoterms.slice().sort((a, b) => a.code.localeCompare(b.code)).map((item) => `
    <div class="bar-row ${item.code === rec.code ? 'is-hi' : ''}">
      <span class="bar-label">${esc(item.code)}</span>
      <div class="bar"><i style="width:${(item.sellerTotal / maxCost * 100).toFixed(1)}%"></i></div>
      <span class="bar-value">${fmtMoney(item.sellerTotal, 'EUR', 0)}</span>
    </div>`).join('');

  const top = r.incoterms.slice(0, 3).map((item) => `
    <li class="top-item">
      <span class="rank">${item.rank}</span>
      <div><strong>${esc(item.code)}</strong> ${esc(item.name)}<span class="score">${fmtNumber(item.score, 1)}</span>
        <p>${esc(item.note)}</p></div>
    </li>`).join('');

  const comparison = r.incoterms.map((item) => {
    const isRec = item.code === rec.code;
    const isImposed = r.input.incotermVise === item.code;
    const blocking = item.alerts.some((alert) => alert.level === 'bloquante');
    const badge = isRec
      ? '<span class="status is-valid">Recommandé</span>'
      : isImposed
        ? '<span class="status is-imposed">Visé</span>'
        : blocking
          ? '<span class="status is-danger">Alerte</span>'
          : '<span class="muted">—</span>';
    return `<tr class="${isRec ? 'is-rec' : ''}${isImposed ? ' is-imposed' : ''}">
      <td>${item.rank}</td>
      <td><strong>${esc(item.code)}</strong><span class="cell-sub">${esc(item.name)}</span></td>
      <td>${esc(item.group)}</td>
      <td class="num"><b>${fmtNumber(item.score, 1)}</b></td>
      <td class="num">${fmtMoney(item.sellerTotal, 'EUR', 0)}</td>
      <td class="num">${item.riskExposure}</td>
      <td class="num">${item.fit}</td>
      <td class="num">${item.compliance}</td>
      <td>${badge}</td>
    </tr>`;
  }).join('');

  const costRows = r.costs.lines.map((line) => {
    const seller = rec.sellerLines.includes(line.id);
    return `<tr>
      <td>${esc(line.label)}</td>
      <td class="num">${fmtMoney(line.amount, 'EUR', 2)}</td>
      <td class="num">${fmtNumber((line.amount / r.costs.total) * 100, 1)} %</td>
      <td><span class="payer ${seller ? 'is-seller' : 'is-buyer'}">${seller ? 'Exportateur' : 'Acheteur'}</span></td>
    </tr>`;
  }).join('');

  const responsibilityRows = r.costs.lines.map((line) => {
    const seller = rec.sellerLines.includes(line.id);
    return `<tr><td>${esc(line.label)}</td><td class="center">${seller ? '✓' : ''}</td><td class="center">${seller ? '' : '✓'}</td></tr>`;
  }).join('');

  const documents = rec.documents.map((doc) => `
    <tr>
      <td>${esc(doc.label)}</td>
      <td><span class="regime ${doc.regime === 'Obligatoire' ? 'is-mandatory' : 'is-conditional'}">${esc(doc.regime)}</span></td>
      <td>${esc(doc.step)}</td>
      <td>${esc(doc.reason)}</td>
    </tr>`).join('');

  const alerts = rec.alerts.map((alert) => `
    <div class="alert alert-${alert.level === 'bloquante' ? 'danger' : 'warn'}">
      <span class="alert-level">${esc(alert.level)}</span>${esc(alert.text)}
    </div>`).join('');

  $('#incoterms-view').innerHTML = `
    <div class="view-head">
      <div>
        <p class="eyebrow">Étape 2 · L2</p>
        <h1>Optimisation Incoterms 2020</h1>
        <p class="lede">Onze Incoterms évalués sur le coût, le risque, l’adéquation stratégique et la compatibilité modale.
          Le calcul est déterministe ; la justification est produite à partir des mêmes chiffres.</p>
      </div>
      <div class="head-note">
        <span class="badge badge-info">${esc(MODES[r.input.mode])}</span>
        <p>Transfert des risques, coûts et responsabilités sont issus des règles du cas retenu.</p>
      </div>
    </div>
    ${banner}
    <section class="rec-card">
      <div class="rec-main">
        <p class="eyebrow">Incoterm recommandé</p>
        <div class="rec-title">
          <span class="rec-code">${esc(rec.code)}</span>
          <div><h2>${esc(rec.name)}</h2><p class="muted">${esc(rec.group)} · ${rec.seaOnly ? 'maritime uniquement' : 'tous modes de transport'} · ${esc(rec.transfer)}</p></div>
        </div>
        <ul class="rationale">${rec.rationale.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
        ${alerts ? `<div class="alerts">${alerts}</div>` : ''}
      </div>
      <div class="rec-side">
        <div class="ring" style="--score:${rec.score}">
          <div class="ring-inner"><strong>${fmtNumber(rec.score, 1)}</strong><span>/100</span></div>
        </div>
        <dl class="metrics">
          <div><dt>Coût exportateur</dt><dd>${fmtMoney(rec.sellerTotal, 'EUR', 0)}</dd></div>
          <div><dt>Coût acheteur</dt><dd>${fmtMoney(rec.buyerTotal, 'EUR', 0)}</dd></div>
          <div><dt>Exposition au risque</dt><dd>${rec.riskExposure}/100</dd></div>
          <div><dt>Adéquation stratégique</dt><dd>${rec.fit}/100</dd></div>
          <div><dt>Conformité modale</dt><dd>${rec.compliance}/100</dd></div>
        </dl>
        <div class="split-labels"><span>Exportateur ${fmtNumber(sellerShare, 1)} %</span><span>Acheteur ${fmtNumber(100 - sellerShare, 1)} %</span></div>
        <div class="split"><i class="seller" style="width:${sellerShare.toFixed(1)}%"></i><i class="buyer"></i></div>
      </div>
    </section>

    <div class="grid2">
      <section class="card">
        <div class="card-head"><h2>Coût supporté par l’exportateur</h2><span class="pill pill-ghost">11 Incoterms</span></div>
        <div class="bars">${bars}</div>
        <p class="muted small">Le coût n’est qu’un axe : le score global pondère coût 30 %, risque 30 %, adéquation 30 %, conformité 10 %.</p>
      </section>
      <section class="card">
        <div class="card-head"><h2>Trois meilleurs scores</h2></div>
        <ol class="top-list">${top}</ol>
      </section>
    </div>

    <section class="card">
      <div class="card-head">
        <h2>Comparateur des 11 Incoterms 2020</h2>
        <span class="muted small">Coût exportateur en EUR · risque et adéquation sur 100</span>
      </div>
      <div class="table-wrap">
        <table class="comparison">
          <thead><tr><th>Rang</th><th>Incoterm</th><th>Groupe</th><th>Score</th><th>Coût exportateur</th><th>Risque</th><th>Adéquation</th><th>Conformité</th><th>Statut</th></tr></thead>
          <tbody>${comparison}</tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h2>Décomposition des coûts — ${esc(rec.code)}</h2><span class="pill pill-ghost">Total ${fmtMoney(r.costs.total, 'EUR', 0)}</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Poste</th><th>Montant</th><th>Part</th><th>Payé par</th></tr></thead>
          <tbody>${costRows}
            <tr class="total-row"><td>Total de l’opération</td><td class="num">${fmtMoney(r.costs.total, 'EUR', 2)}</td><td class="num">100 %</td><td></td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <div class="grid2">
      <section class="card">
        <div class="card-head"><h2>Matrice des responsabilités</h2><span class="pill pill-ghost">${esc(rec.code)}</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Poste</th><th class="center">Exportateur</th><th class="center">Acheteur</th></tr></thead>
            <tbody>
              <tr><td>Emballage et marquage</td><td class="center">✓</td><td class="center"></td></tr>
              ${responsibilityRows}
              <tr><td>Transfert des risques</td><td colspan="2">${esc(rec.transfer)}</td></tr>
            </tbody>
          </table>
        </div>
        <p class="muted small">Déchargement à destination : ${rec.sellerLines.includes(7) ? 'exportateur' : 'acheteur'} · assurance : ${rec.sellerLines.includes(5) ? 'exportateur (obligatoire)' : 'acheteur'}.</p>
      </section>
      <section class="card">
        <div class="card-head"><h2>Pièces à renseigner pour ${esc(rec.code)}</h2><span class="pill pill-ghost">${rec.documents.length} pièces</span></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Pièce</th><th>Régime</th><th>Étape</th><th>Pourquoi</th></tr></thead>
            <tbody>${documents}</tbody>
          </table>
        </div>
        <p class="muted small">La liste évolue avec l’Incoterm et la famille produit : assurance sous CIF/CIP, B/L en maritime, CPNP en cosmétique UE, certificat sanitaire en agroalimentaire.</p>
      </section>
    </div>`;
}

/* ------------------------------------------------------------ référentiels */

function renderReferentiels() {
  const r = state.result;
  if (!r) return;
  const sources = ['all', 'ADIL', 'OMD', 'OMC'];
  const pillars = ['all', 'Juridique', 'Économique', 'Environnemental'];
  const visible = r.referentials.filter((cell) =>
    (state.source === 'all' || cell.source === state.source)
    && (state.pillar === 'all' || cell.pillar === state.pillar));
  const points = visible.reduce((sum, cell) => sum + cell.points.filter((point) => point.applies).length, 0);

  $('#ref-filters').innerHTML = `
    <div class="chipgroup" role="group" aria-label="Filtrer par source">
      ${sources.map((source) => `<button type="button" class="chip${state.source === source ? ' is-active' : ''}" data-source="${source}">${source === 'all' ? 'Toutes les sources' : source}</button>`).join('')}
    </div>
    <div class="chipgroup" role="group" aria-label="Filtrer par pilier">
      ${pillars.map((pillar) => `<button type="button" class="chip${state.pillar === pillar ? ' is-active' : ''}" data-pillar="${pillar}">${pillar === 'all' ? 'Tous les piliers' : pillar}</button>`).join('')}
    </div>
    <span class="filter-count">${visible.length} fiche(s) · ${points} point(s) appliqué(s) au dossier</span>`;

  $('#ref-grid').innerHTML = visible.map((cell) => {
    const applied = cell.points.filter((point) => point.applies).length;
    return `<article class="card ref-card src-${cell.source.toLowerCase()}">
      <div class="ref-head">
        <span class="source source-${cell.source.toLowerCase()}">${esc(cell.source)}</span>
        <span class="pill pill-ghost">${esc(cell.pillar)}</span>
      </div>
      <h3>${esc(cell.title)}</h3>
      <ul class="ref-points">
        ${cell.points.map((point) => `<li class="${point.applies ? 'applies' : ''}">
          <span class="dot" aria-hidden="true"></span>
          <span>${esc(point.text)}${point.applies ? ' <span class="tag">Dossier</span>' : ''}</span>
        </li>`).join('')}
      </ul>
      <footer class="ref-foot">${applied}/${cell.points.length} point(s) lié(s) au dossier courant</footer>
    </article>`;
  }).join('');
}

/* ------------------------------------------------------------------ chaîne */

function sectionMarkup(section) {
  const heading = `<h4>${esc(section.heading)}</h4>`;
  if (section.list) {
    return `<div class="step-section">${heading}<ul class="bullets">${section.list.map((item) => `<li>${esc(item)}</li>`).join('')}</ul></div>`;
  }
  if (!section.rows || !section.rows.length) return '';
  if (section.columns) {
    return `<div class="step-section">${heading}<div class="table-wrap"><table>
      <thead><tr>${section.columns.map((column) => `<th>${esc(column)}</th>`).join('')}</tr></thead>
      <tbody>${section.rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div></div>`;
  }
  return `<div class="step-section">${heading}<div class="table-wrap"><table class="kv"><tbody>
    ${section.rows.map((row) => `<tr><th scope="row">${esc(row[0])}</th><td>${esc(row[1])}</td></tr>`).join('')}
  </tbody></table></div></div>`;
}

function stepMarkup(step) {
  const validated = state.validations[step.id];
  const status = validated ? 'validé' : step.status;
  const open = Boolean(state.open[step.id]);
  const anomalies = step.anomalies.map((anomaly) => `
    <div class="anomaly ${anomaly.severity === 'bloquante' ? 'is-danger' : anomaly.severity === 'majeure' ? 'is-warn' : 'is-muted'}">
      <span class="anomaly-id">${esc(anomaly.id)}</span>
      <span>${esc(anomaly.message)}</span>
      <em>${esc(anomaly.rule)}</em>
    </div>`).join('');
  const checks = step.checks.map((check) => `
    <li class="${check.ok ? 'ok' : 'ko'}"><span class="check-mark" aria-hidden="true">${check.ok ? '✓' : '!'}</span>
      <span>${esc(check.label)}${check.detail ? ` <em>${esc(check.detail)}</em>` : ''}</span></li>`).join('');

  return `<article class="step-card${open ? ' is-open' : ''}" id="step-${step.id}">
    <button type="button" class="step-head" data-toggle="${step.id}" aria-expanded="${open}">
      <span class="step-id">${esc(step.id)}</span>
      <span class="step-titles">
        <strong>${esc(step.title)}</strong>
        <small>${esc(step.owner)} · ${esc(step.objective)}</small>
      </span>
      <span class="status ${STATUS_CLASS[status]}">${esc(status)}</span>
      <span class="chev" aria-hidden="true">▾</span>
    </button>
    <div class="step-body">
      ${anomalies ? `<div class="anomalies">${anomalies}</div>` : ''}
      <ul class="checks">${checks}</ul>
      ${step.sections.map(sectionMarkup).join('')}
      ${validated ? `<p class="validated-line">✓ Validé le ${esc(fmtDateTime(new Date(validated.at)))} par ${esc(validated.by)}</p>` : ''}
      <div class="step-actions">
        <button type="button" class="btn btn-primary" data-validate="${step.id}"${step.status === 'bloqué' ? ' disabled title="Anomalies bloquantes : corriger les entrées avant validation."' : ''}>Valider ${esc(step.id)}</button>
        <button type="button" class="btn" data-export="${step.id}" data-format="json">JSON</button>
        <button type="button" class="btn" data-export="${step.id}" data-format="csv">CSV</button>
        <button type="button" class="btn" data-print="${step.id}">Imprimer / PDF</button>
        ${validated ? `<button type="button" class="btn btn-ghost" data-unvalidate="${step.id}">Retirer la validation</button>` : ''}
      </div>
    </div>
  </article>`;
}

function renderChain() {
  const r = state.result;
  if (!r) return;
  $('#chain-strip').innerHTML = r.steps.map((step) => {
    const status = state.validations[step.id] ? 'validé' : step.status;
    return `<button type="button" class="chain-chip ${STATUS_CLASS[status]}" data-toggle="${step.id}">
      <span>${esc(step.id)}</span><strong>${esc(STEP_SHORT[step.id])}</strong><em>${esc(status)}</em>
    </button>`;
  }).join('');
  $('#steps').innerHTML = r.steps.map(stepMarkup).join('');
}

/* ----------------------------------------------------------------- journal */

function renderJournal() {
  if (!state.result) return;
  const r = state.result;
  const entries = state.logFilter === 'all' ? state.log : state.log.filter((entry) => entry.type === state.logFilter);
  const validated = Object.keys(state.validations).length;

  $('#journal-counters').innerHTML = [
    ['Entrées de journal', state.log.length, 'Horodatées et rattachées au dossier'],
    ['Validations humaines', `${validated}/7`, 'Réinitialisées à chaque modification'],
    ['Exports produits', state.log.filter((entry) => entry.type === 'export').length, 'JSON · CSV · impression'],
    ['Anomalies bloquantes', r.summary.blockers, `${r.anomalies.length} anomalie(s) au total`],
  ].map(([label, value, note]) => `<div class="counter"><span>${esc(label)}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`).join('');

  $('#export-card').innerHTML = `
    <div class="card-head"><h2>Exports du dossier</h2><span class="pill pill-ghost">${esc(r.input.dossierId)}</span></div>
    <p class="muted small">Le JSON contient la saisie, les 11 Incoterms, les 7 livrables, les référentiels et le journal. Le CSV s’ouvre directement dans un tableur.</p>
    <div class="export-actions">
      <button type="button" class="btn btn-primary" data-full-json>JSON complet</button>
      <button type="button" class="btn" data-log-csv>CSV du journal</button>
      <button type="button" class="btn" data-print-all>Imprimer le dossier / PDF</button>
    </div>`;

  $('#log-filters').innerHTML = ['all', ...Object.keys(LOG_TYPES)].map((type) => `
    <button type="button" class="chip${state.logFilter === type ? ' is-active' : ''}" data-logtype="${type}">${type === 'all' ? 'Tout' : LOG_TYPES[type]}</button>`).join('');

  $('#journal-table').innerHTML = entries.length ? `
    <div class="table-wrap">
      <table class="log-table">
        <thead><tr><th>Horodatage</th><th>ID-DOSSIER</th><th>Type</th><th>Événement</th><th>Détail</th></tr></thead>
        <tbody>${entries.map((entry) => `<tr>
          <td class="nowrap">${esc(fmtDateTime(new Date(entry.at)))}</td>
          <td class="nowrap"><code>${esc(entry.dossier)}</code></td>
          <td><span class="log-type log-${esc(entry.type)}">${esc(LOG_TYPES[entry.type] || entry.type)}</span></td>
          <td>${esc(entry.label)}</td>
          <td class="muted">${esc(entry.detail)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>` : '<p class="empty">Aucune entrée pour ce filtre.</p>';

  $('#guards').innerHTML = [
    ['Calcul déterministe', 'Les scores, coûts, statuts et anomalies sont produits par des règles explicites, rejouables à entrée identique. Aucune IA ne calcule ni ne décide.', 'Déterministe'],
    ['Aucun dépôt officiel', 'La fiche douanière est préparatoire : aucune DUM transmise à l’ADII, aucun droit payé, aucun document officiel émis.', 'Garde-fou'],
    ['Référentiels simulés', 'ADIL, OMD et OMC sont modélisés comme des sources structurées. Toute démarche réelle exige une vérification experte et les portails officiels.', 'Simulation'],
  ].map(([title, text, tag]) => `
    <article class="card guard-card">
      <span class="pill pill-ghost">${esc(tag)}</span>
      <h3>${esc(title)}</h3>
      <p>${esc(text)}</p>
    </article>`).join('');
}

/* ----------------------------------------------------------------- actions */

function showView(name) {
  state.view = name;
  $$('.view').forEach((view) => view.classList.toggle('is-active', view.id === `view-${name}`));
  $$('#viewnav button').forEach((button) => button.classList.toggle('is-active', button.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateScenarioButtons() {
  $$('[data-scenario]').forEach((button) => {
    button.classList.toggle('is-active', button.dataset.scenario === state.scenario);
  });
}

function loadScenario(name) {
  state.scenario = name;
  state.input = { ...SCENARIOS[name] };
  state.validations = {};
  state.open = { L2: true };
  renderForm();
  updateScenarioButtons();
  refresh();
  log('scénario', `Jeu « ${name === 'nominal' ? 'nominal' : 'perturbé'} » chargé`, name === 'nominal'
    ? 'Données complètes et cohérentes ; chaîne régénérée.'
    : 'SH incomplet, FOB imposé en aérien, poids inversés, preuve d’origine absente.');
  toast(name === 'nominal' ? 'Cas nominal chargé' : 'Cas perturbé chargé');
}

function validateStep(id) {
  const step = state.result.steps.find((item) => item.id === id);
  if (!step || step.status === 'bloqué') {
    toast('Validation impossible : anomalies bloquantes à corriger.');
    return;
  }
  state.validations[id] = { at: new Date().toISOString(), by: 'Comité conformité (humain)' };
  log('validation', `Livrable ${id} validé`, `${step.title} — validation humaine horodatée.`);
  renderChain();
  renderKpis();
  toast(`${id} validé et horodaté`);
}

function exportDeliverable(id, format) {
  const step = state.result.steps.find((item) => item.id === id);
  if (!step) return;
  const dossier = state.result.input.dossierId;
  if (format === 'json') {
    download(`${dossier}_${id}.json`, JSON.stringify(deliverableJson(step, state.result, state.validations[id] || null), null, 2));
  } else {
    download(`${dossier}_${id}.csv`, deliverableCsv(step, state.result), 'text/csv;charset=utf-8');
  }
  log('export', `Export ${format.toUpperCase()} — ${id}`, step.title);
  toast(`Export ${format.toUpperCase()} téléchargé`);
}

function statusFor(step) {
  return state.validations[step.id] ? 'validé' : step.status;
}

function printDocument(title, body) {
  const r = state.result;
  $('#print-root').innerHTML = printDocumentHtml({
    title,
    body,
    dossierId: r.input.dossierId,
    version: r.input.version,
    generatedAt: fmtDateTime(new Date()),
  });
  const cleanup = () => {
    $('#print-root').innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}

function printDeliverable(id) {
  const step = state.result.steps.find((item) => item.id === id);
  if (!step) return;
  printDocument(`${step.id} — ${step.title}`, printStepHtml(step, state.result, statusFor(step)));
  log('export', `Vue d’impression — ${id}`, step.title);
}

function printDossier() {
  const r = state.result;
  const statuses = Object.fromEntries(r.steps.map((step) => [step.id, statusFor(step)]));
  printDocument('Dossier d’exportation complet', printDossierHtml(r, statuses));
  log('export', 'Vue d’impression — dossier complet', '7 livrables et synthèse');
}

function exportFullJson() {
  const r = state.result;
  download(`${r.input.dossierId}_dossier.json`, JSON.stringify(dossierJson(r, { validations: state.validations, log: state.log }), null, 2));
  log('export', 'Export JSON — dossier complet', 'Saisie, 11 Incoterms, 7 livrables, référentiels, journal');
  toast('JSON complet téléchargé');
}

function exportLogCsv() {
  const dossier = state.result.input.dossierId;
  download(`${dossier}_journal.csv`, journalCsv(state.log), 'text/csv;charset=utf-8');
  log('export', 'Export CSV — journal d’exécution', `${state.log.length} entrées`);
  toast('CSV du journal téléchargé');
}

/* -------------------------------------------------------------------- boot */

function onFieldInput(event) {
  const element = event.target.closest('[data-key]');
  if (!element) return;
  state.input[element.dataset.key] = readValue(element);
  state.scenario = 'custom';
  updateScenarioButtons();
  clearValidations('Entrée modifiée — les validations humaines doivent être rejouées.');
  scheduleRefresh();
}

function onFieldChange(event) {
  const element = event.target.closest('[data-key]');
  if (!element) return;
  const key = element.dataset.key;
  state.input[key] = readValue(element);
  log('saisie', `Champ « ${FIELD_LABELS[key] || key} » modifié`, shortValue(state.input[key]));
  refresh();
}

function handleChainClick(event) {
  const toggle = event.target.closest('[data-toggle]');
  if (toggle) {
    const id = toggle.dataset.toggle;
    if (toggle.classList.contains('chain-chip')) {
      state.open[id] = true;
      renderChain();
      document.getElementById(`step-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      state.open[id] = !state.open[id];
      renderChain();
    }
    return;
  }
  const validate = event.target.closest('[data-validate]');
  if (validate) { validateStep(validate.dataset.validate); return; }
  const unvalidate = event.target.closest('[data-unvalidate]');
  if (unvalidate) {
    const id = unvalidate.dataset.unvalidate;
    delete state.validations[id];
    log('gouvernance', `Validation retirée — ${id}`, 'Le livrable redevient non validé.');
    renderChain();
    renderKpis();
    return;
  }
  const exportButton = event.target.closest('[data-export]');
  if (exportButton) { exportDeliverable(exportButton.dataset.export, exportButton.dataset.format); return; }
  const printButton = event.target.closest('[data-print]');
  if (printButton) printDeliverable(printButton.dataset.print);
}

function bindEvents() {
  $('#viewnav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (button) showView(button.dataset.view);
  });

  $$('[data-scenario]').forEach((button) => {
    button.addEventListener('click', () => loadScenario(button.dataset.scenario));
  });

  $('#reset').addEventListener('click', () => {
    state.log = [];
    state.logFilter = 'all';
    loadScenario('nominal');
    seedLog();
    renderJournal();
    toast('Cas fil rouge rechargé');
  });

  $('#form').addEventListener('input', onFieldInput);
  $('#form').addEventListener('change', onFieldChange);

  $('#ref-filters').addEventListener('click', (event) => {
    const button = event.target.closest('[data-source], [data-pillar]');
    if (!button) return;
    if (button.dataset.source) state.source = button.dataset.source;
    if (button.dataset.pillar) state.pillar = button.dataset.pillar;
    renderReferentiels();
  });

  $('#view-chaine').addEventListener('click', handleChainClick);

  $('#view-journal').addEventListener('click', (event) => {
    const filter = event.target.closest('[data-logtype]');
    if (filter) {
      state.logFilter = filter.dataset.logtype;
      renderJournal();
      return;
    }
    if (event.target.closest('[data-full-json]')) { exportFullJson(); return; }
    if (event.target.closest('[data-log-csv]')) { exportLogCsv(); return; }
    if (event.target.closest('[data-print-all]')) printDossier();
  });
}

function seedLog() {
  const r = state.result;
  if (!r) return;
  const base = Date.now();
  const entries = [
    ['gouvernance', 'Garde-fous actifs', 'Simulation pédagogique — aucun dépôt officiel, aucun paiement, aucune assurance souscrite.'],
    ['calcul', 'Moteur exécuté', `11 Incoterms évalués · 7 livrables générés · ${r.summary.applicablePoints} points de contrôle liés au dossier.`],
    ['système', 'Dossier initialisé', `Cas fil rouge ${r.input.dossierId} — ${r.input.company}.`],
  ];
  state.log = entries.map(([type, label, detail], index) => ({
    at: new Date(base + index * 1000).toISOString(),
    dossier: r.input.dossierId,
    type, label, detail,
  })).reverse();
}

function boot() {
  bindEvents();
  renderForm();
  renderDictionary();
  updateScenarioButtons();
  refresh();
  seedLog();
  renderJournal();
}

boot();
