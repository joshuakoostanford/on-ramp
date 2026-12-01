import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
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
import { offlineForm, selectTool, studioHtml } from './select'
import './tools.css'

const method: Record<Phase | 'Recovery', { tool: string; destination: string; steps: string[] }> = {
  Problem: { tool: 'paper', destination: '/student/build', steps: ['Write what is difficult in one sentence.', 'Describe when it happened most recently.'] },
  Audience: { tool: 'paper', destination: '/student/build', steps: ['Name the people you want to reach.', 'Write down one place you can speak with someone.'] },
  Prototype: { tool: 'studio-html', destination: '/student/build', steps: ['Complete the brief and choose a site template.', 'Try its main action, then save a standalone HTML copy.'] },
  Validate: { tool: 'paper', destination: '/student/validate', steps: ['Ask someone to try the main action without instructions.', 'Record what they did and what they expected.'] },
  Pitch: { tool: 'paper', destination: '/student/build?desk=launch', steps: ['Start with the problem and audience.', 'Use a feedback note to explain the change in your latest version.'] },
  Launch: { tool: 'studio-html', destination: '/student/build?desk=launch', steps: ['Open the exported HTML file and test it.', 'Share the file and ask what worked.'] },
  Give: { tool: 'paper', destination: '/student/give', steps: ['Pick a role that fits how you want to help.', 'Point another student to a first task they can try.'] },
  Recovery: { tool: 'paper', destination: '/student/momentum', steps: ['Read the last note you left yourself.', 'Choose the smallest useful action you can finish now.'] },
}
const guides: Record<string, string[]> = {
  lovable: ['Open a draft and paste the prompt into your builder.', 'Try the main action with sample data before sharing the preview.'],
  'google-forms': ['Create a blank form and add the prompt as the first task.', 'Add a long-answer feedback question and test it in Preview.'],
  'studio-form': ['Write the prompt in Validation Lab.', 'Ask a participant to respond and record their words.'],
  replit: ['Create a static HTML project and use the prompt to outline the main action.', 'Preview that action before deciding whether to publish.'],
  figma: ['Draw the starting screen from the prompt.', 'Link its main action to a second frame and try the link in Preview.'],
  'github-pages': ['Add the exported HTML as the entry page in a public repository.', 'Check the published URL from a clean browser profile.'],
}
const kinds = (tool: Tool) => tool.relationship === 'documented' ? 'NGF partner benefit' : tool.relationship === 'prospective' ? 'Public plan / NGF prospect' : tool.publicFree ? 'Free public resource' : 'Public resource'

export function ToolReference({tool}: {tool: Tool}) {
  return <section className="student-content studio-workspace tool-workspace">
    <StudioHeading line={kinds(tool)} title={tool.name}/>
    <dl className="tools-facts">
      <div><dt>Access</dt><dd>{tool.eligibility}</dd></div>
      <div><dt>Limits</dt><dd>{tool.limitations}</dd></div>
    </dl>
    <Button to="/student/start">Start my project</Button>
  </section>
}

export function Tools() {
  const { student, studio } = useProjectStation()
  const clock = useOnRamp((state) => state.clock)
  const [notice, setNotice] = useState<'credits' | 'restored' | 'zero' | 'paid' | null>(null)
  const expired = student.blockers.includes('credits-expired')
  const zeroDollar = Boolean(student.profile.zeroDollar)
  const plan = planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers })
  const next = plan.path.find((stop) => !stop.done && stop.ready)
  const phase = next?.phase ?? 'Give'
  const info = method[phase]
  const planned = next?.variant.id === 'prototype-studio' ? studioHtml : toolById(next?.variant.requires[0] ?? '')
  const freeMethod = phase === 'Prototype' || phase === 'Launch' ? studioHtml : phase === 'Validate' ? offlineForm : toolById('paper')!
  const routePick = planned ?? (zeroDollar ? freeMethod : info.tool === 'studio-html' ? studioHtml : toolById('paper')!)
  const [params, setParams] = useSearchParams()
  const selection = selectTool(params.get('tool'), routePick)
  const picked = selection.tool
  const clearTool = () => setParams((current) => { current.delete('tool'); return current }, { replace: true })
  const fallback = toolById(picked.freeAlternative ?? '')
  const alternate = picked.id !== freeMethod.id ? freeMethod : fallback?.publicFree ? fallback : toolById('paper')!
  const prototype = plan.path.find((stop) => stop.phase === 'Prototype')
  const prototypeOpen = Boolean(prototype && !prototype.done)
  const offerExpiry = expired || Boolean(prototypeOpen && prototype?.variant.requires.includes('lovable'))
  const showMap = Boolean(notice) || expired || zeroDollar
  const { site, problem } = studio.brief
  const prompt = phase === 'Prototype'
    ? `Make a prototype for ${site.audience || 'the people named in the brief'}. Use this problem: ${problem || 'the problem in the brief'}. Show one action that helps reach this outcome: ${site.promise || 'test the idea'}. Use sample data.`.replace(/\.\./g, '.')
    : `For ${site.title || 'this project'}, help me ${next?.label.toLowerCase() || 'leave a useful handoff'}. Use this audience: ${site.audience || 'the people in my brief'}. Keep the first step small enough to try today.`
  const stopLabel = prototypeOpen ? `Prototype: ${prototype!.label}.` : 'Prototype already finished.'
  return <section className="student-content studio-workspace tool-workspace">
    <StudioHeading line="AI Tool Navigator" title="Recommended tools" synthetic={Boolean(student.project.provenance)} />
    <div className="tools-control">
      <div className="tools-next"><span className="mono">This stop</span><FlapBoard text={next?.label ?? 'Route complete'} /></div>
      <div className="tools-controls-right">
        {(offerExpiry || notice === 'restored') && <Button variant="quiet" aria-pressed={expired} onClick={() => { setNotice(expired ? 'restored' : 'credits'); toggleBlocker('credits-expired') }}>{expired ? 'Restore simulated credits' : 'Simulate credit expiry'}</Button>}
        <label className="tools-switch"><input type="checkbox" role="switch" checked={zeroDollar} onChange={(event) => { setNotice(event.target.checked ? 'zero' : 'paid'); setZeroDollar(event.target.checked) }} /><span><strong>Zero-Dollar Build</strong><span className="mono">{zeroDollar ? 'On / free tools only' : 'Off'}</span></span></label>
      </div>
    </div>
    {notice === 'credits' && expired && <ServiceNotice key="credits" kind="change">Simulated Lovable credits expired. <Prov kind="synthetic" /> {stopLabel}</ServiceNotice>}
    {notice === 'restored' && !expired && <ServiceNotice key="restored" kind="restored">Simulated credits restored. {stopLabel} <Prov kind="synthetic" /></ServiceNotice>}
    {notice === 'zero' && <ServiceNotice key="zero" kind="change">Zero-Dollar Build on. Paid plans and credits leave the route. {stopLabel}</ServiceNotice>}
    {notice === 'paid' && <ServiceNotice key="paid" kind="restored">Zero-Dollar Build off. {stopLabel}</ServiceNotice>}
    {selection.fromSearch && <p className="tools-selected"><span className="mono">From search</span>{picked.name}. This stop uses {routePick.name}.{zeroDollar && !picked.publicFree && ' Not on the Zero-Dollar route.'}<button type="button" onClick={clearTool}>Show {routePick.name}</button></p>}
    {!selection.found && <p className="tools-selected"><span className="mono">From search</span>No tool called “{selection.requested}”. Showing {routePick.name}.<button type="button" onClick={clearTool}>Clear</button></p>}
    {showMap && <div className="tools-reroute"><RouteMap stops={plan.path} minutes={student.minutesAvailable} serial={zeroDollar ? 'Zero-Dollar route' : 'Tool route'} /></div>}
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
          {alternate.id !== picked.id && <div><dt>Free option</dt><dd><strong>{alternate.name}</strong><br />{alternate.limitations}</dd></div>}
        </dl>
      </StudioPanel>
    </div>
  </section>
}
