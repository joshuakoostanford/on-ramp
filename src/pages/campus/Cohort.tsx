import { useSearchParams } from 'react-router-dom'
import type { CSSProperties } from 'react'
import { blockers } from '../../data/student'
import { cohortStages, outstandingMentorRequests } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'

const interventions = {
  'credits-expired': 'Re-run the build prompt with paper or a free tool. Confirm access before the next session.',
  'no-laptop': 'Offer a paper version and pair the builder with someone who can share a screen.',
  feedback: 'Ask for a short written reaction before scheduling a meeting.',
}

export function Cohort() {
  const campuses = useOnRamp((s) => s.campuses)
  const cohort = useOnRamp((s) => s.cohort)
  const move = useOnRamp((s) => s.campusCohortMove)
  const student = useOnRamp((s) => s.student)
  const events = useOnRamp((s) => s.events)
  const emit = useOnRamp((s) => s.emit)
  const [params, setParams] = useSearchParams()
  const requestedCampus = params.get('campus')
  const person = params.get('student')
  const campus = campuses.some(({ id }) => id === requestedCampus) ? requestedCampus : null
  const focused = person ? cohort.find((row) => row.id === person && (!campus || row.campusId === campus)) : undefined
  const campusId = campus ?? focused?.campusId ?? 'all'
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
  const moveVisible = move && (campusId === 'all' || campusId === move.campusId)
  const fromIndex = cohortStages.findIndex(({ id }) => id === move?.from)
  const toIndex = cohortStages.findIndex(({ id }) => id === move?.to)
  const position = (index: number) => 100 * (index + .5) / cohortStages.length

  return <section className="campus-content">
    <header className="campus-heading">
      <h2>Cohort intelligence</h2>
      <label className="campus-field">Campus<select value={campusId} onChange={(e) => select(e.target.value, cohortStages[selected].id)}>
        <option value="all">All campuses</option>{campuses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </header>
    <div className="campus-panel cohort-flow" data-landmark="campus-cohort-line">
      <h3 className="campus-plate mono">Current stop / {rows.length} students <Prov kind="synthetic" /></h3>
      <div className="cohort-diagram" data-move-visible={Boolean(moveVisible)}>
        <div className="cohort-rail" aria-hidden="true" />
        {move && fromIndex >= 0 && toIndex >= 0 && <div key={move.id} className="cohort-signal"
          aria-hidden="true" style={{ '--cohort-from': position(fromIndex) + '%', '--cohort-to': position(toIndex) + '%' } as CSSProperties}>
          <i />
        </div>}
        <ol className="cohort-line">{cohortStages.map(({ id, label }, index) => {
        const count = rows.filter((row) => row.stage === id).length
        const tick = move && (id === move.from || id === move.to) ? move.id : null
        return <li key={id}><button type="button" aria-pressed={index === selected} onClick={() => select(campusId, id)}>
          <span className="cohort-count mono"><span key={tick ?? id}
            className={tick ? 'cohort-tick' : undefined}>{count}</span></span>
          <span className="track-disc" /><strong>{label}</strong>
        </button></li>
        })}</ol>
      </div>
      <p className="cohort-last-move mono" aria-live="polite" aria-atomic="true">
        {moveVisible && fromIndex >= 0 && toIndex >= 0 && <><strong>{move.name}</strong> · {cohortStages[fromIndex].label} → {cohortStages[toIndex].label}</>}
      </p>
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
  </section>
}
