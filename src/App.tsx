import { useLayoutEffect } from 'react'
import { LayoutGroup } from 'motion/react'
import { HashRouter, matchPath, Route, Routes, useLocation } from 'react-router-dom'
import { environments } from './data/environments'
import { Landing } from './pages/Landing'
import { RouteShell } from './pages/RouteShell'
import { LineNav } from './ui/LineNav'
import { LineWipe } from './ui/LineWipe'

function EnvironmentRoutes() {
  const { pathname } = useLocation()
  const environment = environments.find(({ path, nested }) => matchPath(nested ? `${path}/*` : path, pathname))
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className={`page-shell ${environment?.paper ? 'paper' : 'dark'}`}>
      <LayoutGroup id="on-ramp-nav"><LineNav /></LayoutGroup>
      <div className="route-stage">
        <LineWipe key={pathname} />
        <Routes>
          <Route path="/" element={<Landing />} />
          {environments.map(({ path, nested, title, label, description }) => (
            <Route path={nested ? `${path}/*` : path} key={path} element={<RouteShell title={title} label={label} description={description} />} />
          ))}
          <Route path="*" element={<RouteShell title="Stop not found" label="Not found" description="Choose another stop from the line above." />} />
        </Routes>
      </div>
    </div>
  )
}

export function App() {
  return <HashRouter><EnvironmentRoutes /></HashRouter>
}
