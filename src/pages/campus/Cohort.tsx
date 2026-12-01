import { useSearchParams } from 'react-router-dom'
import { blockers } from '../../data/student'
import { cohortStages, outstandingMentorRequests } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { MentorLog } from './MentorLog'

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
  const [params, setParams] = useSearchParams()
  const requestedCampus = params.get('campus')
  const person = params.get('student')
  const campus = campuses.some(({ id }) => id === requestedCampus) ? requestedCampus : null
  const focused = person ? cohort.find((row) => row.id === person && (!campus || row.campusId === campus)) : undefined
  const campusId = campus ?? focused?.campusId ?? 'all'
  const offer = params.get('offer')
  if (offer !== null) return <section className="campus-content">
    <header className="campus-heading"><h2>Mentor offer</h2>
      <Button variant="quiet" to={'/campus/cohort' + (campus ? '?campus=' + encodeURIComponent(campus) : '')}>Student roster</Button>
    </header>
    <MentorLog campusId={campusId} offerId={offer} />
  </section>
  const requestedStop = focused?.stage ?? params.get('stop')
  const stopIndex = cohortStages.findIndex(({ id }) => id === requestedStop)
  const selected = stopIndex < 0 ? 1 : stopIndex
  function select(campus: string, stop: string) {
    setParams({ ...(campus === 'all' ? {} : { campus }), stop })
  }
  const rows = cohort.filter((row) => campusId === 'all' || campusId === row.campusId)
  const atStop = rows.filter((row) => row.stage === cohortStages[selected].id)
  const requests = outstandingMentorRequests(events, student.mentorRequests).filter((request) => campusId === 'all' || campusId === request.campusId)
  const supportRows = rows.filter((row) => row.blockers?.length || row.checkIn)
  const studentVisible = campusId === 'all' || campusId === student.profile.campusId

  return <section className="campus-content">
    <header className="campus-heading">
      <div><h2>Student roster</h2></div>
      <label className="campus-field">Campus<select value={campusId} onChange={(e) => select(e.target.value, cohortStages[selected].id)}>
        <option value="all">All campuses</option>{campuses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </header>
    <div className="campus-panel cohort-flow">
      <h3 className="campus-plate mono">Current stop / {rows.length} students <Prov kind="synthetic" /></h3>
      <ol className="cohort-line">{cohortStages.map(({ id, label }, index) => {
        const count = rows.filter((row) => row.stage === id).length
        return <li key={id}><button type="button" aria-pressed={index === selected} onClick={() => select(campusId, id)}>
          <span className="cohort-count mono">{count}</span><span className="track-disc">
            {studentVisible && id === cohort.find((row) => row.id === student.profile.id && row.campusId === student.profile.campusId)?.stage &&
              <Ripple match={(e) => e.source === 'student' && ['student.milestone.completed', 'student.mentor.requested', 'student.check-in.logged'].includes(e.type)} />}
          </span><strong>{label}</strong>
        </button></li>
      })}</ol>
    </div>
    <div className="campus-split cohort-detail">
      <div className="campus-panel">
        <h3 className="campus-plate mono">{cohortStages[selected].label} <Prov kind="synthetic" /></h3>
        <div className="campus-fields"><p>{cohortStages[selected].prompt}</p>
          {atStop.length ? <ul className="campus-manifest">{atStop.map((row) => <li key={JSON.stringify([row.campusId, row.id])}
            aria-current={row === focused ? 'true' : undefined}><strong>{row.name}</strong>
            <span>{campuses.find(({ id }) => id === row.campusId)?.name ?? 'Campus not set'}
              {row.stage === 'validated' && row.mentorOffered && ' · offered to mentor'}</span></li>)}</ul> : <p>No students at this stop.</p>}
        </div>
      </div>
      <aside className="campus-panel">
        <h3 className="campus-plate mono">Support desk <Prov kind="synthetic" /></h3>
        <div className="campus-fields">
          {supportRows.map((row) => <div key={JSON.stringify([row.campusId, row.id])} className="campus-support">
            {row.blockers?.map((id) => <ServiceNotice key={id} kind="change">
              <strong>{row.name}: {blockers.find((item) => item.id === id)?.label}.</strong> {interventions[id]}
            </ServiceNotice>)}
            {row.checkIn && <><strong>{row.name} checked in.</strong><p>{row.checkIn.note}</p></>}
          </div>)}
          {requests.map(({ id, studentId, campusId, note }) => {
            const reviewed = events.some(({ type, payload }) => type === 'campus.cohort.mentor.reviewed' &&
              (payload === id || (payload && typeof payload === 'object' && !Array.isArray(payload) &&
                payload.id === id && payload.studentId === studentId && payload.campusId === campusId)))
            return <div key={JSON.stringify([campusId, studentId])} className="campus-support">
              <strong>{cohort.find((row) => row.id === studentId && row.campusId === campusId)?.name ?? 'Student'} requested a mentor.</strong>
              <p>{note}</p><p>Ask for an opt-in introduction. Verify mentor availability before promising a match.</p>
              <Button variant="quiet" disabled={reviewed} onClick={() => emit('campus.cohort.mentor.reviewed', 'campus', { id, studentId, campusId })}>
                {reviewed ? 'Reviewed locally' : 'Mark reviewed'}
              </Button>
            </div>
          })}
          {!requests.length && !supportRows.length && <p>No blockers, check-ins or mentor requests are logged for this selection.</p>}
        </div>
      </aside>
    </div>
    <MentorLog campusId={campusId} />
  </section>
}
