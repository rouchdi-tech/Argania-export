const eur = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const mad = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })
const dec = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export const money = (n: number, currency: 'EUR' | 'MAD' = 'EUR') =>
  `${currency === 'EUR' ? eur.format(n) : mad.format(n)} ${currency === 'EUR' ? '€' : 'MAD'}`

export const num = (n: number, digits = 0) => (digits === 0 ? int.format(n) : new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n))

export const decimal = (n: number) => dec.format(n)

export const pct = (n: number, digits = 1) => `${num(n, digits)} %`

/** 2026-11-10T11:45:00Z -> "10/11 11:45" (Europe/Casablanca = UTC+1 l'hiver). */
export const stamp = (iso: string) => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const parts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Africa/Casablanca',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
  return `${get('day')}/${get('month')} ${get('hour')}:${get('minute')}`
}

export const dayMonth = (iso: string) => stamp(iso).split(' ')[0]

export const hours = (n: number) => `${num(n, 1)} h`
