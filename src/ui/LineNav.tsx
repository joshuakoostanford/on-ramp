import { NavLink } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { BrandLink, workspaces } from './Workspaces'

export function LineNav() {
  return <header className="line-nav">
    <BrandLink/>
    <nav aria-label="On-Ramp stations" className="line-stations">
      {workspaces.map(({ slug, short, title }) => <NavLink key={slug} to={`/${slug}`} title={title} aria-label={title} className="line-station">
        {short}
      </NavLink>)}
    </nav>
    <div className="line-actions"><CommandPalette/><NavLink to="/present" className="line-present">Demo Mode <span aria-hidden="true">↗</span></NavLink></div>
  </header>
}
