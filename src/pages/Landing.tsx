import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { TransferObject } from './transfer/TransferObject'
import { IndexMenu } from '../ui/IndexMenu'
import { BrandLink } from '../ui/Workspaces'
import { Prov } from '../ui/Prov'
import { isFreshStudent, useOnRamp } from '../state/store'
import menlo from '../assets/photos/menlo-group.jpg'
import menloRoom from '../assets/photos/menlo-room.jpg'
import foothill from '../assets/photos/foothill-group.jpg'
import foothillRoom from '../assets/photos/foothill-room.jpg'
import menloGroupPrint from '../assets/photos/menlo-group-print.webp'
import menloRoomPrint from '../assets/photos/menlo-room-print.webp'
import foothillGroupPrint from '../assets/photos/foothill-group-print.webp'
import foothillRoomPrint from '../assets/photos/foothill-room-print.webp'
import { CoverDust, useCoverPointer } from './transfer/CoverMotion'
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
  const fresh = useOnRamp(isFreshStudent)
  if (fresh) return null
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
  const chooser = <div className="college-switch" aria-label="Workshop records" role="group">
    {workshops.map(({ campus }, i) => <button type="button" key={campus} aria-pressed={index === i} onClick={() => setIndex(i)}>{campus}</button>)}
  </div>

  return <section className="field-scene" aria-labelledby="field-title" id="field-notes" tabIndex={-1}>
    <div className="field-frame" data-campus={index === 0 ? 'foothill' : 'menlo'}>
      <div className="field-head"><h2 id="field-title" className="edition-label">Field notes</h2>{chooser}</div>
      {record.photo ? <div key={record.campus} className="field-prints">
        {record.prints.map((src, i) => <figure key={src}>
          <img src={src} loading="lazy" alt={`${record.campus} workshop ${i ? 'group' : 'room'}`} />
        </figure>)}
      </div> : <div key={record.campus} className="field-public-note"><h3>{record.campus}</h3><p>{record.note}</p></div>}
      <div className="field-legend">
        <span>{record.club}</span>
        <button type="button" className="field-record" onClick={() => album.current?.showModal()} aria-label={`Open field record for ${record.campus}`}>Field record ↗</button>
      </div>
    </div>
    <footer className="field-footer">
      <ProjectPass/>
      <Link to="/campus/succession">See the handoff <span aria-hidden="true">↗</span></Link>
      <button onClick={() => scrollToPanel('boarding')}>Back to top ↑</button>
    </footer>
    <dialog ref={album} className="edition-dialog field-album paper" aria-labelledby="album-title">
      <header><span>{record.photo ? 'Original photographs' : 'Field record'}</span><button autoFocus onClick={() => album.current?.close()}>Close <span aria-hidden="true">×</span></button></header>
      <div className="album-inner">
        <Prov kind="documented"/><h2 id="album-title">{record.campus}</h2>
        <p>{record.club}. {record.note}</p>
        {record.photo && <div className="album-prints">{[record.room, record.photo].map((src, i) =>
          <img key={src} src={src} alt={`${record.campus} workshop ${i ? 'participants' : 'room'}`}/>)}</div>}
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
  const reel = useRef<HTMLElement>(null)
  const cover = useRef<HTMLDivElement>(null)
  const fresh = useOnRamp(isFreshStudent)
  useCoverPointer(cover)

  useEffect(() => {
    const section = reel.current
    if (!section) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    function paint() {
      frame = 0
      if (!section) return
      const distance = -section.getBoundingClientRect().top
      const travel = media.matches ? 0 : Math.min(1, Math.max(0, distance / Math.max(1,section.offsetHeight-innerHeight)))
      section.style.setProperty('--travel', travel.toFixed(4))
      const smooth=(a:number,b:number)=>{const t=Math.max(0,Math.min(1,(travel-a)/(b-a)));return t*t*(3-2*t)}
      section.style.setProperty('--lift',(smooth(.08,.40)*(1-smooth(.48,.73))).toFixed(4))
      section.style.setProperty('--print',smooth(.51,.79).toFixed(4))
      section.style.setProperty('--photo',foothill ? smooth(.71,.94).toFixed(4) : '0')
      section.dataset.exposed=String(Boolean(foothill) && travel>.73)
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
    <i className="scroll-thread" aria-hidden="true"/>
    <section className="boarding" id="boarding" ref={reel} aria-labelledby="edition-title" tabIndex={-1}>
      <div className="boarding-cover" ref={cover} onPointerMove={e=>{const s=e.currentTarget.style;s.setProperty('--mx',e.clientX+'px');s.setProperty('--my',e.clientY+'px')}}>
        <CoverDust/>
        <header className="edition-mast">
          <BrandLink/><IndexMenu/>
        </header>
        <div className="cover-stage">
          <div className="press-rings" aria-hidden="true"><i/><i/><i/></div>
          <svg className="entry-line" viewBox="0 0 1440 800" aria-hidden="true"><circle cx="480" cy="465" r="2" fill="#ebeae4"/><path pathLength="1" d="M480 465H634L754 345H920"/></svg>
          <TransferObject exposeWorkshop/>
          <h1 id="edition-title" className="impression-line">{'Every idea deserves a way in.'.split(' ').flatMap((word, i) =>
            [i ? ' ' : '', <span key={word} style={{ '--i': i } as CSSProperties}><b>{word}</b></span>])}</h1>
          <div className="die-annotation" aria-hidden="true"><i/>Paper impression</div>
          {foothill && <p className="press-credit" aria-hidden="true">Foothill College</p>}
        </div>
        <i className="cover-cursor" aria-hidden="true"/>
        <div className="press-foot">
          <Link to={fresh?'/student/start':'/student'} viewTransition className="press-enter">{fresh?'Start my project':'Open my project'} →</Link>
          <button onClick={() => scrollToPanel('field-notes')} aria-label="Scroll to field notes">Field notes <svg width="10" height="13" viewBox="0 0 10 13" aria-hidden="true"><path d="M5 1v10M1 7l4 4 4-4" stroke="currentColor" fill="none"/></svg></button>
        </div>
      </div>
    </section>
    <FieldNotes/>
  </main>
}
