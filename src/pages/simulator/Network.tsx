import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect } from 'react'
import { blockLabels, MAX_MONTH, worldNames } from '../../engine/simulator'
import type { Block, Snapshot, World } from '../../engine/simulator'
import { diagramPath } from '../../ui/diagram'
import { Prov } from '../../ui/Prov'

const formatter = new Intl.NumberFormat('en-US')
const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const annualDollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const track = {
  access: diagramPath([[40, 112], [184, 112]]),
  ignite: diagramPath([[184, 112], [328, 112]]),
  community: diagramPath([[328, 112], [432, 112], [488, 56], [584, 56]], 13),
  reuse: diagramPath([[584, 56], [560, 32], [120, 32], [64, 88], [64, 112]], 10),
}
const ease = [.2, .8, .2, 1] as const

function MetricValue({ value }: { value: number }) {
  const reduced = useReducedMotion()
  const visual = useMotionValue(value)
  const display = useTransform(visual, (number) => formatter.format(Math.round(number)))
  useEffect(() => {
    if (reduced) { visual.set(value); return }
    const animation = animate(visual, value, { duration: .58, ease })
    return () => animation.stop()
  }, [value, visual, reduced])
  return <><span className="sr-only">{formatter.format(value)}</span><motion.span aria-hidden="true">{display}</motion.span></>
}

const stationMetrics = [
  { key: 'attendees', label: 'Attended' }, { key: 'projects', label: 'First projects' },
  { key: 'continued', label: 'Kept building' }, { key: 'mentorsTrained', label: 'Became mentors' },
] as const

function CohortNumbers({ history, month, maxima }: {
  history: readonly Snapshot[]; month: number; maxima: Record<typeof stationMetrics[number]['key'], number>
}) {
  const reduced = useReducedMotion()
  return <dl className="sim-metrics">{stationMetrics.map(({ key, label }) => (
    <div key={key}>
      <dt>{label}</dt>
      <dd><strong><MetricValue value={history[month].totals[key]} /></strong><Prov kind="illustrative" /></dd>
      <svg viewBox="0 0 144 22" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 21H144" className="sim-spark-rule" />
        <motion.svg width="144" height="22" viewBox="0 0 144 22" style={{ transformOrigin: 'left center' }}
          initial={false} animate={{ clipPath: `inset(0 ${100 - month / MAX_MONTH * 100}% 0 0)` }}
          transition={{ duration: reduced ? 0 : .62, ease }}>
          <path className="sim-spark-line" d={history.map(({ month: index, totals }) =>
            `${index ? 'L' : 'M'}${index * 4} ${21 - (totals[key] / maxima[key]) * 19}`).join('')} />
        </motion.svg>
      </svg>
    </div>
  ))}</dl>
}

const shortDate = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const workshopStops = ['vacant', 'volunteers', 'cash'] as const

function RouteDiagram({ snapshot, world }: { snapshot: Snapshot; world: World }) {
  const { flow, month, firstBlock, returningBuilders, continuationLosses } = snapshot
  const active = [flow.workshops > 0, flow.projects > 0, flow.continued > 0, flow.mentorsTrained > 0]
  const reduced = useReducedMotion()
  const blockedAt = firstBlock === 'credits' ? 184 :
    firstBlock === 'mentors' || firstBlock === 'followUp' ? 328 : 40
  const pauseLabel = !firstBlock ? '' : blockedAt === 40
    ? workshopStops.filter((block) => snapshot.constraints[block]).map((block) => blockLabels[block]).join(' · ')
    : blockLabels[firstBlock]
  const wait = diagramPath([[blockedAt, 112], [blockedAt + 56, 168], [584, 168]], 14)
  const branches = snapshot.campuses.filter(({ open, queued }) => open || queued)
  const changedCampus = snapshot.trackChanges.find(({ result }) => result !== 'opening') ?? snapshot.trackChanges[0]
  const stations = [
    { x: 40, y: 112, label: 'Workshop', lit: active[0] || month === 0 },
    { x: 184, y: 112, label: 'First build', lit: active[1] },
    { x: 328, y: 112, label: 'Follow-up', lit: active[2] },
    { x: 584, y: 56, label: 'Mentor', lit: active[3] },
    { x: 584, y: 168, label: pauseLabel, lit: Boolean(firstBlock) },
  ]
  const strands = [
    { key: 'access', path: track.access, lit: active[0] || month === 0 },
    { key: 'ignite', path: track.ignite, lit: active[1] },
    { key: 'community', path: track.community, lit: active[2] },
    { key: 'reuse', path: track.reuse, lit: snapshot.mentors > 0 && active[2] },
    ...(firstBlock ? [{ key: 'wait', path: wait, lit: true }] : []),
  ]
  return <svg className="sim-diagram" viewBox="0 0 624 202" role="img"
    aria-label={`Workshop route to first build, follow-up and mentoring. ${pauseLabel ? `First blocked transition: ${pauseLabel}. ` : ''}${continuationLosses} of ${returningBuilders} previous builders did not continue. Illustrative.`}>
    <defs><pattern id={`grid-${world}`} width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#758d7a" opacity=".24" /></pattern></defs>
    <rect x="0" y="0" width="624" height="202" fill={`url(#grid-${world})`} />
    {branches.map(({ id, name, leadership, queued, lastWorkshop }, index) => {
      const x = 40 + (index % 8) * 13
      const y = 68 - Math.floor(index / 8) * 13
      const disconnected = queued || leadership === 'vacant'
      const end = disconnected ? y + 14 : 112
      const changed = changedCampus?.campusId === id
      return <g key={id} className="sim-campus-feeder" data-state={disconnected ? 'blocked' : lastWorkshop === month ? 'live' : 'staffed'}>
        <title>{name}: {queued ? 'Opening queued' : disconnected ? 'No local lead' : 'Staffed'}</title>
        <path d={diagramPath([[x, y], [x, end - 13], [x - Math.min(index, 1) * 13, end]], 4)} />
        <circle cx={x} cy={y} r="5" />
        {changed && <g className="sim-feeder-callout">
          <path d={diagramPath([[x, y], [x + 14, 52], [164, 52]], 6)} />
          <text x="173" y="57">{name} · {changedCampus.result === 'vacancy' ? 'lead vacant' : changedCampus.result === 'handover' ? 'handover complete' : 'opens'}</text>
        </g>}
      </g>
    })}
    {strands.map(({ key, path, lit }, index) => <g key={key}>
      <path className={`sim-track sim-track--${key}`} d={path} opacity={lit ? 1 : .22} />
      {!reduced && <motion.path key={month} className="sim-track-pulse" d={path} visibility={lit ? 'visible' : 'hidden'}
        initial={{ pathLength: .09, pathOffset: -.09, opacity: 0 }}
        animate={{ pathOffset: .99, opacity: [0, .92, .92, 0] }}
        transition={{ duration: .63, delay: [0, .14, .28, .42, .32][index], ease }} />}
    </g>)}
    <text className="sim-return-label" x="294" y="22">Mentors return to the next cohort</text>
    {stations.map(({ x, y, label, lit }, index) => (label && <g key={index} className={`sim-station${lit ? ' sim-station--lit' : ''}${index === 4 ? ' sim-station--blocked' : ''}`}>
      {index === 2 && <rect x={x - 9} y={y - 10} rx="10" width="34" height="20" />}
      <circle cx={x} cy={y} r={index === 2 ? 6 : 9} />
      {index === 2 && <circle cx={x + 15} cy={y} r="6" />}
      <text x={x} y={y + (index === 4 ? 24 : 34)} textAnchor={index >= 3 ? 'end' : 'start'}>{label}</text>
    </g>))}
  </svg>
}

export function Network({ world, history, month, maxima, cashPulse }: {
  world: World; history: readonly Snapshot[]; month: number
  maxima: Record<typeof stationMetrics[number]['key'], number>; cashPulse?: string
}) {
  const snapshot = history[month]
  const visible = snapshot.campuses.filter(({ open, queued }) => open || queued)
  const active = visible.filter(({ open, leadership }) => open && leadership !== 'vacant').length
  const otherBlocks = (Object.keys(blockLabels) as Block[]).filter((block) => block !== snapshot.firstBlock && snapshot.constraints[block]
    && !(workshopStops.some((stop) => stop === snapshot.firstBlock) && workshopStops.some((stop) => stop === block)))
  return <section className={`sim-world sim-world--${world}`} aria-labelledby={`sim-${world}`}>
    <div className="sim-world-name">
      <div><span className="mono sim-world-plate">{world === 'baseline' ? 'A / Workshop line' : 'B / Continuity line'}</span>
        <h2 id={`sim-${world}`}>{worldNames[world]}</h2></div>
      <p className="sim-campus-count"><strong>{snapshot.flow.workshops}</strong><span>Workshops this month <Prov kind="illustrative" /></span></p>
    </div>
    <div className="sim-current-service">
      <p><strong>{active}</strong> staffed <Prov kind="illustrative" /></p>
      <p>{snapshot.firstBlock ? <>First block: <strong>{blockLabels[snapshot.firstBlock]}</strong></> : 'No transition blocked'}</p>
      {cashPulse && <p className="sim-cash-signal" key={cashPulse} role="status">Sponsor cash reduced {snapshot.constraints.cash ? '· workshop hit a cash limit' : '· no workshop hit a cash limit'}</p>}
    </div>
    <div className="sim-campus-board">
      <p className="mono">Campus signals <Prov kind="illustrative" /></p>
      {visible.length === 0 ? <p>No campuses staffed.</p> : <ul aria-label="Campuses in service or queued">
        {[...visible].sort((a, b) => Number(snapshot.trackChanges.some(({ campusId }) => campusId === b.id)) - Number(snapshot.trackChanges.some(({ campusId }) => campusId === a.id))).map(({ id, name, leadership, queued, lastWorkshop, limit }) => {
          const change = snapshot.trackChanges.find(({ campusId }) => campusId === id)
          const state = change?.result === 'handover' ? 'Local lead takes over' : change?.result === 'vacancy' ? 'Vacant · workshops pause' :
            change?.result === 'opening' ? 'New campus opens' : queued ? `Queued · ${limit ? blockLabels[limit] : 'awaiting opening'}` :
            leadership === 'vacant' ? 'No local lead' : lastWorkshop === month ? 'Workshop this month' : limit ? blockLabels[limit] : leadership === 'local' ? 'Local lead' : 'Team-supported'
          return <li key={id} data-status={queued ? 'queued' : leadership} data-live={lastWorkshop === month} data-change={change?.result}>
            <span className="sim-campus-dot" aria-hidden="true" /><span>{name}<small>{state}</small></span>
          </li>
        })}
      </ul>}
    </div>
    <figure className="sim-route-figure">
      <figcaption className="mono">Student routes</figcaption>
      <RouteDiagram snapshot={snapshot} world={world} />
      <p className="sim-cohort-loss">{snapshot.returningBuilders
        ? <><strong>{snapshot.continuationLosses} of {snapshot.returningBuilders}</strong> previous builders did not continue <Prov kind="illustrative" /></>
        : 'No previous builders due for follow-up'}</p>
      {otherBlocks.length > 0 && <p className="sim-cohort-loss">Also limited: {otherBlocks.map((block) => blockLabels[block]).join(' · ')}</p>}
    </figure>
    <p className="mono sim-metric-caption">Cumulative since Today</p>
    <CohortNumbers history={history} month={month} maxima={maxima} />
  </section>
}

export function metricMaxima(histories: readonly Snapshot[][]) {
  const totals = histories.map((history) => history[MAX_MONTH].totals)
  return {
    attendees: Math.max(1, ...totals.map(({ attendees }) => attendees)),
    projects: Math.max(1, ...totals.map(({ projects }) => projects)),
    continued: Math.max(1, ...totals.map(({ continued }) => continued)),
    mentorsTrained: Math.max(1, ...totals.map(({ mentorsTrained }) => mentorsTrained)),
  }
}

export function ResourceLedger({ history, month, label }: { history: readonly Snapshot[]; month: number; label: string }) {
  const snapshot = history[month]
  return <dl className="sim-resources" aria-label={`Resource ledger: ${label}`}>
    <div><dt>Cash received</dt><dd>{dollars.format(snapshot.cashReceipts)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Overhead paid</dt><dd>{dollars.format(snapshot.overheadPaid)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Workshops paid</dt><dd>{dollars.format(snapshot.workshopPaid)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Total cash paid</dt><dd>{dollars.format(snapshot.cashSpent)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Closing cash</dt><dd>{dollars.format(snapshot.cash)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Overhead required</dt><dd>{dollars.format(snapshot.overheadRequired)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Unpaid overhead</dt><dd>{dollars.format(snapshot.overheadUnpaid)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Credits remaining</dt><dd>{dollars.format(snapshot.creditPool)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Volunteer hours / month</dt><dd>{formatter.format(snapshot.volunteers)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Mentor slots / month</dt><dd>{formatter.format(snapshot.mentorSlots)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Mentors who left this month</dt><dd>{formatter.format(snapshot.mentorsDeparted)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Workshops held</dt><dd>{formatter.format(snapshot.totals.workshops)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Workshops reusing a curriculum</dt><dd>{formatter.format(snapshot.totals.reused)} <Prov kind="illustrative" /></dd></div>
    <div><dt>Cash spent / continuing builder</dt><dd>{snapshot.cashPerContinuing === null ? 'Not available' : <>{dollars.format(snapshot.cashPerContinuing)} <Prov kind="illustrative" /></>}</dd></div>
  </dl>
}

export { shortDate }
