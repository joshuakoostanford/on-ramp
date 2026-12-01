import type { CSSProperties } from 'react'
import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { joinMentor, mentorAssignments, mentorRoles, phaseEvidence } from '../../../state/slices/student'
import type { MentorRole } from '../../../state/slices/student'
import { firstMeeting } from '../../../state/slices/campus'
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
  return <div className="handoff-map" onPointerMove={e => {
    if (e.pointerType === 'touch' || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const box = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--ry', ((e.clientX - box.left) / box.width - .5) * 14 + 'deg')
    e.currentTarget.style.setProperty('--rx', (.5 - (e.clientY - box.top) / box.height) * 10 + 'deg')
  }} onPointerLeave={e => { e.currentTarget.style.removeProperty('--ry'); e.currentTarget.style.removeProperty('--rx') }}>
    <Ripple match={(event) => event.type === 'student.mentor.joined'} />
    <svg role="img" aria-label={extended ? `${name}’s finished route connects to ${nextName}’s first question, first draft and first test.` : `${name}’s route from idea to sharing.`} viewBox="0 0 928 248">
      <path className="handoff-grid" d="M32 56H896M32 96H896M32 136H896M32 176H896M32 216H896" />
      <text x="56" y="48" className="handoff-name">{name}’s route</text>
      <defs>
        <linearGradient id="handoff-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6fb4ff"/><stop offset=".55" stopColor="#d9ecff"/><stop offset="1" stopColor="#8fc6ff"/></linearGradient>
        <filter id="handoff-glow" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
      </defs>
      {[5,4,3,2,1].map(k => <path key={k} d={original} className="handoff-depth" transform={`translate(${k * 1.6} ${k * 3.2})`} style={{ opacity: .34 - k * .05 }} />)}
      <path d={original} className="handoff-halo" filter="url(#handoff-glow)" />
      <path d={original} className="handoff-trunk" pathLength={1} />
      <path d={original} className="handoff-pulse" pathLength={1} />
      <path d={extension} className="handoff-extension handoff-dormant" />
      {extended && <motion.path className="handoff-extension" d={extension} initial={play ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: play ? 1.1 : 0, ease: easing }} />}
      {stations.map(({ x, y, text }, index) => <g key={text} className="handoff-stop" style={{ '--i': index } as CSSProperties}><circle cx={x} cy={y} r="10" className="handoff-ring" /><circle cx={x} cy={y} r="10" className={index === 0 ? asked ? 'handoff-complete' : 'handoff-live' : index === 1 && built || index === 2 && launched ? 'handoff-complete' : ''} /><text x={x} y={y + 32} textAnchor={index === 0 ? 'start' : 'middle'}>{text}</text></g>)}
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
  const assignmentId = handoff && (handoff.assignmentId ?? JSON.stringify([handoff.campusId, handoff.studentId, student.project.id, handoff.nextStudentId]))
  const assignment = assignments.find((item) => item.id === assignmentId)
  const meeting = assignment && firstMeeting(events, assignment.id)
  useEffect(() => {
    if (!play) return
    const stop = (event: KeyboardEvent) => { if (event.key === 'Escape') setPlay(false) }
    window.addEventListener('keydown', stop)
    const timeout = window.setTimeout(() => setPlay(false), 1900)
    return () => { window.removeEventListener('keydown', stop); window.clearTimeout(timeout) }
  }, [play])
  return <section className="student-content studio-workspace forward-workspace">
    <StudioHeading title="Mentor the next student" synthetic={Boolean(student.project.provenance)} />
    <StudioPanel title={meeting ? 'First meeting' : handoff ? 'Mentor offer' : 'Route connection'} cue={<>{campus?.name ?? 'Student Studio'} <Prov kind="synthetic" /></>} dark>
      <Connection key={play ? 'play' : 'still'} name={student.profile.name} nextName={nextName} extended={Boolean(handoff)} launched={launched} built={Boolean(student.routeProgress.completed.Prototype)} asked={Boolean(student.routeProgress.completed.Problem)} play={play && !reduced} />
      <div className="handoff-caption">
        <p role="status">{meeting ? `${student.profile.name} met with ${nextName} · Day ${meeting.day}` : handoff ? `${student.profile.name} offered to help ${nextName}. No meeting logged.` : launched ? 'Choose a role.' : 'Finish launch to help another student.'}</p>
        {play && !reduced && <Button className="handoff-skip" variant="quiet" onClick={() => setPlay(false)}>Skip</Button>}
      </div>
    </StudioPanel>
    {handoff ? <div className="handoff-lands">
      <div className="handoff-task"><span className="mono">{nextName}’s first task <Prov kind="synthetic" /></span><p>{assignment?.task}</p><Button variant="quiet" to="/student/portfolio">Open {student.profile.name}’s portfolio</Button></div>
      {assignment && <Button variant="quiet" to={'/campus/cohort?' + new URLSearchParams({ campus: assignment.campusId, offer: assignment.id })}>{meeting ? 'See meeting note' : 'Record first meeting'} →</Button>}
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
