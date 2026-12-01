import { useLayoutEffect } from 'react'
import { LayoutGroup } from 'motion/react'
import { HashRouter, matchPath, Route, Routes, useLocation } from 'react-router-dom'
import { environments } from './data/environments'
import Campus from './pages/campus'
import Finance from './pages/finance'
import { Landing } from './pages/Landing'
import Mission from './pages/mission'
import Observatory from './pages/observatory'
import { RouteShell } from './pages/RouteShell'
import Simulator from './pages/simulator'
import StudentStudio from './pages/student'
import { LineNav } from './ui/LineNav'
import { LineWipe } from './ui/LineWipe'
import { routeCode } from './ui/RouteBullet'
import { DemoHub, Director, LaunchScreen } from './present/Director'
import { Notebook } from './ui/Notebook'

const studios = new Map([
  ['/student', StudentStudio], ['/campus', Campus], ['/mission', Mission],
  ['/observatory', Observatory], ['/finance', Finance], ['/simulator', Simulator],
  ['/present', DemoHub], ['/launch', LaunchScreen], ['/film', LaunchScreen],
])

function EnvironmentRoutes() {
  const { pathname } = useLocation()
  const environment = environments.find(({ path, nested }) => matchPath(nested ? `${path}/*` : path, pathname))
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])

  return (
    <div className={`page-shell ${environment?.paper ? 'paper' : 'dark'}`}>
      {!['/', '/launch','/film'].includes(pathname) && <LayoutGroup id="on-ramp-nav"><LineNav /></LayoutGroup>}
      <div className="route-stage">
        <LineWipe code={routeCode(pathname)} key={pathname} />
        <Routes>
          <Route path="/" element={<Landing />} />
          {environments.map(({ path, nested, title, label, description }) => {
            const Studio = studios.get(path)
            return <Route path={nested ? `${path}/*` : path} key={path} element={Studio ? <Studio /> : <RouteShell title={title} label={label} description={description} />} />
          })}
          <Route path="*" element={<RouteShell title="Page not found" label="On-Ramp help" description="Use the navigation above or go back to the home page." />} />
        </Routes>
      </div>
      {!['/','/launch','/film'].includes(pathname)&&<Notebook/>}
    </div>
  )
}

export function App() {
  return <HashRouter><Director><EnvironmentRoutes /></Director></HashRouter>
}
