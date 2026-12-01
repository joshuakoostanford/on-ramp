import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { joinMentor, mentorAssignments, mentorRoles, phaseEvidence } from '../../../state/slices/student'
import type { MentorRole } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Ripple } from '../../../ui/Ripple'
import { Stop } from '../../../ui/Stop'
import { diagramPath } from '../../../ui/diagram'
import { EvidenceGate } from '../build/evidence'
import { StudioHeading, StudioPanel, useProjectStation } from '../build/studio'
import './forward.css'

const original = diagramPath([[56, 152], [152, 152], [208, 96], [424, 96]], 12)
const extension = diagramPath([[424, 96], [496, 96], [568, 168], [848, 168]], 12)
const stations = [{ x: 56, y: 152, text: 'Idea' }, { x: 248, y: 96, text: 'Prototype' }, { x: 424, y: 96, text: 'Share' }]
const nextStops = [{ x: 624, y: 168, text: 'First question' }, { x: 736, y: 168, text: 'First draft' }, { x: 848, y: 168, text: 'First test' }]
const easing = [.2, .8, .2, 1] as const

function Connection({ name, nextName, extended, launched, built, asked, play }: { name: string; nextName: string; extended: boolean; launched: boolean; built: boolean; asked: boolean; play: boolean }) {
  return <div className="handoff-map">
    <Ripple match={(event) => event.type === 'student.mentor.joined'} />
    <svg role="img" aria-label={extended ? `${name}’s finished route connects to ${nextName}’s first question, first draft and first test.` : `${name}’s route from idea to sharing.`} viewBox="0 0 928 248">
      <path className="handoff-grid" d="M32 56H896M32 96H896M32 136H896M32 176H896M32 216H896" />
      <text x="56" y="48" className="handoff-name">{name}’s route</text>
      <path d={original} className="handoff-trunk" />
      <path d={extension} className="handoff-extension handoff-dormant" />
      {extended && <motion.path className="handoff-extension" d={extension} initial={play ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: play ? 1.1 : 0, ease: easing }} />}
      {stations.map(({ x, y, text }, index) => <g key={text}><circle cx={x} cy={y} r="10" className={index === 0 ? asked ? 'handoff-complete' : 'handoff-live' : index === 1 && built || index === 2 && launched ? 'handoff-complete' : ''} /><text x={x} y={y + 32} textAnchor={index === 0 ? 'start' : 'middle'}>{text}</text></g>)}
      {extended && <motion.g initial={play ? { opacity: 0, y: 8 } : false} animate={{ opacity: 1, y: 0 }} transition={{ delay: play ? .55 : 0, duration: play ? .45 : 0, ease: easing }}><text x="600" y="121" className="handoff-name">{nextName}’s route</text></motion.g>}
      {extended && nextStops.map(({ x, y, text }, index) => <motion.g key={text} initial={play ? { opacity: 0, scale: .4 } : false} animate={{ opacity: 1, scale: 1 }} style={{ transformOrigin: `${x}px ${y}px` }}
        transition={{ delay: play ? .7 + index * .2 : 0, type: 'spring', stiffness: 420, damping: 22 }}><circle cx={x} cy={y} r="10" className={index === 0 ? 'handoff-live' : ''} /><text x={x} y={y + 32} textAnchor="middle">{text}</text></motion.g>)}
      {extended && play && <motion.circle r="15" className="handoff-runner" initial={{ cx: 424, cy: 96, opacity: 1 }} animate={{ cx: [424, 496, 568, 624, 624], cy: [96, 96, 168, 168, 168], opacity: [1, 1, 1, 1, 0] }}
        transition={{ duration: 1.3, ease: 'easeInOut', times: [0, .2, .45, .8, 1] }} />}
    </svg>
  </div>
}

export function Forward() {
  const { student, studio } = useProjectStation()
  const reduced = useReducedMotion()
  const cohort = useOnRamp((state) => state.cohort)
  const events = useOnRamp((state) => state.events)
  const campuses = useOnRamp((state) => state.campuses)
  const studentMentors = useOnRamp((state) => state.studentMentors)
  const assignments = mentorAssignments({ studentMentors }, student.profile.campusId)
  const [role, setRole] = useState<MentorRole>('peer-mentor')
  const [play, setPlay] = useState(false)
  const { handoff } = studio
  const campus = campuses.find((item) => item.id === student.profile.campusId)
  const next = cohort.find((person) => handoff ? person.id === handoff.nextStudentId : person.id !== student.profile.id && person.campusId === student.profile.campusId && person.stage === 'registered')
  const nextName = next?.name ?? 'Rowan'
  const launched = Boolean(student.routeProgress.completed.Launch) && phaseEvidence(student, 'Launch').met
  const assignment = assignments.find((item) => item.mentorId === student.profile.id && item.nextStudentId === handoff?.nextStudentId)
  const mentorRow = cohort.find((row) => row.id === student.profile.id && row.campusId === student.profile.campusId)
  const joined = [...events].reverse().find((event) => event.type === 'student.mentor.joined')
  useEffect(() => {
    if (!play) return
    const stop = (event: KeyboardEvent) => { if (event.key === 'Escape') setPlay(false) }
    window.addEventListener('keydown', stop)
    const timeout = window.setTimeout(() => setPlay(false), 1900)
    return () => { window.removeEventListener('keydown', stop); window.clearTimeout(timeout) }
  }, [play])
  return <section className="student-content studio-workspace forward-workspace">
    <StudioHeading line="Give Forward" title="One becomes many." synthetic={Boolean(student.project.provenance)} />
    <StudioPanel title={handoff ? 'Routes connected' : 'Route connection'} cue={<>{campus?.name ?? 'Student Studio'} <Prov kind="synthetic" /></>} dark>
      <Connection key={play ? 'play' : 'still'} name={student.profile.name} nextName={nextName} extended={Boolean(handoff)} launched={launched} built={Boolean(student.routeProgress.completed.Prototype)} asked={Boolean(student.routeProgress.completed.Problem)} play={play && !reduced} />
      <div className="handoff-caption">
        <p role="status">{handoff ? `${student.profile.name} joined as ${mentorRoles[handoff.role].name.toLowerCase()}. Next student: ${nextName}.` : launched ? 'Choose a role below.' : 'Finish launch to help another student.'}</p>
        {play && !reduced && <Button className="handoff-skip" variant="quiet" onClick={() => setPlay(false)}>Skip</Button>}
      </div>
    </StudioPanel>
    {handoff ? <div className="handoff-lands">
      <div className="handoff-task"><span className="mono">{nextName}’s first task <Prov kind="synthetic" /></span><p>{assignment?.task}</p><Button variant="quiet" to="/student/portfolio">Open {student.profile.name}’s portfolio</Button></div>
      <dl className="handoff-where">
        <div><dt className="mono">Campus Studio / {campus?.name ?? student.profile.campusId}</dt><dd>{student.profile.name}: {mentorRow?.stage === 'mentoring' ? 'Mentoring' : mentorRow?.stage ?? 'Not in cohort'} / paired with {nextName}</dd></div>
        <div><dt className="mono">Mission Control</dt><dd>{joined ? `Mentor joined, day ${joined.t}` : 'Not logged'}</dd></div>
      </dl>
    </div> :
      <div className="studio-split handoff-choices">
        <StudioPanel title="Choose a role">
          <fieldset className="mentor-roles"><legend className="sr-only">Mentor role</legend>{Object.entries(mentorRoles).map(([value, item]) =>
            <label key={value}><input type="radio" name="mentor-role" value={value} checked={role === value} onChange={() => setRole(value as MentorRole)} /><span><strong>{item.name}</strong><span>{item.detail}</span></span></label>)}</fieldset>
        </StudioPanel>
        <StudioPanel title={`Next student / ${nextName}`} cue={<Prov kind="synthetic" />}>
          <div className="studio-block handoff-ready">
            <div><Stop state={launched ? 'current' : 'upcoming'} /><p>{nextName} needs a problem to work on.</p></div>
            {launched ? <Button onClick={() => { if (joinMentor(role, next?.id ?? 'rowan') && !reduced) setPlay(true) }}>Take this role</Button> : <EvidenceGate phase="Launch" />}
          </div>
        </StudioPanel>
      </div>}
  </section>
}
