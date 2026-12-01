import { useLayoutEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Landing } from './pages/Landing'
import { RouteShell } from './pages/RouteShell'
import { LineNav } from './ui/LineNav'

const environments = [
  { path: '/student/*', title: 'Student Studio', label: 'Build', description: 'Turn your idea into something people can use.', paper: true },
  { path: '/campus/*', title: 'Campus Studio', label: 'Host', description: 'Run a workshop. Help students keep building after it ends.', paper: true },
  { path: '/mission/*', title: 'NGF Mission Control', label: 'Connect', description: 'See the campus network and where it could grow next.', paper: false },
  { path: '/observatory/*', title: 'Impact Observatory', label: 'Learn', description: 'Follow what happens after the first workshop.', paper: true },
  { path: '/finance/*', title: 'Financial Sustainability Lab', label: 'Model', description: 'Explore the resources it takes to keep the network running.', paper: true },
  { path: '/simulator', title: 'Continuity Simulator', label: 'Test', description: 'Test whether the network can carry on when people or funding change.', paper: false },
  { path: '/present', title: 'Demo Mode', label: 'Present', description: 'Follow the On-Ramp story from a student’s first idea to institutional continuity.', paper: false },
  { path: '/launch', title: 'On-Ramp Launch', label: 'Premiere', description: 'An introduction to On-Ramp by Next Generation Founders.', paper: false },
  { path: '/film', title: 'Every idea deserves a way in.', label: 'Film', description: 'The On-Ramp launch film.', paper: false },
]

function EnvironmentRoutes() {
  const { pathname } = useLocation()
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <Routes>
      <Route path="/" element={<div className="page-shell dark"><LineNav /><Landing /></div>} />
      {environments.map(({ path, paper, ...shell }) => (
        <Route path={path} key={path} element={
          <div className={`page-shell ${paper ? 'paper' : 'dark'}`}><LineNav /><RouteShell {...shell} /></div>
        } />
      ))}
      <Route path="*" element={
        <div className="page-shell dark"><LineNav /><RouteShell title="End of the line" label="Not found" description="This stop isn’t on the On-Ramp network." /></div>
      } />
    </Routes>
  )
}

export function App() {
  return <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}><EnvironmentRoutes /></HashRouter>
}
