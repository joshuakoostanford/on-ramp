import { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { effectiveCustody } from '../../engine/succession'
import { workshopTimeline } from '../../engine/workshopComposer'
import type { WorkshopProgram } from '../../engine/workshopComposer'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { Ticket, Timetable } from '../../ui/Ticket'

const printStyles = `
*{box-sizing:border-box}body{margin:0;background:#e3e8df;color:#0f1a13;font:16px/1.42 Arial,sans-serif}
h1,h2,h3,p,dl,dd{margin:0}h2{font-size:clamp(28px,5vw,52px);letter-spacing:-.055em;line-height:1.05;margin:.55rem 0}
.mono{font:12px/1.4 monospace;letter-spacing:.09em;text-transform:uppercase}
.print-ticket{position:relative;background:#f4f5f0;max-width:1100px;margin:28px auto;padding:24px 36px 36px;border:1px solid #0f1a13;border-right:2px dashed #0f1a13}
.print-ticket header{padding:0 36px 20px 0;border-bottom:2px dashed #0f1a13;margin-bottom:24px}
.print-ticket header::after{content:'';width:16px;height:16px;border:1px solid #0f1a13;border-radius:50%;position:absolute;top:24px;right:24px;background:#e3e8df}
.prov{font-size:10px;border:1px solid currentColor;padding:.18rem .38rem;white-space:nowrap;display:inline-block;font-weight:700}
.print-timetable{border-collapse:collapse;width:100%;text-align:left;margin:20px 0}.print-timetable th,.print-timetable td{border-bottom:1px solid #89968a;padding:8px 10px;text-align:left;vertical-align:top}
.print-timetable caption{text-align:left;font-weight:700;padding-bottom:6px}.print-timetable thead{background:#0f1a13;color:#f4f5f0}
.dispatch{text-transform:uppercase;font:12px/1.4 monospace;letter-spacing:.08em;border-bottom:1px solid;margin-bottom:12px;padding-bottom:10px}
.document-notes{border-top:1px solid;padding-top:16px;margin-top:16px}.document-notes h3{margin-top:12px}.document-notes p+p{margin-top:8px}
@page{margin:14mm}@media print{body{background:#fff;color:#000}.print-ticket{background:#fff;margin:0;padding:0;border:0}.print-ticket header::after{display:none}
.print-timetable thead{display:table-header-group;background:#fff;color:#000}.print-timetable th{border-top:1px solid}.print-timetable tr{break-inside:avoid}h3{break-after:avoid}}
`

function standalone(content: ReactNode) {
  return '<!doctype html>' + renderToStaticMarkup(<html lang="en"><head><meta charSet="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" /><title>On-Ramp / Campus export</title>
    <style>{printStyles}</style></head><body>{content}</body></html>)
}

function workshopKit(program: WorkshopProgram) {
  const timeline = workshopTimeline(program.modules)
  const duration = timeline.at(-1)?.end ?? 0
  return standalone(<Ticket title={program.title} number="C-WORKSHOP">
    <p className="dispatch">Workshop timetable / Facilitator copy <Prov kind="illustrative" /></p>
    <p><strong>{duration} minutes · {program.brief.attendance} expected · {program.brief.experience === 'first-time' ? 'First workshop' : 'Returning builders'}</strong></p>
    <p>{program.brief.objective}</p>
    <Timetable caption="Run of show" headings={['Minute', 'Departure', 'Activity', 'Facilitator notes', 'Materials']}
      rows={timeline.map(({ start, end, title, exercise, facilitator, materials }) => [
        <span className="mono">{start}–{end}</span>, title, exercise, facilitator, <label><input type="checkbox" /> {materials}</label>,
      ])} />
    <section className="document-notes"><h3>Before the room opens</h3><p>Print this run sheet, check {program.brief.tools} and name the person taking sign-in.
      Prepare a paper option and a place to share drafts. Confirm the room with the host.</p><h3>After the workshop</h3><p>{program.followUp}</p></section>
  </Ticket>)
}

export function handoverKit(campusId: string, state: ReturnType<typeof useOnRamp.getState>) {
  const campus = state.campuses.find(({ id }) => id === campusId)
  const handoff = state.campusHandoffs[campusId]
  if (!campus || !handoff) return null
  const { lead, incoming, items, readiness } = effectiveCustody(handoff, state.clock.simDay)
  return standalone(<Ticket title={campus.name + ' / Leadership transfer'} number={'C-TRANSFER-' + campusId.toUpperCase()}>
    <p className="dispatch">Transfer register / Simulation copy <Prov kind="synthetic" /></p>
    <p><strong>Active lead: {lead?.name ?? 'Vacant'} {lead && <Prov kind={lead.provenance} />}</strong></p>
    <p>Outgoing: {handoff.lead} · Successor: {incoming?.name ?? 'Not assigned'}</p>
    <p>Academic day {state.clock.simDay} · Departure day {handoff.graduateDay} · {readiness.score}/100 readiness <Prov kind="illustrative" /></p>
    <Timetable caption="Items in custody" headings={['Item', 'Category', 'Owner', 'Transfer', 'Instructions']}
      rows={items.map(({ title, category, text, owner, accepted, acceptedDay }) => [
        title, category, owner?.name ?? 'Unassigned',
        accepted ? <span>Accepted{acceptedDay !== null && <> · Day {acceptedDay} <Prov kind="illustrative" /></>}</span> : 'Not transferred', text,
      ])} />
    <section className="document-notes"><h3>Documented workshop record <Prov kind="documented" /></h3>
      {campus.workshops.filter(({ status }) => status === 'documented').map(({ id, title, host, detail }) => <p key={id}>{title}. Hosted by {host}. {detail}</p>)}
      <h3>NGF partner records</h3>
      {state.org.partners.map(({ name, status }) => <p key={name}>{name}: {status === 'documented' ? 'NGF technology partner; no campus allocation implied.' : 'Prospect; no agreement or resources committed.'} <Prov kind={status === 'documented' ? 'documented' : 'illustrative'} /></p>)}
      <h3>Next workshop template <Prov kind="illustrative" /></h3>
      <p>{state.campusProgram.title}. {state.campusProgram.brief.objective}</p>
      <Timetable caption="Run of show" headings={['Stop', 'Minutes', 'Facilitator notes', 'Materials']}
        rows={state.campusProgram.modules.map(({ title, minutes, facilitator, materials }) => [title, minutes, facilitator, materials])} />
      <p>{state.campusProgram.followUp}</p>
    </section>
  </Ticket>)
}

export function ExportPreview({ campusId, expansionId }: { campusId?: string; expansionId?: string }) {
  const state = useOnRamp()
  const expansion = state.campusExpansions.find(({ station }) => station.id === expansionId)
  const filename = campusId ? 'on-ramp-handover-' + campusId + '.html' : expansionId ? 'on-ramp-workshop-' + expansionId + '.html' : 'on-ramp-workshop-kit.html'
  const html = campusId ? handoverKit(campusId, state) : expansionId ? expansion && workshopKit(expansion.curriculum) : workshopKit(state.campusProgram)
  const back = campusId ? '/campus/succession' : expansionId ? '/campus/replication?plan=' + encodeURIComponent(expansionId) : '/campus'
  return <section className="campus-content campus-export">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">{campusId ? 'Continuity desk / Transfer ticket' : 'Planning desk / Timetable export'}</p>
        <h2>{campusId ? 'Handover ticket.' : 'Workshop kit.'}</h2><p>Download the standalone file. Open it in a browser to print.</p></div>
      <div className="campus-inline">
        <Button variant="quiet" to={back}>Back to {campusId ? 'succession' : expansionId ? 'replication plan' : 'composer'}</Button>
        {html && <Button onClick={() => {
          const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
          const a = document.createElement('a')
          a.href = url
          a.download = filename
          a.click()
          setTimeout(() => URL.revokeObjectURL(url), 1000)
          state.emit(campusId ? 'campus.handoff.exported' : 'campus.workshop.exported', 'campus', { campusId: campusId ?? expansionId ?? null })
        }}>Download HTML ↓</Button>}
      </div>
    </header>
    {html ? <iframe sandbox="" title={campusId ? 'Handover ticket preview' : 'Workshop kit preview'} srcDoc={html} /> :
      <p>{campusId ? 'No handover ticket for this station.' : 'No workshop kit for this station.'}</p>}
  </section>
}
