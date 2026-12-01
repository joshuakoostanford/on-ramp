import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { composePortfolio, exportPortfolio } from '../../../engine/portfolio'
import { generateSite } from '../../../engine/siteGenerator'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Stop } from '../../../ui/Stop'
import { Ticket, Timetable } from '../../../ui/Ticket'
import { downloadHtml, projectPayload, StudioHeading, StudioPanel, useProjectStation } from '../build/studio'
import './portfolio.css'

export function Portfolio() {
  const { student, studio } = useProjectStation()
  const reduced = useReducedMotion()
  const { problem, plan, pitch, site } = studio.brief
  const external = Object.entries(studio.external ?? {}).map(([phase, work]) => ({ phase, note: work!.note }))
  const input = { name: site.title || 'Untitled project', author: student.profile.name, provenance: student.project.provenance, originalIdea: studio.originalIdea, problem, audience: site.audience, promise: site.promise, plan, pitch, iterations: studio.iterations, observations: studio.observations, external }
  const record = composePortfolio(input)
  const latest = record.versions.at(-1)
  const [picked, setPicked] = useState<number | null>(null)
  const shown = record.versions.find(({ iteration }) => iteration.number === picked) ?? latest
  const artifact = useMemo(() => shown ? generateSite(shown.iteration.site) : '', [shown])
  const unsaved = Boolean(latest && JSON.stringify(latest.iteration.site) !== JSON.stringify(site))
  const exportDocument = (brief: boolean) => {
    downloadHtml(exportPortfolio(input, brief), `${record.name}-${brief ? 'project-brief' : 'portfolio'}`)
    useOnRamp.getState().emit('student.portfolio.exported', 'student', { ...projectPayload(student), format: brief ? 'brief-html' : 'portfolio-html', version: latest?.iteration.number ?? 0 })
  }
  const kind = input.provenance ?? 'illustrative'
  const fields = [['Problem', record.problem], ['Audience', record.audience], ['Outcome', record.promise], ['Validation plan', plan], ['Pitch', pitch]].filter(([, text]) => text.trim())
  const number = `PORT/${student.project.id.toUpperCase()}`
  return <section className="student-content studio-workspace portfolio-workspace">
    <div className="portfolio-heading">
      <StudioHeading line="Living Portfolio" title="Project record" synthetic={Boolean(input.provenance)} />
      <div className="studio-actions portfolio-actions"><Button onClick={() => exportDocument(false)}>Download portfolio ↓</Button><Button variant="quiet" onClick={() => exportDocument(true)}>Printable brief ↓</Button></div>
    </div>
    {unsaved && <p className="portfolio-draft mono">Unsaved Build changes are not in this record. It shows V{latest!.iteration.number}.</p>}
    <div className="studio-split portfolio-split">
      <div className="portfolio-ticket">
        <Ticket number={number} title={record.name}>
          <div className="portfolio-ticket-body"><div className="portfolio-byline mono">{input.author} / Project record {input.provenance && <Prov kind={input.provenance} />}</div>
            <div className="portfolio-origin"><p className="studio-row-label">Original idea</p><p>{input.originalIdea || 'No idea recorded yet.'}</p></div>
            {fields.length > 0 && <Timetable caption="Project brief" headings={['Field', 'Notes']} rows={fields} />}
            {external.length > 0 && <Timetable caption="Work done outside the Studio" headings={['Stop', 'Record']} rows={external.map(({ phase, note }) => [phase, note])} />}
            <div className="portfolio-skills"><p className="studio-row-label">Skills shown</p><p>{record.skills.join(' / ') || 'Save work in the Studio to add skills.'}</p></div>
          </div>
        </Ticket>
      </div>
      <StudioPanel title="Versions" cue={latest ? <>V{latest.iteration.number} <Prov kind={kind} /></> : undefined} dark>
        <ol className="portfolio-timeline">
          <li><Stop state="done" /><div><span className="mono">Idea</span><p>{input.originalIdea || 'Wrote the first idea.'}</p></div></li>
          {record.versions.map(({ iteration, feedback }) => <li key={iteration.number} className={iteration.number === shown?.iteration.number ? 'is-shown' : ''}>
            <Stop state={iteration.number === latest?.iteration.number ? 'current' : 'done'} />
            <div><button type="button" className="portfolio-version" aria-pressed={iteration.number === shown?.iteration.number} onClick={() => setPicked(iteration.number)}>
              <span className="mono">V{iteration.number} / Day {iteration.day} <Prov kind={kind} /></span><strong>{iteration.decision}</strong></button>
              {feedback.map((entry) => <p key={entry.id} className="portfolio-feedback">{entry.text} {entry.origin === 'simulated' && <Prov kind="synthetic" />}</p>)}
              {!feedback.length && <p className="portfolio-feedback portfolio-feedback-empty">No feedback on this version.</p>}</div></li>)}
          {!record.versions.length && <li><Stop state="upcoming" /><div><span className="mono">Prototype</span><p>Save your first version in Build.</p></div></li>}
        </ol>
      </StudioPanel>
    </div>
    <div className="portfolio-artifact"><StudioPanel title={shown ? `Version ${shown.iteration.number}` : 'Prototype'} cue={shown?.iteration.site.title}>
      {shown ? <motion.div key={shown.iteration.number} initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: .6, ease: [.2, .8, .2, 1] }}>
        <iframe className="portfolio-preview" title={`Version ${shown.iteration.number} of ${shown.iteration.site.title}`} sandbox="allow-scripts allow-forms" srcDoc={artifact} /></motion.div>
        : <p className="studio-block">No prototype saved yet. <Button variant="quiet" to="/student/build">Open Build</Button></p>}
    </StudioPanel></div>
  </section>
}
