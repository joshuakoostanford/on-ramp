import { useMemo } from 'react'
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
  const { problem, plan, pitch, site } = studio.brief
  const input = { name: site.title || 'Untitled project', author: student.profile.name, provenance: student.project.provenance, originalIdea: studio.originalIdea, problem, audience: site.audience, promise: site.promise, plan, pitch, iterations: studio.iterations, observations: studio.observations }
  const record = composePortfolio(input)
  const artifact = useMemo(() => record.artifact ? generateSite(record.artifact) : '', [record.artifact])
  const exportDocument = (brief: boolean) => {
    downloadHtml(exportPortfolio(input, brief), `${input.name}-${brief ? 'project-brief' : 'portfolio'}`)
    useOnRamp.getState().emit('student.portfolio.exported', 'student', { ...projectPayload(student), format: brief ? 'brief-html' : 'portfolio-html' })
  }
  const kind = input.provenance ?? 'illustrative'
  const fields = [['Problem', problem], ['Audience', site.audience], ['Approach', site.promise], ['Validation plan', plan], ['Pitch', pitch]].filter(([, text]) => text.trim())
  const number = `PORT/${student.project.id.toUpperCase()}`
  return <section className="student-content studio-workspace portfolio-workspace">
    <div className="portfolio-heading">
      <StudioHeading line="Portfolio / Living Portfolio" title="Show what changed." synthetic={Boolean(input.provenance)}>
        <p>Your saved work becomes a project record you can take with you.</p>
      </StudioHeading>
      <div className="studio-actions portfolio-actions"><Button onClick={() => exportDocument(false)}>Download portfolio ↓</Button><Button variant="quiet" onClick={() => exportDocument(true)}>Download printable brief ↓</Button></div>
    </div>
    <div className="studio-split portfolio-split">
      <div className="portfolio-ticket">
        <Ticket number={number} title={input.name}>
          <div className="portfolio-ticket-body"><div className="portfolio-byline mono">{input.author} / Project record {input.provenance && <Prov kind={input.provenance} />}</div>
            <div className="portfolio-origin"><p className="studio-row-label">Original idea</p><p>{input.originalIdea || 'Write an idea to start the record.'}</p></div>
            {fields.length > 0 && <Timetable caption="Project brief" headings={['Field', 'Notes']} rows={fields} />}
            <div className="portfolio-skills"><p className="studio-row-label">Skills demonstrated in the Studio</p><p>{record.skills.join(' / ') || 'Save work in the Studio to add skills.'}</p></div>
          </div>
        </Ticket>
      </div>
      <div className="studio-stack">
        <StudioPanel title="Iteration timetable" cue={record.iterations.length > 0 ? <>V{record.iterations.at(-1)!.number} <Prov kind={kind} /></> : undefined} dark>
          <ol className="portfolio-timeline">
            <li><Stop state="done" /><div><span className="mono">Origin</span><p>Wrote the first idea.</p></div></li>
            {record.iterations.map((version) => <li key={version.number}><Stop state={version === record.iterations.at(-1) ? 'current' : 'done'} />
              <div><span className="mono">Version {version.number} / Day {version.day} <Prov kind={kind} /></span><p>{version.decision}</p></div></li>)}
            {!record.iterations.length && <li><Stop state="upcoming" /><div><span className="mono">Prototype</span><p>Save a version in Build to continue this route.</p></div></li>}
          </ol>
        </StudioPanel>
        <StudioPanel title="What you learned">
          <div className="studio-block">
            {record.observations.length ? <Timetable caption="Feedback log" headings={['Source', 'Observation']} rows={record.observations.map((entry) => [
              entry.origin === 'simulated' ? <>Simulated <Prov kind="synthetic" /></> : 'Recorded',
              entry.text,
            ])} /> : <p>Observations from the Validation Lab will appear here.</p>}
          </div>
        </StudioPanel>
      </div>
    </div>
    <div className="portfolio-artifact"><StudioPanel title="Latest saved prototype" cue={input.name}>
      {record.artifact ? <iframe className="portfolio-preview" title="Portfolio prototype" sandbox="allow-scripts allow-forms" srcDoc={artifact} /> : <p className="studio-block">Build a prototype to include a working copy in the portfolio. <Button variant="quiet" to="/student/build">Open Build</Button></p>}
    </StudioPanel></div>
  </section>
}
