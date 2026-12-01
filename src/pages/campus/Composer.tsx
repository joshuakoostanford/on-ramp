import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { addWorkshopModule, arrangeWorkshopModules, workshopModuleOptions, workshopTimeline } from '../../engine/workshopComposer'
import type { WorkshopBrief, WorkshopModule, WorkshopModuleId, WorkshopProgram } from '../../engine/workshopComposer'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { regenerateCampusDraft, saveCampusDraft, undoCampusDraftGeneration } from './commands'

const fields = [['exercise', 'Activity'], ['facilitator', 'Facilitator notes'], ['materials', 'Materials checklist']] as const

function WorkshopTitle({ title, save }: { title: string; save: (title: string) => void }) {
  const [value, setValue] = useState(title)
  return <div className="campus-title-wrap">
    <span className="campus-title-input" aria-hidden="true">{value || title}{' '}</span>
    <textarea aria-label="Workshop title" className="campus-title-input" rows={1} value={value}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => { const next = value.trim() || title; setValue(next); if (next !== title) save(next) }} />
  </div>
}

export function Composer() {
  const [params] = useSearchParams()
  const expansionId = params.get('expansion') ?? params.get('campus')
  const plan = useOnRamp((s) => s.campusExpansions.find(({ station }) => station.id === expansionId))
  const draft = useOnRamp((s) => s.campusProgram)
  const undo = useOnRamp((s) => Boolean(s.campusDraftUndo[plan?.station.id ?? '']))
  const program = plan?.curriculum ?? draft
  const [brief, setBrief] = useState(program.brief)
  const [selected, setSelected] = useState<string | null>(null)
  const briefFold = useRef<HTMLDetailsElement>(null)
  const libraryFold = useRef<HTMLDetailsElement>(null)
  const timetable = useRef<HTMLDetailsElement>(null)
  const [libraryId, setLibraryId] = useState<WorkshopModuleId | ''>('')
  const timeline = workshopTimeline(program.modules)
  const module = timeline.find((stop) => stop.id === selected) ?? timeline[0]
  const index = timeline.findIndex((stop) => stop.id === module.id)
  const total = timeline.at(-1)?.end ?? 0
  const available = workshopModuleOptions.filter(({ id }) => !program.modules.some((item) => item.id === id))
  function updateBrief<K extends keyof WorkshopBrief>(key: K, value: WorkshopBrief[K]) {
    setBrief({ ...brief, [key]: value })
  }
  function save(next: WorkshopProgram, type: string, field: string) {
    saveCampusDraft(next, type, field, plan?.station.id ?? null)
  }
  function editModule<K extends keyof WorkshopModule>(key: K, value: WorkshopModule[K]) {
    if (module[key] === value) return
    save({ ...program, modules: program.modules.map((item) => item.id === module.id ? { ...item, [key]: value } : item) },
      'campus.workshop.edited', module.id + '.' + key)
  }
  function arrange(action: 'earlier' | 'later' | 'remove') {
    const next = arrangeWorkshopModules(program, module.id, action)
    if (next !== program) save(next, 'campus.workshop.modules.changed', action)
  }
  function addModule() {
    if (!libraryId) return
    const next = addWorkshopModule(program, libraryId)
    if (next === program) return
    setSelected(libraryId)
    if (timetable.current) timetable.current.open = true
    setLibraryId('')
    save(next, 'campus.workshop.modules.changed', 'added')
    if (libraryFold.current) libraryFold.current.open = false
    requestAnimationFrame(() => document.getElementById('edit-' + libraryId)?.querySelector('input')?.focus())
  }
  return <section className="campus-content composer-workspace">
    <header className="campus-heading">
      <div><h2 className="mono">Workshop composer <Prov kind="illustrative" /></h2>{plan && <p>{plan.station.name}</p>}</div>
      <Button variant="quiet" to={plan ? '/campus/kit/expansion/' + plan.station.id : '/campus/kit'}>Preview workshop kit</Button>
    </header>
    <div className="composer-title-row">
      <WorkshopTitle title={program.title} key={program.title} save={(title) => save({ ...program, title }, 'campus.workshop.edited', 'title')} />
      <p className="mono composer-total" aria-live="polite">{total} / {program.brief.duration} min</p>
    </div>
    <details className="studio-fold" ref={briefFold}><summary>Workshop brief</summary>
      <form className="campus-panel campus-form" onSubmit={(event) => {
        event.preventDefault()
        const next = regenerateCampusDraft(brief, plan?.station.id ?? null)
        setBrief(next.brief)
        setSelected(null)
        if (briefFold.current) briefFold.current.open = false
      }}>
        <div className="campus-fields composer-brief">
          <div className="campus-paired">
            <label>Minutes <input type="number" min="20" max="180" required value={brief.duration || ''} onChange={(e) => updateBrief('duration', e.target.valueAsNumber)} /></label>
            <label>Expected attendance <input type="number" min="1" max="120" required value={brief.attendance || ''} onChange={(e) => updateBrief('attendance', e.target.valueAsNumber)} /></label>
          </div>
          <label>Participant experience <select value={brief.experience} onChange={(e) => updateBrief('experience', e.target.value as WorkshopBrief['experience'])}>
            <option value="first-time">First workshop</option><option value="returning">Returning builders</option>
          </select></label>
          <label>Tools on hand <input value={brief.tools} onChange={(e) => updateBrief('tools', e.target.value)} /></label>
          <label>Learning objective <textarea rows={2} value={brief.objective} onChange={(e) => updateBrief('objective', e.target.value)} /></label>
          <Button type="submit">Generate timetable</Button>
        </div>
      </form>
    </details>
    <div className="composer-timetable">
        {undo && <div className="composer-undo">
          <p role="status">A new timetable replaced the previous draft.</p>
          <Button variant="quiet" onClick={() => {
            const restored = undoCampusDraftGeneration(plan?.station.id ?? null)
            if (restored) setBrief(restored.brief)
          }}>Undo</Button>
        </div>}
      <details className="studio-fold timetable-roll" ref={timetable}>
        <summary><span>Timetable · {timeline.length} stops</span><span className="score-miniature" aria-hidden="true">{timeline.map(item=><i key={item.id} style={{flex:item.minutes}}/>)}</span></summary>
      <ol className="composer-score" aria-label="Program timetable">
        {timeline.map(item => <li key={item.id}>
          <button type="button" aria-expanded={selected === item.id} aria-controls={'edit-' + item.id}
            onClick={() => setSelected(selected === item.id ? null : item.id)}>
            <span className="mono">{String(item.start).padStart(2, '0')}–{String(item.end).padStart(2, '0')} min</span>
            <strong>{item.title}</strong><span aria-hidden="true">{selected === item.id ? '−' : '+'}</span>
          </button>
          <div id={'edit-' + item.id} hidden={selected !== item.id}>
            {selected === item.id && (
              <div className="campus-fields composer-edit" key={module.id}>
                <div className="campus-paired">
                  <label>Stop name<input defaultValue={module.title} key={module.title}
                    onBlur={(e) => { const title = e.target.value.trim() || module.title; e.target.value = title; editModule('title', title) }} /></label>
                  <label>Stop minutes<input type="number" min="1" max="180" defaultValue={module.minutes} key={module.minutes}
                    onBlur={(e) => { const minutes = e.target.valueAsNumber; if (e.target.validity.valid && Number.isInteger(minutes)) editModule('minutes', minutes); else e.target.value = String(module.minutes) }} /></label>
                </div>
                {fields.map(([key, title]) => <label key={key}>{title}<textarea rows={2} defaultValue={module[key]} key={module[key]}
                  onBlur={(e) => editModule(key, e.target.value.trim())} /></label>)}
                <div className="campus-inline composer-order">
                  <Button variant="quiet" disabled={index === 0} onClick={() => arrange('earlier')}>Move earlier</Button>
                  <Button variant="quiet" disabled={index === timeline.length - 1} onClick={() => arrange('later')}>Move later</Button>
                  <Button variant="quiet" disabled={timeline.length === 1} onClick={() => arrange('remove')}>Remove stop</Button>
                </div>
              </div>
            )}
          </div>
        </li>)}
      </ol>
      </details>
      <details ref={libraryFold} className="studio-fold"><summary>Add a module</summary>
            <div className="campus-inline composer-library">
              <label>Module library<select value={libraryId} onChange={(event) => setLibraryId(event.target.value as WorkshopModuleId | '')}>
                <option value="">Choose a module</option>
                {available.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select></label>
              <Button variant="quiet" disabled={!libraryId} onClick={addModule}>Add module</Button>
            </div>
      </details>
      <details className="studio-fold"><summary>Follow-up plan</summary>
        <label className="campus-field composer-follow">Follow-up plan
          <textarea rows={2} key={program.followUp} defaultValue={program.followUp}
            onBlur={(e) => { if (e.target.value.trim() !== program.followUp) save({ ...program, followUp: e.target.value.trim() }, 'campus.workshop.edited', 'follow-up') }} />
        </label>
      </details>
    </div>
  </section>
}
