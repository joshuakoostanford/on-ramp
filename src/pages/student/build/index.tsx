import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { useSearchParams } from 'react-router-dom'
import { generateSite, exampleListings, listingFormats, parseListings, templateNames, themeNames } from '../../../engine/siteGenerator'
import type { SiteDraft, SiteTemplate } from '../../../engine/siteGenerator'
import { checklist, saveLaunch, savePrototype, saveStudioBrief } from '../../../state/slices/student'
import type { StudioBrief } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import type { AppState } from '../../../state/store'
import { Button } from '../../../ui/Button'
import { Prov } from '../../../ui/Prov'
import { Stop } from '../../../ui/Stop'
import { downloadHtml, projectPayload, StudioPanel, useProjectStation } from './studio'
import './build.css'

type StudioProject = ReturnType<typeof useProjectStation>['studio']
const desks = ['Idea', 'Prototype', 'Field test', 'Pitch & launch'] as const
const assemblyMs = 2900
function BuildDesk({ student, studio, launch, firstBuildScene }: { student: AppState['student']; studio: StudioProject; launch: boolean; firstBuildScene: boolean }) {
  const reduced = useReducedMotion()
  const [desk, setDesk] = useState<(typeof desks)[number]>(launch ? 'Pitch & launch' : studio.iterations.length ? 'Prototype' : 'Idea')
  const [showSite, setShowSite] = useState(!launch && Boolean(studio.iterations.length))
  const [draft, setDraft] = useState(studio.brief)
  const [preview, setPreview] = useState(studio.brief.site)
  const [decision, setDecision] = useState('')
  const [message, setMessage] = useState('')
  const [assembly, setAssembly] = useState(firstBuildScene && Boolean(studio.iterations.length) && !reduced)
  const [animateDocument,setAnimateDocument] = useState(assembly)
  const previewRef = useRef<HTMLDivElement>(null)
  const latest = studio.iterations.at(-1)
  const locked = Boolean(studio.handoff)
  const parsed = useMemo(() => parseListings(draft.site.template, draft.site.listings), [draft.site.template, draft.site.listings])
  useEffect(() => {
    if (draft.site === preview) return
    const timeout = window.setTimeout(() => { setPreview(draft.site); setAssembly(false) }, 260)
    return () => window.clearTimeout(timeout)
  }, [draft.site, preview])
  const focusPreview = (selector: string) => window.setTimeout(() => previewRef.current?.querySelector<HTMLElement>(selector)?.focus(), 0)
  const skip = () => { setAssembly(false); setAnimateDocument(false); focusPreview('[data-download]') }
  useEffect(() => {
    if (!assembly) return
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') skip() }
    const timeout = window.setTimeout(() => setAssembly(false), assemblyMs)
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); window.clearTimeout(timeout) }
  }, [assembly])
  const sourceDocument = useMemo(() => generateSite(preview, animateDocument && !reduced, true), [preview, animateDocument, reduced])
  const text = draft.site.title.trim() || 'Untitled project'
  const changed = Boolean(latest && JSON.stringify(draft.site) !== JSON.stringify(latest.site))
  const exportSite = () => {
    if (!latest) return
    downloadHtml(generateSite(latest.site), latest.site.title)
    useOnRamp.getState().emit('student.build.prototype.exported', 'student', { ...projectPayload(student), version: latest.number })
  }
  const updateBrief = <K extends keyof StudioBrief,>(key: K, value: StudioBrief[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const updateSite = <K extends keyof SiteDraft,>(key: K, value: SiteDraft[K]) => setDraft((current) => ({ ...current, site: { ...current.site, [key]: value } }))
  const switchTemplate = (template: SiteTemplate) => setDraft((current) => {
    const drafts = { ...current.drafts, [current.site.template]: current.site.listings }
    return { ...current, drafts, site: { ...current.site, template, listings: drafts[template] ?? exampleListings(template) } }
  })
  function build() {
    if (parsed.errors.length || !parsed.entries.length) {
      setMessage(parsed.errors.length ? `Fix line ${parsed.errors[0].line} before saving.` : 'Add one row in the format shown.')
      return
    }
    if (!savePrototype(draft, decision)) {
      setMessage(latest ? 'Change the prototype and say what changed.' : 'Fill in the problem, audience, outcome and site title.')
      return
    }
    setPreview(draft.site)
    setDesk('Prototype')
    setShowSite(true)
    setDecision('')
    setAnimateDocument(!latest && !reduced)
    if (!latest && !reduced) { setAssembly(true); focusPreview('[data-skip]') } else focusPreview('[data-download]')
    setMessage(latest ? `Version ${latest.number + 1} saved.` : 'Prototype ready. Try it in the preview.')
  }
  const launchReady = draft.checked.length === Object.keys(checklist).length
  return <section className="student-content studio-workspace build-workspace">
    {!showSite && <div className="build-top">
      <header className="studio-heading">
        <p className="mono">{student.project.name} {student.project.provenance && <Prov kind={student.project.provenance} />}</p>
        <h2>{showSite ? 'Prototype preview' : desk === 'Idea' ? 'Write the brief' : desk === 'Prototype' ? 'Edit the prototype' : desk === 'Field test' ? 'Plan the test' : 'Pitch & launch'}</h2>
      </header>
      <div className="studio-tabs build-tabs" role="group" aria-label="Build stages">
        {desks.map((item) => <button key={item} type="button" aria-pressed={!showSite && item === desk} onClick={() => { setDesk(item); setShowSite(false); setMessage('') }}><Stop state={!showSite && item === desk ? 'current' : 'upcoming'} />{item}</button>)}
        {latest && <button type="button" aria-pressed={showSite} onClick={() => setShowSite(true)}>Preview</button>}
      </div>
    </div>}
    <div className="studio-split build-split">
      {!showSite && <StudioPanel title={desk === 'Idea' ? 'Project brief' : desk === 'Prototype' ? 'Prototype' : desk === 'Field test' ? 'First test' : 'Pitch and launch'}>
        <div className="studio-form build-form">
          {desk === 'Idea' && <>
            <label>Problem<textarea rows={2} value={draft.problem} onChange={(event) => updateBrief('problem', event.target.value)} maxLength={560} placeholder="What is hard for someone right now?" /></label>
            <label>Audience<input value={draft.site.audience} onChange={(event) => updateSite('audience', event.target.value)} maxLength={120} placeholder="Who deals with this?" /></label>
            <label>Outcome<textarea rows={2} value={draft.site.promise} onChange={(event) => updateSite('promise', event.target.value)} maxLength={250} placeholder="What should someone be able to do?" /></label>
            <div className="studio-actions">{latest ? <Button onClick={() => setDesk('Prototype')}>Edit prototype</Button> : <Button onClick={build}>Build first prototype</Button>}
              <Button variant="quiet" onClick={() => { saveStudioBrief(draft); setMessage('Brief saved.') }}>Save brief</Button></div>
          </>}
          {desk === 'Prototype' && <>
            <label>Site title<input value={draft.site.title} maxLength={72} onChange={(event) => updateSite('title', event.target.value)} /></label>
            <div className="studio-form-inline build-design-fields">
              <label>Template<select value={draft.site.template} onChange={(event) => switchTemplate(event.target.value as SiteTemplate)}>{Object.entries(templateNames).map(([value, name]) => <option value={value} key={value}>{value === 'matching' ? 'Community matching' : name}</option>)}</select></label>
              <label>Line colors<select value={draft.site.theme} onChange={(event) => updateSite('theme', event.target.value as SiteDraft['theme'])}>{Object.entries(themeNames).map(([value, name]) => <option value={value} key={value}>{name}</option>)}</select></label>
            </div>
            <label>Listings <span className="studio-help">{listingFormats[draft.site.template]} <Prov kind={draft.site.template === 'matching' ? 'synthetic' : 'illustrative'} /></span>
              <textarea className="build-listings" rows={5} maxLength={6000} value={draft.site.listings} aria-invalid={parsed.errors.length > 0} aria-describedby="listing-errors" onChange={(event) => updateSite('listings', event.target.value)} /></label>
            <div id="listing-errors" aria-live="polite">{parsed.errors.length > 0 && <ul className="build-errors">{parsed.errors.slice(0, 4).map(({ line, message: reason }) => <li key={line}><span className="mono">Line {line}</span>{reason}</li>)}</ul>}</div>
            {latest && changed && <label>What changed and why?<input value={decision} maxLength={220} onChange={(event) => setDecision(event.target.value)} /></label>}
            <div className="studio-actions">{!latest || changed ? <Button onClick={build}>{latest ? `Save version ${latest.number + 1}` : 'Build first prototype'}</Button> : <Button onClick={() => setDesk('Field test')}>Plan the test</Button>}</div>
          </>}
          {desk === 'Field test' && <>
            <div className="build-carry"><span className="mono">Outcome to test{latest ? ` / V${latest.number}` : ''}</span><p>{latest?.site.promise || draft.site.promise || 'Enter an outcome in the brief.'}</p></div>
            <label>Validation plan<textarea rows={5} value={draft.plan} maxLength={840} onChange={(event) => updateBrief('plan', event.target.value)} placeholder="One task, and what you will watch for." /></label>
            <div className="studio-actions"><Button onClick={() => { saveStudioBrief(draft); setMessage('Plan saved.') }}>Save plan</Button><Button variant="quiet" to="/student/validate">Open Validation Lab</Button></div>
          </>}
          {desk === 'Pitch & launch' && <>
            <div className="build-carry"><span className="mono">From the test</span><p>{studio.observations.at(-1)?.text ?? 'No observation logged yet.'} {studio.observations.at(-1)?.origin === 'simulated' && <Prov kind="synthetic" />}</p></div>
            <label>Pitch<textarea rows={3} maxLength={840} value={draft.pitch} disabled={locked} onChange={(event) => updateBrief('pitch', event.target.value)} placeholder={`Who ${text} is for, what it does, what you learned.`} /></label>
            <fieldset className="build-checklist" disabled={locked}><legend>Launch checklist</legend>{Object.entries(checklist).map(([key, label]) => {
              const step = key as StudioBrief['checked'][number]
              return <label key={key} className="studio-checkbox"><input type="checkbox" checked={draft.checked.includes(step)} onChange={(event) => updateBrief('checked', event.target.checked ? [...draft.checked, step] : draft.checked.filter((item) => item !== step))} />{label}</label>
            })}</fieldset>
            {locked ? <p className="studio-status">Shared and handed forward on day {studio.handoff!.day}. The checklist is locked.</p> : <div className="studio-actions"><Button onClick={() => {
              if (!saveLaunch(draft)) { saveStudioBrief(draft); setMessage('Saved. To finish, save a prototype, log a test and write a pitch.'); return }
              const done = Boolean(useOnRamp.getState().student.routeProgress.completed.Launch)
              setMessage(done ? 'Launch finished. Give Forward is open.' : launchReady ? 'Saved.' : 'Saved. Check every step to finish launch.')
            }}>Save launch</Button>{student.routeProgress.completed.Launch && <Button variant="quiet" to="/student/give">Give Forward</Button>}</div>}
          </>}
          {message && <p role="status" className="studio-status">{message}</p>}
        </div>
      </StudioPanel>}
      {showSite && latest && <div className="build-preview" ref={previewRef}>
        <header className="build-preview-head"><div><span className="preview-lamp" aria-hidden="true"/><h2>{student.project.provenance === 'synthetic' ? 'Sample project' : 'Your project'}</h2><span className="preview-version">{changed ? 'Unsaved preview' : 'Interactive preview'}</span></div>
          <div className="preview-tools"><button type="button" className="preview-edit" onClick={()=>{setDesk('Prototype');setShowSite(false)}}>Edit project</button>
          {assembly ? <Button variant="quiet" data-skip onClick={skip}>Skip</Button> : <Button variant="quiet" data-download onClick={exportSite}>Download V{latest.number} ↓</Button>}</div></header>
        <motion.div className="build-viewport" initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }} transition={{ duration: reduced ? 0 : .7, ease: [.2, .8, .2, 1] }}>
          <iframe title={`Preview of ${text}`} srcDoc={sourceDocument} sandbox="allow-scripts allow-forms" />
        </motion.div>
        {message && <p role="status" className="studio-status">{message}</p>}
      </div>}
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
