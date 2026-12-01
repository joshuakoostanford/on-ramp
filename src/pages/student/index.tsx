import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'
import { Button } from '../../ui/Button'
import { Stop } from '../../ui/Stop'
import { RouteBullet } from '../../ui/RouteBullet'
import { useOnRamp } from '../../state/store'
import { RouteHome } from './RouteHome'
import { Onboarding } from './Onboarding'
import { Radar } from './Radar'
import { Momentum } from './Momentum'
import { Build } from './build'
import { Tools } from './tools'
import { Validate } from './validate'
import { Portfolio } from './portfolio'
import { Forward } from './forward'
import './student.css'
import './build/station.css'

const stations = [
  { path: '', label: 'Route' },
  { path: 'radar', label: 'Radar' },
  { path: 'build', label: 'Build' },
  { path: 'tools', label: 'Tools' },
  { path: 'momentum', label: 'Momentum' },
  { path: 'validate', label: 'Validate' },
  { path: 'portfolio', label: 'Portfolio' },
  { path: 'give', label: 'Give Forward' },
]

export default function StudentStudio() {
  const { pathname } = useLocation()
  const id = useOnRamp((state) => state.student.profile.id)
  const setup = pathname.endsWith('/start')
  const home = /^\/student\/?$/.test(pathname)
  return <main id="main-content" className="student-studio">
    {!setup && <>
      {home && <SignBand code="S" title="Student Studio" subtitle="Access line" actions={id === 'maya' ? <Button to="/student/start" variant="quiet">Start my own route ↗</Button> : undefined} />}
      <nav className={`student-branch${home ? '' : ' student-branch-compact'}`} aria-label="Student line stations">
        {home ? <span className="mono branch-label">S / Student line</span> : <h1 className="branch-label branch-title"><RouteBullet code="S" />Student Studio</h1>}
        <div>{stations.map(({ path, label }) => <NavLink to={path ? `/student/${path}` : '/student'} end key={label} className="mono">
          {({ isActive }) => <><Stop state={isActive ? 'current' : 'upcoming'} />{label}</>}
        </NavLink>)}</div>
      </nav>
    </>}
    <Routes>
      <Route index element={<RouteHome />} />
      <Route path="start" element={<Onboarding />} />
      <Route path="radar" element={<Radar />} />
      <Route path="momentum" element={<Momentum />} />
      <Route path="build" element={<Build />} />
      <Route path="tools" element={<Tools />} />
      <Route path="validate" element={<Validate />} />
      <Route path="portfolio" element={<Portfolio />} />
      <Route path="give" element={<Forward />} />
      <Route path="*" element={<RouteShell nested title="Stop not found" label="Student Studio" description="Choose a stop on the Student line." />} />
    </Routes>
  </main>
}
