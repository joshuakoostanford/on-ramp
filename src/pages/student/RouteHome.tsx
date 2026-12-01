import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { blockers, timeBlocks } from '../../data/student'
import type { StudentBlocker } from '../../data/student'
import { planRoute, projectTemplates } from '../../engine/routeEngine'
import { changeTime, logRouteAction, reopenRoute, toggleBlocker } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { RouteMap } from './RouteMap'
import { EvidenceGate } from './build/evidence'
import { phaseEvidence } from '../../state/slices/student'

const workbench = {
  Problem: ['/student/build', 'Write brief'], Audience: ['/student/build', 'Edit audience'],
  Prototype: ['/student/build', 'Open builder'], Validate: ['/student/validate', 'Record feedback'],
  Pitch: ['/student/build?desk=launch', 'Write pitch'], Launch: ['/student/build?desk=launch', 'Open checklist'],
  Give: ['/student/give', 'Give forward'], Recovery: ['/student/momentum', 'Check in'],
} as const

function SavedRoutes() {
  const routes = useOnRamp((s) => s.savedRoutes)
  if (!routes.length) return null
  return <details className="route-shelf"><summary>Saved routes ({routes.length})</summary><ul>
    {routes.map(({id,student,day})=><li key={id}><button onClick={e=>{e.currentTarget.closest('details')?.removeAttribute('open');reopenRoute(id)}}>
      <strong>{student.project.name}</strong><span>{student.profile.goal}</span>
      <small>Day {day}　{student.profile.provenance && <Prov kind={student.profile.provenance}/>}</small></button></li>)}
  </ul></details>
}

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
      <h2>Choose a problem</h2>
      <Button to="/student/radar">Open Radar ↗</Button>
      <SavedRoutes />
    </section>
  }

  const noticeCopy = {
    'credits-expired': `Lovable credits expired. ${plan.path.find(({ phase }) => phase === 'Prototype')?.label ?? 'Continue at the next stop'}.`,
    'no-laptop': 'The remaining stops use a phone or paper.',
    feedback: 'Ask for feedback by message.',
  }

  return <section className="student-content route-home" aria-labelledby="route-title">
    <div className="dispatch-intro">
      <div><p className="mono route-kicker">{student.project.name} {student.profile.provenance && <Prov kind={student.profile.provenance} />}</p>
        <h2 id="route-title">{student.profile.goal}</h2></div>
      <div className="route-projects"><SavedRoutes />{student.profile.id !== 'maya' && <Button to="/student/start" variant="quiet">New route</Button>}</div>
    </div>
    <div className="route-dispatch">
      <div className="dispatch-board">
        <div className="dispatch-meta mono"><span><i /> {action ? 'Next step' : 'All steps finished'}</span>{action && <span>{action.minutes} min</span>}</div>
        <h3><FlapBoard text={action?.title ?? 'Your route is complete.'} /></h3>
        {action && (action.finishes && action.stop.phase !== 'Recovery' && !phaseEvidence(student, action.stop.phase).met
          ? <EvidenceGate key={action.stop.phase} phase={action.stop.phase} />
          : <div className="dispatch-actions"><Button to={workbench[action.stop.phase][0]}>{workbench[action.stop.phase][1]} <span aria-hidden="true">→</span></Button>
            <Button variant="quiet" onClick={() => logRouteAction(action)}>{action.finishes ? 'Mark finished' : 'Log step'}</Button></div>)}
        {!action && <Button to="/student/give">Give it forward <span aria-hidden="true">→</span></Button>}
      </div>
      <aside className="dispatch-context">
        <fieldset className="time-pick"><legend className="mono">Time available</legend>
          {timeBlocks.map((minutes) => <button key={minutes} type="button" aria-pressed={student.minutesAvailable === minutes} onClick={() => changeTime(minutes)}>{minutes}<span> min</span></button>)}
        </fieldset>
        <motion.div key={plan.reasons.join('')} initial={reduced ? false : { opacity: .4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="route-reasons">
          <details><summary>Why this step?</summary>{plan.reasons.map((reason) => <p key={reason}>{reason}</p>)}</details>
        </motion.div>
      </aside>
    </div>
    <div className="blocker-panel">
      <div className="blocker-controls" aria-label="Simulated blockers">
        <span className="mono">Simulate an interruption</span>
        {blockers.map(({ id, label }) => <button type="button" aria-pressed={student.blockers.includes(id)} key={id} onClick={() => updateBlocker(id)}>{label}</button>)}
      </div>
      {notice && <ServiceNotice key={`${notice.id}-${notice.restored}`} kind={notice.restored ? 'restored' : 'change'}>{notice.restored ? 'Interruption cleared. Your route is updated.' : noticeCopy[notice.id]}</ServiceNotice>}
    </div>
    <div className="route-map-target">
      <Ripple match={(event) => event.type === 'student.milestone.completed'} />
      <RouteMap stops={plan.path} minutes={student.minutesAvailable} />
    </div>
    <p className="route-template mono">Build toward / {template.artifact}</p>
  </section>
}
