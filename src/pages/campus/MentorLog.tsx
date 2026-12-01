import { useState } from 'react'
import type { MentorAssignment } from '../../state/slices/student'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { firstMeeting } from '../../state/slices/campus'
import { logFirstMeeting } from './commands'

function Pair({ assignment, number, selected }: { assignment: MentorAssignment; number: number; selected: boolean }) {
  const [note, setNote] = useState('')
  const events = useOnRamp(s => s.events)
  const meeting = firstMeeting(events, assignment.id)
  return <div className="campus-fields mentor-pair">
    <strong>{assignment.mentorName} → {assignment.nextStudentName}</strong>
    <span className="mono">Offer {number} · {assignment.projectName} · Day {assignment.day}</span>
    <p>{assignment.task}</p>
    {meeting ? <p className="meeting-record"><b>First meeting · Day {meeting.day}</b><br/>{meeting.note}</p> :
      <details open={selected || undefined}><summary>Record first meeting</summary>
        <form className="campus-form" onSubmit={event => {event.preventDefault(); if (logFirstMeeting(assignment.id, note)) setNote('')}}>
          <label className="campus-field">What did the pair work on?<textarea value={note} minLength={8} maxLength={280} onChange={e => setNote(e.target.value)} required /></label>
          <Button type="submit" disabled={note.trim().length < 8}>Save meeting note</Button>
        </form>
      </details>}
  </div>
}

export function MentorLog({ campusId, offerId }: { campusId: string; offerId?: string }) {
  const all = useOnRamp(s => s.studentMentors)
  const pairs = all.map((assignment, i) => ({ assignment, number: i + 1 })).filter(({ assignment }) =>
    (campusId === 'all' || assignment.campusId === campusId) && (offerId === undefined || assignment.id === offerId))
  if (!pairs.length) return offerId !== undefined ? <p>No matching offer in this workspace.</p> : null
  return <section className="campus-panel" aria-labelledby="mentor-pairs">
    <h3 id="mentor-pairs" className="campus-plate mono">Mentor pairs <Prov kind="synthetic"/></h3>
    {pairs.map(({ assignment, number }) => <Pair key={assignment.id} assignment={assignment} number={number} selected={offerId !== undefined}/>)}
  </section>
}
