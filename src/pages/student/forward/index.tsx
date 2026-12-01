import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { joinMentor, mentorRoles } from '../../../state/slices/student'
import type { MentorRole } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Ripple } from '../../../ui/Ripple'
import { Stop } from '../../../ui/Stop'
import { diagramPath } from '../../../ui/diagram'
import { StudioHeading, StudioPanel, useProjectStation } from '../build/studio'
import './forward.css'

const original = diagramPath([[56, 152], [152, 152], [208, 96], [424, 96]], 12)
const extension = diagramPath([[424, 96], [496, 96], [568, 168], [848, 168]], 12)
const stations = [{ x: 56, y: 152, text: 'Idea' }, { x: 248, y: 96, text: 'Prototype' }, { x: 424, y: 96, text: 'Share' }]
const nextStops = [{ x: 624, y: 168, text: 'First question' }, { x: 736, y: 168, text: 'First draft' }, { x: 848, y: 168, text: 'First test' }]

function Connection({ name, nextName, extended, launched, built, asked, skip }: { name: string; nextName: string; extended: boolean; launched: boolean; built: boolean; asked: boolean; skip: boolean }) {
  const reduced = useReducedMotion()
  const reveal = extended && !reduced && !skip
  const easing = [.2, .8, .2, 1] as const
  return <div className="handoff-map">
    <Ripple match={(event) => event.type === 'student.mentor.joined'} />
    <svg role="img" aria-label={extended ? `${name}’s completed route connects to ${nextName}’s first question, first draft, and first test.` : `${name}’s route from idea to sharing, with a connection available after launch.`} viewBox="0 0 928 248">
      <path className="handoff-grid" d="M32 56H896M32 96H896M32 136H896M32 176H896M32 216H896" />
      <text x="56" y="48" className="handoff-name">{name}’s route</text>
      <path d={original} className="handoff-trunk" />
      <path d={extension} className="handoff-extension handoff-dormant" />
      {extended && <motion.path className="handoff-extension" d={extension} initial={reveal ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: reveal ? 1.05 : 0, ease: easing }} />}
      {stations.map(({ x, y, text }, index) => <g key={text}><circle cx={x} cy={y} r="10" className={index === 0 ? asked ? 'handoff-complete' : 'handoff-live' : index === 1 && built || index === 2 && launched ? 'handoff-complete' : ''} /><text x={x} y={y + 32} textAnchor={index === 0 ? 'start' : 'middle'}>{text}</text></g>)}
      {extended && <motion.g initial={reveal ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: reveal ? .5 : 0, duration: reveal ? .45 : 0, ease: easing }}><text x="600" y="121" className="handoff-name">{nextName}’s route</text></motion.g>}
      {extended && nextStops.map(({ x, y, text }, index) => <motion.g key={text} initial={reveal ? { opacity: 0, scale: .86 } : false} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: `${x}px ${y}px` }}
        transition={{ delay: reveal ? .55 + index * .22 : 0, duration: reveal ? .46 : 0, ease: easing }}><circle cx={x} cy={y} r="10" className={index === 0 ? 'handoff-live' : ''} /><text x={x} y={y + 32} textAnchor="middle">{text}</text></motion.g>)}
    </svg>
  </div>
}

export function Forward() {
  const { student, studio } = useProjectStation()
  const campuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const [role, setRole] = useState<MentorRole>('peer-mentor')
  const [animation, setAnimation] = useState(false)
  const [finish, setFinish] = useState(false)
  const { handoff } = studio
  const campus = campuses.find((item) => item.id === student.profile.campusId)
  const next = cohort.find((person) => handoff ? person.id === handoff.nextStudentId : person.id !== student.profile.id && person.campusId === student.profile.campusId && person.stage === 'registered')
  const nextName = next?.name ?? 'Rowan'
  const launched = Boolean(student.routeProgress.completed.Launch)
  const hasPrototype = Boolean(student.routeProgress.completed.Prototype)
  const hasProblem = Boolean(student.routeProgress.completed.Problem)
  useEffect(() => {
    if (!animation) return
    const stop = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setFinish(true); setAnimation(false) }
    }
    window.addEventListener('keydown', stop)
    const timeout = window.setTimeout(() => setAnimation(false), 1500)
    return () => { window.removeEventListener('keydown', stop); window.clearTimeout(timeout) }
  }, [animation])
  return <section className="student-content studio-workspace forward-workspace">
    <StudioHeading line="Give Forward / Student Studio" title="One becomes many." synthetic={Boolean(student.project.provenance)}>
      <p>Leave a place for the next student to start.</p>
    </StudioHeading>
    <StudioPanel title={handoff ? 'Routes connected' : 'Route connection'} cue={<>{campus?.name ?? 'Student Studio'} <Prov kind="synthetic" /></>} dark>
      <Connection key={finish ? 'finished' : 'live'} name={student.profile.name} nextName={nextName} extended={Boolean(handoff)} launched={launched} built={hasPrototype} asked={hasProblem} skip={finish} />
      <div className="handoff-caption">
        <p role="status">{handoff ? `${student.profile.name} joined as ${mentorRoles[handoff.role].name.toLowerCase()}. ${nextName} can start with a problem statement and a person to ask.` : launched ? 'Your route is ready to connect. Choose how you will help.' : 'Finish the launch stop to open a connection.'}</p>
        {animation && <Button className="handoff-skip" variant="quiet" onClick={() => { setFinish(true); setAnimation(false) }}>Skip animation</Button>}
      </div>
    </StudioPanel>
    {handoff ? <div className="handoff-note"><p><strong>Starting task</strong> Help {nextName} write a problem in one sentence and find a person who has dealt with it. <Prov kind="synthetic" /></p><Button variant="quiet" to="/student/portfolio">See what you carried forward</Button></div> :
      <div className="studio-split handoff-choices">
        <StudioPanel title="Choose how to help">
          <fieldset className="mentor-roles"><legend className="sr-only">Mentor role</legend>{Object.entries(mentorRoles).map(([value, item]) =>
            <label key={value}><input type="radio" name="mentor-role" value={value} checked={role === value} onChange={() => setRole(value as MentorRole)} /><span><strong>{item.name}</strong><span>{item.detail}</span></span></label>)}</fieldset>
        </StudioPanel>
        <StudioPanel title={`Next student / ${nextName}`} cue={<Prov kind="synthetic" />}>
          <div className="studio-block handoff-ready">
            <div><Stop state={launched ? 'current' : 'upcoming'} /><p>{nextName} has arrived at the first stop. Help them write down a problem they can explore.</p></div>
            {launched ? <Button onClick={() => { if (joinMentor(role, next?.id ?? 'rowan')) setAnimation(true) }}>Connect our routes</Button> : <Button to="/student/build?desk=launch">Open launch checklist</Button>}
          </div>
        </StudioPanel>
      </div>}
  </section>
}
