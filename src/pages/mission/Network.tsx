import { geoMercator, geoPath } from 'd3-geo'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import counties from '../../data/geo/bay-counties.json'
import type { Campus, CampusStatus } from '../../data/seed'
import { networkSignal } from '../../state/slices/mission'
import { useOnRamp } from '../../state/store'
import { diagramPath, octilinear } from '../../ui/diagram'
import type { DiagramPoint } from '../../ui/diagram'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { ConsoleHeading, Reading } from './Console'

const modes = ['Geographic', 'Network', 'Organization'] as const
type Mode = typeof modes[number]
const status: Record<CampusStatus, string> = {
  'documented-active': 'Documented', planned: 'Planned', prospective: 'Prospective', 'illustrative-new': 'Illustrative',
}
const stageLabels: Record<typeof modes[number], string> = { Geographic: 'Bay Area / campus line', Network: 'Peninsula / track diagram', Organization: 'Campus / people' }
const displayNames: Record<string, string> = { stanford: 'Stanford', menlo: 'Menlo', foothill: 'Foothill', csm: 'San Mateo', alvin: 'Alvin College', 'west-valley': 'West Valley' }
const line = ['skyline', 'csm', 'canada', 'menlo', 'stanford', 'foothill', 'de-anza', 'west-valley']
const sample: Campus = {
  id: 'sample', name: 'Example campus', status: 'illustrative-new', leader: null, successor: null,
  readiness: {}, knowledge: [], workshops: [], locationVerified: false, lat: null, lon: null, city: null,
}
const diagram: Record<string, DiagramPoint> = {
  skyline: [112, 104], csm: [240, 104], canada: [352, 216], menlo: [464, 216], stanford: [560, 312],
  foothill: [688, 312], 'de-anza': [792, 208], 'west-valley': [904, 208], alvin: [464, 104], sample: [696, 416],
}
const geoLabels: Record<string, DiagramPoint> = {
  skyline: [-14, -13], csm: [17, -8], canada: [-16, 0], menlo: [21, -12], stanford: [24, 10],
  foothill: [-18, 8], 'de-anza': [19, -6], 'west-valley': [18, -3], alvin: [16, 0], sample: [16, 0],
}
const projection = geoMercator().center([-122.23, 37.448]).translate([478, 254]).scale(25700)
const geography = geoPath(projection)(counties as GeoJSON.FeatureCollection) ?? ''
const smooth = { duration: .66, ease: [.2, .8, .2, 1] as const }
const lane: DiagramPoint[] = [[338, 240], [548, 240], [764, 240]]
const fallbackPosition = (i: number): DiagramPoint => [802, 120 + (i % 8) * 26]
const nameOf = (campus: Campus) => displayNames[campus.id] ?? campus.name
const orderOf = (campus: Campus) => {
  const order = line.indexOf(campus.id)
  return order < 0 ? line.length + (campus.id === 'sample' ? 1 : 0) : order
}

function place(campus: Campus, mode: Mode, index: number): DiagramPoint {
  if (mode === 'Organization') return [40, 82 + index * 36]
  if (mode === 'Network') return diagram[campus.id] ?? fallbackPosition(index)
  return campus.locationVerified ? projection([campus.lon, campus.lat]) ?? fallbackPosition(index) :
    campus.id === 'alvin' ? [810, 374] : campus.id === 'sample' ? [810, 414] : fallbackPosition(index)
}

function track(from: DiagramPoint, to: DiagramPoint): string {
  const corner = octilinear([from, to])[1] ?? to
  const inset = (start: DiagramPoint, end: DiagramPoint): DiagramPoint => {
    const t = Math.min(10 / (Math.hypot(end[0] - start[0], end[1] - start[1]) || 1), .5)
    return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]
  }
  return `M${from.join(' ')}L${inset(corner, from).join(' ')}Q${corner.join(' ')} ${inset(corner, to).join(' ')}L${to.join(' ')}`
}

function SignalBlocks({ path, delay }: { path: string; delay: number }) {
  return <g className="mc-signal-blocks" aria-hidden="true">
    {Array.from({ length: 6 }, (_, i) => <path key={i} d={path} pathLength={100}
      strokeDasharray="13 87" strokeDashoffset={-i * 17} style={{ '--signal-delay': `${delay + i * 75}ms` } as CSSProperties} />)}
  </g>
}

export function Network() {
  const [params, setParams] = useSearchParams()
  const [mode, setMode] = useState<Mode>('Geographic')
  const reduced = useReducedMotion()
  const realCampuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const student = useOnRamp((state) => state.student)
  const events = useOnRamp((state) => state.events)
  const allocations = useOnRamp((state) => state.org.allocations)
  const clock = useOnRamp((state) => state.clock)
  const emit = useOnRamp((state) => state.emit)
  const campuses = useMemo(() => [...realCampuses, sample].sort((a, b) => orderOf(a) - orderOf(b)), [realCampuses])
  const selected = campuses.find(({ id }) => id === params.get('campus')) ?? campuses.find(({ id }) => id === 'menlo') ?? campuses[0]
  const signal = useMemo(() => events.slice().reverse().map((event) => networkSignal(event, student.profile.campusId))
    .find((item) => item !== null && campuses.some(({ id }) => id === item.campusId)), [events, student.profile.campusId, campuses])
  const [replay, setReplay] = useState(0)
  const roster = cohort.filter(({ campusId }) => campusId === selected.id)
  const mentorHours = allocations.find(({ campusId, resource }) => campusId === selected.id && resource === 'mentorHours')?.amount ?? 0
  const selectedAllocation = allocations.filter(({ campusId }) => campusId === selected.id)
  const readiness = Object.entries(selected.readiness)
  const observed = signal && campuses.find(({ id }) => id === signal.campusId)
  const links = line.slice(1).map((to, i) => [line[i], to] as const)
  const branches = campuses.filter(({ id }) => !line.includes(id)).map(({ id }) => [id === 'sample' ? 'foothill' : 'menlo', id] as const)
  const positions = new Map(campuses.map((campus, i) => [campus.id, place(campus, mode, i)]))
  const transition = reduced ? { duration: 0 } : smooth
  const organization = mode === 'Organization'
  const signalIndex = signal ? line.indexOf(signal.campusId) : -1
  const [sx, sy] = positions.get(selected.id)!
  const orgTrack = (position: DiagramPoint) => diagramPath([position, [218, position[1]], ...lane])
  const branch = branches.find(([, to]) => to === signal?.campusId)
  const signalOrigin = signal ? positions.get(signal.campusId) : undefined
  const signalDestination = branch ? positions.get(branch[0]) : undefined
  const term = clock.calendar.find(({ endDay }) => clock.simDay < endDay)?.label ?? 'Beyond the term'
  const departure = realCampuses.find(({ workshops }) => workshops.some(({ status }) => status === 'planned'))
  const midtermDeparture = departure?.workshops.some(({ id, status }) => id === 'alvin-planned' && status === 'planned')

  function choose(id: string) {
    if (id === selected.id) return
    setParams({ campus: id })
    emit('mission.campus.inspected', 'mission', { campusId: id })
  }

  return <section aria-labelledby="network-title" className="mc-network">
    <ConsoleHeading label="Network desk" title="Living campus network">Trace a campus from the map to the people running it.</ConsoleHeading>
    <div className="mc-signal-box">
      <div className="mc-map-head">
        <div className="mc-switches" role="group" aria-label="Network view">
          {modes.map((view) => <button type="button" key={view} aria-pressed={mode === view} onClick={() => {
            if (view === mode) return
            setMode(view)
            emit('mission.network.viewed', 'mission', { view })
          }}>{view}</button>)}
        </div>
        <span className="mono mc-map-id">{stageLabels[mode]} <Prov kind="illustrative" /></span>
      </div>
      <div className="mc-network-grid">
        <div className="mc-map-view">
          <svg viewBox="0 0 1024 480" aria-labelledby="network-title network-desc">
            <title id="network-title">Campus signal box</title>
            <desc id="network-desc">Select a station for campus activity. Lines show illustrative connections, not actual transit routes.</desc>
            <defs><pattern id="mc-plot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#354a3d" strokeWidth=".75" /></pattern></defs>
            <rect width="1024" height="480" fill="url(#mc-plot-grid)" />
            <motion.path className="mc-coast" d={geography} initial={false} animate={{ opacity: mode === 'Geographic' ? 1 : 0 }} transition={transition} />
            <AnimatePresence initial={false}>
              {mode === 'Geographic' && <motion.g key="legend-geo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <text x="460" y="106" className="mc-map-annotation">SAN FRANCISCO BAY</text>
                <text x="90" y="318" className="mc-map-annotation">PACIFIC OCEAN</text>
                <path d="M88 125V92l-5 8m5-8 5 8" className="mc-north-arrow" /><text x="84" y="80" className="mc-map-annotation">N</text>
                <text x="806" y="340" className="mc-map-annotation">LOCATION NOT VERIFIED</text>
                <path d="M806 351h162" className="mc-north-arrow" />
              </motion.g>}
              {mode === 'Network' && <motion.g key="legend-track" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <text x="40" y="54" className="mc-map-annotation">PENINSULA LINE</text>
                <text x="464" y="62" className="mc-map-annotation">OFF-MAP / PLANNED</text>
                <text x="760" y="395" className="mc-map-annotation">OFF-MAP / EXAMPLE</text>
              </motion.g>}
              {organization && <motion.g key="legend-organization" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {[['Campus', 40], ['Leadership', 338], ['Mentors', 548], ['Students', 764]].map(([label, x]) =>
                  <text key={label} x={x} y="45" className="mc-map-annotation">{label}</text>)}
                {signalOrigin && signal?.campusId !== selected.id && <path className="mc-track" opacity=".35" d={orgTrack(signalOrigin)} />}
                <path className="mc-track mc-track--active" d={orgTrack([sx, sy])} />
                {lane.map(([x, y], i) => <g key={x}><circle cx={x} cy={y} r="7" className="mc-role-node" />
                  <text x={x + 15} y={y - 18} className="mc-org-label">{[selected.leader ?? 'No lead listed', mentorHours ? 'Hours allocated' : 'No hours allocated', roster.length ? roster.map(({ name }) => name).join(' / ') : 'No demo students'][i]}</text>
                </g>)}
              </motion.g>}
            </AnimatePresence>
            {[...links, ...branches].map(([from, to], i) => {
              const a = positions.get(from), b = positions.get(to)
              if (!a || !b) return null
              const active = from === 'menlo' && to !== 'alvin' || to === 'menlo' || (to === 'foothill' || from === 'foothill') && to !== 'sample'
              const path = track(a, b)
              return <motion.path key={`${from}-${to}`} className={`mc-track ${active ? 'mc-track--active' : ''} ${i >= links.length ? 'mc-track--branch' : ''}`}
                initial={false} animate={{ d: path, opacity: organization || mode === 'Geographic' && i >= links.length && to !== signal?.campusId ? 0 : active ? 1 : .62 }} transition={transition} />
            })}
            {!organization && signal && signalIndex >= 0 && links.map(([from, to], i) => {
              const a = positions.get(from), b = positions.get(to)
              if (!a || !b) return null
              return <SignalBlocks key={`${signal.id}-${replay}-${mode}-${from}`} path={i < signalIndex ? track(b, a) : track(a, b)}
                delay={Math.min(Math.abs(i - signalIndex), Math.abs(i + 1 - signalIndex)) * 430} />
            })}
            {signalOrigin && organization && <SignalBlocks key={`${signal?.id}-${replay}-org`} path={orgTrack(signalOrigin)} delay={0} />}
            {signalOrigin && !organization && signalDestination && <SignalBlocks key={`${signal?.id}-${replay}-${mode}`} path={track(signalOrigin, signalDestination)} delay={0} />}
            {campuses.map((campus, i) => {
              const point = positions.get(campus.id)!
              const [dx, dy] = mode === 'Geographic' ? geoLabels[campus.id] ?? [16, 0] :
                mode === 'Network' && campus.id === 'west-valley' ? [-14, 23] : [15, organization ? 0 : i % 2 === 0 ? -17 : 21]
              return <motion.g key={campus.id} className={`mc-map-stop mc-stop--${campus.status}`}
                role="button" tabIndex={0} aria-label={`${campus.name}, ${status[campus.status]}`} aria-pressed={campus.id === selected.id}
                onClick={() => choose(campus.id)} onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(campus.id) }
                }}
                initial={false} animate={{ x: point[0], y: point[1] }} transition={transition}>
                <circle r="16" className="mc-hit" />
                {campus.id === selected.id && <circle r="12" className="mc-focus-ring" />}
                {signal?.campusId === campus.id && <circle key={`${signal.id}-${replay}`} r="13" className="mc-event-ring" />}
                <circle r="7" className="mc-station-dot" />
                <motion.text initial={false} animate={{ x: dx, y: dy }} transition={transition} textAnchor={dx < 0 ? 'end' : 'start'} dominantBaseline="central">{nameOf(campus)}</motion.text>
              </motion.g>
            })}
          </svg>
          <div className="mc-map-foot">
            {Object.entries(status).map(([key, label]) => <span key={key} className={`mono mc-stop--${key}`}><i className="mc-legend-dot" />{label}</span>)}
            {mode === 'Geographic' && <span className="mono mc-map-source">Boundaries / US Census</span>}
          </div>
        </div>
        <motion.aside layout={reduced ? false : 'size'} className="mc-station-detail" aria-label="Selected campus">
          <p className="mono mc-kicker">{status[selected.status]} station</p>
          <h3>{selected.name}</h3>
          <p className="mc-muted">{selected.city ?? 'Location not verified'}{selected.status === 'illustrative-new' && ' · Example only'}</p>
          <dl>
            <div><dt>Workshop activity</dt><dd>{selected.workshops.length ? <ul>{selected.workshops.map(({ id, title, detail, status }) =>
              <li key={id}>{title} <Prov kind={status === 'documented' || selected.id === 'alvin' ? 'documented' : 'illustrative'} />
                {detail && <small>{detail}</small>}</li>)}</ul> : 'No workshop in the record'}</dd></div>
            <div><dt>Leadership readiness</dt><dd>{selected.leader ?? 'Lead not verified'}{selected.successor && ` / Successor: ${selected.successor}`}{readiness.length > 0 && <ul>{readiness.map(([key, value]) => <li key={key}><Reading>{key}: {value}</Reading></li>)}</ul>}</dd></div>
            <div><dt>Student journeys</dt><dd>{roster.length ? <ul>{roster.map(({ id, name, stage }) => <li key={id}>{id === student.profile.id ? <Link to="/student">{name}</Link> : name} · {id === student.profile.id && student.routeProgress.completed.Prototype && (stage === 'registered' || stage === 'attended') ? 'first project' : stage.replaceAll('-', ' ')} <Prov kind="synthetic" /></li>)}</ul> : 'No demo students on this route'}</dd></div>
            <div><dt>Mentor availability</dt><dd><Reading>{mentorHours} hours allocated</Reading></dd></div>
            <div><dt>Resource distribution</dt><dd>{selectedAllocation.length ? <Link to="/mission/allocation">View active allocation →</Link> : 'No demo allocation yet'}</dd></div>
          </dl>
          {selected.status === 'prospective' && <Link className="mc-text-link" to="/mission/expansion">Compare expansion candidates →</Link>}
        </motion.aside>
      </div>
    </div>
    <div className="mc-dispatch">
      <div><p className="mono mc-kicker">Departures / {term}</p><FlapBoard text={departure ? `${departure.name} · ${midtermDeparture ? 'NOV 3' : 'PLANNED'}` : 'NO WORKSHOPS LISTED'} />
        <p className="mc-muted">{midtermDeparture ? <>Listed in the midterm. Date and delivery not reconfirmed. <Prov kind="documented" /></> : departure ? <>On the demo schedule. Not confirmed. <Prov kind="synthetic" /></> : 'No planned workshops in the record.'}</p></div>
      <div className="mc-dispatch-right"><p className="mono mc-kicker"><i /> Signal log</p><p aria-live="polite" className="mc-log-text">{signal ? <>{`${signal.label} · ${observed?.name}`} <Prov kind="synthetic" /></> : 'Awaiting a network event'}</p>
        {signal && <button type="button" className="mc-text-link" onClick={() => {
          setReplay((value) => value + 1)
          emit('mission.signal.replayed', 'mission', { campusId: signal.campusId, eventId: signal.id })
        }}>Replay signal →</button>}</div>
    </div>
  </section>
}
