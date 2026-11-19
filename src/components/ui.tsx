import type { ReactNode } from 'react'

import { cx } from '../lib/cx'

export function Panel({
  children,
  className,
  id,
  as: Tag = 'section',
}: {
  children: ReactNode
  className?: string
  id?: string
  as?: 'section' | 'div' | 'article'
}) {
  return (
    <Tag id={id} className={cx('print-sheet relative overflow-hidden rounded-[var(--radius-card)] bg-card p-5 sm:p-7', className)}>
      {children}
    </Tag>
  )
}

export function Eyebrow({ children, tone = 'violet' }: { children: ReactNode; tone?: 'violet' | 'muted' | 'light' }) {
  return (
    <p className={cx('caps mb-2', tone === 'violet' && 'text-violet', tone === 'muted' && 'text-muted', tone === 'light' && 'text-violet-light')}>
      {children}
    </p>
  )
}

export function PageTitle({ children, lead }: { children: ReactNode; lead?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <h1 className="display text-[clamp(1.9rem,1.2rem+2.2vw,3.1rem)] text-balance">{children}</h1>
      {lead && <p className="mt-3 text-[15px] leading-relaxed text-muted text-pretty">{lead}</p>}
    </div>
  )
}

export type PillTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'violet' | 'outline'

export function Pill({ tone = 'neutral', children, className }: { tone?: PillTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'round inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-medium whitespace-nowrap',
        tone === 'neutral' && 'bg-soft text-ink-2',
        tone === 'ok' && 'bg-success-soft text-success',
        tone === 'warn' && 'bg-warn-soft text-warn',
        tone === 'danger' && 'bg-danger-soft text-danger',
        tone === 'violet' && 'bg-violet-soft text-violet-deep',
        tone === 'outline' && 'border border-line-strong text-ink-2',
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Kpi({
  label,
  value,
  unit,
  hint,
  tone = 'neutral',
  delta,
}: {
  label: string
  value: string
  unit?: string
  hint?: string
  tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'violet'
  delta?: { text: string; tone?: 'ok' | 'warn' | 'neutral' }
}) {
  return (
    <div className="rounded-[var(--radius-card-sm)] bg-soft p-4">
      <p className="caps text-muted">{label}</p>
      <p
        className={cx(
          'mt-2 flex items-baseline gap-1 text-[clamp(1.35rem,1.1rem+0.7vw,1.85rem)] leading-none font-medium tracking-[-0.04em] tabular-nums',
          tone === 'ok' && 'text-success',
          tone === 'warn' && 'text-warn',
          tone === 'danger' && 'text-danger',
          tone === 'violet' && 'text-violet-deep',
        )}
      >
        {value}
        {unit && <span className="text-[0.55em] font-normal text-muted">{unit}</span>}
      </p>
      {delta && (
        <p
          className={cx(
            'mt-1.5 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium tabular-nums',
            delta.tone === 'ok' && 'bg-success-soft text-success',
            delta.tone === 'warn' && 'bg-warn-soft text-warn',
            (!delta.tone || delta.tone === 'neutral') && 'bg-line/70 text-muted',
          )}
        >
          {delta.text}
        </p>
      )}
      {hint && <p className="mt-1.5 text-[12px] leading-snug text-muted">{hint}</p>}
    </div>
  )
}

export type Column<T> = {
  key: string
  label: string
  render: (row: T, index: number) => ReactNode
  align?: 'left' | 'right'
  width?: string
}

export function DataTable<T>({
  columns,
  rows,
  footer,
  dense = false,
  empty = 'Aucune ligne.',
}: {
  columns: Column<T>[]
  rows: T[]
  footer?: ReactNode[]
  dense?: boolean
  empty?: string
}) {
  if (!rows.length) return <p className="py-6 text-sm text-muted">{empty}</p>
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left">
        <thead>
          <tr className="caps text-muted">
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cx('px-3 py-2 font-medium', c.align === 'right' && 'text-right')} style={c.width ? { width: c.width } : undefined}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-line align-top">
              {columns.map((c) => (
                <td key={c.key} className={cx(dense ? 'px-3 py-2' : 'px-3 py-3', 'text-[13.5px] leading-snug', c.align === 'right' && 'text-right tabular-nums')}>
                  {c.render(row, i)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {footer && (
          <tfoot>
            <tr className="border-t-2 border-line-strong font-medium">
              {footer.map((cell, i) => (
                <td key={i} className={cx('px-3 py-3 text-[13.5px]', i > 0 && 'text-right tabular-nums')}>
                  {cell}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

export function Meter({ value, max = 100, tone = 'violet', label }: { value: number; max?: number; tone?: 'violet' | 'ok' | 'warn' | 'danger'; label?: string }) {
  const width = Math.max(0, Math.min(100, (value / max) * 100))
  return (
    <div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
        <div
          className={cx(
            'h-full rounded-full',
            tone === 'violet' && 'bg-violet',
            tone === 'ok' && 'bg-success',
            tone === 'warn' && 'bg-warn',
            tone === 'danger' && 'bg-danger',
          )}
          style={{ width: `${width}%` }}
        />
      </div>
      {label && <p className="mt-1 text-[11.5px] text-muted">{label}</p>}
    </div>
  )
}

export function Callout({ tone = 'neutral', title, children }: { tone?: 'neutral' | 'ok' | 'warn' | 'danger' | 'violet'; title?: ReactNode; children: ReactNode }) {
  return (
    <div
      className={cx(
        'rounded-[var(--radius-card-sm)] border-l-[3px] p-4 text-[13.5px] leading-relaxed',
        tone === 'neutral' && 'border-line-strong bg-soft',
        tone === 'ok' && 'border-success bg-success-soft/60',
        tone === 'warn' && 'border-warn bg-warn-soft/70',
        tone === 'danger' && 'border-danger bg-danger-soft/60',
        tone === 'violet' && 'border-violet bg-violet-soft/60',
      )}
    >
      {title && <p className="mb-1 font-medium">{title}</p>}
      <div className="text-ink-2">{children}</div>
    </div>
  )
}

export function SectionHeading({ index, children, aside }: { index?: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <h2 className="flex items-baseline gap-2 text-[19px] font-medium tracking-[-0.03em]">
        {index && <span className="text-[12px] font-medium text-violet tabular-nums">{index}</span>}
        {children}
      </h2>
      {aside && <div className="text-[12px] text-muted">{aside}</div>}
    </div>
  )
}

export function StepHead({
  code,
  title,
  owner,
  problem,
  result,
  inputs,
  workflow,
  format,
  validation,
  indicator,
}: {
  code: string
  title: string
  owner: string
  problem: string
  result: string
  inputs: string
  workflow: string
  format: string
  validation: string
  indicator: string
}) {
  const facts = [
    { label: 'Utilisateur métier', value: owner },
    { label: 'Problème professionnel', value: problem },
    { label: 'Résultat attendu', value: result },
    { label: 'Entrées et sources', value: inputs },
    { label: 'Workflow exécuté', value: workflow },
    { label: 'Validation et limite', value: validation },
  ]
  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <Eyebrow>Étape {code.replace('L', '')} · fiche technique d’automatisation</Eyebrow>
          <PageTitle>{title}</PageTitle>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Pill tone="outline">Format : {format}</Pill>
          <Pill tone="violet">Indicateur : {indicator}</Pill>
        </div>
      </div>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {facts.map((f) => (
          <div key={f.label} className="rounded-[var(--radius-card-sm)] bg-soft p-4">
            <dt className="caps text-muted">{f.label}</dt>
            <dd className="mt-1.5 text-[13.5px] leading-snug text-ink-2">{f.value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

export function ExportBar({ children, note }: { children: ReactNode; note?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card-sm)] bg-night px-4 py-3 text-white">
      <p className="text-[12.5px] text-night-muted">{note ?? 'Fichiers générés par le workflow, régénérables à volonté.'}</p>
      <div className="flex flex-wrap gap-2 print:hidden">{children}</div>
    </div>
  )
}

export function ExportButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="round inline-flex h-9 items-center rounded-full border border-white/25 px-3.5 text-[12.5px] font-medium text-white transition-colors duration-150 hover:border-white hover:bg-white hover:text-ink"
    >
      {children}
    </button>
  )
}

export function severityTone(severity: string): PillTone {
  return severity === 'bloquant' ? 'danger' : severity === 'majeur' ? 'warn' : 'neutral'
}

export function statusLabel(status: string) {
  const map: Record<string, PillTone> = {
    conforme: 'ok',
    confirmé: 'ok',
    dérivé: 'violet',
    'à valider': 'warn',
    'à vérifier': 'warn',
    alerte: 'warn',
    manquant: 'danger',
    bloquant: 'danger',
    couvert: 'ok',
    partiel: 'warn',
    'non couvert': 'danger',
    ok: 'ok',
    bloqué: 'danger',
    élevé: 'warn',
    critique: 'danger',
    moyen: 'neutral',
    faible: 'ok',
  }
  return map[status] ?? 'neutral'
}
