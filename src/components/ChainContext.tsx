import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'

import type { Scenario } from '../lib/dataset'
import { runChain, type Result } from '../lib/engine'

type ChainState = {
  result: Result
  scenario: Scenario
  setScenario: (scenario: Scenario) => void
  recompute: () => void
  runs: number
}

const Ctx = createContext<ChainState | null>(null)

export function ChainProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenario] = useState<Scenario>('nominal')
  const [runs, setRuns] = useState(0)

  const result = useMemo(() => runChain(scenario), [scenario, runs])

  const value = useMemo<ChainState>(
    () => ({
      result,
      scenario,
      setScenario: (next) => {
        setScenario(next)
        setRuns((n) => n + 1)
      },
      recompute: () => setRuns((n) => n + 1),
      runs,
    }),
    [result, scenario, runs],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useChain() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useChain doit être utilisé dans ChainProvider')
  return ctx
}
