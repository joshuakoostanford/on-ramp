import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { composeWorkshop, workshopTimeline } from '../../engine/workshopComposer'
import type { WorkshopBrief, WorkshopModule, WorkshopProgram } from '../../engine/workshopComposer'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { saveCampusDraft } from './commands'

const fields = [['exercise', 'Activity'], ['facilitator', 'Facilitator notes'], ['materials', 'Materials checklist']] as const

export function Composer() {
  const [params] = useSearchParams()
  const plan = useOnRamp((s) => s.campusExpansions.find(({ station }) => station.id === params.get('expansion')))
  const draft = useOnRamp((s) => s.campusProgram)
  const program = plan?.curriculum ?? draft
  const [brief, setBrief] = useState(program.brief)
  const [selected, setSelected] = useState(program.modules[0].id)
  const timeline = workshopTimeline(program.modules)
  const module = timeline.find((stop) => stop.id === selected) ?? timeline[0]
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
  return <section className="campus-content">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">Planning desk / Workshop composer</p><h2>Write the run sheet.</h2>
        <p>Set the brief. Edit each stop before you hand it to a facilitator.</p></div>
      <Button variant="quiet" to={plan ? '/campus/kit/expansion/' + plan.station.id : '/campus/kit'}>Preview workshop kit →</Button>
    </header>
    <div className="campus-split composer-split">
      <form className="campus-panel campus-form" onSubmit={(event) => {
        event.preventDefault()
        const next = composeWorkshop(brief)
        setBrief(next.brief)
        save(next, 'campus.workshop.composed', 'brief')
      }}>
        <h3 className="campus-plate mono">Workshop brief <Prov kind="illustrative" /></h3>
        <div className="campus-fields">
          <div className="campus-paired">
            <label>Minutes <input type="number" min="20" max="180" required value={brief.duration || ''} onChange={(e) => updateBrief('duration', e.target.valueAsNumber)} /></label>
            <label>Expected attendance <input type="number" min="1" max="120" required value={brief.attendance || ''} onChange={(e) => updateBrief('attendance', e.target.valueAsNumber)} /></label>
          </div>
          <label>Participant experience <select value={brief.experience} onChange={(e) => updateBrief('experience', e.target.value as WorkshopBrief['experience'])}>
            <option value="first-time">First workshop</option><option value="returning">Returning builders</option>
          </select></label>
          <label>Tools on hand <input value={brief.tools} onChange={(e) => updateBrief('tools', e.target.value)} /></label>
          <label>Learning objective <textarea rows={2} value={brief.objective} onChange={(e) => updateBrief('objective', e.target.value)} /></label>
          <Button type="submit">Generate timetable →</Button>
        </div>
      </form>
      <div className="campus-panel">
        <h3 className="campus-plate mono">Program timetable <Prov kind="illustrative" /></h3>
        <div className="composer-program">
          <div className="composer-agenda">
            <input aria-label="Workshop title" className="campus-title-input" key={program.title} defaultValue={program.title}
              onBlur={(e) => { const title = e.target.value.trim() || program.title; e.target.value = title; if (title !== program.title) save({ ...program, title }, 'campus.workshop.edited', 'title') }} />
            <ol className="campus-tracklist">
              {timeline.map((item) => <li key={item.id}><button type="button" aria-pressed={item.id === module.id} onClick={() => setSelected(item.id)}>
                <span className="track-disc" /><span className="mono">{String(item.start).padStart(2, '0')} MIN</span><strong>{item.title}</strong>
              </button></li>)}
            </ol>
          </div>
          <div className="campus-fields composer-edit" key={module.id}>
            <div className="campus-paired">
              <label>Stop name<input defaultValue={module.title} key={module.title}
                onBlur={(e) => { const title = e.target.value.trim() || module.title; e.target.value = title; editModule('title', title) }} /></label>
              <label>Minutes<input type="number" min="1" max="180" defaultValue={module.minutes} key={module.minutes}
                onBlur={(e) => { const minutes = e.target.valueAsNumber; if (e.target.validity.valid && Number.isInteger(minutes)) editModule('minutes', minutes); else e.target.value = String(module.minutes) }} /></label>
            </div>
            {fields.map(([key, title]) => <label key={key}>{title}<textarea rows={2} defaultValue={module[key]} key={module[key]}
              onBlur={(e) => editModule(key, e.target.value.trim())} /></label>)}
          </div>
        </div>
        <label className="campus-field composer-follow">Follow-up plan
          <textarea rows={2} key={program.followUp} defaultValue={program.followUp}
            onBlur={(e) => { if (e.target.value.trim() !== program.followUp) save({ ...program, followUp: e.target.value.trim() }, 'campus.workshop.edited', 'follow-up') }} />
        </label>
      </div>
    </div>
  </section>
}
