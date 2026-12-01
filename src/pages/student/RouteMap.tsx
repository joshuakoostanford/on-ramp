import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { RouteStop } from '../../engine/routeEngine'
import { diagramPath } from '../../ui/diagram'
import type { DiagramPoint } from '../../ui/diagram'
import { useSeen } from '../../ui/motion'

const lanes: Record<string, number> = {
  'prototype-lovable': 80, 'prototype-code': 64, 'prototype-figma': 96, 'prototype-forms': 144, 'prototype-paper': 160,
  'validate-async': 152, 'recovery-reset': 72,
}
const mapWidth = 1120
const stationText = (label: string) => {
  const words = label.split(' ')
  if (label.length <= 16) return [label]
  const line: string[] = []
  while (words.length && [...line, words[0]].join(' ').length <= 16) line.push(words.shift()!)
  return line.length ? [line.join(' '), words.join(' ')] : [label]
}

function locate(stops: RouteStop[], minutes: number) {
  const next = stops.find(({ done, ready }) => !done && ready)?.id
  return stops.map((stop, index) => ({
    stop, current: stop.id === next,
    point: [
      80 + Math.round((mapWidth - 160) * index / Math.max(1, stops.length - 1) / 8) * 8,
      (lanes[stop.variant.id] ?? 112) + (stop.id === next ? minutes === 5 ? 24 : minutes === 15 ? 16 : 0 : 0),
    ] as DiagramPoint,
  }))
}

export function RouteMap({ stops, minutes, serial = 'Route diagram', first = false }: { stops: RouteStop[]; minutes: number; serial?: string; first?: boolean }) {
  const reduced = useReducedMotion()
  const [figure, seen] = useSeen<HTMLElement>()
  const shown = seen || !!reduced
  const settled = useRef(false)
  useEffect(() => {
    if (!seen) return
    const timer = window.setTimeout(() => { settled.current = true }, 1700)
    return () => window.clearTimeout(timer)
  }, [seen])
  const stations = locate(stops, minutes)
  const path = diagramPath(stations.map(({ point }) => point), 10)
  const lastPath = useRef(path)
  const [ghost, setGhost] = useState<string | null>(null)
  useEffect(() => {
    const previous = lastPath.current
    lastPath.current = path
    if (!previous || previous === path || reduced) return
    setGhost(previous)
    const timeout = window.setTimeout(() => setGhost(null), 760)
    return () => window.clearTimeout(timeout)
  }, [path, reduced])
  if (!stations.length) return null

  return (
    <figure className="planned-map" ref={figure}>
      <figcaption className="mono"><span>{first ? serial : 'Project progress'}</span><span>{stations.filter(({stop})=>stop.done).length} / {stations.length}</span></figcaption>
      <svg data-motion="own" viewBox={`0 0 ${mapWidth} 236`} role="img" aria-label={stations.map(({ stop, current }) => `${stop.phase}: ${stop.label}${current ? ', next' : stop.done ? ', finished' : ''}`).join('; ')}>
        {[48, 80, 112, 144, 176, 208].map((y) => <path key={y} d={`M40 ${y}H1080`} className="planned-rule" />)}
        {ghost && ghost !== path && <motion.path key={ghost} className="planned-path planned-ghost" d={ghost}
          initial={{ opacity: .9 }} animate={{ opacity: [.9, .65, 0] }} transition={{ duration: .72, times: [0, .65, 1] }} />}
        <motion.path key={path} d={path} className="planned-path"
          initial={reduced ? false : { pathLength: 0, opacity: .55 }} animate={{ pathLength: shown ? 1 : 0, opacity: 1 }}
          transition={{ duration: settled.current ? .56 : 1.25, ease: [.2, .8, .2, 1] }} />
        {!reduced && seen && <path key={'flow' + path} d={path} pathLength={1} className="planned-flow" />}
        {stations.map(({ stop, current, point: [x, y] }, i) => (
          <motion.g key={stop.id} initial={reduced ? false : { x, y, opacity: 0 }}
            animate={{ x, y, opacity: shown ? 1 : 0 }} transition={{ duration: reduced ? 0 : .48, delay: reduced || settled.current ? 0 : i * .12, ease: [.2, .8, .2, 1] }}
            className={`planned-stop ${current ? 'planned-current' : stop.done ? 'planned-done' : ''}`}>
            {current && <circle r="17" className="planned-active-ring" />}
            {current && !reduced && <circle r="17" className="planned-active-ring planned-ping" />}
            <circle r="10" className="planned-disc" />
            <text y="-23" textAnchor="middle" className="planned-phase">{stop.phase}</text>
            {(current || first) && <text y="33" textAnchor="middle" className="planned-label">{stationText(stop.label).map((line, index) => (
              <tspan key={line} x="0" dy={index ? '1.1em' : 0}>{line}</tspan>
            ))}</text>}
          </motion.g>
        ))}
      </svg>
      <p className="map-legend mono"><span><i className="legend-done" /> Finished</span><span><i className="legend-current" /> Next stop</span><span><i /> Ahead</span></p>
    </figure>
  )
}
