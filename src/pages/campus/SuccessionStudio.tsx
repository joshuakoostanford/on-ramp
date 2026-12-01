import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { effectiveCustody } from '../../engine/succession'
import type { Succession } from '../../engine/succession'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { StationClock } from '../../ui/StationClock'
import { advanceCampusCalendar, appointCampusSuccessor, transferCampusItem } from './commands'
import { HandoffLeadership } from './HandoffLeadership'
import { TransferPunch } from './TransferPunch'

const signal = { 'in-office': 'Lead in office', vacant: 'Lead graduated', transfer: 'Transfer in progress', continued: 'Service continues' }

function ReadinessDisplay({ value }: { value: number }) {
  const reduced = useReducedMotion()
  const count = useMotionValue(value)
  const display = useTransform(count, (n) => String(Math.round(n)))
  useEffect(() => {
    if (reduced) { count.set(value); return }
    const animation = animate(count, value, { duration: .55, ease: [.2, .8, .2, 1] })
    return () => animation.stop()
  }, [count, value, reduced])
  return <><span className="sr-only">{value}</span><motion.span aria-hidden="true">{display}</motion.span></>
}

function Handoff({ campusId, handoff }: { campusId: string; handoff: Succession }) {
  const reduced = useReducedMotion()
  const { calendar, simDay } = useOnRamp((s) => s.clock)
  const live = useOnRamp(s => s.campusLive)
  const [candidate, setCandidate] = useState(handoff.candidates[0])
  const { phase, lead, incoming, items, readiness } = effectiveCustody(handoff, simDay)
  const year = calendar.at(-1)?.endDay ?? 365
  const term = calendar.find(({ endDay }) => simDay % year < endDay)
  const nextTerm = simDay + (term?.endDay ?? year) - simDay % year
  const nextItem = items.find(({ accepted }) => !accepted)
  const room = live?.campusId === campusId && !live.closed && live.host?.name === lead?.name ? live.id : null
  return <>
    <div className="handoff-box">
      <div className="handoff-display">
        <div><p className="mono">Campus leads <Prov kind="synthetic" /></p><h3><FlapBoard text={signal[phase]} /></h3>
          <HandoffLeadership outgoing={handoff.lead} phase={phase} lead={lead} incoming={incoming} />
        </div>
        <div className="handoff-score"><span className="mono">Readiness <Prov kind="illustrative" /></span><div><ReadinessDisplay value={readiness.score} /><span>/100</span></div></div>
      </div>
      <div className="handoff-track">
        <div className="handoff-rail" aria-hidden="true" />
        {items.map((item, i) => <div key={item.id} className={'handoff-stop' + (item.accepted ? ' handoff-received' : '')}>
          <span className="track-disc">
            {(phase === 'transfer' && item === nextItem || phase === 'continued' && i === items.length - 1) &&
              <motion.span layoutId={reduced ? undefined : 'campus-torch-' + campusId} className="torch-signal" transition={{ duration: .55, ease: [.2, .8, .2, 1] }} />}
          </span>
          <span className="mono">{item.category}</span><strong>{item.title}</strong>
          <span>{item.owner?.name ?? 'Awaiting transfer'}</span>
          {item.accepted && <span>Accepted{item.acceptedDay !== null && <> · Day {item.acceptedDay} <Prov kind="illustrative" /></>}</span>}
        </div>)}
      </div>
      <div className="handoff-desk">
        <div className="handoff-controls">
          {phase === 'in-office' && <><p>Graduation is at the start of Summer. Advance the academic calendar to vacate the post.</p>
            <Button onClick={() => advanceCampusCalendar(campusId, nextTerm)}>Advance to {calendar.find(({ startDay }) => startDay === nextTerm % year)?.label ?? 'next term'} →</Button></>}
          {phase === 'vacant' && <><ServiceNotice kind="change">{handoff.lead} graduated in the simulation. Appoint an incoming lead before transferring the run sheet.</ServiceNotice>
            <form className="campus-inline" onSubmit={(e) => { e.preventDefault(); appointCampusSuccessor(campusId, candidate) }}>
              <label>Incoming lead<select value={candidate} onChange={(e) => setCandidate(e.target.value)}>
                {handoff.candidates.map((name) => <option key={name}>{name}</option>)}
              </select></label><Button type="submit">Assign successor →</Button>
            </form></>}
          {phase === 'transfer' && nextItem && <><p><strong>{nextItem.title}</strong> / {nextItem.text}</p>
            <Button onClick={() => transferCampusItem(campusId)}>Accept as {incoming?.name} →</Button></>}
          {phase === 'continued' && <div className="campus-receipt">
            <TransferPunch items={items} />
            <div><p>{room ? `${lead?.name} opened the next workshop.` : `${lead?.name} has the workshop kit.`}</p>
              <Button to={'/campus/live?campus=' + encodeURIComponent(campusId) + (room ? '&session=' + encodeURIComponent(room) : '')}>{room ? 'Enter workshop' : 'Set up workshop'} →</Button></div>
          </div>}
        </div>
        <div className="handoff-calendar"><StationClock day={simDay} term={term?.label ?? 'Academic calendar'} /><Prov kind="illustrative" /></div>
      </div>
    </div>
    <div className="campus-split handoff-register">
      <div className="campus-panel">
        <h3 className="campus-plate mono">How readiness changes <Prov kind="illustrative" /></h3>
        <dl className="campus-register">{readiness.components.map((part) => <div key={part.title}>
          <dt>{part.title} <span className="mono">{part.value}/{part.weight}</span></dt><dd>{part.detail}</dd>
        </div>)}</dl>
      </div>
      <div className="campus-panel">
        <h3 className="campus-plate mono">Transfer register <Prov kind="synthetic" /></h3>
        <dl className="campus-register">{handoff.items.map((item) => <div key={item.id}>
          <dt>{item.title}</dt><dd>{item.text}</dd>
        </div>)}</dl>
      </div>
    </div>
  </>
}

export function SuccessionStudio() {
  const campuses = useOnRamp((s) => s.campuses)
  const handoffs = useOnRamp((s) => s.campusHandoffs)
  const partners = useOnRamp((s) => s.org.partners)
  const [params, setParams] = useSearchParams()
  const requested = params.get('campus')
  const campusId = requested && campuses.some(({ id }) => id === requested && handoffs[id]) ? requested : 'foothill'
  const campus = campuses.find(({ id }) => id === campusId)
  if (!campus) return null
  return <section className="campus-content">
    <header className="campus-heading">
      <div><h2>Leadership handoff</h2></div>
      <div className="campus-inline">
        <label className="campus-field">Handoff station<select value={campusId} onChange={(e) => setParams({ campus: e.target.value })}>
          {campuses.filter(({ id }) => handoffs[id]).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select></label>
        <Button variant="quiet" to={'/campus/handover/' + campusId}>Preview handover ticket →</Button>
      </div>
    </header>
    <Handoff campusId={campusId} handoff={handoffs[campusId]} key={campusId} />
    <div className="campus-split handoff-register">
      <div className="campus-panel">
        <h3 className="campus-plate mono">Workshop and relationship history <Prov kind="documented" /></h3>
        <dl className="campus-register">{campus.workshops.filter(({ status }) => status === 'documented').map((workshop) => <div key={workshop.id}>
          <dt>{workshop.title}</dt><dd>Hosted by {workshop.host}. {workshop.detail}</dd>
        </div>)}<div><dt>Workshop template</dt><dd><Button to="/campus/kit" variant="quiet">Open the editable program kit →</Button></dd></div></dl>
      </div>
      <div className="campus-panel">
        <h3 className="campus-plate mono">Partner information / NGF</h3>
        <dl className="campus-register">{partners.map((partner) => <div key={partner.name}>
          <dt>{partner.name} <Prov kind={partner.status === 'documented' ? 'documented' : 'illustrative'} /></dt>
          <dd>{partner.status === 'documented' ? 'Documented NGF technology partner. No campus allocation implied.' : 'Prospect only. No partnership or resources committed.'}</dd>
        </div>)}</dl>
      </div>
    </div>
  </section>
}
