import { ArrowUpRight, Download, Printer, RotateCw } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { useEffect } from 'react'

import { COMPANY } from '../lib/dataset'
import { money, stamp } from '../lib/format'
import { STEPS } from '../lib/steps'
import { cx } from '../lib/cx'
import { useChain } from './ChainContext'

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
  }, [pathname])
  return null
}

const navItem = 'group flex items-center gap-3 rounded-[14px] px-3 py-2.5 text-[13.5px] transition-colors duration-150'

export function Shell() {
  const { result, scenario, setScenario, recompute, runs } = useChain()
  const op = result.dataset.operation
  const anomalyByStep = result.anomalies.reduce<Record<string, number>>((acc, a) => {
    acc[a.step] = (acc[a.step] ?? 0) + 1
    return acc
  }, {})

  return (
    <div className="min-h-svh bg-canvas p-2">
      <ScrollTop />
      <div className="mx-auto grid max-w-[1520px] gap-2 lg:grid-cols-[288px_minmax(0,1fr)]">
        <aside className="flex flex-col gap-5 overflow-hidden rounded-[var(--radius-card)] bg-night p-5 text-white lg:sticky lg:top-2 lg:h-[calc(100svh-1rem)] lg:overflow-y-auto print:hidden">
          <Link to="/" className="block">
            <p className="caps text-violet-light">{COMPANY.short} · Casablanca</p>
            <p className="display mt-1 text-[26px] leading-[0.9]">
              Chaîne IA
              <br />
              import-export
            </p>
          </Link>

          <div className="rounded-[var(--radius-card-sm)] bg-white/6 p-3.5 text-[12.5px]">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-white tabular-nums">{op.id}</span>
              <span className="text-[11px] text-night-muted">{op.flow}</span>
            </div>
            <p className="mt-1.5 leading-snug text-night-muted">{op.product}</p>
            <p className="mt-1 leading-snug text-night-muted">{op.buyer}</p>
            <div className="mt-2.5 flex items-center justify-between border-t border-white/10 pt-2.5">
              <span className="text-night-muted">{op.incoterm.split(' — ')[0]}</span>
              <span className="tabular-nums">{money(op.qty * op.unitPrice)}</span>
            </div>
          </div>

          <div>
            <p className="caps mb-2 text-night-muted">Jeu de données</p>
            <div className="grid grid-cols-2 gap-1 rounded-full bg-white/8 p-1">
              {(['nominal', 'perturbe'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={scenario === s}
                  onClick={() => setScenario(s)}
                  className={cx(
                    'round h-8 rounded-full text-[12px] font-medium transition-colors',
                    scenario === s ? 'bg-white text-ink' : 'text-night-muted hover:text-white',
                  )}
                >
                  {s === 'nominal' ? 'Nominal' : 'Perturbé'}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11.5px] leading-snug text-night-muted">
              {scenario === 'nominal'
                ? 'Données cohérentes, trois alertes de suivi.'
                : 'Entrées dégradées : garde-fous et contradictions activés.'}
            </p>
          </div>

          <nav aria-label="Étapes de la chaîne" className="flex-1">
            <p className="caps mb-2 text-night-muted">Processus</p>
            <ul className="flex gap-1 overflow-x-auto pb-1 lg:block lg:space-y-0.5 lg:overflow-visible lg:pb-0">
              <li>
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) =>
                    cx(navItem, isActive ? 'bg-white text-ink' : 'text-white hover:bg-white/10')
                  }
                >
                  <span className="w-6 shrink-0 text-[11px] font-medium opacity-60">◉</span>
                  <span className="whitespace-nowrap lg:whitespace-normal">Cockpit de la chaîne</span>
                </NavLink>
              </li>
              {STEPS.map((step) => (
                <li key={step.code}>
                  <NavLink
                    to={`/${step.path}`}
                    className={({ isActive }) =>
                      cx(navItem, isActive ? 'bg-white text-ink' : 'text-night-muted hover:bg-white/10 hover:text-white')
                    }
                  >
                    <span className="w-6 shrink-0 text-[11px] font-medium tabular-nums opacity-70">{step.code}</span>
                    <span className="whitespace-nowrap lg:whitespace-normal">{step.short}</span>
                    {anomalyByStep[step.code] ? (
                      <span className="ml-auto rounded-full bg-warn-soft px-1.5 text-[11px] font-medium text-warn">
                        {anomalyByStep[step.code]}
                      </span>
                    ) : null}
                  </NavLink>
                </li>
              ))}
              <li>
                <NavLink
                  to="/dossier"
                  className={({ isActive }) =>
                    cx(navItem, isActive ? 'bg-white text-ink' : 'text-white hover:bg-white/10')
                  }
                >
                  <span className="w-6 shrink-0 text-[11px] opacity-60">7</span>
                  <span className="whitespace-nowrap lg:whitespace-normal">Dossier & preuves</span>
                </NavLink>
              </li>
            </ul>
          </nav>

          <div className="border-t border-white/12 pt-3 text-[11.5px] text-night-muted">
            <p className="tabular-nums">
              Run {runs + 1} · {result.runId.split('-').slice(-1)}
            </p>
            <p className="tabular-nums">
              {stamp(result.runAt)} · {result.logs.length} étapes de journal
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={recompute}
                className="round inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 px-3 text-[11.5px] text-white transition-colors hover:bg-white hover:text-ink"
              >
                <RotateCw className="size-3" aria-hidden />
                Relancer
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="round inline-flex h-8 items-center gap-1.5 rounded-full border border-white/20 px-3 text-[11.5px] text-white transition-colors hover:bg-white hover:text-ink"
              >
                <Printer className="size-3" aria-hidden />
                PDF
              </button>
            </div>
            <a
              href="#exports"
              className="mt-2 inline-flex items-center gap-1 text-[11.5px] text-violet-light hover:text-white"
            >
              <Download className="size-3" aria-hidden />
              Tous les exports
              <ArrowUpRight className="size-3" aria-hidden />
            </a>
          </div>
        </aside>

        <main id="main" className="flex min-w-0 flex-col gap-2">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
