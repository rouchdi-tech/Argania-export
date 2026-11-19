import { useRef, type KeyboardEvent, type ReactNode } from 'react'

import { cx } from '../lib/cx'

/** Petit sélecteur segmenté, utilisé pour changer de lecture dans un panneau. */
export function SegmentedControl<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: ReadonlyArray<{ id: T; label: string }>
  onChange: (id: T) => void
  label: string
}) {
  const buttons = useRef<Array<HTMLButtonElement | null>>([])

  const move = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + options.length) % options.length
    onChange(options[next].id)
    buttons.current[next]?.focus()
  }

  return (
    <div role="tablist" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-full bg-soft p-1">
      {options.map((option, index) => (
        <button
          key={option.id}
          ref={(node) => {
            buttons.current[index] = node
          }}
          type="button"
          role="tab"
          aria-selected={value === option.id}
          tabIndex={value === option.id ? 0 : -1}
          onClick={() => onChange(option.id)}
          onKeyDown={(event) => move(event, index)}
          className={cx(
            'round h-8 rounded-full px-3.5 text-[12.5px] font-medium transition-colors duration-150',
            value === option.id ? 'bg-night text-white' : 'text-muted hover:text-ink',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export type Slice = {
  id: string
  label: string
  value: number
  /** Classe de fond Tailwind du segment (bg-…). */
  className: string
}

/** Barre empilée à 100 % avec légende chiffrée : lecture immédiate d’une répartition. */
export function StackedBar({
  slices,
  total,
  format,
}: {
  slices: Slice[]
  total: number
  format: (n: number) => string
}) {
  return (
    <div>
      <div className="flex h-4 w-full overflow-hidden rounded-full bg-soft" role="img" aria-label="Répartition du chiffre d’affaires">
        {slices.map((slice) => (
          <span
            key={slice.id}
            className={cx('h-full transition-[width] duration-500', slice.className)}
            style={{ width: `${(slice.value / total) * 100}%` }}
            title={`${slice.label} — ${format(slice.value)}`}
          />
        ))}
      </div>
      <ul className="mt-4 grid gap-2">
        {slices.map((slice) => (
          <li key={slice.id} className="flex items-baseline gap-3 text-[13px]">
            <span aria-hidden className={cx('size-2.5 shrink-0 translate-y-[-1px] rounded-full', slice.className)} />
            <span className="min-w-0 flex-1 leading-snug">{slice.label}</span>
            <span className="text-[12px] text-muted tabular-nums">
              {((slice.value / total) * 100).toFixed(1).replace('.', ',')} %
            </span>
            <span className="w-24 text-right font-medium tabular-nums">{format(slice.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export type BarRow = {
  id: string
  label: string
  value: number
  meta?: string
  note?: string
  badge?: ReactNode
  tone?: 'neutral' | 'warn'
}

/** Liste de barres comparables ; les lignes sont cliquables si `onSelect` est fourni. */
export function BarList({
  rows,
  selectedId,
  onSelect,
  format,
}: {
  rows: BarRow[]
  selectedId?: string
  onSelect?: (id: string) => void
  format: (n: number) => string
}) {
  const max = Math.max(...rows.map((row) => row.value), 1)

  return (
    <ul className="grid gap-1">
      {rows.map((row) => {
        const active = selectedId === row.id
        const body = (
          <>
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{row.label}</span>
              {row.badge}
              <span className="text-[13px] text-muted tabular-nums">{format(row.value)}</span>
            </span>
            <span className="mt-1.5 block h-2 w-full overflow-hidden rounded-full bg-line">
              <span
                className={cx(
                  'block h-full rounded-full transition-[width] duration-500',
                  active ? 'bg-violet' : row.tone === 'warn' ? 'bg-warn' : 'bg-line-strong',
                )}
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </span>
            {(row.meta || row.note) && (
              <span className="mt-1 block text-[12px] leading-snug text-muted">
                {[row.meta, row.note].filter(Boolean).join(' · ')}
              </span>
            )}
          </>
        )

        const shell = cx(
          'block w-full rounded-[var(--radius-xs)] px-2 py-2 text-left transition-colors duration-150',
          active && 'bg-soft',
          onSelect && 'hover:bg-soft',
        )

        return (
          <li key={row.id}>
            {onSelect ? (
              <button type="button" onClick={() => onSelect(row.id)} aria-pressed={active} className={shell}>
                {body}
              </button>
            ) : (
              <div className={shell}>{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

export type TimelineEntry = {
  id: string
  time: string
  title: string
  tag?: string
  meta?: string
  tone: 'ok' | 'warn' | 'danger' | 'neutral'
}

const dot: Record<TimelineEntry['tone'], string> = {
  ok: 'bg-success',
  warn: 'bg-warn',
  danger: 'bg-danger',
  neutral: 'bg-line-strong',
}

/** Chronologie verticale : un filet, des jalons, l’heure et le statut de chaque événement. */
export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="relative">
      <span aria-hidden className="absolute top-2 bottom-2 left-[5px] w-px bg-line" />
      {entries.map((entry, index) => (
        <li
          key={entry.id}
          className={cx(
            'relative grid grid-cols-[12px_minmax(0,1fr)] gap-3',
            index === entries.length - 1 ? 'pb-0' : 'pb-3',
          )}
        >
          <span aria-hidden className={cx('mt-1.5 size-2.5 rounded-full ring-4 ring-card', dot[entry.tone])} />
          <div>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <span className="text-[11.5px] text-muted tabular-nums">{entry.time}</span>
              <span className="text-[13px] leading-snug font-medium">{entry.title}</span>
              {entry.tag && <span className="text-[11.5px] text-muted">{entry.tag}</span>}
            </div>
            {entry.meta && <p className="mt-0.5 text-[12px] leading-snug text-muted">{entry.meta}</p>}
          </div>
        </li>
      ))}
    </ol>
  )
}

export type VarianceRow = {
  id: string
  label: string
  budget: number
  actual: number
  variancePct: number
  flagged?: boolean
}

/**
 * Barres divergentes autour d’un axe : à gauche le réalisé sous le budget, à
 * droite le dépassement. Les repères à ±seuil rendent le dépassement lisible
 * sans avoir à comparer les chiffres.
 */
export function VarianceBars({
  rows,
  format,
  maxPct = 25,
  threshold = 10,
}: {
  rows: VarianceRow[]
  format: (n: number) => string
  maxPct?: number
  threshold?: number
}) {
  const width = (value: number) => (Math.min(Math.abs(value) / maxPct, 1) * 50).toFixed(2)
  const tick = (value: number) => `${50 + (value / maxPct) * 50}%`

  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-muted">
        <span>← Sous budget</span>
        <span>Dépassement →</span>
      </div>
      <ul className="mt-2 grid gap-2.5">
        {rows.map((row) => {
          const over = row.variancePct > 0
          return (
            <li key={row.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span className="min-w-0 flex-1 truncate text-[12.5px] leading-snug">{row.label}</span>
                <span className={cx('shrink-0 text-[12px] tabular-nums', over ? 'text-warn' : 'text-success')}>
                  {over ? '+' : ''}
                  {row.variancePct.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %
                  <span className="ml-1.5 text-[11px] text-muted">
                    {format(row.actual)} / {format(row.budget)}
                  </span>
                </span>
              </div>
              <div
                role="img"
                aria-label={`${row.label} : réalisé ${format(row.actual)}, budget ${format(row.budget)}`}
                className="relative mt-1 h-2.5 overflow-hidden rounded-full bg-soft"
              >
                <span aria-hidden className="absolute inset-y-0 w-px bg-line-strong" style={{ left: tick(-threshold) }} />
                <span aria-hidden className="absolute inset-y-0 w-px bg-line-strong" style={{ left: tick(threshold) }} />
                <span aria-hidden className="absolute inset-y-0 left-1/2 w-px bg-ink/25" />
                <span
                  aria-hidden
                  className={cx(
                    'absolute inset-y-0 rounded-full transition-[width] duration-500',
                    over ? (row.flagged ? 'bg-warn' : 'bg-violet-light') : 'bg-success',
                  )}
                  style={{ left: over ? '50%' : undefined, right: over ? undefined : '50%', width: `${width(row.variancePct)}%` }}
                />
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
