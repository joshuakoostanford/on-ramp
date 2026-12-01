import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useState } from 'react'
import { campusReadiness } from '../../engine/readiness'
import { assignSuccessor, handoffPhase, transferNext } from '../../engine/succession'
import type { Succession } from '../../engine/succession'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { StationClock } from '../../ui/StationClock'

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
  const commit = useOnRamp((s) => s.commit)
  const [candidate, setCandidate] = useState(handoff.candidates[0])
  const phase = handoffPhase(handoff, simDay)
  const year = calendar.at(-1)?.endDay ?? 365
  const term = calendar.find(({ endDay }) => simDay % year < endDay)
  const nextTerm = simDay + (term?.endDay ?? year) - simDay % year
  const received = phase === 'in-office' ? handoff.items.map(({ id }) => id) : handoff.received
  const readiness = campusReadiness(handoff.items, received, phase === 'in-office' || phase === 'continued')
  function save(next: Succession, type: string, item?: string) {
    if (next === handoff) return
    const ongoing = handoffPhase(next, simDay) === 'continued'
    const updated = campusReadiness(next.items, next.received, ongoing)
    commit(type, 'campus', { campusId, successor: next.successor, item: item ?? null, continues: ongoing }, ({ campuses, campusHandoffs }) => ({
      campusHandoffs: { ...campusHandoffs, [campusId]: next },
      campuses: campuses.map((campus) => campus.id !== campusId ? campus : {
        ...campus, successor: next.successor,
        readiness: Object.fromEntries(updated.components.map(({ title, value }) => [title.toLowerCase(), value])),
        knowledge: next.items.filter(({ id }) => next.received.includes(id)).map(({ id, title, text }) => ({ id, title, text })),
      }),
    }))
  }
  function advance() {
    const days = nextTerm - simDay
    const graduated = simDay < handoff.graduateDay && nextTerm >= handoff.graduateDay
    commit('clock.advanced', 'campus', { days, campusId, graduated }, ({ clock, campuses, campusHandoffs }) => ({
      clock: { ...clock, simDay: nextTerm },
      campuses: campuses.map((campus) => {
        const session = campusHandoffs[campus.id]
        if (!session || !(simDay < session.graduateDay && nextTerm >= session.graduateDay)) return campus
        return { ...campus, readiness: Object.fromEntries(readiness.components.map(({ title }) => [title.toLowerCase(), 0])) }
      }),
    }))
  }
  const nextItem = handoff.items.find(({ id }) => !handoff.received.includes(id))
  const lastIndex = handoff.received.length
  return <>
    <div className="handoff-box">
      <div className="handoff-display">
        <div><p className="mono">Signal box / Leadership relay <Prov kind="synthetic" /></p><h3><FlapBoard text={signal[phase]} /></h3>
          <p>Outgoing: <strong>{handoff.lead}</strong> <span> / </span> Incoming: <strong>{handoff.successor ?? 'Not assigned'}</strong></p>
        </div>
        <div className="handoff-score"><span className="mono">Readiness <Prov kind="illustrative" /></span><div><ReadinessDisplay value={readiness.score} /><span>/100</span></div></div>
      </div>
      <div className="handoff-track">
        <div className="handoff-rail" aria-hidden="true" />
        {handoff.items.map((item, i) => <div key={item.id} className={'handoff-stop' + (i < lastIndex ? ' handoff-received' : '')}>
          <span className="track-disc">
            {(phase === 'transfer' && i === lastIndex || phase === 'continued' && i === lastIndex - 1) &&
              <motion.span layoutId={reduced ? undefined : 'campus-torch-' + campusId} className="torch-signal" transition={{ duration: .55, ease: [.2, .8, .2, 1] }} />}
          </span>
          <span className="mono">{item.category}</span><strong>{item.title}</strong>
          <span>{i < lastIndex ? 'Transferred' : phase === 'in-office' ? 'With outgoing lead' : 'Awaiting transfer'}</span>
        </div>)}
      </div>
      <div className="handoff-desk">
        <div className="handoff-controls">
          {phase === 'in-office' && <><p>Graduation is at the start of Summer. Advance the academic calendar to vacate the post.</p>
            <Button onClick={advance}>Advance to {calendar.find(({ startDay }) => startDay === nextTerm % year)?.label ?? 'next term'} →</Button></>}
          {phase === 'vacant' && <><ServiceNotice kind="change">{handoff.lead} graduated in the simulation. Appoint an incoming lead before transferring the run sheet.</ServiceNotice>
            <form className="campus-inline" onSubmit={(e) => { e.preventDefault(); save(assignSuccessor(handoff, simDay, candidate), 'campus.handoff.successor.assigned') }}>
              <label>Incoming lead<select value={candidate} onChange={(e) => setCandidate(e.target.value)}>
                {handoff.candidates.map((name) => <option key={name}>{name}</option>)}
              </select></label><Button type="submit">Assign successor →</Button>
            </form></>}
          {phase === 'transfer' && nextItem && <><p><strong>{nextItem.title}</strong> / {nextItem.text}</p>
            <Button onClick={() => save(transferNext(handoff, simDay), 'campus.handoff.item.transferred', nextItem.id)}>Transfer to {handoff.successor} →</Button></>}
          {phase === 'continued' && <ServiceNotice kind="restored">{handoff.successor} has the run sheet, tasks and club introduction. The next workshop can be planned without {handoff.lead}.</ServiceNotice>}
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
  const [campusId, setCampus] = useState('foothill')
  const campus = campuses.find(({ id }) => id === campusId)
  if (!campus) return null
  return <section className="campus-content">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">Continuity desk / Succession</p><h2>Pass the torch.</h2><p>Keep the program running when its first lead leaves.</p></div>
      <div className="campus-inline">
        <label className="campus-field">Handoff station<select value={campusId} onChange={(e) => setCampus(e.target.value)}>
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
