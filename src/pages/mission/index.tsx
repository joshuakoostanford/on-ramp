import { motion, useReducedMotion } from 'motion/react'
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { NavLink, Route, Routes, useSearchParams } from 'react-router-dom'
import { SignBand } from '../../ui/SignBand'
import { Stop } from '../../ui/Stop'
import { createMissionSlice } from '../../state/slices/mission'
import { useOnRamp } from '../../state/store'
import { Network } from './Network'
import { Expansion, Allocation } from './Planning'
import { Partnerships, Memory } from './Records'
import './mission.css'

const stops = [
  { path: '', label: 'Campus network' },
  { path: '/expansion', label: 'Expansion' },
  { path: '/allocation', label: 'Allocation' },
  { path: '/partnerships', label: 'Partnerships' },
  { path: '/memory', label: 'Memory' },
]

function Panel({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion()
  return <motion.div initial={reduced ? false : { y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
    transition={{ duration: .38, ease: [.2, .8, .2, 1] }}>{children}</motion.div>
}

export default function MissionPage() {
  const [search] = useSearchParams()
  const paletteMemory = search.has('memory')
  useEffect(() => {
    const { org, commit } = useOnRamp.getState()
    if (!org.memory.length && !org.allocations.length && Object.values(org.pools).every((value) => value === 0)) {
      const defaults = createMissionSlice().org
      commit('mission.archive.initialized', 'mission', null, () => ({ org: { ...org, memory: defaults.memory, pools: defaults.pools } }))
    }
  }, [])
  return <main id="main-content" className="mission">
    <SignBand code="M" title="NGF Mission Control" subtitle="Next Generation Founders / Signal box" />
    <nav className="mc-line" aria-label="Mission Control stations">
      <span className="mono mc-line-id">M / Operations line</span>
      {stops.map(({ path, label }) => <NavLink key={label} to={`/mission${path}`} end
        aria-current={path === '/memory' && paletteMemory ? 'page' : path === '' && paletteMemory ? 'false' : undefined} className="mono">
        {({ isActive }) => <><Stop state={(paletteMemory ? path === '/memory' : isActive) ? 'current' : 'upcoming'} />{label}</>}
      </NavLink>)}
    </nav>
    <div className="mc-frame">
      <Routes>
        <Route index element={paletteMemory ? <Panel key="memory"><Memory /></Panel> : <Panel key="network"><Network /></Panel>} />
        <Route path="expansion" element={<Panel key="expansion"><Expansion /></Panel>} />
        <Route path="allocation" element={<Panel key="allocation"><Allocation /></Panel>} />
        <Route path="partnerships" element={<Panel key="partnerships"><Partnerships /></Panel>} />
        <Route path="memory" element={<Panel key="memory"><Memory /></Panel>} />
        <Route path="*" element={<p>Stop not found. Choose a stop on the Operations line.</p>} />
      </Routes>
    </div>
  </main>
}
