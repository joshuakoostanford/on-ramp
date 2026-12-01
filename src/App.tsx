import { useLayoutEffect } from 'react'
import { createHashRouter, matchPath, Outlet, RouterProvider, useLocation } from 'react-router-dom'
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
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const surface=document.querySelector('.studio-bar + :is(section,div):not(.studio-bar-tools)')
    const animations=surface?[surface.animate([
      {opacity:.4,transform:'perspective(1200px) translateY(26px) rotateX(5deg)',transformOrigin:'50% 0'},
      {opacity:1,transform:'none',transformOrigin:'50% 0'},
    ],{duration:620,easing:'cubic-bezier(.16,.84,.2,1)'}),
    ...[...surface.children].slice(0,8).map((part,i)=>part.animate([{opacity:0,translate:'0 1.6rem'},{opacity:1,translate:'0 0'}],
      {duration:640,delay:70+i*75,easing:'cubic-bezier(.215,.61,.355,1)',fill:'backwards'}))]:[]
    return ()=>animations.forEach(animation=>animation.cancel())
  }, [pathname])

  return (
    <div className={`page-shell ${environment?.paper ? 'paper' : 'dark'}`}>
      {pathname !== '/' && (!environment || environment.path === '/present') && <LineNav />}
      <div className="route-stage">
        <LineWipe code={routeCode(pathname)} key={pathname} />
        <Outlet/>
      </div>
      {!['/','/launch','/film'].includes(pathname)&&<Notebook/>}
    </div>
  )
}

const router=createHashRouter([{element:<Director><EnvironmentRoutes/></Director>,children:[
  {index:true,element:<Landing/>},
  ...environments.map(({path,nested,title,label,description})=>{
    const Studio=studios.get(path)
    return {path:nested?`${path}/*`:path,element:Studio?<Studio/>:<RouteShell title={title} label={label} description={description}/>}
  }),
  {path:'*',element:<RouteShell title="Stop not found" label="Not found" description="Choose another stop on the Workspaces menu."/>},
]}])
export function App() { return <RouterProvider router={router}/> }
