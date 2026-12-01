import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { academicDate, campusInputs, continuityVerdict, leverDefinitions, MAX_MONTH, resolveAssumptions, simulateWorld, teamDepartures, worldIds, worldNames } from '../../engine/simulator'
import type { Snapshot, World } from '../../engine/simulator'
import { simulatorActions, simulatorTimeline } from '../../state/slices/simulator'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { SignBand } from '../../ui/SignBand'
import { StationClock } from '../../ui/StationClock'
import { AssumptionsDrawer, LeverDrawer, Timeline } from './Controls'
import { metricMaxima, Network, ResourceLedger, shortDate } from './Network'
import './simulator.css'

const { emitSimulatorPlayback, seekSimulator } = simulatorActions(useOnRamp.getState)

function VerdictPanel({ month, histories }: { month: number; histories: Record<World, Snapshot[]> }) {
  const graduates = teamDepartures.filter((event) => event.month <= month)
  const finalMonth = teamDepartures[teamDepartures.length - 1].month
  return <section id="sim-verdict" className="sim-verdict" aria-labelledby="sim-verdict-title" tabIndex={-1}>
    <header>
      <p className="mono">Continuity report <Prov kind="illustrative" /></p>
      <h2 id="sim-verdict-title">{month >= finalMonth ? 'After the team graduates' : 'Before the team leaves'}</h2>
      <p>{month >= finalMonth
        ? 'Independent means a local team ran a workshop without the founders. It does not mean the workshop ran without resources.'
        : 'Watch for the point when a campus can run its own workshop without founding team hours.'}</p>
    </header>
    {graduates.length > 0 && <ol className="sim-departure-log">
      {graduates.map(({ month: when, people }) => <li key={when}>
        <span className="mono">{shortDate.format(academicDate(when).date)} <Prov kind="illustrative" /></span>
        <span>{people.join(', ')} {people.length === 1 ? 'graduates' : 'graduate'}.</span>
      </li>)}
    </ol>}
    <div className="sim-verdict-comparison">
      {worldIds.map((world) => {
        const verdict = continuityVerdict(histories[world], month)
        return <section key={world} className={`sim-verdict-world sim-world--${world}`}>
          <p className="mono">{worldNames[world]}</p>
          <h3>{verdict.headline}</h3>
          <dl className="sim-verdict-details">
            <div><dt>Continues without founding team</dt><dd>{verdict.independent.length
              ? <ul>{verdict.independent.map((item) => <li key={item}>{item}</li>)}</ul>
              : month >= finalMonth ? 'No local service observed at this date.' : 'The founding team has not fully departed.'}</dd></div>
            <div><dt>Still needs resources</dt><dd><ul>{verdict.dependencies.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
            <div><dt>What to try next</dt><dd><ul>{verdict.interventions.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
          </dl>
          <details className="sim-world-ledger">
            <summary>Resource ledger and handovers</summary>
            <ResourceLedger history={histories[world]} month={month} label={worldNames[world]} />
            <ul className="sim-world-changes">
              {histories[world][month].changes.length
                ? histories[world][month].changes.map((change) => <li key={change}>{change}</li>)
                : <li>No handover or opening this month.</li>}
            </ul>
          </details>
        </section>
      })}
    </div>
  </section>
}

export default function SimulatorPage() {
  const sim = useOnRamp((state) => state.sim)
  const campuses = useOnRamp((state) => state.campuses)
  const finance = useOnRamp((state) => state.finance.inputs)
  const crossCampusEvent = useOnRamp(({ events }) => {
    for (let index = events.length - 1; index >= 0; index--) {
      if (events[index].source === 'campus') return events[index]
    }
  })
  const [playing, setPlaying] = useState(false)
  const [drawer, setDrawer] = useState<'assumptions' | 'levers' | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const month = sim.month ?? 0
  const { date, day, term } = academicDate(month)
  const inputs = useMemo(() => campusInputs(campuses), [campuses])
  const assumptions = useMemo(() => resolveAssumptions(sim.config, finance), [sim.config, finance])
  const interventions = useMemo(() => simulatorTimeline(sim.interventions), [sim.interventions])
  const histories = useMemo(() => ({
    baseline: simulateWorld(inputs, assumptions, 'baseline', interventions),
    onRamp: simulateWorld(inputs, assumptions, 'onRamp', interventions),
  }), [inputs, assumptions, interventions])
  const maxima = useMemo(() => metricMaxima(Object.values(histories)), [histories])
  const current = { baseline: histories.baseline[month], onRamp: histories.onRamp[month] }
  const applied = interventions.filter((entry) => entry.month === month)
  const sponsor = applied.find(({ kind }) => kind === 'sponsor')
  const { departed } = current.onRamp

  const stop = useCallback(() => {
    if (!playing) return
    setPlaying(false)
    emitSimulatorPlayback(false, month)
  }, [month, playing])
  const seek = useCallback((next: number) => { stop(); seekSimulator(next) }, [stop])
  const toggle = useCallback(() => {
    if (playing) { stop(); return }
    if (month === MAX_MONTH) seekSimulator(0)
    setPlaying(true)
    emitSimulatorPlayback(true, month === MAX_MONTH ? 0 : month)
  }, [month, playing, stop])

  useEffect(() => {
    if (!playing) return
    if (month >= MAX_MONTH) { stop(); return }
    const timer = window.setTimeout(() => seekSimulator(month + 1), departed.length ? 2400 : 1160)
    return () => window.clearTimeout(timer)
  }, [departed, month, playing, stop])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (drawer || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, select, textarea, [contenteditable], dialog')) return
      if (event.key === ' ' && !event.repeat && !(target instanceof HTMLElement && target.closest('button, a, summary'))) {
        event.preventDefault()
        toggle()
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        seek(month + (event.key === 'ArrowLeft' ? -1 : 1))
      } else if (event.key === 'Escape') stop()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [drawer, month, seek, stop, toggle])

  const open = (name: typeof drawer, button: HTMLButtonElement) => {
    stop()
    trigger.current = button
    setDrawer(name)
  }
  const close = () => {
    setDrawer(null)
    requestAnimationFrame(() => trigger.current?.focus())
  }

  return <main id="main-content" className="sim-page">
    <SignBand code="X" title="Continuity Simulator" subtitle="Next Generation Founders / Academic signal box"
      actions={<>
        <Button variant="quiet" onClick={(event) => open('assumptions', event.currentTarget)} aria-haspopup="dialog">Assumptions</Button>
        <Button variant="quiet" onClick={(event) => open('levers', event.currentTarget)} aria-haspopup="dialog">Dispatch levers</Button>
      </>} />
    <div className="sim-frame">
      <section className="sim-brief" aria-label="Scenario date">
        <div className="sim-brief-copy">
          <p className="mono">Paired futures <Prov kind="illustrative" /></p>
          <h2>The route after the workshop.</h2>
          <p>Same starting campuses. Different support after the workshop.</p>
        </div>
        <div className="sim-date">
          <StationClock day={day} term={term} />
          <div><span className="mono">Academic calendar / {term} <Prov kind="illustrative" /></span>
            <FlapBoard text={shortDate.format(date)} /></div>
          <Ripple match={({ source, type }) => source === 'campus' || type === 'simulator.intervention.added'} />
        </div>
      </section>
      <Timeline month={month} playing={playing} seek={seek} toggle={toggle} />
      <div className="sim-dispatch" aria-live="polite">
        {departed.length > 0 && <ServiceNotice kind="change">
          <span>{departed.length === 1 ? 'John Salvi graduates. His hours leave the rota.' : 'Joshua Koo, Callen Bronson and Wiley Kendall graduate. Local leads now run any remaining service.'}</span>
          <Button variant="quiet" className="sim-verdict-jump" onClick={() => {
            const verdict = document.getElementById('sim-verdict')
            verdict?.scrollIntoView({ block: 'start' })
            verdict?.focus({ preventScroll: true })
          }}>View continuity report</Button>
        </ServiceNotice>}
        {sponsor && <ServiceNotice kind="change">Sponsor cash drops in {sponsor.target === 'both' ? 'both worlds' : worldNames[sponsor.target]}. The credit pool is unchanged.</ServiceNotice>}
        {!departed.length && !sponsor && applied.length > 0 && <p className="sim-dispatch-current">
          <span className="mono">Lever set</span>{applied.map(({ kind }) => leverDefinitions[kind].label).join(' / ')}
        </p>}
      </div>
      <div className="sim-worlds">
        {worldIds.map((world) => <Network key={world} world={world} history={histories[world]} month={month} maxima={maxima}
          signal={`${crossCampusEvent?.id ?? ''}:${applied.map(({ id }) => id).join('.')}`} />)}
      </div>
      <VerdictPanel month={month} histories={histories} />
    </div>
    {drawer === 'assumptions' && <AssumptionsDrawer config={sim.config} finance={finance} campuses={inputs} close={close} />}
    {drawer === 'levers' && <LeverDrawer month={month} snapshots={current} interventions={interventions} close={close} seek={seek} />}
  </main>
}
