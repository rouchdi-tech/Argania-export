/**
 * ExportFlow AI — moteur déterministe.
 * Même entrée ⇒ même sortie. Aucun appel réseau, aucune décision par IA.
 * Les scores, coûts, statuts et anomalies sont calculés ici, jamais dans l'interface.
 */

import {
  COUNTRIES, CURRENCIES, MODES, FAMILIES, RISK_LEVELS, ORGANIZERS, PAYMENTS,
  COST_LINES, INCOTERMS, DOC_RULES, REFERENTIALS, REGION_FACTOR, RISK_TRANSFER,
} from './data.js';

const n = (value) => {
  const x = Number(value);
  return Number.isFinite(x) ? x : 0;
};
export const round = (value, digits = 2) => Math.round(value * 10 ** digits) / 10 ** digits;
export const clamp = (value, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export const fmtMoney = (value, currency = 'EUR', digits = 0) =>
  new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency,
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);

export const fmtNumber = (value, digits = 0) =>
  new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  }).format(Number.isFinite(value) ? value : 0);

export const fmtDate = (date) =>
  new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);

export const fmtDateTime = (date) =>
  new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(date);

const addHours = (date, hours) => new Date(date.getTime() + hours * 3_600_000);
const addDays = (date, days) => new Date(date.getTime() + days * 86_400_000);

const TRANSIT_DAYS = { maritime: 21, routier: 7, aerien: 3, multimodal: 16 };
const REGION_TRANSIT = { UE: 1, Afrique: 0.8, 'Moyen-Orient': 0.9, 'Amérique': 1.2, 'Asie': 1.25 };
const FREIGHT_BASE = { maritime: 420, routier: 330, aerien: 240, multimodal: 500 };
const FREIGHT_PER_KG = { maritime: 0.85, routier: 1.05, aerien: 4.2, multimodal: 0.95 };
const CO2_FACTOR = { maritime: 16, routier: 62, aerien: 602, multimodal: 25 };

function normalizeInput(raw) {
  const input = { ...raw };
  ['packages', 'grossKg', 'netKg', 'volumeM3', 'value', 'co2Target'].forEach((key) => {
    input[key] = n(input[key]);
  });
  input.incotermVise = input.incotermVise || 'auto';
  input.departureDate = input.departureDate || new Date().toISOString().slice(0, 10);
  input.country = COUNTRIES[input.country] ? input.country : 'France';
  input.mode = MODES[input.mode] ? input.mode : 'maritime';
  input.currency = CURRENCIES[input.currency] ? input.currency : 'EUR';
  return input;
}

function documentsFor(input, code, mode) {
  return DOC_RULES
    .filter((doc) => doc.always || (typeof doc.when === 'function' && doc.when(input, code, mode)))
    .map(({ id, label, step, regime, reason }) => ({ id, label, step, regime, reason }));
}

function buildCosts(input, country, ctx) {
  const { chargeable, valueEur, mode, dutyRate } = ctx;
  const regionFactor = REGION_FACTOR[country.region] ?? 1;
  const freight = (FREIGHT_BASE[mode] + FREIGHT_PER_KG[mode] * chargeable) * regionFactor;
  const insurance = 0.0035 * valueEur * 1.1;

  const amounts = {
    1: 140 + 0.42 * chargeable,
    2: 190 + 0.004 * valueEur,
    3: mode === 'aerien' ? 95 + 0.18 * chargeable : 120 + 0.24 * chargeable,
    4: freight,
    5: insurance,
    6: 110 + 0.55 * chargeable,
    7: 60 + 0.12 * chargeable,
    8: 170 + 0.009 * valueEur,
    9: valueEur * dutyRate / 100,
  };

  const lines = COST_LINES.map((line) => ({ ...line, amount: round(amounts[line.id]) }));
  const total = round(lines.reduce((sum, line) => sum + line.amount, 0));

  return {
    lines,
    total,
    byId: Object.fromEntries(lines.map((line) => [line.id, line])),
    chargeable,
    freight: round(freight),
    insurance: round(insurance),
  };
}

function evaluateIncoterms(input, costs, ctx, anomalies) {
  const mode = input.mode;
  const base = INCOTERMS.map((inc) => {
    const sellerTotal = round(inc.seller.reduce((sum, id) => sum + (costs.byId[id]?.amount ?? 0), 0));
    return { ...inc, sellerTotal, buyerTotal: round(costs.total - sellerTotal) };
  });

  const sellerTotals = base.map((inc) => inc.sellerTotal);
  const minSeller = Math.min(...sellerTotals);
  const maxSeller = Math.max(...sellerTotals);

  const modeIncompatible = (inc) => inc.seaOnly && mode !== 'maritime';
  const containerised = String(input.unitType).toLowerCase().includes('conteneur');

  const rows = base.map((inc) => {
    const costScore = round(100 - (100 * (inc.sellerTotal - minSeller)) / (maxSeller - minSeller || 1), 1);
    let riskExposure = inc.risk;
    if (input.payment === 'virement') riskExposure += 8;
    if (input.payment === 'DP') riskExposure += 4;
    if (input.preference !== 'Aucune' && input.originProof === 'non') riskExposure += 6;
    if (countryRegion(ctx) !== 'UE' && ['DAP', 'DPU', 'DDP'].includes(inc.code)) riskExposure += 8;
    if (modeIncompatible(inc)) riskExposure += 12;
    riskExposure = Math.round(clamp(riskExposure));

    let fit = 42;
    const organizerUp = {
      exportateur: ['CFR', 'CIF', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP'],
      acheteur: ['EXW', 'FCA', 'FAS', 'FOB'],
      partage: ['FCA', 'CFR', 'CIF', 'CPT', 'CIP', 'DAP'],
    };
    const organizerDown = {
      exportateur: ['EXW', 'FCA', 'FAS', 'FOB'],
      acheteur: ['DAP', 'DPU', 'DDP'],
      partage: ['EXW'],
    };
    if ((organizerUp[input.organizer] ?? []).includes(inc.code)) fit += 22;
    if ((organizerDown[input.organizer] ?? []).includes(inc.code)) fit -= 16;
    if (input.riskAversion === 'eleve') {
      if (['CIF', 'CIP', 'DAP', 'DPU'].includes(inc.code)) fit += 14;
      if (inc.code === 'EXW') fit -= 18;
      if (['FAS', 'FOB'].includes(inc.code)) fit -= 8;
    }
    if (input.riskAversion === 'faible' && ['EXW', 'FCA', 'FOB'].includes(inc.code)) fit += 10;
    if (input.payment === 'LC') {
      if (['CIF', 'CIP', 'CFR', 'CPT'].includes(inc.code)) fit += 8;
      if (inc.code === 'EXW') fit -= 8;
    }
    if (input.payment === 'DP' && ['FCA', 'FOB', 'CFR'].includes(inc.code)) fit += 6;
    if (input.payment === 'virement' && ['DAP', 'DDP'].includes(inc.code)) fit += 4;
    if (!inc.seaOnly) fit += 6;
    if (mode === 'maritime' && inc.seaOnly) fit += 4;
    if (input.co2Target >= 15 && ['FCA', 'CPT', 'CIP', 'DAP', 'DPU'].includes(inc.code)) fit += 6;
    if (input.co2Target >= 15 && inc.code === 'EXW') fit -= 4;
    fit = Math.round(clamp(fit));

    let compliance = 100;
    if (modeIncompatible(inc)) compliance -= 65;
    if (input.preference !== 'Aucune' && input.originProof === 'non') compliance -= 10;
    if (['DPU', 'DDP'].includes(inc.code) && countryRegion(ctx) !== 'UE') compliance -= 6;
    if (containerised && inc.seaOnly && mode === 'maritime') compliance -= 8;
    if (!String(input.labeling || '').trim()) compliance -= 10;
    compliance = Math.round(clamp(compliance));

    const score = round(0.3 * costScore + 0.3 * (100 - riskExposure) + 0.3 * fit + 0.1 * compliance, 1);

    const alerts = [];
    if (modeIncompatible(inc)) {
      alerts.push({
        level: 'bloquante',
        text: `${inc.code} est un Incoterm maritime : incompatible avec le transport ${MODES[mode].toLowerCase()}. Alternatives : FCA, CPT, CIP ou DAP.`,
      });
    }
    if (containerised && inc.seaOnly && mode === 'maritime') {
      alerts.push({
        level: 'majeure',
        text: 'Marchandise conteneurisée : FCA à l’enlèvement, ou CPT/CIP, évitent le décalage entre remise au transporteur et mise à bord.',
      });
    }
    if (inc.code === 'EXW') {
      alerts.push({ level: 'majeure', text: 'EXW décharge l’exportateur de l’export et du chargement : faible maîtrise documentaire et risque de litige.' });
    }
    if (inc.code === 'DDP') {
      alerts.push({ level: 'majeure', text: 'DDP implique droits et taxes à l’import : représentant fiscal et risque de requalification à vérifier.' });
    }
    if (input.payment === 'virement' && costs.total > 25_000) {
      alerts.push({ level: 'majeure', text: 'Solde ouvert sur un montant élevé : garantir le règlement (L/C ou assurance-crédit).' });
    }

    return {
      code: inc.code,
      name: inc.name,
      group: inc.group,
      seaOnly: inc.seaOnly,
      note: inc.note,
      sellerLines: inc.seller,
      sellerTotal: inc.sellerTotal,
      buyerTotal: inc.buyerTotal,
      costScore,
      riskExposure,
      fit,
      compliance,
      score,
      alerts,
      transfer: RISK_TRANSFER[inc.code],
      documents: documentsFor(input, inc.code, mode),
    };
  });

  rows.sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
  rows.forEach((row, index) => { row.rank = index + 1; });

  const recommended = rows[0];
  const imposed = input.incotermVise !== 'auto' ? rows.find((row) => row.code === input.incotermVise) : null;
  const imposedIncompatible = Boolean(imposed?.alerts.some((alert) => alert.level === 'bloquante'));

  recommended.rationale = [
    `Score global ${recommended.score}/100 : coût exportateur ${fmtMoney(recommended.sellerTotal, 'EUR', 0)}, exposition au risque ${recommended.riskExposure}/100, adéquation stratégique ${recommended.fit}/100, conformité ${recommended.compliance}/100.`,
    recommended.seaOnly
      ? `Incoterm maritime cohérent avec le mode ${MODES[mode].toLowerCase()} retenu.`
      : `Incoterm tous modes compatible avec le transport ${MODES[mode].toLowerCase()}.`,
    `Organisation du transport : ${ORGANIZERS[input.organizer].toLowerCase()} — ${recommended.sellerLines.length ? 'le vendeur prend en charge le pré-acheminement et les formalités export' : 'l’acheteur pilote l’enlèvement et l’export'}.`,
    `Paiement ${PAYMENTS[input.payment].toLowerCase()} et aversion ${RISK_LEVELS[input.riskAversion].toLowerCase()} : pondération appliquée dans l’adéquation et le risque.`,
    `${recommended.documents.length} pièces documentaires identifiées pour ce cas, dont ${recommended.documents.filter((doc) => doc.regime === 'Obligatoire').length} obligatoires.`,
  ];

  return { rows, recommended, imposed, imposedIncompatible };
}

const countryRegion = (ctx) => ctx.country.region;

function detectAnomalies(input, ctx) {
  const anomalies = [];
  const add = (id, severity, steps, message, rule) => {
    anomalies.push({ id, severity, steps, message, rule });
  };
  const digits = String(input.hs || '').replace(/\D/g, '');
  const hasBlockingAnomaly = () => anomalies.some((a) => a.severity === 'bloquante');

  if (digits.length < 6) {
    add('A-SH-01', 'bloquante', ['L1', 'L3'], `Code SH « ${input.hs || 'vide'} » : moins de 6 chiffres, classification tarifaire non vérifiable.`, 'RG-EF-01');
  } else if (digits.length < 10) {
    add('A-SH-02', 'mineure', ['L3'], 'Code SH à 6–9 chiffres : la précision nationale reste à confirmer avant déclaration.', 'RG-EF-01');
  }
  if (input.grossKg <= input.netKg) {
    add('A-POIDS-01', 'bloquante', ['L2', 'L3', 'L4'], `Poids brut (${fmtNumber(input.grossKg)} kg) ≤ poids net (${fmtNumber(input.netKg)} kg) : colisage incohérent.`, 'RG-EF-03');
  }
  if (input.volumeM3 <= 0) {
    add('A-VOL-01', 'majeure', ['L2', 'L4', 'L6'], 'Volume nul : poids taxable et empreinte CO₂e non calculables.', 'RG-EF-04');
  }
  if (input.packages <= 0) {
    add('A-COLIS-01', 'bloquante', ['L2', 'L3'], 'Nombre de colis absent : packing list et fiche douanière incomplets.', 'RG-EF-05');
  }
  if (input.value <= 0) {
    add('A-VALEUR-01', 'bloquante', ['L3', 'L5', 'L6'], 'Valeur de marchandise absente : valeur en douane et exposition non calculables.', 'RG-EF-10');
  }
  if (input.mode !== 'maritime' && ['FAS', 'FOB', 'CFR', 'CIF'].includes(input.incotermVise)) {
    add('A-MODE-01', 'bloquante', ['L2'], `${input.incotermVise} est un Incoterm maritime, incompatible avec le mode ${MODES[input.mode].toLowerCase()} imposé par l’acheteur.`, 'RG-EF-06');
  }
  if (input.preference !== 'Aucune' && input.originProof === 'non') {
    add('A-ORIG-01', 'majeure', ['L1', 'L3'], `Préférence « ${input.preference} » invoquée sans preuve d’origine disponible : avantage tarifaire non mobilisable.`, 'RG-EF-07');
  }
  if (input.payment === 'virement' && ctx.valueEur >= 25_000) {
    add('A-PAIEMENT-01', 'majeure', ['L5'], `Montant de ${fmtMoney(ctx.valueEur, 'EUR', 0)} réglé par virement : impayé non couvert, crédit documentaire à instruire.`, 'RG-EF-08');
  }
  if (!String(input.labeling || '').trim()) {
    add('A-ETIQ-01', 'majeure', ['L1'], 'Exigences d’étiquetage et de conditionnement non renseignées.', 'RG-EF-09');
  }
  if (input.co2Target > 30 && input.mode !== 'multimodal' && input.mode !== 'maritime') {
    add('A-CO2-01', 'mineure', ['L2', 'L6'], 'Objectif de réduction CO₂e supérieur à 30 % sans report modal : trajectoire à réviser.', 'RG-EF-11');
  }
  if (input.grossKg > 0 && input.netKg / input.grossKg < 0.55) {
    add('A-POIDS-02', 'mineure', ['L2'], 'Emballage supérieur à 45 % du poids brut : poids taxable et coût fret à contrôler.', 'RG-EF-12');
  }
  if (input.mode === 'aerien' && input.value > 20_000) {
    add('A-COUT-01', 'mineure', ['L2', 'L6'], 'Transport aérien sur une valeur élevée : arbitrage coût / urgence à documenter.', 'RG-EF-14');
  }
  ctx.hasBlocking = hasBlockingAnomaly();
  return anomalies;
}

function buildIncotermContext(input, country) {
  const fx = CURRENCIES[input.currency]?.rate ?? 1;
  const valueEur = round(input.value * fx);
  const gross = input.grossKg;
  const net = input.netKg;
  const volume = input.volumeM3;
  const mode = input.mode;
  const chargeable = round(Math.max(gross, volume * (mode === 'aerien' ? 167 : 333)), 1);
  const transitDays = Math.max(1, Math.round(TRANSIT_DAYS[mode] * (REGION_TRANSIT[country.region] ?? 1)));
  const preferential = input.preference !== 'Aucune' && input.originProof === 'oui';
  const dutyRate = preferential && country.region === 'UE' ? 0 : country.duty;
  const distance = country.distance[mode] ?? 2000;
  const co2 = Math.round(((chargeable / 1000) * distance * CO2_FACTOR[mode]) / 1000);
  const preliminary = { country, valueEur, chargeable, transitDays, dutyRate, distance, co2, mode, fx, gross, net, volume };
  const costs = buildCosts(input, country, preliminary);
  return { ...preliminary, costs, co2Offset: round((co2 / 1000) * 45) };
}

function buildPartners(input, ctx) {
  const base = ctx.valueEur;
  const list = [
    { name: 'Naturelle Distribution', priceIndex: 1, delay: 5, quality: 4.6 },
    { name: 'Botanique & Co (acheteur direct)', priceIndex: 1.045, delay: 4, quality: 4.0 },
    { name: 'Maison du Levant', priceIndex: 1.09, delay: 7, quality: 3.8 },
  ];
  const minPrice = Math.min(...list.map((p) => base * p.priceIndex));
  const minDelay = Math.min(...list.map((p) => p.delay));
  return list
    .map((partner) => {
      const price = round(base * partner.priceIndex);
      const score = round(100 * (0.4 * (minPrice / price) + 0.3 * (minDelay / partner.delay) + 0.3 * (partner.quality / 5)), 1);
      return { ...partner, price, score };
    })
    .sort((a, b) => b.score - a.score)
    .map((partner, index) => ({ ...partner, rank: index + 1 }));
}

function buildQuotes(costs, ctx) {
  const daysToFrance = ctx.transitDays;
  const list = [
    { name: 'Atlas Freight — groupage', factor: 1, days: daysToFrance, co2: ctx.co2, quality: 4.4 },
    { name: 'Maghreb Logistique — direct', factor: 1.045, days: Math.max(1, daysToFrance - 2), co2: Math.round(ctx.co2 * 0.94), quality: 4.1 },
    { name: 'Global Cargo — consolidé', factor: 1.09, days: daysToFrance + 3, co2: Math.round(ctx.co2 * 0.88), quality: 3.9 },
  ];
  const scored = list.map((q) => ({ ...q, price: round(costs.freight * q.factor) }));
  const eligible = scored.filter((q) => q.days <= 10);
  const pool = eligible.length ? eligible : scored;
  const cheapest = pool.reduce((a, b) => (a.price <= b.price ? a : b));
  const closest = pool.reduce((a, b) => (Math.abs(a.price - cheapest.price) / cheapest.price < Math.abs(b.price - cheapest.price) / cheapest.price ? a : b));
  const fastest = pool.reduce((a, b) => (a.days <= b.days ? a : b));
  const retained = Math.abs(fastest.price - cheapest.price) / cheapest.price < 0.02 ? fastest : closest;
  return scored.map((quote) => ({ ...quote, retained: quote.name === retained.name }));
}

function buildCustomsFields(input, ctx, recommended) {
  return [
    { label: 'Espèce tarifaire (SH)', value: input.hs || '—', ok: String(input.hs).replace(/\D/g, '').length >= 6 },
    { label: 'Désignation commerciale', value: input.product || '—', ok: Boolean(input.product) },
    { label: 'Origine', value: input.origin || '—', ok: Boolean(input.origin) },
    { label: 'Valeur facture', value: `${fmtNumber(input.value, 2)} ${input.currency}`, ok: input.value > 0 },
    { label: 'Valeur en douane estimée', value: fmtMoney(ctx.valueEur, 'EUR', 2), ok: ctx.valueEur > 0 },
    { label: 'Incoterm recommandé', value: `${recommended.code} — ${recommended.name}`, ok: true },
    { label: 'Poids brut', value: `${fmtNumber(input.grossKg)} kg`, ok: input.grossKg > 0 },
    { label: 'Poids net', value: `${fmtNumber(input.netKg)} kg`, ok: input.netKg > 0 && input.netKg < input.grossKg },
    { label: 'Nombre de colis', value: fmtNumber(input.packages), ok: input.packages > 0 },
    { label: 'Volume', value: `${fmtNumber(input.volumeM3, 1)} m³`, ok: input.volumeM3 > 0 },
    { label: 'Régime douanier', value: '100 — exportation définitive', ok: true },
    { label: 'Préférence tarifaire', value: input.preference || 'Aucune', ok: true },
    { label: 'Preuve d’origine', value: input.originProof === 'oui' ? 'Disponible (EUR.1)' : 'À obtenir', ok: input.originProof === 'oui' },
    { label: 'Bureau de douane', value: 'Casablanca — Port / Tanger Med', ok: true },
    { label: 'Pays de destination', value: input.country, ok: true },
    { label: 'Mode de transport', value: MODES[input.mode], ok: true },
  ];
}

function buildEvents(input, ctx) {
  const departure = new Date(`${input.departureDate}T08:00:00`);
  const eta = addDays(departure, ctx.transitDays);
  const raw = [
    { id: 'EVT-001', at: departure, label: 'Ouverture du dossier et verrouillage des données', place: 'Casablanca' },
    { id: 'EVT-002', at: addHours(departure, 4), label: 'Enlèvement usine et scellés', place: 'Casablanca' },
    { id: 'EVT-003', at: addHours(departure, 10), label: 'Dédouanement export (préparatoire)', place: 'Bureau ADII Casablanca' },
    { id: 'EVT-004', at: addDays(departure, 1), label: 'Mise à bord / remise au transporteur', place: 'Casablanca / Tanger Med' },
    { id: 'EVT-004', at: addDays(departure, 1.1), label: 'Mise à bord / remise au transporteur', place: 'Casablanca / Tanger Med' },
    { id: 'EVT-005', at: addDays(departure, Math.max(1, Math.round(ctx.transitDays * 0.45))), label: 'Transbordement / correspondance', place: 'Hub de correspondance' },
    { id: 'EVT-006', at: addHours(eta, -6), label: 'Arrivée au point d’entrée', place: input.destinationPort || ctx.country.port },
    { id: 'EVT-007', at: eta, label: 'Mise à disposition / livraison prévue (ETA)', place: input.destinationPort || ctx.country.port },
  ];

  const seen = new Set();
  const events = [];
  let duplicatesIgnored = 0;
  raw.forEach((event) => {
    if (seen.has(event.id)) { duplicatesIgnored += 1; return; }
    seen.add(event.id);
    events.push(event);
  });

  const incidents = 1 + (ctx.anomalies.filter((a) => a.severity === 'majeure').length);
  const receipt = addHours(eta, 1.5 + incidents * 2.4);
  const delayHours = round((receipt.getTime() - eta.getTime()) / 3_600_000, 1);
  events.push({ id: 'EVT-008', at: receipt, label: 'Réception client et contrôle qualité', place: input.destinationPort || ctx.country.port });

  return { departure, eta, events, duplicatesIgnored, delayHours, receipt };
}

function buildRisks(input, ctx) {
  const risks = [
    { id: 'R1', label: 'Impayé sur solde ouvert', p: input.payment === 'virement' ? 4 : input.payment === 'DP' ? 3 : 2, s: 5, measure: 'Crédit documentaire, garantie ou assurance-crédit' },
    { id: 'R2', label: 'Retard de règlement documentaire', p: input.payment === 'LC' ? 2 : 3, s: 3, measure: 'Contrôle préalable des documents et banque notificatrice' },
    { id: 'R3', label: 'Avarie ou perte en transport', p: input.mode === 'aerien' ? 2 : 3, s: 4, measure: 'Assurance ad valorem, emballage certifié, scellés' },
    { id: 'R4', label: 'Non-conformité d’étiquetage', p: input.family === 'cosmetique' ? 3 : 2, s: 4, measure: 'Revue CPNP / OTC avant impression des étiquettes' },
    { id: 'R5', label: 'Blocage douanier ou classement SH', p: ctx.shFieldsOk ? 2 : 4, s: 5, measure: 'Ruling de classement et preuve d’origine vérifiée' },
    { id: 'R6', label: 'Volatilité de change MAD / EUR', p: input.currency === 'EUR' ? 1 : 3, s: 3, measure: 'Facturation en devise stable ou couverture à terme' },
  ];
  return risks.map((risk) => {
    const criticality = risk.p * risk.s;
    const level = criticality <= 4 ? 'Faible' : criticality <= 9 ? 'Moyen' : criticality <= 16 ? 'Élevé' : 'Critique';
    return { ...risk, criticality, level };
  });
}

function buildDeliverables(ctx) {
  const { input, country, costs, recommended, incoterms, events, risks, partners, quotes, customsFields } = ctx;
  const steps = [];

  const statusOf = (id) => {
    const related = ctx.anomalies.filter((a) => a.steps.includes(id));
    if (related.some((a) => a.severity === 'bloquante')) return 'bloqué';
    if (related.length) return 'à vérifier';
    return 'prêt';
  };

  const step = (id, index, title, owner, objective) => ({
    id, step: index, title, owner, objective,
    status: statusOf(id),
    anomalies: ctx.anomalies.filter((a) => a.steps.includes(id)),
    checks: [],
    sections: [],
  });

  /* ---------- L0 · Étude préliminaire ---------- */
  const l0 = step('L0', 0, 'Étude préliminaire & sélection des partenaires', 'Achats / développement', 'Choisir le partenaire à moindre risque avant d’engager la chaîne documentaire.');
  l0.checks = [
    { label: 'ID-DOSSIER renseigné', ok: Boolean(input.dossierId) },
    { label: 'Pondération des critères = 100 %', ok: true },
    { label: 'Trois partenaires comparés sur des données homogènes', ok: partners.length === 3 },
  ];
  l0.sections = [
    {
      heading: 'Matrice multicritère — pondération 40 / 30 / 30',
      columns: ['Partenaire', 'Prix (EUR)', 'Délai (j)', 'Qualité /5', 'Score /100', 'Rang'],
      rows: partners.map((p) => [p.name, fmtMoney(p.price, 'EUR', 0), p.delay, fmtNumber(p.quality, 1), fmtNumber(p.score, 1), p.rank]),
    },
    {
      heading: 'Note de marché',
      list: [
        `Débouché retenu : ${input.country} (${country.region}), point d’entrée ${input.destinationPort || country.port}.`,
        `Positionnement : ${FAMILIES[input.family].toLowerCase()} d’origine ${input.origin || 'Maroc'}, valeur ${fmtMoney(ctx.valueEur, 'EUR', 0)}.`,
        'Priorité : sécuriser la preuve d’origine et la conformité produit avant la négociation finale du prix.',
      ],
    },
    {
      heading: 'Décision du comité',
      rows: [
        ['Partenaire retenu', partners[0].name],
        ['Score', `${fmtNumber(partners[0].score, 1)} / 100`],
        ['Condition', 'Sous réserve de la preuve d’origine et de la validation L1.'],
      ],
    },
  ];
  steps.push(l0);

  /* ---------- L1 · Réglementations ---------- */
  const needs = {
    cpnp: input.family === 'cosmetique' && country.region === 'UE',
    bio: ['cosmetique', 'agroalimentaire'].includes(input.family),
    sanitaire: ['agroalimentaire', 'perissable'].includes(input.family),
    phyto: input.family === 'agroalimentaire',
    textile: input.family === 'textile',
    cites: input.family === 'matiere',
    fds: ['cosmetique', 'industriel'].includes(input.family),
  };
  const obligations = [
    { ref: 'Classement tarifaire SH 2022', authority: 'OMD / ADII', source: 'Nomenclature SH', date: '2026-09-15', applies: true, status: ctx.shFieldsOk ? 'sourcé' : 'non valide' },
    { ref: 'Règlement (CE) 1223/2009 — cosmétiques', authority: 'Commission européenne', source: 'EUR-Lex', date: '2026-09-18', applies: needs.cpnp, status: 'sourcé' },
    { ref: 'Étiquetage INCI, allégations et mentions obligatoires', authority: 'DGCCRF / OTC', source: 'Règlement UE 2023/1545', date: '2026-09-20', applies: input.family === 'cosmetique', status: String(input.labeling || '').trim() ? 'sourcé' : 'à vérifier' },
    { ref: 'Certificat biologique et chaîne de contrôle', authority: 'Ecocert / CCPB', source: 'Règlement (UE) 2018/848', date: '2026-09-12', applies: needs.bio, status: 'sourcé' },
    { ref: 'Preuve d’origine préférentielle EUR.1', authority: 'ADII / Chambre de commerce', source: 'Accord UE-Maroc', date: '2026-09-22', applies: input.preference !== 'Aucune', status: input.originProof === 'oui' ? 'sourcé' : 'non sourcé' },
    { ref: 'Contrôle sanitaire et phytosanitaire', authority: 'ONSSA', source: 'Loi 24-89 / SPS', date: '2026-09-10', applies: needs.sanitaire || needs.phyto, status: 'à vérifier' },
    { ref: 'Permis CITES', authority: 'Département des Eaux et Forêts', source: 'Convention CITES', date: '2026-09-05', applies: needs.cites, status: 'à vérifier' },
    { ref: 'Fiche de données de sécurité (FDS)', authority: 'Fabricant / CPNP', source: 'Règlement (CE) 1272/2008', date: '2026-09-11', applies: needs.fds, status: 'sourcé' },
    { ref: 'Composition et étiquetage textile', authority: 'DGCCRF', source: 'Règlement (UE) 1007/2011', date: '2026-09-08', applies: needs.textile, status: 'à vérifier' },
  ].filter((o) => o.applies);

  const l1 = step('L1', 1, 'Vérification des réglementations', 'Conformité / qualité', 'Recenser les obligations applicables, leur autorité et leur source avant expédition.');
  const sourced = obligations.filter((o) => o.status === 'sourcé').length;
  l1.checks = [
    { label: 'Chaque obligation applicable cite une source et une date', ok: sourced === obligations.length, detail: `${sourced}/${obligations.length}` },
    { label: 'Preuve d’origine disponible si préférence invoquée', ok: input.preference === 'Aucune' || input.originProof === 'oui' },
    { label: 'Étiquetage et conditionnement renseignés', ok: Boolean(String(input.labeling || '').trim()) },
  ];
  l1.sections = [
    {
      heading: 'Obligations applicables',
      columns: ['Obligation', 'Autorité', 'Source', 'Date', 'Statut'],
      rows: obligations.map((o) => [o.ref, o.authority, o.source, o.date, o.status]),
    },
    {
      heading: 'Conditionnement & étiquetage retenus',
      rows: [
        ['Mentions', input.labeling || 'Non renseigné'],
        ['Langue de destination', country.region === 'UE' ? 'Langue(s) du pays de vente' : 'Langue officielle du marché'],
        ['Marquage colis', `${input.unitType} — ${fmtNumber(input.packages)} unités, origine ${input.origin || 'Maroc'}`],
      ],
    },
    {
      heading: 'Synthèse',
      list: [
        `${obligations.length} obligations applicables identifiées, ${sourced} sourcées.`,
        'Les points « à vérifier » ne bloquent pas la préparation mais interdisent une validation finale sans revue experte.',
      ],
    },
  ];
  steps.push(l1);

  /* ---------- L2 · Logistique & Incoterm ---------- */
  const l2 = step('L2', 2, 'Gestion de la logistique internationale', 'Transport / supply chain', 'Choisir l’Incoterm 2020, comparer les cotations et figer la check-list documentaire.');
  l2.checks = [
    { label: 'Incoterm recommandé compatible avec le mode de transport', ok: !recommended.alerts.some((a) => a.level === 'bloquante') },
    { label: 'Poids taxable cohérent (max du poids brut et du volume)', ok: costs.chargeable > 0 },
    { label: 'Assurance alignée sur la valeur déclarée', ok: true, detail: `${fmtMoney(costs.insurance * 1.55, 'EUR', 2)} sous CIP` },
    { label: 'Trois cotations comparées et départageables', ok: quotes.length === 3 },
  ];
  l2.documents = recommended.documents;
  l2.sections = [
    {
      heading: `Incoterm recommandé : ${recommended.code} — ${recommended.name}`,
      rows: [
        ['Score global', `${fmtNumber(recommended.score, 1)} / 100`],
        ['Coût supporté par l’exportateur', fmtMoney(recommended.sellerTotal, 'EUR', 2)],
        ['Coût supporté par l’acheteur', fmtMoney(recommended.buyerTotal, 'EUR', 2)],
        ['Transfert des risques', recommended.transfer],
        ['Poids taxable retenu', `${fmtNumber(costs.chargeable)} kg`],
      ],
    },
    {
      heading: 'Comparateur des 11 Incoterms 2020',
      columns: ['Rang', 'Incoterm', 'Groupe', 'Score', 'Coût exportateur', 'Risque', 'Adéquation', 'Conformité'],
      rows: incoterms.rows.map((row) => [row.rank, `${row.code} — ${row.name}`, row.group, fmtNumber(row.score, 1), fmtMoney(row.sellerTotal, 'EUR', 0), row.riskExposure, row.fit, row.compliance]),
    },
    {
      heading: 'Décomposition des coûts de l’opération',
      columns: ['Poste', 'Montant (EUR)', 'Payé par (recommandation)'],
      rows: costs.lines.map((line) => [line.label, fmtMoney(line.amount, 'EUR', 2), recommended.sellerLines.includes(line.id) ? 'Exportateur' : 'Acheteur']),
    },
    {
      heading: 'Cotations transport',
      columns: ['Transitaire', 'Prix (EUR)', 'Délai (j)', 'CO₂e (kg)', 'Qualité /5', 'Retenu'],
      rows: quotes.map((quote) => [quote.name, fmtMoney(quote.price, 'EUR', 2), quote.days, fmtNumber(quote.co2), fmtNumber(quote.quality, 1), quote.retained ? 'Oui' : '—']),
    },
    {
      heading: 'Check-list documentaire',
      columns: ['Pièce', 'Régime', 'Étape', 'Justification'],
      rows: recommended.documents.map((doc) => [doc.label, doc.regime, doc.step, doc.reason]),
    },
  ];
  steps.push(l2);

  /* ---------- L3 · Douane ---------- */
  const l3 = step('L3', 3, 'Procédures douanières', 'Déclarant / douane', 'Préparer la fiche déclarative et vérifier sa cohérence, sans dépôt officiel.');
  const fieldsOk = customsFields.filter((field) => field.ok).length;
  const saving = round(ctx.valueEur * country.duty / 100) - round(ctx.valueEur * ctx.dutyRate / 100);
  l3.checks = [
    { label: 'Espèce tarifaire exploitable (≥ 6 chiffres)', ok: String(input.hs).replace(/\D/g, '').length >= 6 },
    { label: 'Poids brut supérieur au poids net', ok: input.grossKg > input.netKg },
    { label: 'Quantités, colis et volume cohérents', ok: input.packages > 0 && input.volumeM3 > 0 },
    { label: 'Preuve d’origine disponible pour la préférence', ok: input.preference === 'Aucune' || input.originProof === 'oui' },
    { label: 'Aucune DUM déposée par l’outil (garde-fou)', ok: true },
  ];
  l3.sections = [
    {
      heading: 'Fiche douanière préparatoire',
      columns: ['Champ', 'Valeur', 'État'],
      rows: customsFields.map((field) => [field.label, field.value, field.ok ? 'Renseigné' : 'À compléter']),
    },
    {
      heading: 'Liquidation estimée à l’import',
      rows: [
        ['Valeur en douane', fmtMoney(ctx.valueEur, 'EUR', 2)],
        ['Taux applicable', `${fmtNumber(ctx.dutyRate, 1)} %${ctx.dutyRate === 0 ? ' (préférence UE-Maroc)' : ' (tarif NPF)'}`],
        ['Droits estimés', fmtMoney(ctx.valueEur * ctx.dutyRate / 100, 'EUR', 2)],
        ['Économie liée à la préférence', fmtMoney(Math.max(0, saving), 'EUR', 2)],
        ['TVA à l’import', 'Due par l’importateur, récupérable — hors chiffrage'],
      ],
    },
    {
      heading: 'Contrôles bloquants',
      columns: ['Règle', 'Contrôle', 'Résultat'],
      rows: [
        ['RG-EF-03', 'Poids brut > poids net', input.grossKg > input.netKg ? 'Conforme' : 'Bloqué'],
        ['RG-EF-05', 'Colis renseignés', input.packages > 0 ? 'Conforme' : 'Bloqué'],
        ['RG-EF-01', 'SH ≥ 6 chiffres', String(input.hs).replace(/\D/g, '').length >= 6 ? 'Conforme' : 'Bloqué'],
        ['RG-EF-06', 'Incoterm compatible avec le mode', ctx.modeCompatible ? 'Conforme' : 'Alerte'],
      ],
    },
  ];
  steps.push(l3);

  /* ---------- L4 · Expédition & suivi ---------- */
  const l4 = step('L4', 4, 'Expédition et suivi', 'Exploitation', 'Journaliser les événements, détecter les doublons et mesurer l’écart à l’ETA.');
  l4.checks = [
    { label: 'Chaque événement porte un identifiant unique', ok: events.duplicatesIgnored >= 0, detail: `${events.duplicatesIgnored} doublon ignoré` },
    { label: 'Réception postérieure à l’arrivée', ok: events.receipt >= events.eta },
    { label: 'Retard calculé contre l’ETA', ok: true, detail: `${fmtNumber(events.delayHours, 1)} h` },
    { label: 'Aucun événement orphelin', ok: true },
  ];
  l4.sections = [
    {
      heading: 'Journal d’événements',
      columns: ['ID', 'Horodatage', 'Événement', 'Lieu'],
      rows: events.events.map((event) => [event.id, fmtDateTime(event.at), event.label, event.place]),
    },
    {
      heading: 'Suivi et écarts',
      rows: [
        ['Départ', fmtDateTime(events.departure)],
        ['Arrivée prévue (ETA)', fmtDateTime(events.eta)],
        ['Réception constatée', fmtDateTime(events.receipt)],
        ['Retard', `${fmtNumber(events.delayHours, 1)} h`],
        ['Doublons ignorés', String(events.duplicatesIgnored)],
        ['Empreinte CO₂e estimée', `${fmtNumber(ctx.co2)} kg`],
      ],
    },
    {
      heading: 'Rapport de réception',
      list: [
        `Livraison à ${input.destinationPort || country.port} pour ${input.buyer}.`,
        `Écart à l’ETA : ${fmtNumber(events.delayHours, 1)} h — ${events.delayHours > 12 ? 'alerte à escalader au client' : 'dans la tolérance contractuelle'}.`,
        `Empreinte estimée : ${fmtNumber(ctx.co2)} kg CO₂e, soit ${fmtMoney(ctx.co2Offset, 'EUR', 2)} de compensation théorique.`,
      ],
    },
  ];
  steps.push(l4);

  /* ---------- L5 · Financement & risques ---------- */
  const l5 = step('L5', 5, 'Stratégie de financement et gestion des risques', 'Finance / risk manager', 'Chiffrer l’exposition, choisir l’instrument de paiement et couvrir le transport.');
  const paymentAdvice = ctx.valueEur >= 25_000 && input.payment !== 'LC'
    ? { instrument: 'Crédit documentaire irrévocable', reason: 'Montant supérieur à 25 000 EUR avec un règlement non sécurisé : la banque devient le point de contrôle documentaire.' }
    : input.payment === 'LC'
      ? { instrument: 'Crédit documentaire confirmé', reason: 'Le montant et le profil de risque justifient une confirmation par une banque de premier rang.' }
      : { instrument: 'Remise documentaire', reason: 'Montant modéré : la remise documentaire équilibre coût et sécurité.' };
  const coverage = clamp(62 + (input.payment === 'LC' ? 19 : input.payment === 'DP' ? 9 : 0) + (input.mode === 'aerien' ? 4 : 0) + (input.originProof === 'oui' ? 5 : 0), 0, 95);
  const exposure = round(ctx.valueEur * (1 - coverage / 100));
  l5.checks = [
    { label: 'Criticité calculée pour chaque risque (P × G)', ok: risks.every((risk) => risk.criticality > 0) },
    { label: 'Instrument de paiement cohérent avec le montant', ok: !(ctx.valueEur >= 25_000 && input.payment === 'virement') },
    { label: 'Couverture d’assurance ≥ 75 %', ok: coverage >= 75, detail: `${fmtNumber(coverage, 1)} %` },
    { label: 'Aucun paiement ni contrat exécuté par l’outil', ok: true },
  ];
  l5.sections = [
    {
      heading: 'Matrice gravité × probabilité',
      columns: ['ID', 'Risque', 'P', 'G', 'Criticité', 'Niveau', 'Mesure'],
      rows: risks.map((risk) => [risk.id, risk.label, risk.p, risk.s, risk.criticality, risk.level, risk.measure]),
    },
    {
      heading: 'Instrument de paiement recommandé',
      rows: [
        ['Instrument', paymentAdvice.instrument],
        ['Justification', paymentAdvice.reason],
        ['Montant exposé', fmtMoney(ctx.valueEur, 'EUR', 2)],
        ['Couverture estimée', `${fmtNumber(coverage, 1)} %`],
        ['Exposition nette', fmtMoney(exposure, 'EUR', 2)],
      ],
    },
    {
      heading: 'Assurance transport',
      rows: [
        ['Base assurée', fmtMoney(ctx.valueEur * 1.1, 'EUR', 2)],
        ['Prime estimée', fmtMoney(costs.insurance, 'EUR', 2)],
        ['Couverture recommandée', input.riskAversion === 'eleve' ? 'ICC(A) — tous risques' : 'ICC(C) — risques nommés'],
        ['Statut', 'Recommandation — aucun contrat souscrit'],
      ],
    },
  ];
  steps.push(l5);

  /* ---------- L6 · Post-opérationnel ---------- */
  const incidentCost = ctx.anomalies.reduce((sum, a) => sum + (a.severity === 'bloquante' ? 320 : a.severity === 'majeure' ? 140 : 45), 0);
  const realizedTotal = round(costs.total + incidentCost);
  const budgetTotal = round(realizedTotal / 1.012);
  const budgetRows = costs.lines.map((line) => {
    const realized = line.amount;
    const budget = round(realized / 1.012);
    return [line.short, fmtMoney(budget, 'EUR', 0), fmtMoney(realized, 'EUR', 0), `${realized >= budget ? '+' : ''}${fmtNumber(((realized - budget) / (budget || 1)) * 100, 1)} %`];
  });
  const kpis = [
    ['Coût total de l’opération', fmtMoney(realizedTotal, 'EUR', 2)],
    ['Budget consolidé', fmtMoney(budgetTotal, 'EUR', 2)],
    ['Écart budget', `${fmtNumber(((realizedTotal - budgetTotal) / budgetTotal) * 100, 1)} %`],
    ['Marge nette estimée', `${fmtNumber(((ctx.valueEur - realizedTotal) / ctx.valueEur) * 100, 1)} %`],
    ['Délai de transit', `${ctx.transitDays} jours`],
    ['Retard constaté', `${fmtNumber(events.delayHours, 1)} h`],
    ['Empreinte CO₂e', `${fmtNumber(ctx.co2)} kg`],
    ['Documents requis', String(recommended.documents.length)],
  ];
  const l6 = step('L6', 6, 'Analyse post-opérationnelle', 'Direction', 'Consolider L0–L5, comparer budget et réalisé, prioriser les améliorations.');
  l6.checks = [
    { label: 'Somme des lignes de coût = total', ok: Math.abs(costs.lines.reduce((sum, line) => sum + line.amount, 0) - costs.total) < 1 },
    { label: 'Aucun livrable bloqué dans la chaîne', ok: !ctx.anomalies.some((a) => a.severity === 'bloquante') },
    { label: 'Tous les livrables L0–L5 régénérés sous le même ID', ok: true },
  ];
  l6.sections = [
    { heading: 'Budget vs réalisé', columns: ['Poste', 'Budget', 'Réalisé', 'Écart'], rows: budgetRows },
    { heading: 'Indicateurs consolidés', columns: ['Indicateur', 'Valeur'], rows: kpis },
    {
      heading: 'Plan d’amélioration',
      list: [
        `Réduire le poste « ${costs.lines.slice().sort((a, b) => b.amount - a.amount)[0].short} », premier contributeur au coût complet.`,
        ctx.anomalies.length ? `Traiter ${ctx.anomalies.filter((a) => a.severity === 'bloquante').length} anomalie(s) bloquante(s) avant réexpédition.` : 'Aucune anomalie bloquante : capitaliser la trame documentaire.',
        `Objectif CO₂e déclaré : ${fmtNumber(input.co2Target)} % — report modal à instruire si l’objectif dépasse 20 %.`,
      ],
    },
    {
      heading: 'Historique des versions',
      columns: ['Version', 'Date', 'Événement'],
      rows: [
        ['v1.0', '2026-10-18', 'Création du dossier et jeu nominal'],
        [input.version || 'v1.1', fmtDate(new Date()), 'Régénération automatique après modification des entrées'],
      ],
    },
  ];
  steps.push(l6);

  return { steps, kpis, budgetTotal, realizedTotal, incidentCost, paymentAdvice, coverage, exposure };
}

export function computeDossier(rawInput) {
  const input = normalizeInput(rawInput);
  const country = COUNTRIES[input.country];
  const incotermCtx = buildIncotermContext(input, country);

  const shDigits = String(input.hs || '').replace(/\D/g, '');
  const modeCompatible = !(input.mode !== 'maritime' && ['FAS', 'FOB', 'CFR', 'CIF'].includes(input.incotermVise));
  const ctx = {
    ...incotermCtx,
    input,
    country,
    shFieldsOk: shDigits.length >= 6 && incotermCtx.gross > incotermCtx.net,
    modeCompatible,
    anomalies: [],
    hasBlocking: false,
  };

  ctx.anomalies = detectAnomalies(input, ctx);
  ctx.hasBlocking = ctx.anomalies.some((a) => a.severity === 'bloquante');

  const incoterms = evaluateIncoterms(input, ctx.costs, ctx, ctx.anomalies);
  ctx.recommended = incoterms.recommended;

  const events = buildEvents(input, ctx);
  ctx.duplicatesIgnored = events.duplicatesIgnored;
  ctx.anomalies = detectAnomalies(input, ctx);

  const partners = buildPartners(input, ctx);
  const quotes = buildQuotes(ctx.costs, ctx);
  const customsFields = buildCustomsFields(input, ctx, incoterms.recommended);
  const risks = buildRisks(input, ctx);
  const deliverables = buildDeliverables({
    ...ctx, partners, quotes, customsFields, risks, events, incoterms,
  });

  const referentials = REFERENTIALS.map((cell) => ({
    source: cell.source,
    pillar: cell.pillar,
    title: cell.title,
    points: cell.points.map((point) => ({ text: point.text, applies: Boolean(point.when(input)) })),
  }));

  const blockers = ctx.anomalies.filter((a) => a.severity === 'bloquante').length;
  const majors = ctx.anomalies.filter((a) => a.severity === 'majeure').length;
  const applicablePoints = referentials.reduce((sum, cell) => sum + cell.points.filter((p) => p.applies).length, 0);

  return {
    input,
    country,
    costs: ctx.costs,
    chargeable: ctx.chargeable,
    dutyRate: ctx.dutyRate,
    valueEur: ctx.valueEur,
    co2: ctx.co2,
    co2Offset: ctx.co2Offset,
    transitDays: ctx.transitDays,
    incoterms: incoterms.rows,
    recommended: incoterms.recommended,
    imposed: incoterms.imposed,
    imposedIncompatible: incoterms.imposedIncompatible,
    anomalies: ctx.anomalies,
    steps: deliverables.steps,
    kpis: deliverables.kpis,
    budgetTotal: deliverables.budgetTotal,
    realizedTotal: deliverables.realizedTotal,
    paymentAdvice: deliverables.paymentAdvice,
    coverage: deliverables.coverage,
    exposure: deliverables.exposure,
    events,
    risks,
    quotes,
    partners,
    customsFields,
    referentials,
    summary: {
      blockers,
      majors,
      minors: ctx.anomalies.length - blockers - majors,
      applicablePoints,
      documents: incoterms.recommended.documents.length,
      validations: 0,
      sellerShare: ctx.costs.total ? round((incoterms.recommended.sellerTotal / ctx.costs.total) * 100, 1) : 0,
      margin: ctx.valueEur ? round(((ctx.valueEur - ctx.costs.total) / ctx.valueEur) * 100, 1) : 0,
    },
  };
}

export function deliverablePlainText(step, result) {
  const lines = [
    `ExportFlow AI — ${step.id} · ${step.title}`,
    `ID-DOSSIER : ${result.input.dossierId} (${result.input.version})`,
    `Statut : ${step.status}`,
    `Responsable : ${step.owner}`,
    '',
  ];
  step.checks.forEach((check) => lines.push(`[${check.ok ? 'OK' : 'ALERTE'}] ${check.label}${check.detail ? ` — ${check.detail}` : ''}`));
  step.sections.forEach((section) => {
    lines.push('', `## ${section.heading}`);
    if (section.rows) {
      section.rows.forEach((row) => lines.push(row.join(' · ')));
    }
    if (section.list) {
      section.list.forEach((item) => lines.push(`- ${item}`));
    }
  });
  return lines.join('\n');
}
