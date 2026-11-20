import { useMemo, useState } from 'react'
import { Link } from 'react-router'

import { useChain } from '../components/ChainContext'
import { BarList, SegmentedControl, StackedBar, Timeline, VarianceBars, type BarRow, type TimelineEntry } from '../components/charts'
import { Callout, DataTable, Eyebrow, Kpi, Meter, PageTitle, Panel, Pill, SectionHeading, severityTone } from '../components/ui'
import { runChain, type Severity } from '../lib/engine'
import { decimal, money, num, pct, stamp } from '../lib/format'
import { STEPS } from '../lib/steps'
import { cx } from '../lib/cx'
import { classifyUiState } from '../lib/uiState'

const ARCHITECTURE = [
  { n: '01', title: 'Entrées', text: 'CSV/XLSX estimatifs : partenaires, cotations, facture, colisage, événements, risques, budgets.' },
  { n: '02', title: 'Moteur de règles', text: '18 règles versionnées : scores, poids taxable, valeur en douane, retards, criticité, réconciliation.' },
  { n: '03', title: 'IA bornée', text: '7 prompts structurés : synthèse, extraction, classement d’incident. Aucun calcul confié au modèle.' },
  { n: '04', title: 'Validation humaine', text: 'Quatre points de passage : achats, conformité, transitaire, douane. Décision consignée.' },
  { n: '05', title: 'Livrables', text: 'XLSX, CSV, JSON, impression PDF, journal d’exécution et identifiant d’opération unique.' },
]

const TABS = [
  { id: 'marge', label: 'Marge' },
  { id: 'transport', label: 'Transport' },
  { id: 'paiement', label: 'Paiement' },
  { id: 'ecarts', label: 'Écarts' },
] as const

const signedMoney = (n: number) => `${n > 0 ? '+' : ''}${money(n)}`

type View = (typeof TABS)[number]['id']
type AlertFilter = 'tous' | Severity

const DOSSIER_DETAIL = {
  eyebrow: 'Livrable de synthèse',
  title: 'Rapport, cartographie et preuves',
  owner: 'Aymane Rouchdi — projet professionnel de fin de module',
  deliverable: 'Dossier professionnel, cartographie des sept étapes, jeux de données, prompts, règles exportables et comparatif manuel/automatisé.',
  indicator: 'Pièces vérifiables et régénération des livrables à l’identique.',
  path: 'dossier',
}

export function Cockpit() {
  const { result, scenario } = useChain()
  const { l0, l1, l2, l3, l4, l5, l6, anomalies, alerts, logs } = result
  const op = result.dataset.operation
  const blocking = anomalies.filter((a) => a.severity === 'bloquant').length

  const [view, setView] = useState<View>('marge')
  const [offerId, setOfferId] = useState(() => l2.recommended.id)
  const [selected, setSelected] = useState(() => anomalies.find((a) => a.severity === 'bloquant')?.step ?? STEPS[0].code)
  const [filter, setFilter] = useState<AlertFilter>('tous')
  const [suivi, setSuivi] = useState<'tous' | 'ecarts'>('tous')

  // Le jeu nominal sert de référence : les écarts affichés sur les KPI sont
  // calculés par le même moteur, jamais saisis à la main.
  const baseline = useMemo(() => (scenario === 'perturbe' ? runChain('nominal') : null), [scenario])
  const delta = baseline
    ? {
        anomalies: anomalies.length - baseline.anomalies.length,
        cost: l6.actualTotal - baseline.l6.actualTotal,
        margin: l6.marginPct - baseline.l6.marginPct,
      }
    : null

  const focusStep = (code: string) => {
    setSelected(code)
    document.getElementById('chaine')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const offer = l2.offers.find((o) => o.id === offerId) ?? l2.recommended
  const visibleAlerts = filter === 'tous' ? alerts : alerts.filter((a) => a.severity === filter)
  const isDossier = selected === 'dossier'
  const step = STEPS.find((s) => s.code === selected)
  const stepAnomalies = anomalies.filter((a) => a.step === selected)

  const metricFor = (code: string) => {
    switch (code) {
      case 'L0':
        return l0.blocked
          ? 'Calcul bloqué — poids à corriger'
          : `${decimal(l0.recommended?.final ?? 0)}/100 pour ${l0.recommended?.name ?? '—'}`
      case 'L1':
        return `${pct(l1.sourcedPct)} des obligations sourcées`
      case 'L2':
        return `${l2.recommended.carrier} · ${money(l2.recommended.landed)}`
      case 'L3':
        return `${l3.fieldsCorrect}/${l3.fieldsTotal} champs exploitables`
      case 'L4':
        return `${num(l4.delayH, 1)} h de retard · ${l4.incidents} incident(s)`
      case 'L5':
        return `${pct(l5.coveragePct)} des risques couverts`
      case 'L6':
        return `${l6.variance >= 0 ? '+' : ''}${decimal(l6.variancePct)} % vs budget`
      default:
        return ''
    }
  }

  const detail = isDossier
    ? { ...DOSSIER_DETAIL, metric: `${logs.length} entrées de journal` }
    : step
      ? {
          eyebrow: `Étape ${step.code.replace('L', '')} · ${step.short}`,
          title: step.title,
          owner: step.owner,
          deliverable: step.deliverable,
          indicator: step.indicator,
          path: step.path,
          metric: metricFor(step.code),
        }
      : null

  const signals: { label: string; value: number | null; tone: 'violet' | 'ok' | 'warn'; note: string }[] = [
    {
      label: 'Score sourcing',
      value: l0.blocked ? null : (l0.recommended?.final ?? 0),
      tone: l0.blocked ? 'warn' : 'violet',
      note: l0.blocked ? 'calcul bloqué — poids à corriger' : `${l0.recommended?.name ?? '—'} en tête du classement`,
    },
    {
      label: 'Obligations sourcées',
      value: l1.sourcedPct,
      tone: l1.sourcedPct >= 80 ? 'ok' : 'warn',
      note: `${l1.sourced} sur ${l1.applicable} · ${l1.confirmed} confirmées`,
    },
    {
      label: 'Champs douaniers exploitables',
      value: (l3.fieldsCorrect / l3.fieldsTotal) * 100,
      tone: l3.fieldsCorrect === l3.fieldsTotal ? 'ok' : 'warn',
      note: `${l3.fieldsCorrect} / ${l3.fieldsTotal} · ${money(l3.customsValueMad, 'MAD')} déclarés`,
    },
    {
      label: 'Couverture des risques',
      value: l5.coveragePct,
      tone: l5.coveragePct >= 70 ? 'ok' : 'warn',
      note: `${money(l5.exposure)} exposés · ${l5.criticalCount} risque(s) critique(s)`,
    },
    {
      label: 'Gain de temps documentaire',
      value: l6.timeSavedPct,
      tone: 'violet',
      note: `${l6.manualHours} h manuelles → ${decimal(l6.autoHours)} h assistées`,
    },
  ]

  const offerRows: BarRow[] = l2.offers.map((o) => ({
    id: o.id,
    label: o.carrier,
    value: o.landed,
    badge: o.id === l2.recommended.id ? <Pill tone="violet">Retenu</Pill> : undefined,
    meta: `${o.mode} · ${o.days} j · ${money(o.perKg)}/kg`,
    note: o.eligible ? undefined : 'offre non éligible au regard du délai',
    tone: o.eligible ? 'neutral' : 'warn',
  }))

  const timeline: TimelineEntry[] = l4.rows.map((row) => {
    const delay = row.delayH ?? 0
    const parts = [row.note, delay !== 0 ? `${delay > 0 ? '+' : ''}${num(delay, 1)} h vs prévu` : row.flag]
    return {
      id: row.id,
      time: stamp(row.at),
      title: row.place,
      tag: row.status,
      meta: parts.filter(Boolean).join(' · ') || undefined,
      tone: row.kind === 'incident' ? 'danger' : delay > 0 ? 'warn' : 'ok',
    }
  })

  const flaggedTimeline = timeline.filter((entry) => entry.tone !== 'ok')
  const displayedTimeline = suivi === 'ecarts' ? flaggedTimeline : timeline

  const stepStatus = (code: string) => {
    const own = anomalies.filter((a) => a.step === code)
    if (own.some((a) => a.severity === 'bloquant')) return { tone: 'danger' as const, label: 'Bloqué' }
    if (own.length) return { tone: 'warn' as const, label: `${own.length} anomalie(s)` }
    return { tone: 'ok' as const, label: 'Validé' }
  }

  return (
    <>
      <Panel>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px] xl:items-end">
          <div>
            <Eyebrow>Cas fil rouge · entreprise marocaine · données estimatives</Eyebrow>
            <PageTitle lead="Argania Cosmétique exporte 1 200 flacons d’huile d’argan bio à Lyon. Une seule opération, sept étapes du support de cours, sept livrables produits par un workflow exécutable — du sourcing à l’analyse post-opérationnelle.">
              Sept étapes,
              <br />
              sept livrables générés
            </PageTitle>
            <div className="mt-4 flex flex-wrap gap-1.5">
              <Pill tone="outline">{num(op.qty)} flacons</Pill>
              <Pill tone="outline">{op.incoterm.split(' — ')[0]}</Pill>
              <Pill tone="outline">{l4.rows.length} événements suivis</Pill>
              <Pill tone={scenario === 'nominal' ? 'ok' : 'warn'}>{scenario === 'nominal' ? 'Jeu nominal' : 'Jeu perturbé'}</Pill>
            </div>
          </div>
          <div className="rounded-[var(--radius-card-sm)] bg-night p-4 text-white">
            <div className="flex items-center justify-between gap-2">
              <p className="caps text-violet-light">Opération</p>
              <span className="inline-flex items-center gap-1.5 text-[11px] text-night-muted">
                <span aria-hidden className={cx('size-1.5 rounded-full', blocking ? 'bg-danger' : 'bg-success')} />
                {blocking ? `${blocking} bloquante(s)` : 'sans blocage'}
              </span>
            </div>
            <p className="mt-1 text-[22px] font-medium tracking-[-0.03em] tabular-nums">{op.id}</p>
            <dl className="mt-3 grid gap-1.5 text-[12.5px]">
              <div className="flex justify-between gap-3">
                <dt className="text-night-muted">Flux</dt>
                <dd>Exportation · FCA</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-night-muted">Destinataire</dt>
                <dd className="text-right">Botanique &amp; Co, Lyon</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-night-muted">Valeur</dt>
                <dd className="tabular-nums">{money(op.qty * op.unitPrice)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-night-muted">Poids / volume</dt>
                <dd className="tabular-nums">{num(op.grossKg)} kg · {decimal(op.volumeM3)} m³</dd>
              </div>
              <div className="flex justify-between gap-3 border-t border-white/12 pt-1.5">
                <dt className="text-night-muted">Run</dt>
                <dd className="tabular-nums">{stamp(result.runAt)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <Kpi label="Livrables produits" value={`${STEPS.length}/${STEPS.length}`} hint="Un fichier natif par étape, avec journal d’exécution" tone="ok" />
          <Kpi
            label="Anomalies détectées"
            value={String(anomalies.length)}
            hint={`${blocking} bloquante(s) · ${anomalies.filter((a) => a.severity === 'majeur').length} majeure(s)`}
            tone={blocking ? 'danger' : anomalies.length ? 'warn' : 'ok'}
            delta={
              delta
                ? {
                    text: `${delta.anomalies > 0 ? '+' : ''}${delta.anomalies} vs nominal`,
                    tone: delta.anomalies > 0 ? 'warn' : 'ok',
                  }
                : undefined
            }
          />
          <Kpi
            label="Coût complet opération"
            value={money(l6.actualTotal).replace(' €', '')}
            unit="€"
            hint={`${money(l6.costPerUnit)} par flacon expédié`}
            delta={delta ? { text: `${signedMoney(delta.cost)} vs nominal`, tone: delta.cost > 0 ? 'warn' : 'ok' } : undefined}
          />
          <Kpi
            label="Marge nette"
            value={pct(l6.marginPct)}
            hint={`${money(l6.margin)} après coûts logistiques et revient`}
            tone={l6.marginPct > 40 ? 'ok' : 'warn'}
            delta={
              delta
                ? {
                    text: `${delta.margin > 0 ? '+' : ''}${decimal(delta.margin)} pts vs nominal`,
                    tone: delta.margin < 0 ? 'warn' : 'ok',
                  }
                : undefined
            }
          />
        </div>
        {scenario === 'perturbe' && (
          <div className="mt-2">
            <Callout tone="warn" title="Jeu perturbé actif">
              Les entrées sont dégradées : les garde-fous bloquent le score de sourcing, l’arbitrage transport change d’offre, le
              dossier douanier signale une contradiction de quantités et le suivi une incohérence de séquence. Chaque livrable est
              régénéré sans intervention manuelle.
            </Callout>
          </div>
        )}
      </Panel>

      <Panel>
        <SectionHeading index="L6" aside={`Réconciliation ${l6.reconciled ? 'vérifiée' : 'refusée'} · ${money(l6.actualTotal)} de coûts`}>
          Économie de l’opération
        </SectionHeading>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div>
            <SegmentedControl value={view} options={TABS} onChange={setView} label="Lecture de l’économie" />

            {view === 'marge' && (
              <div className="mt-4">
                <p className="caps mb-2 text-muted">Sur {money(l6.revenue)} facturés</p>
                <StackedBar
                  total={l6.revenue}
                  format={money}
                  slices={[
                    { id: 'cogs', label: 'Revient produit', value: l6.cogs, className: 'bg-ink-2' },
                    { id: 'log', label: 'Logistique et frais', value: l6.actualTotal, className: 'bg-violet-light' },
                    { id: 'marge', label: 'Marge nette', value: l6.margin, className: 'bg-violet' },
                  ]}
                />
                <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
                  Coût complet de {money(l6.cogs + l6.actualTotal)}, soit {money(l6.costPerUnit)} par flacon. L’écart au budget reste
                  à {pct(Math.abs(l6.variancePct))} ({money(l6.variance)}), sous le seuil d’alerte de 10 %.
                </p>
              </div>
            )}

            {view === 'transport' && (
              <div className="mt-4">
                <BarList rows={offerRows} selectedId={offer.id} onSelect={setOfferId} format={money} />
                <div className="mt-4 grid gap-2 sm:grid-cols-3">
                  {[
                    { label: 'Fret', value: money(offer.freight) },
                    { label: 'Assurance', value: money(offer.insurance) },
                    { label: 'Coût de possession', value: money(offer.possession) },
                  ].map((item) => (
                    <div key={item.label} className="rounded-[var(--radius-xs)] bg-soft p-3">
                      <p className="caps text-muted">{item.label}</p>
                      <p className="mt-1 text-[15px] font-medium tabular-nums">{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[12px] leading-snug text-muted">
                  {offer.scope} · paiement {offer.payment} · validité {offer.validityDays} j. {l2.reason}
                </p>
              </div>
            )}

            {view === 'ecarts' && (
              <div className="mt-4">
                <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="caps text-muted">Réalisé vs budget · {l6.lines.length} lignes</p>
                  <span className={cx('text-[12px] tabular-nums', Math.abs(l6.variancePct) > 10 ? 'text-warn' : 'text-muted')}>
                    {signedMoney(l6.variance)} · {pct(Math.abs(l6.variancePct))} du budget
                  </span>
                </div>
                <VarianceBars rows={l6.lines} format={money} />
                <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
                  Seuil d’alerte à ±10 % : {l6.lines.filter((line) => line.flagged).length} ligne(s) signalée(s). Réconciliation{' '}
                  {l6.reconciled ? 'vérifiée' : 'refusée'} sur {money(l6.actualTotal)} de coûts réels.
                </p>
              </div>
            )}

            {view === 'paiement' && (
              <div className="mt-4 grid gap-2">
                {l5.options.map((option) => {
                  const retained = option.id === l5.recommendedOption.id
                  return (
                    <div
                      key={option.id}
                      className={cx(
                        'rounded-[var(--radius-xs)] border p-3 transition-colors',
                        retained ? 'border-violet bg-violet-soft/40' : 'border-line',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-[13px] font-medium">{option.label}</p>
                        <span className="text-[13px] tabular-nums">{money(option.cost)}</span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                        <Pill tone={option.security === 'élevé' ? 'ok' : option.security === 'moyen' ? 'warn' : 'danger'}>
                          Sécurité {option.security}
                        </Pill>
                        <span>{option.delay}</span>
                        {retained && <Pill tone="violet">Retenu</Pill>}
                      </div>
                      <p className="mt-1.5 text-[12px] leading-snug text-muted">{option.note}</p>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <div className="flex items-baseline justify-between gap-2">
              <p className="caps text-muted">Signaux de contrôle</p>
              <span className="text-[11.5px] text-muted tabular-nums">{anomalies.length} anomalie(s)</span>
            </div>
            <div className="mt-3 grid gap-3.5">
              {signals.map((signal) => (
                <div key={signal.label}>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[12.5px] leading-snug">{signal.label}</span>
                    <span className="text-[12px] font-medium tabular-nums">
                      {signal.value === null ? 'non calculé' : pct(signal.value)}
                    </span>
                  </div>
                  <div className="mt-1.5">
                    {signal.value === null ? (
                      <div className="h-2 w-full rounded-full border border-dashed border-line-strong" aria-hidden />
                    ) : (
                      <Meter value={signal.value} tone={signal.tone} />
                    )}
                  </div>
                  <p className="mt-1 text-[11.5px] leading-snug text-muted">{signal.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Panel>

      <Panel id="chaine" className="scroll-mt-3">
        <SectionHeading index="→" aside="Sélectionnez une étape pour lire sa fiche et son résultat">
          Chaîne de traitement
        </SectionHeading>
        <div className="grid gap-4 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.25fr)]">
          <ul className="grid content-start gap-0.5">
            {STEPS.map((item) => {
              const status = stepStatus(item.code)
              const active = selected === item.code
              return (
                <li key={item.code}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.code)}
                    aria-pressed={active}
                    className={cx(
                      'flex w-full items-center gap-3 rounded-[var(--radius-xs)] px-2.5 py-2 text-left transition-colors duration-150',
                      active ? 'bg-night text-white' : 'hover:bg-soft',
                    )}
                  >
                    <span className={cx('w-6 shrink-0 text-[11px] font-medium tabular-nums', active ? 'text-violet-light' : 'text-muted')}>
                      {item.code}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] leading-snug font-medium">{item.short}</span>
                      <span className={cx('block truncate text-[11.5px] leading-snug', active ? 'text-night-muted' : 'text-muted')}>
                        {metricFor(item.code)}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cx(
                        'size-2 shrink-0 rounded-full',
                        status.tone === 'danger' ? 'bg-danger' : status.tone === 'warn' ? 'bg-warn' : 'bg-success',
                      )}
                    />
                  </button>
                </li>
              )
            })}
            <li>
              <button
                type="button"
                onClick={() => setSelected('dossier')}
                aria-pressed={isDossier}
                className={cx(
                  'mt-1 flex w-full items-center gap-3 rounded-[var(--radius-xs)] border border-line px-2.5 py-2 text-left transition-colors duration-150',
                  isDossier ? 'bg-night text-white' : 'hover:bg-soft',
                )}
              >
                <span className={cx('w-6 shrink-0 text-[11px]', isDossier ? 'text-violet-light' : 'text-muted')}>7</span>
                <span className="min-w-0 flex-1 text-[13px] leading-snug font-medium">Dossier &amp; preuves</span>
                <span className={cx('text-[11px]', isDossier ? 'text-night-muted' : 'text-muted')}>{logs.length} entrées</span>
              </button>
            </li>
          </ul>

          {detail && (
            <div className="rounded-[var(--radius-card-sm)] bg-soft p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="caps text-violet">{detail.eyebrow}</p>
                  <p className="mt-1 text-[19px] leading-tight font-medium tracking-[-0.03em]">{detail.title}</p>
                </div>
                {isDossier ? (
                  <Pill tone="neutral">Preuves</Pill>
                ) : (
                  <Pill tone={stepStatus(selected).tone === 'danger' ? 'danger' : stepStatus(selected).tone === 'warn' ? 'warn' : 'ok'}>
                    {stepStatus(selected).label}
                  </Pill>
                )}
              </div>

              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="caps text-muted">Responsable</dt>
                  <dd className="mt-0.5 text-[13px] leading-snug text-ink-2">{detail.owner}</dd>
                </div>
                <div>
                  <dt className="caps text-muted">Mesure du run</dt>
                  <dd className="mt-0.5 text-[13px] leading-snug text-ink-2 tabular-nums">{detail.metric}</dd>
                </div>
                <div>
                  <dt className="caps text-muted">Livrable</dt>
                  <dd className="mt-0.5 text-[13px] leading-snug text-ink-2">{detail.deliverable}</dd>
                </div>
                <div>
                  <dt className="caps text-muted">Indicateur</dt>
                  <dd className="mt-0.5 text-[13px] leading-snug text-ink-2">{detail.indicator}</dd>
                </div>
              </dl>

              {stepAnomalies.length > 0 && (
                <ul className="mt-4 grid gap-1.5 border-t border-line pt-3">
                  {stepAnomalies.map((anomaly) => (
                    <li key={anomaly.id} className="flex flex-wrap items-baseline gap-2 text-[12.5px] leading-snug">
                      <Pill tone={severityTone(anomaly.severity)}>{anomaly.severity}</Pill>
                      <span className="min-w-0 flex-1">{anomaly.message}</span>
                      <span className="text-[11px] text-muted">{anomaly.rule}</span>
                    </li>
                  ))}
                </ul>
              )}

              <Link
                to={`/${detail.path}`}
                className="mt-4 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-violet hover:underline"
              >
                Ouvrir {isDossier ? 'le dossier' : 'l’étape'} <span aria-hidden>→</span>
              </Link>
            </div>
          )}
        </div>
      </Panel>

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="L4" aside={`${decimal(l4.transitDays)} j de transit · ${num(l4.delayH, 1)} h de retard`}>
            Suivi de l’expédition
          </SectionHeading>
          <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 border-b border-line pb-3">
            <div>
              <p className="caps text-muted">Livré</p>
              <p className="mt-0.5 text-[15px] font-medium tabular-nums">{l4.delivered ? 'Oui' : 'Non'}</p>
            </div>
            <div>
              <p className="caps text-muted">Incidents</p>
              <p className="mt-0.5 text-[15px] font-medium tabular-nums">{l4.incidents}</p>
            </div>
            <div>
              <p className="caps text-muted">Événements</p>
              <p className="mt-0.5 text-[15px] font-medium tabular-nums">{l4.rows.length}</p>
            </div>
            <div className="min-w-0 flex-1">
              <p className="caps text-muted">Réserve à l’arrivée</p>
              <p className="mt-0.5 truncate text-[13px] text-ink-2" title={l4.reserves}>{l4.reserves}</p>
            </div>
          </div>
          <div className="mb-3">
            <SegmentedControl
              value={suivi}
              options={[
                { id: 'tous' as const, label: `Tous (${timeline.length})` },
                { id: 'ecarts' as const, label: `À surveiller (${flaggedTimeline.length})` },
              ]}
              onChange={setSuivi}
              label="Filtrer les événements de suivi"
            />
          </div>
          {(() => {
            const state = classifyUiState({ data: displayedTimeline, isEmpty: (d) => d.length === 0 })
            if (state.status === 'ready') return <Timeline entries={state.data} />
            return <p className="text-[13px] text-muted">Aucun événement à surveiller sur ce run.</p>
          })()}
        </Panel>

        <Panel>
          <SectionHeading index="!" aside={`${visibleAlerts.length} alerte(s) affichée(s)`}>
            Alertes et écarts
          </SectionHeading>
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(['tous', 'bloquant', 'majeur', 'mineur'] as const).map((option) => {
              const count = option === 'tous' ? alerts.length : alerts.filter((a) => a.severity === option).length
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  aria-pressed={filter === option}
                  className={cx(
                    'round h-7 rounded-full px-3 text-[12px] font-medium transition-colors duration-150',
                    filter === option ? 'bg-night text-white' : 'bg-soft text-muted hover:text-ink',
                  )}
                >
                  {option === 'tous' ? 'Toutes' : option} ({count})
                </button>
              )
            })}
          </div>
          {visibleAlerts.length === 0 ? (
            <p className="text-[13.5px] text-muted">Aucune alerte sur ce run.</p>
          ) : (
            <>
              <ul className="grid gap-2">
                {visibleAlerts.map((alert) => (
                  <li key={alert.id}>
                    <button
                      type="button"
                      onClick={() => focusStep(alert.step)}
                      aria-pressed={selected === alert.step}
                      className={cx(
                        'flex w-full flex-wrap items-start gap-3 rounded-[var(--radius-card-sm)] bg-soft p-3 text-left transition-colors duration-150 hover:bg-violet-soft/50',
                        selected === alert.step && 'bg-violet-soft/60',
                      )}
                    >
                      <Pill tone={severityTone(alert.severity)}>{alert.severity}</Pill>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13.5px] leading-snug font-medium">{alert.title}</span>
                        <span className="block text-[12.5px] leading-snug text-muted">{alert.detail}</span>
                      </span>
                      <span className="text-[11px] text-muted tabular-nums">{alert.step} →</span>
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11.5px] leading-snug text-muted">
                Une alerte ouvre la fiche de son étape dans la chaîne de traitement.
              </p>
            </>
          )}
        </Panel>
      </div>

      <Panel>
        <SectionHeading index="§7" aside="Figure de principe — aucun système officiel connecté">
          Architecture exécutée
        </SectionHeading>
        <ol className="grid gap-2 md:grid-cols-5">
          {ARCHITECTURE.map((a, i) => (
            <li key={a.n} className="relative rounded-[var(--radius-card-sm)] border border-line p-4">
              <p className="caps text-violet">{a.n}</p>
              <p className="mt-1 text-[14px] font-medium">{a.title}</p>
              <p className="mt-1 text-[12px] leading-snug text-muted">{a.text}</p>
              {i < ARCHITECTURE.length - 1 && (
                <span aria-hidden className="absolute top-1/2 -right-[9px] hidden text-line-strong md:block">
                  →
                </span>
              )}
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-2 lg:grid-cols-2">
          <Callout tone="violet" title="Répartition IA / règles">
            Les calculs, contrôles et arbitrages sont déterministes et rejouables. L’IA intervient uniquement en rédaction,
            extraction et classement, sur des données bornées, avec citation des montants fournis. Chaque prompt porte ses
            interdictions.
          </Callout>
          <Callout tone="neutral" title="Traçabilité">
            {logs.length} entrées de journal, {alerts.length} alertes et {anomalies.length} anomalies sont horodatées et conservées
            par run. Le run courant est {result.runId}.
          </Callout>
        </div>
      </Panel>

      <Panel>
        <SectionHeading index="◷" aside="Extrait — journal complet dans le dossier">
          Journal d’exécution
        </SectionHeading>
        <DataTable
          dense
          rows={logs.slice(-8).reverse()}
          columns={[
            { key: 'step', label: 'Étape', width: '3.5rem', render: (l) => <span className="text-[12px] text-violet tabular-nums">{l.step}</span> },
            { key: 'action', label: 'Action', render: (l) => <span className="leading-snug">{l.action}</span> },
            {
              key: 'status',
              label: 'Statut',
              width: '6rem',
              render: (l) => <Pill tone={l.status === 'bloqué' ? 'danger' : l.status === 'alerte' ? 'warn' : 'ok'}>{l.status}</Pill>,
            },
            { key: 'at', label: 'Heure', width: '4.5rem', align: 'right', render: (l) => <span className="text-[12px] text-muted tabular-nums">{stamp(l.at)}</span> },
          ]}
        />
        <Link to="/dossier" className="mt-3 inline-block text-[12.5px] text-violet hover:underline">
          Voir les 7 livrables et les preuves →
        </Link>
      </Panel>
    </>
  )
}
