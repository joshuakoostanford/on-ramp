import { NavLink } from 'react-router-dom'
import { Stop } from './Stop'

const stations = [
  { to: '/', label: 'Landing', short: 'Home' },
  { to: '/student', label: 'Student Studio', short: 'Student' },
  { to: '/campus', label: 'Campus Studio', short: 'Campus' },
  { to: '/mission', label: 'Mission Control', short: 'Mission' },
  { to: '/observatory', label: 'Impact Observatory', short: 'Impact' },
  { to: '/simulator', label: 'Simulator', short: 'Sim' },
]

export function LineNav() {
  return (
    <header className="line-nav">
      <NavLink to="/" className="line-brand" aria-label="On-Ramp home">
        <svg width="24" height="17" viewBox="0 0 24 17" fill="none" aria-hidden="true"><path d="M1 15h6l9-12h7" stroke="currentColor" strokeWidth="1.5"/><circle cx="16" cy="3" r="2.5" fill="var(--surface)" stroke="currentColor"/></svg>
        On-Ramp
      </NavLink>
      <nav aria-label="On-Ramp stations" className="line-stations">
        {stations.map(({ to, label, short }) => (
          <NavLink key={to} to={to} end={to === '/'} aria-label={label} className="line-station mono">
            {({ isActive }) => <><Stop state={isActive ? 'current' : 'upcoming'} /><span className="station-full">{label}</span><span className="station-short">{short}</span></>}
          </NavLink>
        ))}
      </nav>
      <NavLink to="/present" className="line-present mono">Present <span aria-hidden="true">↗</span></NavLink>
    </header>
  )
}
