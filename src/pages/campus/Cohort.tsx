import { useState } from 'react'
import { blockers } from '../../data/student'
import { cohortSnapshot, cohortStages } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { ServiceNotice } from '../../ui/ServiceNotice'

const interventions = {
  'credits-expired': 'Re-run the build prompt with paper or a free tool. Confirm access before the next session.',
  'no-laptop': 'Offer a paper version and pair the builder with someone who can share a screen.',
  feedback: 'Ask for a short written reaction before scheduling a meeting.',
}

export function Cohort() {
  const campuses = useOnRamp((s) => s.campuses)
  const cohort = useOnRamp((s) => s.cohort)
  const student = useOnRamp((s) => s.student)
  const events = useOnRamp((s) => s.events)
  const emit = useOnRamp((s) => s.emit)
  const [campusId, setCampus] = useState('all')
  const [selected, setSelected] = useState(1)
  const snapshot = cohortSnapshot(cohort, student)
  const rows = snapshot.filter((row) => campusId === 'all' || campusId === row.campusId)
  const atStop = rows.filter((row) => row.stage === cohortStages[selected].id)
  const requests = student.mentorRequests.filter((request) => request.status === 'requested' && (campusId === 'all' || campusId === request.campusId))
  const studentVisible = campusId === 'all' || campusId === student.profile.campusId
  const loggedRequests = new Set(events.filter(({ type }) => type === 'campus.cohort.mentor.reviewed').map(({ payload }) => payload))

  return <section className="campus-content">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">Student flow / Cohort intelligence</p><h2>See where builders stop.</h2><p>Select a station to see who is there and what would move them forward.</p></div>
      <label className="campus-field">Campus<select value={campusId} onChange={(e) => setCampus(e.target.value)}>
        <option value="all">All campuses</option>{campuses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </header>
    <div className="campus-panel cohort-flow">
      <h3 className="campus-plate mono">Current stop / {rows.length} students <Prov kind="synthetic" /></h3>
      <ol className="cohort-line">{cohortStages.map(({ id, label }, index) => {
        const count = rows.filter((row) => row.stage === id).length
        return <li key={id}><button type="button" aria-pressed={index === selected} onClick={() => setSelected(index)}>
          <span className="cohort-count mono">{count}</span><span className="track-disc">
            {studentVisible && id === snapshot.find((row) => row.id === student.profile.id)?.stage &&
              <Ripple match={(e) => e.source === 'student' && ['student.milestone.completed', 'student.mentor.requested', 'student.check-in.logged'].includes(e.type)} />}
          </span><strong>{label}</strong>
        </button></li>
      })}</ol>
    </div>
    <div className="campus-split cohort-detail">
      <div className="campus-panel">
        <h3 className="campus-plate mono">{cohortStages[selected].label} <Prov kind="synthetic" /></h3>
        <div className="campus-fields"><p>{cohortStages[selected].prompt}</p>
          {atStop.length ? <ul className="campus-manifest">{atStop.map((row) => <li key={row.id}><strong>{row.name}</strong>
            <span>{campuses.find(({ id }) => id === row.campusId)?.name ?? 'Campus not set'}</span></li>)}</ul> : <p>No students at this stop.</p>}
        </div>
      </div>
      <aside className="campus-panel">
        <h3 className="campus-plate mono">Support desk <Prov kind="synthetic" /></h3>
        <div className="campus-fields">
          {studentVisible && student.blockers.map((id) => <ServiceNotice key={id} kind="change">
            <strong>{student.profile.name}: {blockers.find((item) => item.id === id)?.label}.</strong> {interventions[id]}
          </ServiceNotice>)}
          {requests.map((request) => <div key={request.id} className="campus-support">
            <strong>{snapshot.find((row) => row.id === request.studentId)?.name ?? 'Student'} requested a mentor.</strong>
            <p>{request.note}</p><p>Ask for an opt-in introduction. Verify mentor availability before promising a match.</p>
            <Button variant="quiet" disabled={loggedRequests.has(request.id)} onClick={() => emit('campus.cohort.mentor.reviewed', 'campus', request.id)}>
              {loggedRequests.has(request.id) ? 'Reviewed locally' : 'Mark reviewed'}
            </Button>
          </div>)}
          {!requests.length && (!studentVisible || !student.blockers.length) && <p>No blockers or mentor requests are logged for this selection.</p>}
        </div>
      </aside>
    </div>
  </section>
}
