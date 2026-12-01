import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { blockers, timeBlocks } from '../../data/student'
import type { StudentBlocker } from '../../data/student'
import { planRoute, projectTemplates } from '../../engine/routeEngine'
import { changeTime, logRouteAction, toggleBlocker } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { RouteMap } from './RouteMap'
import { EvidenceGate } from './build/evidence'
import { phaseEvidence } from '../../state/slices/student'

export function RouteHome() {
  const student = useOnRamp((state) => state.student)
  const day = useOnRamp((state) => state.clock.simDay)
  const [notice, setNotice] = useState<{ id: StudentBlocker; restored: boolean } | null>(null)
  const reduced = useReducedMotion()
  const plan = planRoute(student.profile, student.routeProgress, { simDay: day, blockers: student.blockers })
  const action = plan.nextAction(student.minutesAvailable)
  const template = projectTemplates[student.profile.category]

  function updateBlocker(id: StudentBlocker) {
    setNotice({ id, restored: student.blockers.includes(id) })
    toggleBlocker(id)
  }

  if (!student.profile.hasIdea) {
    return <section className="student-content route-awaiting">
      <p className="mono">A route starts with a problem</p>
      <h2>Find something worth changing.</h2>
      <p>Radar has starting points you can explore before you choose what to build.</p>
      <Button to="/student/radar">Open Radar ↗</Button>
    </section>
  }

  const noticeCopy = {
    'credits-expired': `Lovable is not on the route now. ${plan.path.find(({ phase }) => phase === 'Prototype')?.label ?? 'Continue at the next stop'}.`,
    'no-laptop': 'The remaining stops use a phone or paper.',
    feedback: 'The feedback stop now starts with one message, instead of a meeting.',
  }

  return <section className="student-content route-home" aria-labelledby="route-title">
    <div className="dispatch-intro">
      <div><p className="mono route-kicker">Route / {student.project.name} {student.profile.provenance && <Prov kind={student.profile.provenance} />}</p>
        <h2 id="route-title">{student.profile.goal}</h2></div>
      <Button to="/student/start" variant="quiet">Plan a new route</Button>
    </div>
    <div className="route-dispatch">
      <div className="dispatch-board">
        <div className="dispatch-meta mono"><span><i /> {action ? 'Next departure' : 'End of the line'}</span>{action && <span>{action.minutes} min</span>}</div>
        <h3><FlapBoard text={action?.title ?? 'Your route is complete.'} /></h3>
        {action && (action.finishes && action.stop.phase !== 'Recovery' && !phaseEvidence(student, action.stop.phase).met
          ? <EvidenceGate key={action.stop.phase} phase={action.stop.phase} />
          : <Button onClick={() => logRouteAction(action)}>{action.finishes ? 'Finish this stop' : 'Log this step'} <span aria-hidden="true">→</span></Button>)}
        {!action && <Button to="/student/give">Give it forward <span aria-hidden="true">→</span></Button>}
      </div>
      <aside className="dispatch-context">
        <fieldset className="time-pick"><legend className="mono">Time available</legend>
          {timeBlocks.map((minutes) => <button key={minutes} type="button" aria-pressed={student.minutesAvailable === minutes} onClick={() => changeTime(minutes)}>{minutes}<span> min</span></button>)}
        </fieldset>
        <motion.div key={plan.reasons.join('')} initial={reduced ? false : { opacity: .4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="route-reasons">
          <p className="mono">Why this step</p>
          <p>{plan.reasons[0]}</p>
          {plan.reasons.slice(1).map((reason) => <p key={reason}>{reason}</p>)}
          {action && !action.finishes && <p>This is one part of the {action.stop.phase.toLowerCase()} stop. Finish it in a longer session.</p>}
        </motion.div>
      </aside>
    </div>
    <div className="blocker-panel">
      <div className="blocker-controls" aria-label="Simulated blockers">
        <span className="mono">Simulate an interruption</span>
        {blockers.map(({ id, label }) => <button type="button" aria-pressed={student.blockers.includes(id)} key={id} onClick={() => updateBlocker(id)}>{label}</button>)}
      </div>
      {notice && <ServiceNotice key={`${notice.id}-${notice.restored}`} kind={notice.restored ? 'restored' : 'change'}>{notice.restored ? 'That interruption is lifted. The map reflects the resources you have now.' : noticeCopy[notice.id]}</ServiceNotice>}
    </div>
    <div className="route-map-target">
      <Ripple match={(event) => event.type === 'student.milestone.completed'} />
      <RouteMap stops={plan.path} minutes={student.minutesAvailable} />
    </div>
    <p className="route-template mono">Build toward / {template.artifact}</p>
  </section>
}
