import { useState } from 'react'
import { planRoute } from '../../../engine/routeEngine'
import type { Phase } from '../../../engine/routeEngine'
import { toolById } from '../../../data/tools'
import type { Tool } from '../../../data/tools'
import { useOnRamp } from '../../../state/store'
import { setZeroDollar } from '../../../state/slices/student'
import { toggleBlocker } from '../../../state/studentActions'
import { Button } from '../../../ui/Button'
import { FlapBoard } from '../../../ui/FlapBoard'
import { Prov } from '../../../ui/Prov'
import { ServiceNotice } from '../../../ui/ServiceNotice'
import { RouteMap } from '../RouteMap'
import { StudioHeading, StudioPanel, useProjectStation } from '../build/studio'
import './tools.css'

const method: Record<Phase | 'Recovery', { tool: string; destination: string; steps: string[] }> = {
  Problem: { tool: 'paper', destination: '/student/build', steps: ['Write what is difficult in one sentence.', 'Describe when it happened most recently.'] },
  Audience: { tool: 'paper', destination: '/student/build', steps: ['Name the people you want to reach.', 'Write down one place you can speak with someone.'] },
  Prototype: { tool: 'studio-html', destination: '/student/build', steps: ['Complete the brief and choose a site template.', 'Try its main action, then save a standalone HTML copy.'] },
  Validate: { tool: 'paper', destination: '/student/validate', steps: ['Ask someone to try the main action without instructions.', 'Record what they did and what they expected.'] },
  Pitch: { tool: 'paper', destination: '/student/build', steps: ['Start with the problem and audience.', 'Use a feedback note to explain the change in your latest version.'] },
  Launch: { tool: 'studio-html', destination: '/student/build', steps: ['Open the exported HTML file and test it.', 'Share the file and ask what worked.'] },
  Give: { tool: 'paper', destination: '/student/give', steps: ['Pick a role that fits how you want to help.', 'Point another student to a first task they can try.'] },
  Recovery: { tool: 'paper', destination: '/student/momentum', steps: ['Read the last note you left yourself.', 'Choose the smallest useful action you can finish now.'] },
}
const studioHtml: Tool = { id: 'studio-html', name: 'Offline Studio templates', publicFree: true, relationship: 'public', freeAlternative: 'paper', phone: false, termsChecked: null, termsUrl: '',
  eligibility: 'Built into Student Studio. No account or payment.', limitations: 'The exported site runs locally. It does not share responses or host a public site.' }
const offlineForm: Tool = { ...studioHtml, id: 'studio-form', name: 'Offline feedback worksheet', phone: true, limitations: 'Keep notes locally. The worksheet does not collect online responses.' }
const guides: Record<string, string[]> = {
  lovable: ['Open a draft and paste the prompt into your builder.', 'Try the main action with sample data before sharing the preview.'],
  'google-forms': ['Create a blank form and add the prompt as the first task.', 'Add a long-answer feedback question and test it in Preview.'],
  'studio-form': ['Write the prompt in Validation Lab.', 'Ask a participant to respond and record their words.'],
  replit: ['Create a static HTML project and use the prompt to outline the main action.', 'Preview that action before deciding whether to publish.'],
  figma: ['Draw the starting screen from the prompt.', 'Link its main action to a second frame and try the link in Preview.'],
  'github-pages': ['Add the exported HTML as the entry page in a public repository.', 'Check the published URL from a clean browser profile.'],
}
const kinds = (tool: Tool) => tool.relationship === 'documented' ? 'NGF partner benefit' : tool.relationship === 'prospective' ? 'Public plan / NGF prospect' : tool.publicFree ? 'Free public resource' : 'Public resource'

export function Tools() {
  const { student, studio } = useProjectStation()
  const clock = useOnRamp((state) => state.clock)
  const [restored, setRestored] = useState(false)
  const expired = student.blockers.includes('credits-expired')
  const plan = planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers })
  const next = plan.path.find((stop) => !stop.done && stop.ready)
  const phase = next?.phase ?? 'Give'
  const info = method[phase]
  const planned = toolById(next?.variant.requires[0] ?? '')
  const ownDefault = info.tool === 'studio-html' ? studioHtml : toolById('paper')!
  const fallback = toolById(planned?.freeAlternative ?? '')
  const freeMethod = phase === 'Prototype' || phase === 'Launch' ? studioHtml : phase === 'Validate' ? offlineForm : toolById('paper')!
  const picked = studio.zeroDollar ? freeMethod : planned ?? ownDefault
  const alternate = picked.id !== freeMethod.id ? freeMethod : fallback?.publicFree ? fallback : toolById('paper')!
  const prototype = plan.path.find((stop) => stop.phase === 'Prototype' && !stop.done)
  const offerExpiry = Boolean(expired || prototype && prototype.variant.requires.includes('lovable'))
  const { site, problem } = studio.brief
  const prompt = phase === 'Prototype'
    ? `Make a prototype for ${site.audience || 'the people named in the brief'}. Use this problem: ${problem || 'the problem in the brief'}. Show one action that helps reach this outcome: ${site.promise || 'test the idea'}. Use sample data.`.replace(/\.\./g, '.')
    : `For ${site.title || 'this project'}, help me ${next?.label.toLowerCase() || 'leave a useful handoff'}. Use this audience: ${site.audience || 'the people in my brief'}. Keep the first step small enough to try today.`
  return <section className="student-content studio-workspace tool-workspace">
    <StudioHeading line="Tools / AI Tool Navigator" title="Tools for this stop." synthetic={Boolean(student.project.provenance)}>
      <p>The route picks a tool for the work in front of you.</p>
    </StudioHeading>
    <div className="tools-control">
      <div className="tools-next"><span className="mono">Current milestone</span><FlapBoard text={next?.label ?? 'Route complete'} /></div>
      <div className="tools-controls-right">
        {(offerExpiry || restored) && <Button variant="quiet" aria-pressed={expired} onClick={() => { setRestored(expired); toggleBlocker('credits-expired') }}>{expired ? 'Restore simulated credits' : 'Simulate credit expiry'}</Button>}
        <label className="tools-switch"><input type="checkbox" role="switch" checked={studio.zeroDollar} onChange={(event) => setZeroDollar(event.target.checked)} /><span><strong>Zero-Dollar Build</strong><span className="mono">{studio.zeroDollar ? 'Free, offline route on' : 'Use free, offline tools'}</span></span></label>
      </div>
    </div>
    {expired && <ServiceNotice kind="change">Simulated Lovable credits expired. <Prov kind="synthetic" /> {prototype ? `Prototype stop: ${prototype.label}.` : 'This route has already passed the prototype stop.'}</ServiceNotice>}
    {!expired && restored && <ServiceNotice kind="restored">Simulated credits restored. The route reflects your available tools again. <Prov kind="synthetic" /></ServiceNotice>}
    <div className="tools-content">
      <div className="studio-split tools-split">
      <StudioPanel title={picked.name} cue={kinds(picked)} dark>
        <div className="tools-detail">
          <h4>Try it</h4>
          <ol>{(guides[picked.id] ?? info.steps).map((step) => <li key={step}>{step}</li>)}</ol>
          <h4>Prompt for this stop</h4><p className="tools-prompt">{prompt}</p>
          <Button to={info.destination}>Work on {phase.toLowerCase()}</Button>
        </div>
      </StudioPanel>
      <StudioPanel title="Access and limits">
        <dl className="tools-facts">
          <div><dt>Eligibility</dt><dd>{picked.eligibility} {picked.relationship === 'documented' && <Prov kind="documented" />}{picked.relationship === 'prospective' && <> NGF prospect only. <Prov kind="documented" /></>}</dd></div>
          <div><dt>Limits</dt><dd>{picked.limitations}{picked.termsChecked && <details><summary>Reference</summary><span>{picked.termsUrl}</span></details>}</dd></div>
          {alternate.id !== picked.id && <div><dt>Free alternative</dt><dd><strong>{alternate.name}</strong><br />{alternate.limitations}</dd></div>}
        </dl>
      </StudioPanel>
      </div>
      {(offerExpiry || restored) && <div className={`tools-reroute${expired || restored ? ' tools-reroute-active' : ''}`}><RouteMap stops={plan.path} minutes={student.minutesAvailable} serial="Tool route" /></div>}
    </div>
  </section>
}
