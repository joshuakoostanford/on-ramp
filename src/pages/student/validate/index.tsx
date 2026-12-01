import { useState } from 'react'
import { synthesize, themes, validationMaterials } from '../../../engine/feedback'
import type { Impact, Observation, Theme, Assumption } from '../../../engine/feedback'
import { addAssumption, recordObservation, updateAssumption } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Stop } from '../../../ui/Stop'
import { projectPayload, StudioHeading, StudioPanel, useProjectStation } from '../build/studio'
import { nightShiftObservation } from '../build/demo'
import './validate.css'

const materialNames = { interview: 'Interview', usability: 'Usability script', form: 'Feedback form' } as const
const observations: { value: Impact; label: string }[] = [{ value: 1, label: 'Minor friction' }, { value: 2, label: 'Needs a workaround' }, { value: 3, label: 'Blocks the task' }]
const statusOptions: Assumption['status'][] = ['untested', 'supported', 'challenged']

export function Validate() {
  const { student, studio } = useProjectStation()
  const [material, setMaterial] = useState<keyof typeof materialNames>('interview')
  const [note, setNote] = useState('')
  const [assumption, setAssumption] = useState('')
  const [theme, setTheme] = useState<Theme>('Discovery')
  const [impact, setImpact] = useState<Impact>(2)
  const [origin, setOrigin] = useState<Observation['origin']>('recorded')
  const [message, setMessage] = useState('')
  const [assumptionMessage, setAssumptionMessage] = useState('')
  const { site, problem, plan } = studio.brief
  const generated = validationMaterials({ ...site, problem, plan })
  const priorities = synthesize(studio.observations)
  const experiment = priorities[0]
  const recordedKind = student.project.provenance ?? 'illustrative'
  return <section className="student-content studio-workspace validation-workspace">
    <StudioHeading line="Validate / Validation Lab" title="Put it in someone’s hands." synthetic={Boolean(student.project.provenance)}>
      <p>Watch what someone tries. Use what you see to decide what to change.</p>
    </StudioHeading>
    <div className="studio-split validation-split">
      <div className="studio-stack">
        <StudioPanel title="Run a test" cue={site.title}>
          <div className="studio-tabs test-tabs" role="group" aria-label="Test material">{Object.entries(materialNames).map(([value, label]) => <button key={value} type="button" aria-pressed={material === value} onClick={() => {
            setMaterial(value as typeof material)
            if (value !== material) useOnRamp.getState().emit('student.validation.material.generated', 'student', { ...projectPayload(student), material: value })
          }}><Stop state={material === value ? 'current' : 'upcoming'} />{label}</button>)}</div>
          <ul className="test-sheet">{generated[material].map((item) => <li key={item}>{item}</li>)}</ul>
        </StudioPanel>
        <StudioPanel title="Assumption board">
          <form className="studio-form assumption-form" onSubmit={(event) => {
            event.preventDefault()
            if (addAssumption(assumption)) { setAssumption(''); setAssumptionMessage('Assumption added.') }
            else setAssumptionMessage('This assumption is already on the board.')
          }}>
            <label>What are you assuming?<input maxLength={240} required value={assumption} onChange={(event) => setAssumption(event.target.value)} placeholder="People will understand what happens after they join." /></label>
            <Button type="submit" variant="quiet">Add assumption</Button>
            {assumptionMessage && <p role="status" className="studio-status">{assumptionMessage}</p>}
          </form>
          {studio.assumptions.length > 0 && <ul className="assumption-list">{studio.assumptions.map((entry) => <li key={entry.id}><span>{entry.text}</span><select className="studio-select" aria-label={`Status for ${entry.text}`} value={entry.status} onChange={(event) => updateAssumption(entry.id, event.target.value as Assumption['status'])}>{statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}</select></li>)}</ul>}
        </StudioPanel>
      </div>
      <div className="studio-stack">
        <StudioPanel title="Log feedback">
          <form className="studio-form" onSubmit={(event) => {
            event.preventDefault()
            const saved = recordObservation({ text: note, theme, impact, origin })
            if (saved) setNote('')
            setMessage(saved ? 'Feedback added to the test record.' : 'Write a new observation before saving.')
          }}>
            <label>What did you observe?<textarea rows={3} value={note} required maxLength={720} onChange={(event) => setNote(event.target.value)} placeholder="Write what they did or said." /></label>
            <div className="studio-form-inline"><label>Theme<select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>{themes.map((value) => <option key={value}>{value}</option>)}</select></label>
              <label>Impact<select value={impact} onChange={(event) => setImpact(Number(event.target.value) as Impact)}>{observations.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label></div>
            <label>Source<select value={origin} onChange={(event) => setOrigin(event.target.value as Observation['origin'])}><option value="recorded">Recorded from a test</option><option value="simulated">Simulated practice</option></select></label>
            <div className="studio-actions"><Button type="submit">Log observation</Button>
              {student.project.provenance && <Button variant="quiet" onClick={() => {
                const saved = recordObservation({ text: nightShiftObservation, theme: 'Timing', impact: 3, origin: 'simulated' })
                setMessage(saved ? 'Simulated NightShift observation added.' : 'The NightShift example is already in the log.')
              }}>Add simulated example</Button>}</div>
            {message && <p role="status" className="studio-status">{message}</p>}
          </form>
        </StudioPanel>
        <StudioPanel title="Next experiment" cue={experiment?.theme} dark>
          <div className="validation-experiment">
            <p>{experiment?.experiment ?? 'Log feedback to choose the next thing to test.'} {experiment?.simulatedOnly && <Prov kind="synthetic" />}</p>
            {experiment && <Button to="/student/build" variant="quiet">Revise the prototype</Button>}
          </div>
        </StudioPanel>
      </div>
    </div>
    {(studio.observations.length > 0 || studio.iterations.length > 0) && <div className="studio-split validation-history">
      <StudioPanel title="Feedback in priority order">
        <div className="studio-block">
          <p className="studio-help">Priority is impact × confidence. Confidence counts distinct recorded notes up to the high rating. Simulation alone stays low.</p>
          {priorities.length ? <ol className="validation-priority">{priorities.map((item) => <li key={item.theme}>
            <div className="validation-priority-label"><strong>{item.theme}</strong><span className="mono">{item.impact} × {item.confidence} = {item.score} <Prov kind={item.simulatedOnly ? 'synthetic' : recordedKind} /></span></div>
            {item.entries.map(({ id, text, origin }) => <p key={id}>{text} {origin === 'simulated' && <Prov kind="synthetic" />}</p>)}
          </li>)}</ol> : <p className="studio-empty">The feedback log is empty.</p>}
        </div>
      </StudioPanel>
      <StudioPanel title="Iteration timetable">
        <ol className="iteration-list">{studio.iterations.map((entry) => <li key={entry.number}><Stop state={entry === studio.iterations.at(-1) ? 'current' : 'done'} /><div><p className="mono">Version {entry.number} <Prov kind={recordedKind} /></p><strong>{entry.decision}</strong></div></li>)}</ol>
        {!studio.iterations.length && <p className="studio-block">Save your first prototype to start the timetable.</p>}
      </StudioPanel>
    </div>}
  </section>
}
