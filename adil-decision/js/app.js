/**
 * ADIL Décision — interface du cockpit.
 * L'interface affiche la décision calculée par le moteur ; elle ne ré-arbitre rien.
 */

import {
  CIRCUITS, DOC_STATUS, DOSSIERS, PROCEDURES, ROLES, RULES_CATALOGUE, rebaseFiledAt, roleLabel,
} from './data.js';
import { computeQueue, fmtDateTime, fmtMoney, THRESHOLDS } from './engine.js';
import { STORAGE_KEY, MAX_LOG, clearState, restoreState, saveState } from './storage.js';
import {
  decisionPrintHtml, documentsCsv, dossierJson, download, esc, queueCsv,
} from './exporters.js';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clone = (value) => JSON.parse(JSON.stringify(value));

const STAGE_CLASS = {
  'terminé': 'is-done',
  'en cours': 'is-current',
  'à venir': 'is-pending',
  'bloqué': 'is-blocked',
};

const LOG_TYPES = {
  système: 'Système',
  dossier: 'Dossier',
  document: 'Pièce',
  contrôle: 'Contrôle',
  rôle: 'Acteur',
  calcul: 'Calcul',
  export: 'Export',
  gouvernance: 'Gouvernance',
};

const REFRESH_MS = 60_000;

const state = {
  dossiers: clone(DOSSIERS),
  currentId: DOSSIERS[0].id,
  role: 'exportateur',
  queue: [],
  current: null,
  log: [],
};

const store = (() => {
  try { return window.localStorage; } catch { return null; }
})();

const restored = restoreState(store, state.dossiers);
if (restored?.currentId) state.currentId = restored.currentId;
if (restored?.log.length) state.log = restored.log;

let toastTimer;
function toast(message) {
  const element = $('#toast');
  element.textContent = message;
  element.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => element.classList.remove('is-visible'), 2800);
}

let bannerDismissed = false;
function showPersistenceBanner(message) {
  if (bannerDismissed) return;
  const banner = $('#persistence-banner');
  if (!banner) return;
  if (message) {
    const text = $('#persistence-banner-text');
    if (text) text.textContent = message;
  }
  banner.hidden = false;
}
function hidePersistenceBanner() {
  const banner = $('#persistence-banner');
  if (banner) banner.hidden = true;
}
function persist() {
  const ok = saveState(store, state);
  if (ok) hidePersistenceBanner();
  else showPersistenceBanner('La persistance locale a échoué : les modifications ne seront pas conservées (stockage bloqué ou plein).');
  return ok;
}

/** Recharge l'état depuis le stockage après une modification dans un autre onglet. */
function syncFromStorage() {
  if (!store) return;
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) {
      state.dossiers = clone(DOSSIERS);
      state.currentId = DOSSIERS[0].id;
      state.log = [];
    } else {
      state.dossiers = clone(DOSSIERS);
      const restored = restoreState(store, state.dossiers);
      if (restored?.currentId) state.currentId = restored.currentId;
      state.log = restored?.log || [];
    }
  } catch {
    return;
  }
  state.dossiers = rebaseFiledAt(state.dossiers);
  refresh();
  toast('État synchronisé depuis un autre onglet');
}

function log(type, label, detail = '') {
  state.log.unshift({
    at: new Date().toISOString(),
    dossier: state.current?.dossier.id || state.currentId,
    actor: roleLabel(state.role),
    type, label, detail,
  });
  // même plafond qu'à l'écriture : le compteur affiché reste celui du rechargement
  if (state.log.length > MAX_LOG) state.log.length = MAX_LOG;
  persist();
  renderJournal();
}

function recompute() {
  state.queue = computeQueue(state.dossiers);
  state.current = state.queue.find((result) => result.dossier.id === state.currentId) || state.queue[0];
  state.currentId = state.current.dossier.id;
}

function refresh() {
  recompute();
  renderHeader();
  renderKpis();
  renderCockpit();
  renderCircuit();
  renderFile();
  renderReferentiel();
  renderJournal();
}

/* ------------------------------------------------------------------ header */

function renderHeader() {
  const select = $('#dossier-select');
  select.innerHTML = state.queue.map((result) => `<option value="${esc(result.dossier.id)}">${esc(result.dossier.id)} — ${esc(result.dossier.exporter)}</option>`).join('');
  select.value = state.currentId;

  $('#role-switch').innerHTML = ROLES.map((role) => `
    <button type="button" class="role-btn${state.role === role.id ? ' is-active' : ''}" data-role="${role.id}" title="${esc(role.mission)}">
      <span class="role-initials">${role.initials}</span>${esc(role.label)}
    </button>`).join('');
}

function renderKpis() {
  const result = state.current;
  const mine = result.actionsByRole[state.role];
  const items = [
    { label: 'Circuit orienté', value: result.circuitMeta.label, note: result.circuitMeta.decision, tone: result.circuit },
    { label: 'Score de risque', value: `${result.risk.score}/100`, note: `Seuil orange ${THRESHOLDS.scoreOrange} · rouge ${THRESHOLDS.scoreRed}`, tone: '' },
    { label: 'Complétude documentaire', value: `${result.completeness} %`, note: `${result.missingDocs.length} pièce(s) à régulariser`, tone: result.missingDocs.length ? 'warn' : 'ok' },
    { label: 'Délai prévisionnel', value: `${result.decision.slaHours} h`, note: 'Échéance', deadline: result.decision.deadline, tone: '' },
    { label: 'Frais simulés', value: fmtMoney(result.decision.costMad, 'MAD', 0), note: 'Aucun paiement exécuté', tone: '' },
    { label: 'Vos actions', value: String(mine.length), note: `${roleLabel(state.role)} · file de ${state.queue.length} dossiers`, tone: mine.length ? 'warn' : 'ok' },
  ];
  $('#kpis').innerHTML = items.map((item) => `
    <div class="kpi${item.tone ? ` kpi-${item.tone}` : ''}">
      <span class="kpi-label">${esc(item.label)}</span>
      <strong>${esc(item.value)}</strong>
      <small>${esc(item.note)}${item.deadline ? ` <span data-deadline>${esc(fmtDateTime(item.deadline))}</span>` : ''}</small>
    </div>`).join('');
}

/* ----------------------------------------------------------------- cockpit */

function actionHtml(action) {
  const provide = action.kind === 'document'
    ? `<button type="button" class="provide-btn" data-provide="${esc(action.doc)}">Marquer fourni</button>`
    : '';
  return `<li class="action priority-${esc(action.priority)}">
    <span class="priority-dot" aria-hidden="true"></span>
    <div class="action-body">
      <strong>${esc(action.label)}</strong>
      <p>${esc(action.reason)}</p>
      <small>${esc(roleLabel(action.role))} · ${esc(action.deadline)}</small>
    </div>
    ${provide}
  </li>`;
}

function pipelineHtml(result) {
  return `<div class="pipeline">${result.stages.map((stage, index) => `
    <div class="stage ${STAGE_CLASS[stage.status] || ''}">
      <span class="stage-index">${index + 1}</span>
      <strong>${esc(stage.label)}</strong>
      <em>${esc(stage.status)}</em>
      <p>${esc(stage.detail)}</p>
    </div>`).join('')}</div>`;
}

function riskBarsHtml(result) {
  const max = Math.max(...result.risk.contributors.map((item) => item.points), 1);
  return `<div class="bars">${result.risk.contributors.map((item) => `
    <div class="bar-row">
      <span class="bar-label">${esc(item.label)}</span>
      <div class="bar"><i style="width:${(item.points / max * 100).toFixed(1)}%"></i></div>
      <span class="bar-value">+${item.points}</span>
    </div>`).join('')}</div>`;
}

function renderCockpit() {
  const result = state.current;
  const role = ROLES.find((item) => item.id === state.role);
  const mine = result.actionsByRole[state.role];
  const others = result.actions.filter((action) => action.role !== state.role);
  const provided = result.requiredDocs.filter((doc) => doc.provided).length;

  $('#view-cockpit').innerHTML = `
    <div class="view-head">
      <div>
        <p class="eyebrow">Cockpit de décision · ${esc(result.dossier.id)}</p>
        <h1>Le circuit export, orienté automatiquement</h1>
        <p class="lede">Le moteur analyse les pièces, la valeur, l’origine et les contrôles, puis propose un circuit
          <strong>vert</strong>, <strong>orange</strong> ou <strong>rouge</strong>. Chaque acteur reçoit ses actions et son échéance.</p>
      </div>
      <div class="head-note">
        <span class="badge badge-warn">Démonstrateur non officiel</span>
        <p>Aucune connexion ADII, PortNet ou BADR. Les circuits et frais sont simulés pour l’aide à la décision.</p>
      </div>
    </div>

    <div class="hero-grid">
      <article class="decision-card c-${result.circuit}">
        <div class="decision-head">
          <span class="circuit-badge">${esc(result.circuitMeta.label)}</span>
          <span class="decision-ref">${esc(result.decision.reference)}</span>
        </div>
        <h2 class="decision-title">${esc(result.decision.label)}</h2>
        <p class="decision-effect">${esc(result.decision.effect)}</p>
        <ul class="rationale">${result.decision.rationale.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
        <div class="decision-stats">
          <div><span>Risque</span><strong>${result.risk.score}/100</strong></div>
          <div><span>Complétude</span><strong>${result.completeness} %</strong></div>
          <div><span>Délai</span><strong>${result.decision.slaHours} h</strong></div>
          <div><span>Frais</span><strong>${fmtMoney(result.decision.costMad, 'MAD', 0)}</strong></div>
        </div>
      </article>

      <aside class="card actions-card">
        <div class="card-head">
          <h2>Vos actions</h2>
          <span class="count-badge">${mine.length}</span>
        </div>
        <div class="role-inline">
          <span class="role-avatar">${role.initials}</span>
          <div><strong>${esc(role.label)}</strong><small>${esc(role.org)}</small></div>
        </div>
        <p class="muted small">${esc(role.mission)}</p>
        <ul class="action-list">
          ${mine.length ? mine.map(actionHtml).join('') : '<li class="empty">Aucune action en attente pour ce rôle. Le dossier peut avancer.</li>'}
        </ul>
        ${others.length ? `<details class="others">
          <summary>${others.length} action(s) portées par les autres acteurs</summary>
          <ul class="action-list compact">${others.map(actionHtml).join('')}</ul>
        </details>` : ''}
      </aside>
    </div>

    <section class="card">
      <div class="card-head">
        <h2>Chaîne d’automatisation</h2>
        <span class="pill">${result.stages.length} étapes · décision recalculée à chaque saisie</span>
      </div>
      ${pipelineHtml(result)}
    </section>

    <div class="grid2">
      <section class="card">
        <div class="card-head"><h2>Décomposition du risque</h2><span class="pill">${result.risk.score}/100</span></div>
        ${riskBarsHtml(result)}
        <p class="muted small">Le score oriente le circuit mais ne bloque pas seul : les règles bloquantes priment.</p>
      </section>
      <section class="card">
        <div class="card-head"><h2>Pièces du dossier</h2><span class="pill">${provided}/${result.requiredDocs.length}</span></div>
        <div class="progress"><i style="width:${result.completeness}%"></i></div>
        ${result.missingDocs.length ? `<ul class="missing-list">${result.missingDocs.map((doc) => `
          <li>
            <span><strong>${esc(doc.short)}</strong><small>${esc(roleLabel(doc.owner))} · ${doc.status === 'expire' ? 'expiré' : 'manquant'}</small></span>
            <button type="button" class="provide-btn" data-provide="${esc(doc.id)}">Fournir</button>
          </li>`).join('')}</ul>`
          : '<p class="ok-line">Toutes les pièces requises sont fournies et contrôlées.</p>'}
        <p class="muted small">Fournir une pièce recalcule immédiatement le circuit et journalise la modification.</p>
      </section>
    </div>`;
}

/* ----------------------------------------------------------------- circuit */

function renderCircuit() {
  const result = state.current;
  const docsRows = result.documents.map((doc) => `
    <tr class="${doc.required ? '' : 'is-optional'}">
      <td><strong>${esc(doc.label)}</strong><span class="cell-sub">${esc(doc.reason)}</span></td>
      <td>${doc.always ? 'Obligatoire' : doc.required ? 'Conditionnel' : 'Non requis'}</td>
      <td>${esc(roleLabel(doc.owner))}</td>
      <td>${doc.required ? `<select class="doc-select is-${DOC_STATUS[doc.status].tone}" data-doc="${esc(doc.id)}">
        ${Object.entries(DOC_STATUS).map(([value, meta]) => `<option value="${value}"${doc.status === value ? ' selected' : ''}>${esc(meta.label)}</option>`).join('')}
      </select>` : '<span class="muted">—</span>'}</td>
      <td class="num">${doc.impact ? `+${doc.impact}` : '—'}</td>
    </tr>`).join('');

  const checks = result.checks.map((check) => `
    <label class="check-item">
      <input type="checkbox" data-check="${esc(check.id)}"${check.ok ? ' checked' : ''}>
      <span><strong>${esc(check.label)}</strong><small>${esc(roleLabel(check.owner))} · ${esc(check.hint)}</small></span>
    </label>`).join('');

  $('#view-circuit').innerHTML = `
    <div class="view-head">
      <div>
        <p class="eyebrow">Circuit &amp; contrôles</p>
        <h1>Ce que le moteur regarde</h1>
        <p class="lede">${result.documents.length} pièces, ${result.checks.length} contrôles, ${result.rules.length} règles :
          chaque bascule recalcule le circuit et produit une nouvelle décision horodatée. Modifiez un statut pour voir
          l’orientation changer.</p>
      </div>
      <button type="button" class="btn btn-outline-navy" data-reset>Réinitialiser le dossier</button>
    </div>

    <section class="card">
      <div class="card-head"><h2>Chaîne du dossier ${esc(result.dossier.id)}</h2><span class="pill">${esc(result.circuitMeta.label)}</span></div>
      ${pipelineHtml(result)}
    </section>

    <section class="card">
      <div class="card-head"><h2>Matrice documentaire</h2><span class="pill">${result.requiredDocs.filter((doc) => doc.provided).length}/${result.requiredDocs.length} fournies</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Pièce</th><th>Régime</th><th>Propriétaire</th><th>Statut</th><th>Impact</th></tr></thead>
          <tbody>${docsRows}</tbody>
        </table>
      </div>
      <p class="muted small">Une pièce critique manquante oriente d’office en rouge. Une pièce conditionnelle manquante oriente en orange.</p>
    </section>

    <div class="grid2">
      <section class="card">
        <div class="card-head"><h2>Contrôles automatisés</h2><span class="pill">${result.checks.length} vérifications</span></div>
        <div class="checks-grid">${checks}</div>
        <p class="muted small">Ces contrôles sont simulés : la vérification experte reste obligatoire.</p>
      </section>
      <section class="card">
        <div class="card-head"><h2>Contribution au risque</h2><span class="pill">${result.risk.score}/100</span></div>
        ${riskBarsHtml(result)}
      </section>
    </div>

    <section class="card">
      <div class="card-head"><h2>Règles appliquées</h2><span class="pill">${result.rules.filter((rule) => rule.triggered).length} déclenchée(s)</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Règle</th><th>Contrôle</th><th>État</th><th>Détail</th></tr></thead>
          <tbody>${result.rules.map((rule) => `
            <tr>
              <td><code>${esc(rule.id)}</code></td>
              <td>${esc(rule.label)}<span class="cell-sub">${esc(rule.expression)}</span></td>
              <td><span class="status-pill ${rule.triggered ? 'is-on' : 'is-off'}">${rule.triggered ? 'Déclenchée' : 'Non'}</span></td>
              <td>${esc(rule.detail)}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
    </section>

    <section class="card">
      <div class="card-head"><h2>Horodatage du circuit</h2><span class="pill">SLA ${result.decision.slaHours} h</span></div>
      <ul class="timeline">${result.timeline.map((event) => `
        <li class="timeline-item">
          <span class="timeline-dot"></span>
          <div>
            <span class="timeline-at" data-timeline-at>${esc(fmtDateTime(event.at))}</span>
            <strong>${esc(event.label)}</strong>
            <small>${esc(event.actor)} · ${esc(event.type)}</small>
          </div>
        </li>`).join('')}</ul>
    </section>`;
}

/* -------------------------------------------------------------------- file */

function renderFile() {
  const counts = Object.fromEntries(Object.keys(CIRCUITS).map((key) => [key, state.queue.filter((result) => result.circuit === key).length]));
  const rows = state.queue.map((result, index) => `
    <tr>
      <td>${index + 1}</td>
      <td><strong>${esc(result.dossier.id)}</strong><span class="cell-sub">${esc(result.dossier.exporter)}</span></td>
      <td>${esc(result.dossier.product)}<span class="cell-sub">${esc(result.dossier.destination)}</span></td>
      <td><span class="circuit-chip c-${result.circuit}">${esc(result.circuitMeta.short)}</span></td>
      <td class="num">${result.risk.score}</td>
      <td class="num">${result.completeness} %</td>
      <td>${esc(result.decision.label)}<span class="cell-sub">${esc(result.decision.slaHours)} h · ${fmtMoney(result.decision.costMad, 'MAD', 0)}</span></td>
      <td class="num">${result.actions.length}</td>
      <td><button type="button" class="btn btn-small" data-open="${esc(result.dossier.id)}">Ouvrir</button></td>
    </tr>`).join('');

  $('#view-file').innerHTML = `
    <div class="view-head">
      <div>
        <p class="eyebrow">File d’attente</p>
        <h1>Prioriser les dossiers</h1>
        <p class="lede">Les dossiers sont classés par risque décroissant. Un dossier rouge consomme plus de temps de
          contrôle et bloque la mainlevée.</p>
      </div>
      <button type="button" class="btn" data-export-queue>Exporter la file (CSV)</button>
    </div>

    <div class="queue-summary">
      ${Object.entries(CIRCUITS).map(([key, circuit]) => `
        <article class="queue-card c-${key}">
          <span class="circuit-badge">${esc(circuit.label)}</span>
          <strong>${counts[key]}</strong>
          <small>${esc(circuit.decision)} · ${circuit.slaHours} h</small>
        </article>`).join('')}
      <article class="queue-card">
        <span class="circuit-badge neutral">Total</span>
        <strong>${state.queue.length}</strong>
        <small>dossiers dans la file simulée</small>
      </article>
    </div>

    <section class="card">
      <div class="card-head"><h2>Dossiers en cours</h2><span class="pill">Tri par risque</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>#</th><th>Dossier</th><th>Produit</th><th>Circuit</th><th>Risque</th><th>Complétude</th><th>Décision</th><th>Actions</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>`;
}

/* ------------------------------------------------------------- référentiel */

function renderReferentiel() {
  $('#view-referentiel').innerHTML = `
    <div class="view-head">
      <div>
        <p class="eyebrow">Référentiel opérationnel</p>
        <h1>Procédures &amp; traçabilité</h1>
        <p class="lede">Les six contrôles structurants d’un circuit export marocain, les règles du moteur et le journal
          horodaté des décisions simulées.</p>
      </div>
      <div class="head-note">
        <span class="badge badge-warn">Référentiel simulé</span>
        <p>Les libellés s’inspirent des procédures douanières ; ils ne valent pas instruction officielle.</p>
        <div class="export-actions">
          <button type="button" class="btn btn-small" data-reset-all>Réinitialiser la démonstration</button>
        </div>
      </div>
    </div>

    <div class="proc-grid">
      ${PROCEDURES.map((procedure) => `
        <article class="card proc-card">
          <span class="proc-tag">${esc(procedure.tag)}</span>
          <h3>${esc(procedure.title)}</h3>
          <ul>${procedure.points.map((point) => `<li>${esc(point)}</li>`).join('')}</ul>
        </article>`).join('')}
    </div>

    <section class="card">
      <div class="card-head"><h2>Catalogue des règles</h2><span class="pill">${RULES_CATALOGUE.length} règles</span></div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Règle</th><th>Sévérité</th><th>Expression</th></tr></thead>
          <tbody>${RULES_CATALOGUE.map((rule) => `
            <tr>
              <td><code>${esc(rule.id)}</code></td>
              <td>${esc(rule.label)}</td>
              <td><span class="severity severity-${esc(rule.severity)}">${esc(rule.severity)}</span></td>
              <td class="muted">${esc(rule.expression)}</td>
            </tr>`).join('')}</tbody>
        </table>
      </div>
      <p class="muted small">La sévérité pilote le circuit : une règle <strong>bloquante</strong> déclenchée oriente en
        rouge, une règle <strong>majeure</strong> en orange. S’y ajoutent deux seuils gradués : score de risque ≥ 30 / ≥ 65
        et écart de valeur &gt; 30 %.</p>
    </section>

    <div class="grid2">
      <section class="card">
        <div class="card-head"><h2>Exports du dossier</h2><span class="pill">${esc(state.current.dossier.id)}</span></div>
        <p class="muted small">JSON complet (décision, pièces, actions, journal), CSV documentaire, CSV de la file et bulletin imprimable.</p>
        <div class="export-actions">
          <button type="button" class="btn btn-navy" data-export-json>JSON du dossier</button>
          <button type="button" class="btn" data-export-docs>CSV documentaire</button>
          <button type="button" class="btn" data-export-queue>CSV de la file</button>
          <button type="button" class="btn" data-print-bulletin>Imprimer le bulletin</button>
        </div>
      </section>
      <section class="card">
        <div class="card-head"><h2>Journal d’exécution</h2><span class="pill" id="journal-count"></span></div>
        <p class="muted small">Les dépôts de démonstration glissent avec l’heure courante : une entrée du journal peut donc
          être plus ancienne que le dépôt affiché.</p>
        <div id="journal-body"></div>
      </section>
    </div>

    <div class="guard-grid">
      ${[
        ['Décision expliquée', 'Chaque orientation cite ses règles, son score et ses pièces. Le calcul est rejouable à entrée identique.', 'Transparence'],
        ['Aucune décision officielle', 'Le bulletin est un support de préparation. Aucune DUM n’est déposée, aucune quittance ni mainlevée réelle n’est émise.', 'Garde-fou'],
        ['Acteurs coordonnés', 'Chaque action est affectée à un propriétaire : exportateur, déclarant, transitaire ou bureau.', 'Coordination'],
      ].map(([title, text, tag]) => `
        <article class="card guard-card">
          <span class="pill">${esc(tag)}</span>
          <h3>${esc(title)}</h3>
          <p>${esc(text)}</p>
        </article>`).join('')}
    </div>`;
}

function renderJournal() {
  const body = $('#journal-body');
  if (!body) return;
  $('#journal-count').textContent = `${state.log.length} entrées · heures réelles`;
  const entries = state.log.slice(0, 50);
  body.innerHTML = entries.length ? `
    <div class="table-wrap">
      <table class="journal-table">
        <thead><tr><th>Heure</th><th>Type</th><th>Événement</th></tr></thead>
        <tbody>${entries.map((entry) => `
          <tr>
            <td class="nowrap">${esc(fmtDateTime(new Date(entry.at)))}</td>
            <td><span class="log-type log-${esc(entry.type)}">${esc(LOG_TYPES[entry.type] || entry.type)}</span></td>
            <td>${esc(entry.label)}<span class="cell-sub">${esc(entry.detail || entry.dossier)}</span></td>
          </tr>`).join('')}</tbody>
      </table>
    </div>` : '<p class="empty">Aucune entrée.</p>';
}

/* ----------------------------------------------------------------- actions */

function showView(name) {
  $$('.view').forEach((view) => view.classList.toggle('is-active', view.id === `view-${name}`));
  $$('#viewnav button').forEach((button) => button.classList.toggle('is-active', button.dataset.view === name));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setDocStatus(id, status) {
  const dossier = state.dossiers.find((item) => item.id === state.currentId);
  const previous = dossier.docs[id] || 'manquant';
  if (previous === status || !DOC_STATUS[status]) return;
  const doc = state.current.documents.find((item) => item.id === id);
  dossier.docs[id] = status;
  log('document', `${doc.short} : ${DOC_STATUS[previous].label} → ${DOC_STATUS[status].label}`, doc.label);
  refresh();
  toast(`Décision recalculée : ${state.current.circuitMeta.label}`);
}

function setCheck(id, value) {
  const dossier = state.dossiers.find((item) => item.id === state.currentId);
  dossier.checks[id] = value;
  log('contrôle', `Contrôle « ${id} » ${value ? 'validé' : 'mis en alerte'}`, 'Recalcul du circuit et de la décision.');
  refresh();
  toast(`Décision recalculée : ${state.current.circuitMeta.label}`);
}

function provideDoc(id) {
  setDocStatus(id, 'fourni');
}

function resetDossier() {
  const source = DOSSIERS.find((item) => item.id === state.currentId);
  const index = state.dossiers.findIndex((item) => item.id === state.currentId);
  // clone : sans lui, `docs` et `checks` resteraient partagés avec le référentiel DOSSIERS
  state.dossiers[index] = clone(rebaseFiledAt([source])[0]);
  log('dossier', 'Dossier réinitialisé', `${state.currentId} — données de démonstration restaurées.`);
  refresh();
  toast('Dossier réinitialisé');
}

function resetDemo() {
  if (!window.confirm('Restaurer les trois dossiers de démonstration et effacer le journal ?')) return;
  const cleared = clearState(store);
  if (!cleared && store) showPersistenceBanner('La persistance locale a échoué : les modifications ne seront pas conservées (stockage bloqué ou plein).');
  state.dossiers = clone(DOSSIERS);
  state.currentId = DOSSIERS[0].id;
  state.log = [];
  refresh();
  seedLog();
  log('gouvernance', 'Démonstration réinitialisée', 'Pièces, contrôles et journal restaurés.');
  toast('Données de démonstration restaurées');
}

function setRole(id) {
  if (!ROLES.some((role) => role.id === id)) return;
  state.role = id;
  log('rôle', `Bascule acteur : ${roleLabel(id)}`, 'Le périmètre d’actions suit l’acteur sélectionné.');
  renderHeader();
  renderKpis();
  renderCockpit();
  renderJournal();
  toast(`Périmètre : ${roleLabel(id)}`);
}

function exportJson() {
  const dossier = state.current.dossier;
  download(`${dossier.id}_decision.json`, JSON.stringify(dossierJson(state.current, state.log), null, 2));
  log('export', 'Export JSON — dossier et décision', dossier.id);
  toast('JSON téléchargé');
}

function exportDocs() {
  const dossier = state.current.dossier;
  download(`${dossier.id}_documents.csv`, documentsCsv(state.current), 'text/csv;charset=utf-8');
  log('export', 'Export CSV — pièces du dossier', dossier.id);
  toast('CSV documentaire téléchargé');
}

function exportQueue() {
  download('ADIL_decision_file.csv', queueCsv(state.queue), 'text/csv;charset=utf-8');
  log('export', 'Export CSV — file d’attente', `${state.queue.length} dossiers`);
  toast('CSV de la file téléchargé');
}

function printBulletin() {
  $('#print-root').innerHTML = decisionPrintHtml(state.current);
  log('export', 'Bulletin de décision imprimé', state.current.decision.reference);
  const cleanup = () => {
    $('#print-root').innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
}

function seedLog() {
  const result = state.current;
  const base = Date.now();
  state.log = [
    { at: new Date(base).toISOString(), dossier: result.dossier.id, actor: 'Système', type: 'gouvernance', label: 'Démonstrateur non officiel', detail: 'Aucune connexion ADII, aucune déclaration déposée.' },
    { at: new Date(base - 1000).toISOString(), dossier: result.dossier.id, actor: 'Moteur', type: 'calcul', label: 'Moteur exécuté', detail: `${state.queue.length} dossiers orientés · ${result.dossier.id} en ${result.circuitMeta.label.toLowerCase()}.` },
    { at: new Date(base - 2000).toISOString(), dossier: result.dossier.id, actor: 'Système', type: 'système', label: 'Dossier chargé', detail: `${result.dossier.id} — ${result.dossier.exporter}` },
  ];
}

function bindEvents() {
  $('#viewnav').addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (button) showView(button.dataset.view);
  });

  $('#dossier-select').addEventListener('change', (event) => {
    state.currentId = event.target.value;
    log('dossier', `Dossier ouvert : ${state.currentId}`, 'Changement de dossier dans le cockpit.');
    refresh();
    toast(`Dossier ${state.currentId} chargé`);
  });

  $('#role-switch').addEventListener('click', (event) => {
    const button = event.target.closest('[data-role]');
    if (button) setRole(button.dataset.role);
  });

  $('#print-btn').addEventListener('click', printBulletin);

  $('main').addEventListener('click', (event) => {
    const provide = event.target.closest('[data-provide]');
    if (provide) { provideDoc(provide.dataset.provide); return; }
    const open = event.target.closest('[data-open]');
    if (open) {
      state.currentId = open.dataset.open;
      showView('cockpit');
      log('dossier', `Dossier ouvert depuis la file : ${state.currentId}`);
      refresh();
      return;
    }
    if (event.target.closest('[data-reset]')) { resetDossier(); return; }
    if (event.target.closest('[data-reset-all]')) { resetDemo(); return; }
    if (event.target.closest('[data-export-json]')) { exportJson(); return; }
    if (event.target.closest('[data-export-docs]')) { exportDocs(); return; }
    if (event.target.closest('[data-export-queue]')) { exportQueue(); return; }
    if (event.target.closest('[data-print-bulletin]')) printBulletin();
  });

  $('main').addEventListener('change', (event) => {
    const docSelect = event.target.closest('[data-doc]');
    if (docSelect) { setDocStatus(docSelect.dataset.doc, docSelect.value); return; }
    const check = event.target.closest('[data-check]');
    if (check) setCheck(check.dataset.check, check.checked);
  });
}

/**
 * Recalage périodique : seuls les nœuds de date sont réécrits, sans re-rendu complet,
 * donc un sélecteur ouvert garde son focus et son menu.
 */
function tickDates() {
  state.dossiers = rebaseFiledAt(state.dossiers);
  recompute();
  const result = state.current;
  $$('[data-deadline]').forEach((element) => { element.textContent = fmtDateTime(result.decision.deadline); });
  $$('[data-timeline-at]').forEach((element, index) => {
    element.textContent = fmtDateTime(result.timeline[index].at);
  });
}

function boot() {
  bindEvents();
  const bannerClose = $('#persistence-banner-close');
  if (bannerClose) bannerClose.addEventListener('click', () => { bannerDismissed = true; hidePersistenceBanner(); });
  if (!store) showPersistenceBanner('La persistance locale est indisponible : les modifications ne seront pas conservées.');
  refresh();
  if (!state.log.length) seedLog();
  renderJournal();
  setInterval(tickDates, REFRESH_MS);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tickDates();
  });
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) syncFromStorage();
  });
}

boot();
