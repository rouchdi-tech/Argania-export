import { Link } from 'react-router'

import { useChain } from '../components/ChainContext'
import { Callout, DataTable, Eyebrow, Kpi, PageTitle, Panel, Pill, SectionHeading, severityTone } from '../components/ui'
import { decimal, money, num, pct, stamp } from '../lib/format'
import { STEPS } from '../lib/steps'

const ARCHITECTURE = [
  { n: '01', title: 'Entrées', text: 'CSV/XLSX estimatifs : partenaires, cotations, facture, colisage, événements, risques, budgets.' },
  { n: '02', title: 'Moteur de règles', text: '18 règles versionnées : scores, poids taxable, valeur en douane, retards, criticité, réconciliation.' },
  { n: '03', title: 'IA bornée', text: '7 prompts structurés : synthèse, extraction, classement d’incident. Aucun calcul confié au modèle.' },
  { n: '04', title: 'Validation humaine', text: 'Quatre points de passage : achats, conformité, transitaire, douane. Décision consignée.' },
  { n: '05', title: 'Livrables', text: 'XLSX, CSV, JSON, impression PDF, journal d’exécution et identifiant d’opération unique.' },
]

export function Cockpit() {
  const { result, scenario } = useChain()
  const { l0, l1, l2, l3, l4, l5, l6, anomalies, alerts, logs } = result
  const op = result.dataset.operation
  const blocking = anomalies.filter((a) => a.severity === 'bloquant').length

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

  const stepStatus = (code: string) => {
    const own = anomalies.filter((a) => a.step === code)
    if (own.some((a) => a.severity === 'bloquant')) return { tone: 'danger' as const, label: 'Bloqué' }
    if (own.length) return { tone: 'warn' as const, label: `${own.length} anomalie(s)` }
    return { tone: 'ok' as const, label: 'Validé' }
  }

  return (
    <>
      <Panel>
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-end">
          <div>
            <Eyebrow>Cas fil rouge · entreprise marocaine · données estimatives</Eyebrow>
            <PageTitle lead="Argania Cosmétique exporte 1 200 flacons d’huile d’argan bio à Lyon. Une seule opération, sept étapes du support de cours, sept livrables produits par un workflow exécutable — du sourcing à l’analyse post-opérationnelle.">
              Sept étapes,
              <br />
              sept livrables générés
            </PageTitle>
          </div>
          <div className="rounded-[var(--radius-card-sm)] bg-night p-4 text-white">
            <p className="caps text-violet-light">Opération</p>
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
              <div className="flex justify-between gap-3">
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
          />
          <Kpi label="Coût complet opération" value={money(l6.actualTotal).replace(' €', '')} unit="€" hint={`${money(l6.costPerUnit)} par flacon expédié`} />
          <Kpi label="Marge nette" value={pct(l6.marginPct)} hint={`${money(l6.margin)} après coûts logistiques et revient`} tone={l6.marginPct > 40 ? 'ok' : 'warn'} />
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
        <SectionHeading index="→" aside="Chaque étape alimente la suivante via l’identifiant EXP-2026-014">
          Chaîne de traitement
        </SectionHeading>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step) => {
            const status = stepStatus(step.code)
            return (
              <Link
                key={step.code}
                to={`/${step.path}`}
                className="group flex flex-col justify-between rounded-[var(--radius-card-sm)] bg-soft p-4 transition-colors duration-200 hover:bg-violet-soft/70"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="caps text-violet">{step.code}</span>
                    <Pill tone={status.tone}>{status.label}</Pill>
                  </div>
                  <p className="mt-2 text-[15px] font-medium leading-snug tracking-[-0.02em]">{step.title}</p>
                  <p className="mt-1 text-[12.5px] leading-snug text-muted">{step.deliverable}</p>
                </div>
                <p className="mt-3 border-t border-line pt-2 text-[12px] leading-snug text-ink-2">{metricFor(step.code)}</p>
              </Link>
            )
          })}
          <Link
            to="/dossier"
            className="group flex flex-col justify-between rounded-[var(--radius-card-sm)] bg-night p-4 text-white transition-colors duration-200 hover:bg-violet-deep"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="caps text-violet-light">Dossier</span>
                <Pill tone="neutral" className="bg-white/15 text-white">
                  Preuves
                </Pill>
              </div>
              <p className="mt-2 text-[15px] font-medium leading-snug">Rapport, cartographie et fiches techniques</p>
              <p className="mt-1 text-[12.5px] leading-snug text-night-muted">
                Jeux de données, dictionnaire, prompts, règles exportables, comparatif manuel/automatisé.
              </p>
            </div>
            <p className="mt-3 border-t border-white/15 pt-2 text-[12px] text-white">Ouvrir le dossier →</p>
          </Link>
        </div>
      </Panel>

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

      <div className="grid gap-2 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Panel>
          <SectionHeading index="!" aside={`${alerts.length} alerte(s) émise(s)`}>
            Alertes et écarts
          </SectionHeading>
          {alerts.length === 0 ? (
            <p className="text-[13.5px] text-muted">Aucune alerte sur ce run.</p>
          ) : (
            <ul className="grid gap-2">
              {alerts.map((a) => (
                <li key={a.id} className="flex flex-wrap items-start gap-3 rounded-[var(--radius-card-sm)] bg-soft p-3">
                  <Pill tone={severityTone(a.severity)}>{a.severity}</Pill>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium leading-snug">{a.title}</p>
                    <p className="text-[12.5px] leading-snug text-muted">{a.detail}</p>
                  </div>
                  <span className="text-[11px] text-muted tabular-nums">{a.step}</span>
                </li>
              ))}
            </ul>
          )}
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
              { key: 'at', label: 'Heure', width: '4.5rem', align: 'right', render: (l) => <span className="text-[12px] text-muted tabular-nums">{stamp(l.at)}</span> },
            ]}
          />
          <Link to="/dossier" className="mt-3 inline-block text-[12.5px] text-violet hover:underline">
            Voir les 7 livrables et les preuves →
          </Link>
        </Panel>
      </div>
    </>
  )
}
