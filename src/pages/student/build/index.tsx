import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useSearchParams } from 'react-router-dom'
import { generateSite, exampleListings, parseListings, templateNames, themeNames } from '../../../engine/siteGenerator'
import type { SiteDraft, SiteTemplate } from '../../../engine/siteGenerator'
import { checklist, saveLaunch, savePrototype, saveStudioBrief } from '../../../state/slices/student'
import type { StudioBrief } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import type { AppState } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Stop } from '../../../ui/Stop'
import { diagramPath } from '../../../ui/diagram'
import { downloadHtml, projectPayload, StudioHeading, StudioPanel, useProjectStation } from './studio'
import './build.css'

type StudioProject = ReturnType<typeof useProjectStation>['studio']
const desks = ['Idea', 'Prototype', 'Field test', 'Pitch & launch'] as const
const preparationTrack = diagramPath([[56, 148], [112, 148], [168, 92], [264, 92], [328, 156], [424, 156]], 14)
const templateCopy: Record<SiteTemplate, string> = {
  matching: 'Group name | start time (24-hour) | subject | campus | format',
  directory: 'Resource | category | what it offers',
  event: 'Session | category | what to bring or do',
  storefront: 'Product | category | description',
}

function DraftSignal({ idea, synthetic }: { idea: string; synthetic: boolean }) {
  return <div className="draft-signal">
    <div className="mono draft-signal-caption">Project brief {synthetic && <Prov kind="synthetic" />}</div>
    <blockquote>{idea || 'Write the problem, then describe the change you want to make.'}</blockquote>
    <svg viewBox="0 0 480 224" aria-hidden="true">
      <path className="draft-signal-rule" d="M32 60H448M32 92H448M32 124H448M32 156H448M32 188H448" />
      <path className="draft-signal-track" d={preparationTrack} />
      <circle className="draft-signal-live" cx="56" cy="148" r="11" />
      <circle cx="216" cy="92" r="10" /><circle cx="424" cy="156" r="10" />
      <text x="48" y="181">Idea</text><text x="191" y="70">Brief</text><text x="390" y="189">Site</text>
    </svg>
  </div>
}

function BuildDesk({ student, studio, launch, firstBuildScene }: { student: AppState['student']; studio: StudioProject; launch: boolean; firstBuildScene: boolean }) {
  const reduced = useReducedMotion()
  const [desk, setDesk] = useState<(typeof desks)[number]>(launch ? 'Pitch & launch' : studio.iterations.length ? 'Prototype' : 'Idea')
  const [draft, setDraft] = useState(studio.brief)
  const [preview, setPreview] = useState(studio.brief.site)
  const [decision, setDecision] = useState('')
  const [message, setMessage] = useState('')
  const [assembly, setAssembly] = useState(firstBuildScene && Boolean(studio.iterations.length) && !reduced)
  const [assemblySkippable, setAssemblySkippable] = useState(assembly)
  const latest = studio.iterations.at(-1)
  useEffect(() => {
    if (draft.site === preview) return
    const timeout = window.setTimeout(() => {
      setPreview(draft.site)
      setAssembly(false)
      setAssemblySkippable(false)
    }, 260)
    return () => window.clearTimeout(timeout)
  }, [draft.site, preview])
  useEffect(() => {
    if (!assembly) return
    const skip = () => { setAssembly(false); setAssemblySkippable(false) }
    const finish = (event: KeyboardEvent) => { if (event.key === 'Escape' && assemblySkippable) skip() }
    window.addEventListener('keydown', finish)
    return () => window.removeEventListener('keydown', finish)
  }, [assembly, assemblySkippable])
  useEffect(() => {
    if (!assemblySkippable) return
    const timeout = window.setTimeout(() => setAssemblySkippable(false), 1350)
    return () => window.clearTimeout(timeout)
  }, [assemblySkippable])
  const sourceDocument = useMemo(() => generateSite(preview, assembly && !reduced, true), [preview, assembly, reduced])
  const text = draft.site.title.trim() || 'Untitled project'
  const changed = Boolean(latest && JSON.stringify(draft.site) !== JSON.stringify(latest.site))
  const exportSite = () => {
    downloadHtml(generateSite(draft.site), text)
    useOnRamp.getState().emit('student.build.prototype.exported', 'student', projectPayload(student))
  }
  const updateBrief = <K extends keyof StudioBrief,>(key: K, value: StudioBrief[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const updateSite = <K extends keyof SiteDraft,>(key: K, value: SiteDraft[K]) => setDraft((current) => ({ ...current, site: { ...current.site, [key]: value } }))
  function build() {
    if (!parseListings(draft.site.template, draft.site.listings).length) {
      setMessage('Add a valid listing before saving this prototype.')
      return
    }
    if (!savePrototype(draft, decision)) {
      setMessage(latest ? 'Change the prototype and write what you changed.' : 'Add a problem, audience, project name, and value proposition.')
      return
    }
    setPreview(draft.site)
    if (!latest && !reduced) { setAssembly(true); setAssemblySkippable(true) }
    setDesk('Prototype')
    setDecision('')
    setMessage(latest ? 'Iteration saved to the portfolio.' : 'Prototype ready. Try it in the preview.')
  }
  return <section className="student-content studio-workspace build-workspace">
    <StudioHeading line="Build / Idea-to-Reality Studio" title="From idea to site." synthetic={Boolean(student.project.provenance)}>
      <p>Write what someone needs, then give them a first version to try.</p>
    </StudioHeading>
    <div className="studio-tabs build-tabs" role="group" aria-label="Build stages">
      {desks.map((item) => <button key={item} type="button" aria-pressed={item === desk} onClick={() => { setDesk(item); setMessage('') }}><Stop state={item === desk ? 'current' : 'upcoming'} />{item}</button>)}
    </div>
    <div className="studio-split build-split">
      <StudioPanel title={desk === 'Idea' ? 'Write the project brief' : desk === 'Prototype' ? 'Shape the prototype' : desk === 'Field test' ? 'Plan the first test' : 'Prepare to share'}>
        <div className="studio-form build-form">
          {desk === 'Idea' && <>
            <label>Problem statement<textarea rows={2} value={draft.problem} onChange={(event) => updateBrief('problem', event.target.value)} maxLength={560} placeholder="What is hard for someone right now?" /></label>
            <label>Target audience<input value={draft.site.audience} onChange={(event) => updateSite('audience', event.target.value)} maxLength={120} placeholder="Who deals with this?" /></label>
            <label>Value proposition<textarea rows={2} value={draft.site.promise} onChange={(event) => updateSite('promise', event.target.value)} maxLength={250} placeholder="What should someone be able to do?" /></label>
            <div className="studio-actions">{latest ? <Button onClick={() => setDesk('Prototype')}>Edit prototype</Button> : <Button onClick={build}>Build first prototype</Button>}
              <Button variant="quiet" onClick={() => { saveStudioBrief(draft); setMessage('Project brief saved.') }}>Save brief</Button></div>
          </>}
          {desk === 'Prototype' && <>
            <label>Site title<input value={draft.site.title} maxLength={72} onChange={(event) => updateSite('title', event.target.value)} /></label>
            <div className="studio-form-inline build-design-fields">
              <label>Template<select value={draft.site.template} onChange={(event) => {
                const template = event.target.value as SiteTemplate
                setDraft((current) => ({ ...current, site: { ...current.site, template, listings: exampleListings(template) } }))
              }}>{Object.entries(templateNames).map(([value, name]) => <option value={value} key={value}>{value === 'matching' ? 'Community matching' : name}</option>)}</select></label>
              <label>Line colors<select value={draft.site.theme} onChange={(event) => updateSite('theme', event.target.value as SiteDraft['theme'])}>{Object.entries(themeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
            </div>
            <label>Sample listings <span className="studio-help">{templateCopy[draft.site.template]} {draft.site.template === 'matching' && <Prov kind="illustrative" />}</span><textarea className="build-listings" rows={4} maxLength={6000} value={draft.site.listings} onChange={(event) => updateSite('listings', event.target.value)} /></label>
            {latest && changed && <label>What changed and why?<input value={decision} maxLength={220} onChange={(event) => setDecision(event.target.value)} /></label>}
            <div className="studio-actions">{!latest || changed ? <Button onClick={build}>{latest ? 'Save iteration' : 'Build first prototype'}</Button> : <Button onClick={() => setDesk('Field test')}>Plan field test</Button>}</div>
          </>}
          {desk === 'Field test' && <>
            <div className="build-carry"><span className="mono">Outcome to test</span><p>{draft.site.promise || 'Write the value proposition to set a test outcome.'}</p></div>
            <label>Validation plan<textarea rows={5} value={draft.plan} maxLength={840} onChange={(event) => updateBrief('plan', event.target.value)} placeholder="Name a task and what you will look for while someone tries it." /></label>
            <div className="studio-actions"><Button onClick={() => { saveStudioBrief(draft); setMessage('Validation plan saved.') }}>Save validation plan</Button><Button variant="quiet" to="/student/validate">Open Validation Lab</Button></div>
          </>}
          {desk === 'Pitch & launch' && <>
            <div className="build-carry"><span className="mono">From the field test</span><p>{studio.observations.at(-1)?.text ?? 'Record an observation in the Validation Lab.'} {studio.observations.at(-1)?.origin === 'simulated' && <Prov kind="synthetic" />}</p></div>
            <label>Pitch<textarea rows={3} maxLength={840} value={draft.pitch} onChange={(event) => updateBrief('pitch', event.target.value)} placeholder={`Explain why ${text} matters, how it helps, and what you learned.`} /></label>
            <fieldset className="build-checklist"><legend>Launch checklist</legend>{Object.entries(checklist).map(([key, label]) => {
              const step = key as StudioBrief['checked'][number]
              return <label key={key} className="studio-checkbox"><input type="checkbox" checked={draft.checked.includes(step)} onChange={(event) => updateBrief('checked', event.target.checked ? [...draft.checked, step] : draft.checked.filter((item) => item !== step))} />{label}</label>
            })}</fieldset>
            <div className="studio-actions"><Button onClick={() => {
              if (!saveLaunch(draft)) { saveStudioBrief(draft); setMessage('Draft saved. A saved prototype, validation, and pitch are needed to finish this stop.'); return }
              setMessage(draft.checked.length === Object.keys(checklist).length ? 'Launch checklist complete. Give Forward is open.' : 'Pitch and checklist saved.')
            }}>Save launch checklist</Button>{student.routeProgress.completed.Launch && <Button variant="quiet" to="/student/give">Give Forward</Button>}</div>
          </>}
          {message && <p role="status" className="studio-status">{message}</p>}
        </div>
      </StudioPanel>
      <div className="build-preview">
        <header className="build-preview-head"><div><span className="mono">{latest ? 'Live site / Offline' : 'Awaiting first build'}</span><h3>{text}</h3></div>
          {latest && (assemblySkippable ? <Button variant="quiet" onClick={() => { setAssembly(false); setAssemblySkippable(false) }}>Skip animation</Button> : <Button variant="quiet" onClick={exportSite}>Download HTML ↓</Button>)}</header>
        {latest ? <motion.div className="build-viewport" initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0)' }} transition={{ duration: reduced ? 0 : .6, ease: [.2, .8, .2, 1] }}>
          <iframe title={`Live preview of ${text}`} srcDoc={sourceDocument} sandbox="allow-scripts allow-forms" />
        </motion.div> : <DraftSignal idea={studio.originalIdea} synthetic={Boolean(student.project.provenance)} />}
      </div>
    </div>
  </section>
}

export function Build() {
  const { student, studio } = useProjectStation()
  const [params] = useSearchParams()
  const launch = params.get('desk') === 'launch'
  const firstBuildScene = params.get('scene') === 'first-build'
  return <BuildDesk key={`${studio.key}/${launch}/${firstBuildScene}`} student={student} studio={studio} launch={launch} firstBuildScene={firstBuildScene} />
}
