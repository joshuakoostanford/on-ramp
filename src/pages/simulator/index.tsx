import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { academicDate, blockLabels, campusInputs, continuityVerdict, leverDefinitions, MAX_MONTH, RECENT_SERVICE_MONTHS, resolveAssumptions, simulateWorld, teamDepartures, worldIds, worldNames } from '../../engine/simulator'
import type { Snapshot, World } from '../../engine/simulator'
import { pendingSimulatorVerdict, simulatorActions, simulatorBudget, simulatorCampusSignals, simulatorTimeline } from '../../state/slices/simulator'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { StudioBar } from '../StudioBar'
import { AcademicClock } from './AcademicClock'
import { AssumptionsDrawer, LeverDrawer, Timeline } from './Controls'
import { metricMaxima, Network, ResourceLedger, shortDate } from './Network'
import './simulator.css'

const { emitSimulatorPlayback, requestSimulatorVerdict, seekSimulator } = simulatorActions(useOnRamp.getState)
const dateOf = (month: number) => shortDate.format(academicDate(month).date)

function showVerdict() {
  const verdict = document.getElementById('sim-verdict')
  verdict?.scrollIntoView({ block: 'start' })
  verdict?.focus({ preventScroll: true })
}

function VerdictPanel({ month, histories, sponsor }: { month: number; histories: Record<World, Snapshot[]>; sponsor?: number }) {
  const graduates = teamDepartures.filter((event) => event.month <= month)
  const finalMonth = teamDepartures[teamDepartures.length - 1].month
  return <section id="sim-verdict" className="sim-verdict" aria-labelledby="sim-verdict-title" tabIndex={-1}>
    <header>
      <p className="mono">Continuity report <Prov kind="illustrative" /></p>
      <h2 id="sim-verdict-title">{month >= finalMonth ? 'After the team graduates' : 'Before the team leaves'}</h2>
      {sponsor !== undefined && <p>Sponsor cash · ${sponsor.toLocaleString('en-US')}/year in both futures{sponsor ? ' (override)' : ''}.</p>}
      <p>{month >= finalMonth
        ? <>Recent local service means a workshop run without the founders in the last {RECENT_SERVICE_MONTHS} months, with no current workshop stoppage. <Prov kind="illustrative" /></>
        : 'A handover and a locally delivered workshop are separate results.'}</p>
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
            <div><dt>Recent local service</dt><dd>{verdict.independent.length
              ? <ul>{verdict.independent.map((item) => <li key={item}>{item}</li>)}</ul>
              : month >= finalMonth ? 'No recent local workshop service.' : 'The founding team has not fully departed.'}</dd></div>
            <div><dt>After departure</dt><dd>{month < finalMonth ? 'Not yet observed.' : <>
              <p>{verdict.mentorsAfterDeparture} {verdict.mentorsAfterDeparture === 1 ? 'builder became a mentor' : 'builders became mentors'}. <Prov kind="illustrative" /></p>
              <p>{verdict.reuseAfterDeparture} {verdict.reuseAfterDeparture === 1 ? 'workshop' : 'workshops'} reused the curriculum. <Prov kind="illustrative" /></p>
            </>}</dd></div>
            <div><dt>Still needs resources</dt><dd><ul>{verdict.dependencies.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
            <div><dt>What to try next</dt><dd><ul>{verdict.interventions.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
          </dl>
          <details className="sim-world-ledger"><summary>Campus workshop history</summary>
          <ul className="sim-handover-register" aria-label="Campus handovers and workshop history">
            {verdict.campusService.map(({ id, name, host, staffing, lastHandover, lastLocalWorkshop, recent, limit, workshops }) => (
              <li key={id}>
                <strong>{name}</strong><span>{staffing}{host ? ` · ${host}` : ''}</span>
                <span>{lastHandover === null ? 'No completed handover' : <>Handover: {dateOf(lastHandover)} <Prov kind="illustrative" /></>}</span>
                <span>{lastLocalWorkshop === null ? 'No locally delivered workshop' : <>Last local workshop: {dateOf(lastLocalWorkshop)} <Prov kind="illustrative" />{recent ? ' · Recent service' : ''}</>}</span>
                <span>Current limit: {limit ? blockLabels[limit] : 'None detected'}</span>
                <span>{workshops} workshops to date <Prov kind="illustrative" /></span>
              </li>
            ))}
          </ul></details>
          <details className="sim-world-ledger">
            <summary>Resource ledger</summary>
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
  const budget = useOnRamp((state) => state.finance)
  const finance = useMemo(() => simulatorBudget(budget), [budget])
  const events = useOnRamp(useShallow(({ events }) => events.filter(({ source }) => source === 'campus' || source === 'student')))
  const studentId = useOnRamp((state) => state.student.profile.id)
  const verdictRequest = useOnRamp(({ events }) => pendingSimulatorVerdict(events))
  const [playing, setPlaying] = useState(false)
  const [drawer, setDrawer] = useState<'assumptions' | 'levers' | null>(null)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const month = sim.month ?? 0
  const { date, calendarMonth, term } = academicDate(month)
  const inputs = useMemo(() => campusInputs(campuses, simulatorCampusSignals(events, studentId)), [campuses, events, studentId])
  const assumptions = useMemo(() => resolveAssumptions(sim.config, finance), [sim.config, finance])
  const interventions = useMemo(() => simulatorTimeline(sim.interventions), [sim.interventions])
  const histories = useMemo(() => ({
    baseline: simulateWorld(inputs, assumptions, 'baseline', interventions),
    onRamp: simulateWorld(inputs, assumptions, 'onRamp', interventions),
  }), [inputs, assumptions, interventions])
  const maxima = useMemo(() => metricMaxima(Object.values(histories)), [histories])
  const current = { baseline: histories.baseline[month], onRamp: histories.onRamp[month] }
  const applied = interventions.filter((entry) => entry.month === month)
  const otherChanges = applied.filter(({ kind }) => kind !== 'sponsor')
  const { departed } = current.onRamp
  const departure = departed.length > 0

  useEffect(() => {
    if (!verdictRequest) return
    const frame = requestAnimationFrame(showVerdict)
    return () => cancelAnimationFrame(frame)
  }, [verdictRequest])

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

  return <main id="main-content" className="sim-page" data-departure={departure}>
    <StudioBar code="X" title="Continuity Simulator">
        <Button variant="quiet" onClick={(event) => open('assumptions', event.currentTarget)} aria-haspopup="dialog">Assumptions</Button>
        <Button variant="quiet" onClick={(event) => open('levers', event.currentTarget)} aria-haspopup="dialog">Change the scenario</Button>
    </StudioBar>
    <div className="sim-frame">
      <section className="sim-brief" aria-label="Scenario date">
        <div className="sim-brief-copy">
          <h2>{departure ? departed.length === 1 ? 'John Salvi graduates.' : 'The founding team leaves.' : 'Workshops after graduation'}</h2>
          <p className="sim-calendar-readout"><FlapBoard text={shortDate.format(date)} /> <span>{term}</span></p>
          {departure && <p>{departed.length > 1 && `${departed.join(', ')} graduate. `}
            <strong>The schedule loses {current.onRamp.teamHoursWithdrawn} founding team hours per month.</strong> <Prov kind="illustrative" /></p>}
          <div className="sim-service-readout">
            <p>Workshops this month <Prov kind="illustrative" /></p>
            <dl>{worldIds.map(world => <div key={world}><dt>{worldNames[world]}</dt><dd key={month}>{current[world].flow.workshops}</dd></div>)}</dl>
          </div>
        </div>
        <AcademicClock calendarMonth={calendarMonth} />
      </section>
      <Timeline month={month} playing={playing} seek={seek} toggle={toggle} />
      <div className="sim-change-notes" aria-live="polite">
        {!departure && otherChanges.length > 0 && <p className="sim-change-current">
          <span className="mono">Scenario changes</span>{otherChanges.map(({ kind }) => leverDefinitions[kind].label).join(' / ')}
        </p>}
      </div>
      <details className="studio-fold"><summary>Inspect campus service &amp; student routes</summary>
      <div className="sim-worlds">
        {worldIds.map((world) => <Network key={world} world={world} history={histories[world]} month={month} maxima={maxima}
          cashPulse={current[world].sponsorEffects.filter(({ effective }) => effective > 0).map(({ id }) => id).join('.') || undefined} />)}
      </div>
      </details>
      <Button variant="quiet" className="sim-verdict-jump" onClick={() => { stop(); requestSimulatorVerdict(); showVerdict() }}>View continuity report</Button>
      <VerdictPanel month={month} histories={histories} sponsor={budget.shocks.sponsor ? assumptions.sponsorship : undefined}/>
    </div>
    {drawer === 'assumptions' && <AssumptionsDrawer config={sim.config} finance={finance} campuses={inputs} close={close} />}
    {drawer === 'levers' && <LeverDrawer month={month} histories={histories} interventions={interventions} close={close} seek={seek} />}
  </main>
}
