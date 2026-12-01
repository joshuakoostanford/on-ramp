import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { phases, planRoute } from '../../engine/routeEngine'
import { logCheckIn, requestMentor } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { StationClock } from '../../ui/StationClock'

const checkpoints = [
  { day: 1, title: 'Keep a note', question: 'What changed when you tried the first step?' },
  { day: 7, title: 'Talk to someone', question: 'Who have you heard from, or who could you ask next?' },
  { day: 14, title: 'Make one change', question: 'What is one thing you can simplify or test again?' },
  { day: 30, title: 'Leave something useful', question: 'What would you pass on to someone beginning today?' },
]

export function Momentum() {
  const student = useOnRamp((state) => state.student)
  const clock = useOnRamp((state) => state.clock)
  const advance = useOnRamp((state) => state.advance)
  const reduced = useReducedMotion()
  const [checkpoint, setCheckpoint] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [mentorNote, setMentorNote] = useState('')
  const elapsed = Math.max(0, clock.simDay - student.profile.startedDay)
  const due = checkpoints.find(({ day }) => day <= elapsed && !student.checkIns.some(({ checkpoint }) => checkpoint === day))
  const selected = checkpoints.find(({ day }) => day === (checkpoint ?? due?.day ?? 1)) ?? checkpoints[0]
  const saved = student.checkIns.find(({ checkpoint }) => checkpoint === selected.day)
  const idle = clock.simDay - student.routeProgress.lastActiveDay
  const quarterDay = clock.simDay % 365
  const term = clock.calendar.find(({ startDay, endDay }) => quarterDay >= startDay && quarterDay < endDay)?.label ?? 'Term break'
  const route = planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers })
  const microGoal = route.nextAction(5)
  const mentor = student.mentorRequests.find(({ status }) => status === 'requested')

  return <section className="student-content momentum" aria-labelledby="momentum-title">
    <div className="momentum-main">
      <header><p className="mono route-kicker">Follow-up timetable <Prov kind="illustrative" /></p><h2 id="momentum-title">Keep it moving.</h2><p>Check in when you can. The route is still here when you come back.</p></header>
      <div className="momentum-clock">
        <StationClock day={clock.simDay} term={term} />
        <div><Button variant="quiet" onClick={() => advance(1, 'student')}>Advance a day</Button><Button variant="quiet" onClick={() => advance(7, 'student')}>Advance a week</Button></div>
      </div>
      {idle >= 7 && <ServiceNotice kind="restored">It has been {idle} simulated days since your last note or step. {microGoal ? microGoal.title : 'Open the route and see what you have finished.'}</ServiceNotice>}
      <div className="momentum-milestones">
        <h3 className="mono">Milestone record</h3>
        <ol>{phases.map((phase) => <li className={student.routeProgress.completed[phase] ? 'completed' : ''} key={phase}><span />{phase}</li>)}</ol>
      </div>
    </div>
    <div className="momentum-detail">
      <div className="checkpoints">
        <h3>Check-ins</h3>
        {checkpoints.map(({ day, title }) => {
          const done = student.checkIns.some(({ checkpoint }) => checkpoint === day)
          return <button key={day} type="button" aria-pressed={selected.day === day} onClick={() => { setCheckpoint(day); setNote('') }}>
            <span className="mono">Day {day}</span><strong>{title}</strong><span className="mono">{done ? 'Logged' : day <= elapsed ? 'Due' : 'Ahead'}</span>
          </button>
        })}
        <AnimatePresence mode="wait">
          <motion.div className="checkin-detail" key={selected.day} initial={reduced ? false : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -5 }} transition={{ duration: reduced ? 0 : .17 }}>
            <p>{selected.question}</p>
            {saved ? <blockquote>{saved.note}</blockquote> : selected.day > elapsed ? <p className="mono">Opens on project day {selected.day}.</p> :
              <form onSubmit={(event) => { event.preventDefault(); logCheckIn(selected.day, note); setNote('') }}>
                <label className="sr-only" htmlFor="checkin-note">Your check-in note</label>
                <textarea id="checkin-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="One line is enough" maxLength={420} required />
                <Button type="submit">Log check-in</Button>
              </form>}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mentor-box">
        <h3>Ask a mentor</h3>
        {mentor ? <p role="status">Request logged for Campus Studio. No message has been sent.</p> :
          <form onSubmit={(event) => { event.preventDefault(); requestMentor(mentorNote); setMentorNote('') }}>
            <label htmlFor="mentor-note">What would you like a second opinion on?</label>
            <input id="mentor-note" value={mentorNote} onChange={(event) => setMentorNote(event.target.value)} maxLength={280} required />
            <Button type="submit" variant="quiet">Request a mentor</Button>
          </form>}
      </div>
    </div>
  </section>
}
