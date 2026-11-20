export type PillTone = 'neutral' | 'ok' | 'warn' | 'danger' | 'violet' | 'outline'

export function severityTone(severity: string): PillTone {
  return severity === 'bloquant' ? 'danger' : severity === 'majeur' ? 'warn' : 'neutral'
}

export function statusLabel(status: string): PillTone {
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

export type UiState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | { status: 'empty' }
  | { status: 'ready'; data: T }

export function classifyUiState<T>(input: {
  loading?: boolean
  error?: string | null
  data?: T | null
  isEmpty?: (data: T) => boolean
}): UiState<T> {
  if (input.loading) return { status: 'loading' }
  if (input.error) return { status: 'error', error: input.error }
  if (input.data == null || input.isEmpty?.(input.data)) return { status: 'empty' }
  return { status: 'ready', data: input.data }
}