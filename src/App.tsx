import { BrowserRouter, Route, Routes } from 'react-router'

import { ChainProvider } from './components/ChainContext'
import { Shell } from './components/Shell'
import { Cockpit } from './pages/Cockpit'
import { Dossier } from './pages/Dossier'
import { L0 } from './pages/L0'
import { L1 } from './pages/L1'
import { L2 } from './pages/L2'
import { L3 } from './pages/L3'
import { L4 } from './pages/L4'
import { L5 } from './pages/L5'
import { L6 } from './pages/L6'

export function App() {
  return (
    <BrowserRouter>
      <ChainProvider>
        <a
          href="#main"
          className="sr-only z-[100] rounded-full bg-violet px-5 py-3 text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
        >
          Aller au contenu
        </a>
        <Routes>
          <Route element={<Shell />}>
            <Route index element={<Cockpit />} />
            <Route path="l0" element={<L0 />} />
            <Route path="l1" element={<L1 />} />
            <Route path="l2" element={<L2 />} />
            <Route path="l3" element={<L3 />} />
            <Route path="l4" element={<L4 />} />
            <Route path="l5" element={<L5 />} />
            <Route path="l6" element={<L6 />} />
            <Route path="dossier" element={<Dossier />} />
            <Route path="*" element={<Cockpit />} />
          </Route>
        </Routes>
      </ChainProvider>
    </BrowserRouter>
  )
}
