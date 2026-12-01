import { motion, useReducedMotion } from 'motion/react'
import { NavLink } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { RouteBullet, routeCode } from './RouteBullet'
import { Wordmark } from './Wordmark'

const stations = [
  { to: '/', label: 'Home', short: 'Home' },
  { to: '/student', label: 'Student Studio', short: 'Student' },
  { to: '/campus', label: 'Campus Studio', short: 'Campus' },
  { to: '/mission', label: 'Mission Control', short: 'Mission' },
  { to: '/observatory', label: 'Impact Observatory', short: 'Impact' },
  { to: '/simulator', label: 'Simulator', short: 'Sim' },
]

export function LineNav() {
  const reduced = useReducedMotion()
  return (
    <header className="line-nav">
      <NavLink to="/" className="line-brand" aria-label="On-Ramp home">
        <Wordmark />
      </NavLink>
      <nav aria-label="On-Ramp stations" className="line-stations">
        {stations.map(({ to, label, short }) => (
          <NavLink key={to} to={to} end={to === '/'} aria-label={label} className="line-station mono">
            {({ isActive }) => <>
              <span className="station-marker"><RouteBullet code={routeCode(to)} />{isActive && (
                reduced ? <span aria-hidden="true" className="station-current" /> :
                  <motion.span aria-hidden="true" className="station-current" layoutId="active-station" transition={{ type: 'spring', stiffness: 380, damping: 34 }} />
              )}</span>
              <span className="station-full">{label}</span><span className="station-short">{short}</span>
            </>}
          </NavLink>
        ))}
      </nav>
      <div className="line-actions"><CommandPalette /><NavLink to="/present" className="line-present mono">Demo Mode <span aria-hidden="true">↗</span></NavLink></div>
    </header>
  )
}
