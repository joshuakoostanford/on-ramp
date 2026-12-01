import { useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { simulatedExample, synthesize, themes, validationMaterials } from '../../../engine/feedback'
import type { Impact, Observation, Theme, Assumption } from '../../../engine/feedback'
import { addAssumption, recordObservation, updateAssumption } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Stop } from '../../../ui/Stop'
import { projectPayload, StudioHeading, useProjectStation } from '../build/studio'
import './validate.css'

const materialNames = { interview: 'Interview', usability: 'Usability script', form: 'Feedback form' } as const
const impacts: { value: Impact; label: string }[] = [{ value: 1, label: 'Minor friction' }, { value: 2, label: 'Needs a workaround' }, { value: 3, label: 'Blocks the task' }]
const statusOptions: Assumption['status'][] = ['untested', 'supported', 'challenged']

export function Validate() {
  const { student, studio } = useProjectStation()
  const reduced = useReducedMotion()
  const [material, setMaterial] = useState<keyof typeof materialNames>('interview')
  const [note, setNote] = useState('')
  const [assumption, setAssumption] = useState('')
  const [theme, setTheme] = useState<Theme>('Discovery')
  const [impact, setImpact] = useState<Impact>(2)
  const [origin, setOrigin] = useState<Observation['origin']>('recorded')
  const [message, setMessage] = useState('')
  const [assumptionMessage, setAssumptionMessage] = useState('')
  const latest = studio.iterations.at(-1)
  const [picked, setPicked] = useState<number | null>(null)
  const version = picked ?? latest?.number ?? 0
  const tested = studio.iterations.find(({ number }) => number === version)?.site ?? studio.brief.site
  const { problem, plan } = studio.brief
  const generated = validationMaterials({ ...tested, problem, plan })
  const priorities = synthesize(studio.observations, { version, template: tested.template })
  const experiment = priorities[0]
  const recordedKind = student.project.provenance ?? 'illustrative'
  const canLog = Boolean(latest || studio.external?.Prototype)
  const scoped = studio.observations.filter((entry) => entry.version === version)
  return <section className="student-content studio-workspace validation-workspace">
    <StudioHeading line="Validation Lab" title="Test your prototype" synthetic={Boolean(student.project.provenance)} />
    <motion.section key={`${version}/${experiment?.theme ?? 'none'}`} className="validation-lead" aria-labelledby="next-experiment"
      initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: .6, ease: [.2, .8, .2, 1] }}>
      <div className="validation-lead-meta mono"><span>Next experiment{latest ? ` / V${version}` : ''}</span>{experiment && <span>{experiment.theme} / {experiment.impact} × {experiment.confidence} = {experiment.score} <Prov kind={experiment.simulatedOnly ? 'synthetic' : recordedKind} /></span>}</div>
      <h3 id="next-experiment">{experiment?.experiment ?? (canLog ? 'Log one observation to choose what to test next.' : 'Save a prototype in Build, then test it here.')}</h3>
      {experiment ? <Button to="/student/build" variant="quiet">Revise the prototype</Button> : !canLog && <Button to="/student/build" variant="quiet">Open Build</Button>}
    </motion.section>
    <div className="validation-split">
      <section className="validation-section" aria-labelledby="run-test">
        <h3 id="run-test" className="validation-heading">Run a test <span className="mono">{tested.title}{latest ? ` / V${version}` : ''}</span></h3>
        <div className="studio-tabs test-tabs" role="group" aria-label="Test material">{Object.entries(materialNames).map(([value, label]) => <button key={value} type="button" aria-pressed={material === value} onClick={() => {
          setMaterial(value as typeof material)
          if (value !== material) useOnRamp.getState().emit('student.validation.material.generated', 'student', { ...projectPayload(student), material: value, version })
        }}><Stop state={material === value ? 'current' : 'upcoming'} />{label}</button>)}</div>
        <ul className="test-sheet">{generated[material].map((item) => <li key={item}>{item}</li>)}</ul>
      </section>
      <section className="validation-section validation-log" aria-labelledby="log-feedback">
        <h3 id="log-feedback" className="validation-heading">Log feedback <span className="mono">{latest ? `On V${latest.number}` : 'No saved version'}</span></h3>
        <form className="studio-form" onSubmit={(event) => {
          event.preventDefault()
          const saved = recordObservation({ text: note, theme, impact, origin })
          if (saved) { setNote(''); setPicked(null) }
          setMessage(saved ? 'Observation saved.' : canLog ? 'This note is already logged for this version.' : 'Save a prototype first.')
        }}>
          <label>What did you see?<textarea rows={3} value={note} required maxLength={720} disabled={!canLog} onChange={(event) => setNote(event.target.value)} placeholder="What they did or said." /></label>
          <div className="studio-form-inline validation-inline"><label>Theme<select value={theme} onChange={(event) => setTheme(event.target.value as Theme)}>{themes.map((value) => <option key={value}>{value}</option>)}</select></label>
            <label>Impact<select value={impact} onChange={(event) => setImpact(Number(event.target.value) as Impact)}>{impacts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Source<select value={origin} onChange={(event) => setOrigin(event.target.value as Observation['origin'])}><option value="recorded">Recorded</option><option value="simulated">Simulated</option></select></label></div>
          <div className="studio-actions"><Button type="submit" disabled={!canLog}>Log observation</Button>
            {student.project.provenance && latest && <Button variant="quiet" onClick={() => {
              const saved = recordObservation(simulatedExample(latest.site.template))
              setPicked(null)
              setMessage(saved ? `Simulated note added to V${latest.number}.` : `The simulated note is already on V${latest.number}.`)
            }}>Add a simulated note</Button>}</div>
          {message && <p role="status" className="studio-status">{message}</p>}
        </form>
      </section>
    </div>
    <section className="validation-evidence" aria-labelledby="evidence-title">
      <div className="validation-evidence-head"><h3 id="evidence-title" className="validation-heading">Evidence by version</h3>
        {studio.iterations.length > 1 && <div className="studio-tabs version-tabs" role="group" aria-label="Version">{studio.iterations.map(({ number }) =>
          <button key={number} type="button" aria-pressed={number === version} onClick={() => setPicked(number)}><Stop state={number === version ? 'current' : 'done'} />V{number}</button>)}</div>}</div>
      <div className="validation-evidence-grid">
        <div>
          <p className="studio-help">Priority = impact × confidence for this version. Confidence counts distinct recorded notes, 1 to 3. Simulated notes alone score 1.</p>
          {priorities.length ? <ol className="validation-priority">{priorities.map((item) => <li key={item.theme}>
            <div className="validation-priority-label"><strong>{item.theme}</strong><span className="mono">{item.impact} × {item.confidence} = {item.score} <Prov kind={item.simulatedOnly ? 'synthetic' : recordedKind} /></span></div>
            {item.entries.map(({ id, text, origin: source }) => <p key={id}>{text} {source === 'simulated' && <Prov kind="synthetic" />}</p>)}
          </li>)}</ol> : <p className="studio-empty">{scoped.length ? '' : `No feedback on ${latest ? `V${version}` : 'this project'} yet.`}</p>}
        </div>
        <ol className="iteration-list">{studio.iterations.map((entry) => {
          const count = studio.observations.filter((item) => item.version === entry.number).length
          return <li key={entry.number}><Stop state={entry === latest ? 'current' : 'done'} /><div><p className="mono">V{entry.number} / {count} {count === 1 ? 'note' : 'notes'} <Prov kind={recordedKind} /></p><strong>{entry.decision}</strong></div></li>
        })}{!studio.iterations.length && <li><Stop state="upcoming" /><div><strong>No saved version yet.</strong></div></li>}</ol>
      </div>
    </section>
    <section className="validation-section validation-assumptions" aria-labelledby="assumptions">
      <h3 id="assumptions" className="validation-heading">Assumptions</h3>
      <form className="studio-form assumption-form" onSubmit={(event) => {
        event.preventDefault()
        if (addAssumption(assumption)) { setAssumption(''); setAssumptionMessage('Added.') }
        else setAssumptionMessage('Already on the board.')
      }}>
        <label>What are you assuming?<input maxLength={240} required value={assumption} onChange={(event) => setAssumption(event.target.value)} placeholder="People will understand what happens after they join." /></label>
        <Button type="submit" variant="quiet">Add</Button>
        {assumptionMessage && <p role="status" className="studio-status">{assumptionMessage}</p>}
      </form>
      {studio.assumptions.length > 0 && <ul className="assumption-list">{studio.assumptions.map((entry) => <li key={entry.id} data-status={entry.status}><span>{entry.text}</span><select className="studio-select" aria-label={`Status for ${entry.text}`} value={entry.status} onChange={(event) => updateAssumption(entry.id, event.target.value as Assumption['status'])}>{statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}</select></li>)}</ul>}
    </section>
  </section>
}
