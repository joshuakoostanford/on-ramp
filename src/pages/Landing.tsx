import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TransferObject } from './transfer/TransferObject'
import { CommandPalette } from '../ui/CommandPalette'
import { BrandLink, workspaces } from '../ui/Workspaces'
import { Prov } from '../ui/Prov'
import { useOnRamp } from '../state/store'
import menlo from '../assets/photos/menlo-group.jpg'
import menloRoom from '../assets/photos/menlo-room.jpg'
import foothill from '../assets/photos/foothill-group.jpg'
import foothillRoom from '../assets/photos/foothill-room.jpg'
import menloGroupPrint from '../assets/photos/menlo-group-print.webp'
import menloRoomPrint from '../assets/photos/menlo-room-print.webp'
import foothillGroupPrint from '../assets/photos/foothill-group-print.webp'
import foothillRoomPrint from '../assets/photos/foothill-room-print.webp'
import './transfer/press.css'

const workshops = [
  { campus: 'Foothill College', club: 'Startup Club', photo: foothill, room: foothillRoom, prints: [foothillRoomPrint, foothillGroupPrint],
    note: 'Foothill invited NGF back for a second year. Weng Han Fong was the campus lead.' },
  { campus: 'Menlo College', club: 'International Business Club', photo: menlo, room: menloRoom, prints: [menloRoomPrint, menloGroupPrint],
    note: 'Crystal Romero hosted NGF’s first workshop of 2026.' },
]

function scrollToPanel(id: string) {
  const panel = document.getElementById(id)
  if (!panel) return
  panel.focus({ preventScroll: true })
  panel.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}

function ProjectPass() {
  const pass = useRef<HTMLDialogElement>(null)
  const { profile, project, progress } = useOnRamp(s => s.student)
  return <>
    <button type="button" className="edition-link" onClick={() => pass.current?.showModal()}>Project pass <span aria-hidden="true">↗</span></button>
    <dialog className="edition-dialog project-pass paper" ref={pass} aria-labelledby="pass-title">
      <header><span>Project pass</span><button autoFocus onClick={() => pass.current?.close()}>Close <span aria-hidden="true">×</span></button></header>
      <div className="pass-inner">
        {project.provenance && <Prov kind={project.provenance} />}
        <h2 id="pass-title">{project.name}</h2>
        <p>{project.summary}</p>
        <div className="pass-holder"><span>Issued to</span><strong>{profile.name}</strong>{profile.provenance && <Prov kind={profile.provenance} />}</div>
        <ol className="pass-phases" aria-label="Project milestones">{['Problem','Audience','Prototype','Validate','Pitch','Launch','Give'].map(phase =>
          <li key={phase} data-done={progress[phase] === 'done'}>{phase}<span className="sr-only">{progress[phase] === 'done' ? ', complete' : ', open'}</span></li>)}</ol>
        <Link className="edition-action" to="/student">Open Student Studio <span aria-hidden="true">↗</span></Link>
      </div>
    </dialog>
  </>
}

function FieldNotes() {
  const [index, setIndex] = useState(0)
  const album = useRef<HTMLDialogElement>(null)
  const record = workshops[index]
  const chooser = <div className="college-switch" aria-label="Workshop photographs" role="group">
    {workshops.map(({ campus }, i) => <button type="button" key={campus} aria-pressed={index === i} onClick={() => setIndex(i)}>{campus}</button>)}
  </div>

  return <section className="field-scene" aria-labelledby="field-title" id="field-notes" tabIndex={-1}>
    <div className="field-frame" data-campus={index === 0 ? 'foothill' : 'menlo'}>
      <div className="field-head"><span className="edition-label">Field notes</span>{chooser}</div>
      <div key={record.campus} className="field-prints">
        {record.prints.map((src, i) => <figure key={src}>
          <img src={src} loading="lazy" alt={`${record.campus} workshop ${i ? 'group' : 'room'}`} />
        </figure>)}
      </div>
      <div className="field-legend">
        <h2 id="field-title">Every campus is an on-ramp.</h2>
        <button type="button" className="field-record" onClick={() => album.current?.showModal()} aria-label={`Open original photographs and field record for ${record.campus}`}>Field record ↗</button>
      </div>
    </div>
    <footer className="field-footer">
      <div aria-live="polite"><strong>{record.club}</strong></div>
      <Link to="/campus/succession">See the handoff <span aria-hidden="true">↗</span></Link>
      <button aria-label="Back to workspaces" onClick={() => scrollToPanel('boarding')}>Workspaces ↑</button>
    </footer>
    <dialog ref={album} className="edition-dialog field-album paper" aria-labelledby="album-title">
      <header><span>Original photographs</span><button autoFocus onClick={() => album.current?.close()}>Close <span aria-hidden="true">×</span></button></header>
      <div className="album-inner">
        <Prov kind="documented"/><h2 id="album-title">{record.campus}</h2>
        <p>{record.club}. {record.note}</p>
        <div className="album-prints">{[record.room, record.photo].map((src, i) =>
          <img key={src} src={src} alt={`${record.campus} workshop ${i ? 'participants' : 'room'}`}/>)}</div>
        <dl className="album-facts">
          <div><dt>Students reached</dt><dd>300+</dd><small>NGF team count</small></div>
          <div><dt>Colleges</dt><dd>20+</dd><small>NGF site</small></div>
          <div><dt>AI credits distributed</dt><dd>$5,000+</dd><small>NGF site</small></div>
          <div><dt>Technology partner</dt><dd>Lovable</dd><small>NGF site</small></div>
        </dl>
        <p className="album-source">The team reports 300+ students reached. NGF’s public site lists 200+.</p>
      </div>
    </dialog>
  </section>
}

export function Landing() {
  const [selected, setSelected] = useState(0)
  const reel = useRef<HTMLElement>(null)
  const [inMacro, setInMacro] = useState(false)
  const target = workspaces[selected]

  useEffect(() => {
    const section = reel.current
    if (!section) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function paint() {
      frame = 0
      if (!section) return
      const distance = -section.getBoundingClientRect().top
      const travel = media.matches || innerWidth <= 600 ? 0 : Math.min(1, Math.max(0, distance / (innerHeight * .88)))
      section.style.setProperty('--travel', travel.toFixed(4))
      setInMacro(travel > .41)
    }
    function queue() { if (!frame) frame = requestAnimationFrame(paint) }
    paint()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    media.addEventListener('change', queue)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      media.removeEventListener('change', queue)
    }
  }, [])

  return <main id="main-content" className="edition-home">
    <section className="boarding" id="boarding" ref={reel} data-macro={inMacro} aria-labelledby="edition-title" tabIndex={-1}>
      <div className="boarding-cover">
        <header className="edition-mast">
          <BrandLink/><span className="edition-publisher">Next Generation Founders</span>
          <nav aria-label="On-Ramp tools"><CommandPalette/><Link to="/present">Demo Mode <span aria-hidden="true">↗</span></Link></nav>
        </header>
        <div className="cover-stage">
          <TransferObject selected={selected} turn={direction => setSelected(i => (i + direction + workspaces.length) % workspaces.length)}/>
          <div className="edition-title">
            <h1 id="edition-title"><span>Every idea</span> <span>deserves</span> <span>a way in.</span></h1>
            <p>From your first idea to something<br/>that changes your community.</p>
            <Link to={`/${target.slug}`} tabIndex={inMacro ? -1 : 0} className="edition-action">Open {target.short === 'Finance' ? 'Financial Lab' : target.title} <span aria-hidden="true">↗</span></Link>
          </div>
          <p className="macro-caption" aria-hidden="true">Foothill College <span>/ Documented workshop</span></p>
          <div className="cover-foot"><button className="edition-link" onClick={() => scrollToPanel('field-notes')}>Field notes <span aria-hidden="true">↓</span></button><ProjectPass/></div>
        </div>
        <nav className="ticket-counter" aria-label="Workspaces">
          {workspaces.map(({slug, title, short}, i) =>
            <Link key={slug} to={`/${slug}`} aria-label={title} data-preview={selected === i} onFocus={() => setSelected(i)} onMouseEnter={() => setSelected(i)}>
              <span className="counter-dot" aria-hidden="true"/>{short}<span className="counter-arrow" aria-hidden="true">↗</span>
            </Link>)}
        </nav>
      </div>
    </section>
    <FieldNotes/>
  </main>
}
