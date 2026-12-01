import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { RouteShell } from '../RouteShell'
import { StudioBar } from '../StudioBar'
import { Button } from '../../ui/Button'
import { toolById } from '../../data/tools'
import { OpticalPass } from '../../ui/OpticalPass'
import { useDirector } from '../../present/Director'
import { isFreshStudent, useOnRamp } from '../../state/store'
import { RouteHome } from './RouteHome'
import { Onboarding } from './Onboarding'
import { Radar } from './Radar'
import { Momentum } from './Momentum'
import { Build } from './build'
import { ToolReference, Tools } from './tools'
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
  const { pathname, search } = useLocation()
  const demo = useDirector()
  const id = useOnRamp((state) => state.student.profile.id)
  const fresh = useOnRamp(isFreshStudent) && !demo.canRestore
  const setup = pathname.endsWith('/start')
  const home = /^\/student\/?$/.test(pathname)
  const entry = home && fresh
  const reference = fresh && pathname.replace(/\/$/, '') === '/student/tools' && toolById(new URLSearchParams(search).get('tool') ?? '')
  if (fresh && !home && !setup && !reference) return <Navigate to="/student" replace/>
  return <main id="main-content" className="student-studio">
    <StudioBar code="S" title="Student Studio" links={setup || fresh ? undefined : stations.map(({path, label}) => [path ? '/student/' + path : '/student', label])}>
      {home && !entry && !demo.canRestore && <Button to="/student/start" variant="quiet">{id === 'maya' ? 'Start my project' : 'New route'}</Button>}
    </StudioBar>
    <Routes>
      <Route index element={entry ? <section className="student-entry">
        <div className="entry-copy"><h2>Build your<br/>first project.</h2>
          <div className="entry-actions"><Button to="/student/start">Start my project <span aria-hidden="true">→</span></Button>
            <button type="button" onClick={()=>demo.start(false)}>Try the guided demo</button></div>
        </div>
        <OpticalPass/>
      </section> : <RouteHome />} />
      <Route path="start" element={<Onboarding />} />
      <Route path="radar" element={<Radar />} />
      <Route path="momentum" element={<Momentum />} />
      <Route path="build" element={<Build />} />
      <Route path="tools" element={reference ? <ToolReference tool={reference}/> : <Tools />} />
      <Route path="validate" element={<Validate />} />
      <Route path="portfolio" element={<Portfolio />} />
      <Route path="give" element={<Forward />} />
      <Route path="*" element={<RouteShell nested title="Stop not found" label="Student Studio" description="Choose a stop on the Student line." />} />
    </Routes>
  </main>
}
