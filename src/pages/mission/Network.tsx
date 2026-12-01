import { geoMercator, geoPath } from 'd3-geo'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import counties from '../../data/geo/bay-counties.json'
import type { Campus, CampusStatus } from '../../data/seed'
import { campusLeadership, networkSignal, replicationRoutes } from '../../state/slices/mission'
import type { HandoffRecord } from '../../state/slices/mission'
import { useOnRamp } from '../../state/store'
import { diagramPath, octilinear } from '../../ui/diagram'
import type { DiagramPoint } from '../../ui/diagram'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { LensSwitch } from '../../ui/LensSwitch'
import type { Provenance } from '../../ui/Prov'
import { ConsoleHeading, Reading } from './Console'

const modes = ['Geographic', 'Network', 'Organization'] as const
type Mode = typeof modes[number]
const status: Record<CampusStatus, string> = {
  'documented-active': 'Documented', planned: 'Planned', prospective: 'Prospective', 'illustrative-new': 'Illustrative',
}
const stageLabels: Record<typeof modes[number], string> = { Geographic: 'Bay Area', Network: 'Peninsula', Organization: 'Campus roles' }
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
const smooth = { duration: .66, ease: [.2, .8, .2, 1] as const }
const orgPoints = { lead: [300, 154], successor: [624, 154], mentor: [300, 330], learner: [624, 330] } satisfies Record<string, DiagramPoint>
const mentorRoles: Record<string, string> = { 'peer-mentor': 'Peer mentor', facilitator: 'Facilitator', reviewer: 'Reviewer', ambassador: 'Campus ambassador' }
const nameOf = (campus: Campus) => displayNames[campus.id] ?? campus.name
const orderOf = (campus: Campus) => {
  const order = line.indexOf(campus.id)
  return order < 0 ? line.length + (campus.id === 'sample' ? 1 : 0) : order
}

function OrgStop({ point: [x, y], heading, name, kind, detail }: {
  point: DiagramPoint; heading: string; name?: string | null; kind?: Provenance; detail?: string
}) {
  return <g className={name ? 'mc-org-stop' : 'mc-org-stop mc-org-gap'}>
    <circle cx={x} cy={y} r="8" className="mc-role-node" />
    <foreignObject x={x + 16} y={y - 43} width="250" height="116">
      <div className="mono mc-org-heading">{heading}</div>
      <strong>{name ?? 'Not recorded'}</strong>
      {detail && <div className="mc-org-detail">{detail}</div>}
      {name && kind && <Prov kind={kind} />}
    </foreignObject>
  </g>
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
  const [mode, setMode] = useState<Mode>(() => params.get('view') === 'people' ? 'Organization' : 'Geographic')
  const { key: visit } = useLocation()
  const [file, setFile] = useState<{ visit: string; open: boolean }>()
  const inspect = file?.visit === visit ? file.open : params.has('campus') && params.get('view') !== 'people'
  const setInspect = (open: boolean) => setFile({ visit, open })
  useEffect(() => {
    if (params.get('view') === 'people') setMode('Organization')
  }, [params])
  const reduced = useReducedMotion()
  const realCampuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const student = useOnRamp((state) => state.student)
  const events = useOnRamp((state) => state.events)
  const allocations = useOnRamp((state) => state.org.allocations)
  const clock = useOnRamp((state) => state.clock)
  const emit = useOnRamp((state) => state.emit)
  const handoffs = useOnRamp((state) => (state as { campusHandoffs?: Record<string, HandoffRecord> }).campusHandoffs)
  const campuses = useMemo(() => [...realCampuses, sample].sort((a, b) => orderOf(a) - orderOf(b)), [realCampuses])
  const selected = campuses.find(({ id }) => id === params.get('campus')) ?? campuses.find(({ id }) => id === 'menlo') ?? campuses[0]
  const signals = useMemo(() => events.slice().reverse().map((event) => networkSignal(event, student.profile.campusId)), [events, student.profile.campusId])
  const signal = signals.find((item) => item !== null && campuses.some(({ id }) => id === item.campusId))
  const lastSeen = useRef(signal?.id)
  const [pulse, setPulse] = useState<{ id: string; count: number; mode: Mode }>()
  const [arrival, setArrival] = useState<string>()
  useEffect(() => {
    if (lastSeen.current === signal?.id) return
    lastSeen.current = signal?.id
    setArrival(signal?.id)
    if (!signal) return
    if (mode === 'Organization') setParams({ campus: signal.campusId }, { replace: true })
    setPulse((previous) => ({ id: signal.id, count: (previous?.count ?? 0) + 1, mode }))
  }, [signal, mode, setParams])
  const roster = cohort.filter(({ campusId }) => campusId === selected.id)
  const mentorHours = allocations.find(({ campusId, resource }) => campusId === selected.id && resource === 'mentorHours')?.amount ?? 0
  const selectedAllocation = allocations.filter(({ campusId }) => campusId === selected.id)
  const readiness = Object.entries(selected.readiness)
  const observed = signal && campuses.find(({ id }) => id === signal.campusId)
  const links = line.slice(1).map((to, i) => [line[i], to] as const)
  const branches = useMemo(() => replicationRoutes(events), [events])
  const unlocated = campuses.filter(({ locationVerified }) => !locationVerified)
  const { projection, geography } = useMemo(() => {
    const coordinates = campuses.flatMap((campus) => campus.locationVerified ? [[campus.lon, campus.lat]] : [])
    const projection = geoMercator()
    if (coordinates.length > 1) projection.fitExtent([[96, 60], [640, 409]], { type: 'MultiPoint', coordinates })
    return { projection, geography: geoPath(projection)(counties as GeoJSON.FeatureCollection) ?? '' }
  }, [campuses])
  const height = Math.max(480, mode === 'Organization' ? 104 + campuses.length * 36 : 118 + unlocated.length * 42)
  const positions = new Map(campuses.map((campus, i) => {
    const siding: DiagramPoint = [798, 118 + unlocated.indexOf(campus) * 42]
    const position: DiagramPoint = mode === 'Organization' ? [40, 82 + i * 36] :
      mode === 'Network' ? diagram[campus.id] ?? siding :
      campus.locationVerified ? projection([campus.lon, campus.lat]) ?? siding : siding
    return [campus.id, position]
  }))
  const transition = reduced ? { duration: 0 } : smooth
  const organization = mode === 'Organization'
  const selectionPoint = positions.get(selected.id)!
  const activeSignal = pulse && pulse.id === signal?.id && pulse.mode === mode ? signal : null
  const pulseKey = pulse?.count
  const leader = campusLeadership(selected, events, clock.simDay, handoffs?.[selected.id])
  const campusMentor = signals.find((item) => item?.campusId === selected.id && item.nextStudentId)
  const orgSignal = organization && activeSignal?.campusId === selected.id ? activeSignal : null
  const displayMentor = orgSignal?.nextStudentId ? orgSignal : campusMentor
  const mentor = cohort.find(({ id }) => id === displayMentor?.studentId)
  const mentorName = mentor?.name ?? (displayMentor && displayMentor.studentId === student.profile.id ? student.profile.name : undefined)
  const prototypeSignal = orgSignal?.label === 'First prototype completed' || orgSignal?.label === 'Project completed'
  const learnerId = prototypeSignal ? orgSignal?.studentId ??
    (student.profile.campusId === selected.id && student.routeProgress.completed.Prototype ? student.profile.id : undefined) : displayMentor?.nextStudentId
  const learner = cohort.find(({ id }) => id === learnerId)
  const learnerName = learner?.name ?? (learnerId === student.profile.id ? student.profile.name : undefined)
  const successor = orgSignal?.successor ?? leader.successor
  const outgoing = successor ? leader.outgoing : null
  const campusTrack = (endpoint: DiagramPoint) => diagramPath([selectionPoint, [202, selectionPoint[1]], endpoint])
  const fromSignal = activeSignal?.sourceId && positions.get(activeSignal.sourceId)
  const toSignal = activeSignal && positions.get(activeSignal.campusId)
  const roleRecipient = orgSignal?.nextStudentId || prototypeSignal ? orgPoints.learner : orgSignal?.successor ? orgPoints.successor : null
  const pulsePath = fromSignal && toSignal ? organization
    ? diagramPath([fromSignal, [202, fromSignal[1]], [202, toSignal[1]], toSignal]) : track(fromSignal, toSignal)
    : orgSignal?.nextStudentId ? learnerName && mentorName ? track(orgPoints.mentor, orgPoints.learner) : null
    : orgSignal?.successor ? outgoing ? track(orgPoints.lead, orgPoints.successor) : campusTrack(orgPoints.successor)
    : prototypeSignal && learnerName ? campusTrack(orgPoints.learner) : null
  const term = clock.calendar.find(({ endDay }) => clock.simDay < endDay)?.label ?? 'Beyond the term'
  const departure = realCampuses.find(({ workshops }) => workshops.some(({ status }) => status === 'planned'))
  const midtermDeparture = departure?.workshops.some(({ id, status }) => id === 'alvin-planned' && status === 'planned')

  function choose(id: string) {
    setInspect(true)
    if (id === selected.id) return
    setPulse(undefined)
    setParams({ campus: id })
    emit('mission.campus.inspected', 'mission', { campusId: id })
  }

  return <section aria-labelledby="network-title" className="mc-network">
    <ConsoleHeading title="Campus network" />
    <div className="mc-signal-box">
      <div className="mc-map-head">
        <LensSwitch label="Network view" values={modes} value={mode} onChange={view => {
            if (view === mode) return
            setMode(view)
            setPulse(undefined)
            setArrival(undefined)
            emit('mission.network.viewed', 'mission', { view })
          }}/>
        <button type="button" className="mc-campus-file" id="campus-file-toggle" aria-expanded={inspect} onClick={() => setInspect(!inspect)}>{selected.name} record</button>
        <span className="mono mc-map-id">{stageLabels[mode]} <Prov kind="illustrative" /></span>
      </div>
      <div className="mc-network-grid" data-inspecting={inspect}>
        <div className="mc-map-view" onPointerMove={e => {
          if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion:reduce)').matches) return
          const box = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--ry', ((e.clientX - box.left) / box.width - .5) * 12 + 'deg')
          e.currentTarget.style.setProperty('--rx', (.5 - (e.clientY - box.top) / box.height) * 8 + 'deg')
        }} onPointerLeave={e => { e.currentTarget.style.removeProperty('--ry'); e.currentTarget.style.removeProperty('--rx') }}>
          <svg viewBox={`0 0 1024 ${height}`} aria-labelledby="network-title network-desc">
            <title id="network-title">Campus network</title>
            <desc id="network-desc">Select a campus for details. Lines show illustrative connections.</desc>
            <defs>
              <pattern id="mc-plot-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#354a3d" strokeWidth=".75" /></pattern>
              <clipPath id="mc-geographic-frame"><rect width="760" height={height} /></clipPath>
            </defs>
            <rect width="1024" height={height} fill="url(#mc-plot-grid)" />
            <motion.path clipPath="url(#mc-geographic-frame)" className="mc-coast" d={geography} initial={false} animate={{ opacity: mode === 'Geographic' ? 1 : 0 }} transition={transition} />
            <AnimatePresence initial={false}>
              {mode === 'Geographic' && <motion.g key="legend-geo" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <text x="480" y="82" className="mc-map-annotation">SAN FRANCISCO BAY</text>
                <text x="43" y="188" className="mc-map-annotation">PACIFIC OCEAN</text>
                <path d="M88 125V92l-5 8m5-8 5 8" className="mc-north-arrow" /><text x="84" y="80" className="mc-map-annotation">N</text>
                <rect x="760" width="264" height={height} className="mc-siding" />
                <text x="784" y="57" className="mc-map-annotation">LOCATION NOT VERIFIED</text>
                <path d="M784 74h216" className="mc-north-arrow" />
              </motion.g>}
              {mode === 'Network' && <motion.g key="legend-track" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <text x="40" y="54" className="mc-map-annotation">PENINSULA LINE</text>
                <text x="464" y="62" className="mc-map-annotation">OFF-MAP / PLANNED</text>
                <text x="760" y="395" className="mc-map-annotation">OFF-MAP / EXAMPLE</text>
              </motion.g>}
              {organization && <motion.g key="legend-organization" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <text x="40" y="45" className="mc-map-annotation">CAMPUS</text>
                <text x="296" y="45" className="mc-map-annotation">{selected.name.toUpperCase()} / PEOPLE</text>
                <path d="M296 62H972" className="mc-north-arrow" />
                {leader.active && <path className="mc-track" d={campusTrack(leader.active === successor ? orgPoints.successor : orgPoints.lead)} />}
                {outgoing && successor && <path className="mc-track" d={track(orgPoints.lead, orgPoints.successor)} />}
                {mentorName && <path className="mc-track" d={campusTrack(orgPoints.mentor)} />}
                {mentorName && learnerName && !prototypeSignal && <path className="mc-track" d={track(orgPoints.mentor, orgPoints.learner)} />}
                <OrgStop point={orgPoints.lead} heading={outgoing ? 'Outgoing lead' : 'Active lead'} name={outgoing ?? (leader.active !== successor ? leader.active : null)} kind="synthetic" />
                <OrgStop point={orgPoints.successor} heading={leader.active && leader.active === successor ? 'Successor / active lead' : 'Successor'} name={successor} kind="synthetic" />
                <OrgStop point={orgPoints.mentor} heading="Mentor" name={mentorName} kind={displayMentor?.provenance ?? mentor?.provenance}
                  detail={displayMentor?.role && mentorRoles[displayMentor.role]} />
                <OrgStop point={orgPoints.learner} heading={prototypeSignal ? 'Student' : 'Next learner'} name={learnerName}
                  kind={learner?.provenance ?? (learnerId === student.profile.id ? student.profile.provenance : undefined)} />
              </motion.g>}
            </AnimatePresence>
            {[...links, ...branches].map(([from, to], i) => {
              const a = positions.get(from), b = positions.get(to)
              if (!a || !b) return null
              const active = from === 'menlo' && to !== 'alvin' || to === 'menlo' || (to === 'foothill' || from === 'foothill') && to !== 'sample'
              const path = track(a, b)
              return <g key={`${from}-${to}`}><motion.path className={`mc-track ${active ? 'mc-track--active' : ''} ${i >= links.length ? 'mc-track--branch' : ''}`}
                initial={false} animate={{ d: path, opacity: organization ? 0 : i >= links.length ? .75 : active ? 1 : .62 }} transition={transition} />
                {!reduced && active && i < links.length && <motion.path className="mc-stream" style={{ '--i': i } as CSSProperties}
                  initial={false} animate={{ d: path, opacity: organization ? 0 : 1 }} transition={transition} />}</g>
            })}
            {pulsePath && <SignalBlocks key={`blocks-${pulseKey}`} path={pulsePath} delay={0} />}
            {pulsePath && roleRecipient && <circle key={`arrival-${pulseKey}`} cx={roleRecipient[0]} cy={roleRecipient[1]} r="13" className="mc-event-ring mc-role-arrival" />}
            {campuses.map((campus, i) => {
              const point = positions.get(campus.id)!
              const [dx, dy] = mode === 'Geographic' ? geoLabels[campus.id] ?? [16, 0] :
                mode === 'Network' && campus.id === 'west-valley' ? [14, 23] : [15, organization ? 0 : i % 2 === 0 ? -17 : 21]
              return <motion.g key={campus.id} className={`mc-map-stop mc-stop--${campus.status}`}
                role="button" tabIndex={0} aria-label={`${campus.name}, ${status[campus.status]}`} aria-pressed={campus.id === selected.id}
                onClick={() => choose(campus.id)} onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(campus.id) }
                }}
                initial={false} animate={{ x: point[0], y: point[1] }} transition={transition}>
                <circle r="16" className="mc-hit" />
                {campus.id === selected.id && <circle r="12" className="mc-focus-ring" />}
                {campus.id === selected.id && !reduced && <circle key={selected.id} r="12" className="mc-focus-ring mc-sonar" />}
                {activeSignal?.campusId === campus.id && (!organization || !pulsePath || fromSignal) &&
                  <circle key={pulseKey} r="13" className="mc-event-ring" style={{ animationDelay: pulsePath ? '360ms' : undefined }} />}
                <circle r="7" className="mc-station-dot" style={{ '--i': i } as CSSProperties} />
                <motion.text initial={false} animate={{ x: dx, y: dy }} transition={transition} textAnchor={dx < 0 ? 'end' : 'start'} dominantBaseline="central">{nameOf(campus).length > 22 ? `${nameOf(campus).slice(0, 20)}…` : nameOf(campus)}</motion.text>
              </motion.g>
            })}
          </svg>
          <div className="mc-map-foot">
            {Object.entries(status).map(([key, label]) => <span key={key} className={`mono mc-stop--${key}`}><i className="mc-legend-dot" />{label}</span>)}
            {mode === 'Geographic' && <span className="mono mc-map-source">Boundaries / US Census</span>}
          </div>
        </div>
        {inspect && <aside className="mc-station-detail" aria-label="Selected campus">
          <button type="button" className="mc-close-file" onClick={() => { setInspect(false); document.getElementById('campus-file-toggle')?.focus() }}>Close record ×</button>
          <p className="mono mc-kicker">{status[selected.status]} campus</p>
          <h3>{selected.name}</h3>
          <p className="mc-muted">{selected.city ?? 'Location not verified'}{selected.status === 'illustrative-new' && ' · Example only'}</p>
          <dl>
            <div><dt>Workshop history</dt><dd>{selected.workshops.length ? <ul>{selected.workshops.map(({ id, title, detail, status, host }) =>
              <li key={id}>{title} <Prov kind={status === 'documented' || selected.id === 'alvin' ? 'documented' : 'illustrative'} />
                {host && <small>Host: {host}</small>}
                {detail && <small>{detail}</small>}</li>)}</ul> : 'No workshop in the record'}</dd></div>
            <div><dt>Leadership readiness</dt><dd>{leader.active ? <>{leader.active} <Prov kind="synthetic" /></> : 'Active lead not recorded'}
              {leader.successor && leader.successor !== leader.active && <small>Successor: {leader.successor} <Prov kind="synthetic" /></small>}
              {readiness.length > 0 && <ul>{readiness.map(([key, value]) => <li key={key}><Reading>{key}: {value}</Reading></li>)}</ul>}</dd></div>
            <div><dt>Student progress</dt><dd>{roster.length ? <ul>{roster.map(({ id, name, stage, mentorOffered, mentorDelivered }) => <li key={id}>{id === student.profile.id ? <Link to="/student">{name}</Link> : name} · {mentorDelivered ? 'mentoring session logged' : mentorOffered || signals.some((item) => item?.campusId === selected.id && item.studentId === id && item.nextStudentId) ?
              'offered to mentor' : id === student.profile.id && student.routeProgress.completed.Prototype && (stage === 'registered' || stage === 'attended') ? 'first project' : stage.replaceAll('-', ' ')} <Prov kind="synthetic" /></li>)}</ul> : 'No demo students on this route'}</dd></div>
            <div><dt>Mentor resources</dt><dd><Reading>{mentorHours} hours reserved</Reading></dd></div>
            <div><dt>Resource distribution</dt><dd>{selectedAllocation.length ? <Link to="/mission/allocation">View active allocation →</Link> : 'No demo allocation yet'}</dd></div>
          </dl>
          {selected.status === 'prospective' && <Link className="mc-text-link" to="/mission/expansion">Compare expansion candidates →</Link>}
        </aside>}
      </div>
    </div>
    <details className="studio-fold mc-log-fold"><summary>Workshop schedule &amp; signal log</summary>
    <div className="mc-dispatch">
      <div><p className="mono mc-kicker">Planned workshops / {term}</p><FlapBoard text={departure ? `${departure.name} · ${midtermDeparture ? 'NOV 3' : 'PLANNED'}` : 'NO WORKSHOPS LISTED'} />
        <p className="mc-muted">{midtermDeparture ? <>Listed in the midterm. Date and delivery not reconfirmed. <Prov kind="documented" /></> : departure ? <>On the demo schedule. Not confirmed. <Prov kind="synthetic" /></> : 'No planned workshops in the record.'}</p></div>
      <div className="mc-dispatch-right"><div className="mc-log-heading"><p className="mono mc-kicker"><i /> Signal log{signal && (arrival === signal.id ? ' / New arrival' : ' / Previous event')}</p>
        {signal && <button type="button" className="mc-text-link" onClick={() => {
          if (organization) setParams({ campus: signal.campusId }, { replace: true })
          setArrival(undefined)
          setPulse((previous) => ({ id: signal.id, count: (previous?.count ?? 0) + 1, mode }))
          emit('mission.signal.replayed', 'mission', { campusId: signal.campusId, eventId: signal.id })
        }}>Replay signal →</button>}</div>
        <p aria-live="polite" className="mc-log-text">{signal ? <>{signal.label} · {signal.successor ?? observed?.name}{signal.successor && ` / ${observed?.name}`} <Prov kind={signal.provenance ?? 'synthetic'} /></> : 'Awaiting a network event'}</p></div>
    </div>
    </details>
  </section>
}
