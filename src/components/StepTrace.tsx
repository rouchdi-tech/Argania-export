import type { ReactNode } from 'react'

import { cx } from '../lib/cx'
import { stamp } from '../lib/format'
import { useChain } from './ChainContext'
import { DataTable, Panel, Pill, SectionHeading, severityTone } from './ui'

/** Anomalies, alertes et journal d'exécution d'une étape : la preuve d'audit. */
export function StepTrace({ code }: { code: string }) {
  const { result } = useChain()
  const anomalies = result.anomalies.filter((a) => a.step === code)
  const alerts = result.alerts.filter((a) => a.step === code)
  const logs = result.logs.filter((l) => l.step === code)

  return (
    <div className="grid gap-2 xl:grid-cols-2">
      <Panel>
        <SectionHeading index={code} aside={`${anomalies.length} anomalie(s) · ${alerts.length} alerte(s)`}>
          Contrôles exécutés
        </SectionHeading>
        {anomalies.length === 0 && alerts.length === 0 ? (
          <p className="text-[13.5px] text-muted">
            Aucune anomalie sur ce jeu de données : tous les contrôles de l’étape sont passés.
          </p>
        ) : (
          <ul className="grid gap-2">
            {anomalies.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-card-sm)] bg-soft p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={severityTone(a.severity)}>{a.severity}</Pill>
                  <span className="text-[11px] text-muted tabular-nums">{a.id}</span>
                  <span className="text-[11px] text-muted">{a.rule}</span>
                </div>
                <p className="mt-1.5 text-[13px] leading-snug text-ink-2">{a.message}</p>
              </li>
            ))}
            {alerts.map((a) => (
              <li key={a.id} className="rounded-[var(--radius-card-sm)] border border-line p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone={severityTone(a.severity)}>alerte</Pill>
                  <span className="text-[11px] text-muted tabular-nums">
                    {a.id} · {stamp(a.at)}
                  </span>
                </div>
                <p className="mt-1.5 text-[13px] font-medium leading-snug">{a.title}</p>
                <p className="text-[13px] leading-snug text-muted">{a.detail}</p>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel>
        <SectionHeading aside={`${logs.length} entrées horodatées`}>Journal d’exécution</SectionHeading>
        <DataTable
          dense
          rows={logs}
          columns={[
            { key: 'seq', label: '#', width: '2.5rem', render: (l) => <span className="text-muted tabular-nums">{l.seq}</span> },
            { key: 'at', label: 'Heure', width: '4.5rem', render: (l) => <span className="tabular-nums text-muted">{stamp(l.at)}</span> },
            { key: 'action', label: 'Action', render: (l) => <span className="leading-snug">{l.action}</span> },
            { key: 'rule', label: 'Règle', width: '8rem', render: (l) => <span className="text-[12px] text-muted">{l.rule}</span> },
            {
              key: 'status',
              label: 'Statut',
              width: '5.5rem',
              render: (l) => (
                <span className={cx('text-[11.5px]', l.status === 'bloqué' ? 'text-danger' : l.status === 'alerte' ? 'text-warn' : 'text-success')}>
                  {l.status}
                </span>
              ),
            },
          ]}
        />
      </Panel>
    </div>
  )
}

/** Petit encart de validation humaine, présent sur chaque livrable. */
export function ValidationNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card-sm)] border border-dashed border-line-strong p-4">
      <p className="caps text-muted">Validation humaine</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{children}</p>
    </div>
  )
}

