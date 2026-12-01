import { Route, Routes, useLocation } from 'react-router-dom'
import { RouteShell } from '../RouteShell'
import { StudioBar } from '../StudioBar'
import { Button } from '../../ui/Button'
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
    {!setup && <StudioBar code="S" title="Student Studio" links={stations.map(({path, label}) => [path ? '/student/' + path : '/student', label])}>
      {home && <Button to="/student/start" variant="quiet">{id === 'maya' ? 'Start my own route' : 'New route'}</Button>}
    </StudioBar>}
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
