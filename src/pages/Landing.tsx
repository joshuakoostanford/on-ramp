import Lenis from 'lenis'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { TransferObject } from './transfer/TransferObject'
import { CommandPalette } from '../ui/CommandPalette'
import { useOnRamp } from '../state/store'
import { CountUp } from '../ui/CountUp'
import menlo from '../assets/photos/menlo-group.jpg'
import foothill from '../assets/photos/foothill-group.jpg'
import menloPlate from '../assets/photos/menlo-plate.webp'
import foothillPlate from '../assets/photos/foothill-plate.webp'
import 'lenis/dist/lenis.css'
import './transfer/press.css'

const stations = [
  ['S', 'Student Studio', 'Build a project', '/student'],
  ['C', 'Campus Studio', 'Run the next workshop', '/campus'],
  ['M', 'Mission Control', 'Direct campus resources', '/mission'],
  ['O', 'Impact Observatory', 'See who keeps building', '/observatory'],
  ['X', 'Continuity Simulator', 'Advance the academic year', '/simulator'],
]
function RampGlyph() {
  return <svg viewBox="0 0 40 31" width="36" height="28" fill="none" aria-hidden="true"><path d="M0 25h9c5 0 7-1 11-5L33 6h7M0 16h7c5 0 7-1 11-5L28 1M13 30h5c4 0 7-1 11-5l11-12" stroke="currentColor" strokeWidth="4.8" /></svg>
}
function Masthead() {
  return <header className="press-mast">
    <a className="press-brand" href="#/" aria-label="On-Ramp home"><RampGlyph/>On-Ramp</a>
    <span className="press-by">Next Generation<br/>Founders</span>
    <nav aria-label="On-Ramp main navigation"><CommandPalette/><Link to="/present">Demo Mode</Link><Link className="mast-open" to="/student">Open studio <b>↗</b></Link></nav>
  </header>
}
function SignalIntro(){
  const [visible,setVisible]=useState(()=>{
    if(matchMedia('(prefers-reduced-motion:reduce)').matches)return false
    try{return !sessionStorage.getItem('onramp:line-seen')}catch{return false}
  })
  useEffect(()=>{
    if(!visible)return
    const end=()=>{setVisible(false);try{sessionStorage.setItem('onramp:line-seen','1')}catch{/* optional */}}
    const timer=setTimeout(end,1450)
    window.addEventListener('wheel',end,{once:true,passive:true});window.addEventListener('keydown',end,{once:true})
    return ()=>{clearTimeout(timer);window.removeEventListener('wheel',end);window.removeEventListener('keydown',end)}
  },[visible])
  return visible?<div className="origin-frame" aria-hidden="true" onPointerDown={()=>setVisible(false)}><svg viewBox="0 0 960 280"><circle cx="75" cy="198" r="5"/><path pathLength="1" d="M75 198H310L403 105H585M522 105l60-60h145m-189 60 54 54h141"/><g>{[[585,105],[727,45],[733,159]].map(([x,y])=><circle key={y} cx={x} cy={y} r="5"/>)}</g></svg><span className="press-micro">ON-RAMP　/　NEXT GENERATION FOUNDERS</span></div>:null
}
const fieldNotes = [
  {photo:menlo,plate:menloPlate,campus:'Menlo College', host:'International Business Club', detail:'Crystal Romero hosted NGF’s first workshop of 2026.', n:'01'},
  {photo:foothill,plate:foothillPlate,campus:'Foothill College',host:'Startup Club',detail:'NGF was invited back for a second year. Campus lead: Weng Han Fong.', n:'02'},
]
export function Landing() {
  const reel = useRef<HTMLElement>(null), progress=useRef(0), lenis=useRef<Lenis|null>(null)
  const [note,setNote]=useState(1)
  const [original,setOriginal]=useState(false)
  const [turned,setTurned]=useState(false)
  const student=useOnRamp(s=>s.student)
  const selected=fieldNotes[note]
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    const onMedia=()=>{setReduced(media.matches);lenis.current?.destroy();lenis.current=media.matches?null:new Lenis({autoRaf:true,lerp:.13});sync()}
    function sync(){
      if(!reel.current)return
      const t=media.matches?0:Math.max(0,Math.min(1,-reel.current.getBoundingClientRect().top/Math.max(1,reel.current.offsetHeight-window.innerHeight)))
      progress.current=t
      reel.current.style.setProperty('--travel',String(t))
      const turn=Math.max(0,Math.min(1,(t-.27)/.46))
      reel.current.style.setProperty('--turn',String(turn))
      setTurned(turn>.75)
    }
    onMedia();sync();window.addEventListener('scroll',sync,{passive:true});media.addEventListener('change',onMedia)
    return ()=>{window.removeEventListener('scroll',sync);media.removeEventListener('change',onMedia);lenis.current?.destroy()}
  },[])
  function go(id:string){
    const el=document.getElementById(id)
    if(!el)return
    if(lenis.current)lenis.current.scrollTo(el,{duration:1.05})
    else el.scrollIntoView({behavior:reduced?'instant':'smooth'})
  }
  return <main id="main-content" className="press-home">
    <Masthead/>
    <SignalIntro/>
    <section className="press-reel" ref={reel} aria-label="The Transfer" data-turned={turned}>
      <div className="press-sticky">
        <div className="press-haze" aria-hidden="true"/>
        <div className="press-flyleaf" aria-hidden="true"/>
        <div className="press-hero-text" aria-hidden={turned}>
          <div className="press-micro press-kicker"><i/> NEXT GENERATION FOUNDERS <span>/</span> FIELD SERIES 01</div>
          <h1>Every idea<br/>deserves<br/><em>a way in.</em></h1>
          <p>From your first idea to something<br/>that changes your community.</p>
          <Link className="press-cta" to="/student" tabIndex={turned?-1:0}><span>Enter Student Studio</span><b>↗</b></Link>
        </div>
        <div className="press-art"><TransferObject progress={progress} reduced={reduced}/></div>
        <div className="press-verso" aria-hidden={!turned}>
          <span className="press-micro">REVERSE　 /　 PROJECT IN TRANSIT</span>
          <h2>{student.project.name}</h2>
          <div className="press-pass"><span className="press-micro">ISSUED TO</span><strong>{student.profile.name}</strong><span className="press-micro">PROJECT</span><p>{student.project.summary}</p><span className="press-micro">ROUTE</span><div className="press-punches" aria-label="Completed milestones">{['Problem','Audience','Prototype','Validate','Pitch','Launch','Give'].map((phase)=><i key={phase} title={phase} data-punched={student.progress[phase]==='done'}/>)}</div></div>
          <Link className="press-textlink" tabIndex={turned?0:-1} to="/student">Read the route　↗</Link>
          {student.profile.provenance && <small className="press-micro">COMPOSITE STUDENT　 /　 DEMO DATA</small>}
        </div>
        <div className="press-caption"><span className="press-cross">+</span><div><span className="press-micro">FIG. 01　/　THE TRANSFER</span><small className="press-still-caption">Continuous-feed paper. Two printed faces.</small><small className="press-live-caption">Printed on both sides. Drag to turn.</small></div></div>
        <div className="press-rail"><button type="button" onClick={()=>go('field-report')}>↓　 Field notes</button><span className="press-scale"/><button type="button" aria-pressed={turned} onClick={()=>{
          const sheet=reel.current;if(!sheet)return
          if(reduced){sheet.style.setProperty('--turn',turned?'0':'1');setTurned(!turned);return}
          const target=sheet.offsetTop+(turned?0:sheet.offsetHeight-innerHeight)
          if(lenis.current)lenis.current.scrollTo(target,{duration:.85});else window.scrollTo({top:target,behavior:'smooth'})
        }}>{turned?'Read front':'Read reverse'}　↺</button><span>01　 /　 03</span></div>
      </div>
    </section>
    <section id="field-report" className="press-report">
      <div className="report-upper"><span className="press-micro">02　/　FIELD NOTES</span><span className="press-micro">DOCUMENTED WORKSHOPS　 ·　 CALIFORNIA</span></div>
      <div className="report-grid">
        <div className="report-title"><h2>The room<br/>is a start.</h2><p>At Foothill, a student club brought the workshop back. On-Ramp gives the next lead the contacts, lesson plan, and follow-up notes to do it again.</p><Link className="press-textlink" to="/campus/succession">See the handoff　↗</Link></div>
        <figure key={note} className="report-photo"><div className="contact-print" data-original={original}>
          <img src={selected.photo} alt={`Participants at the documented ${selected.campus} NGF workshop`}/>
          <img className="contact-screen" src={selected.plate} alt="" loading="lazy"/>
          <button aria-pressed={original} onClick={()=>setOriginal(!original)}>{original?'View ink proof':'View original photo'}　↗</button>
        </div><figcaption><div><span className="press-micro">PLATE {selected.n} / 02</span><strong>{selected.campus}</strong><small>{selected.host} · {selected.detail}</small></div><div className="report-controls"><button onClick={()=>setNote(1-note)} aria-label="Previous workshop photograph">←</button><button onClick={()=>setNote(1-note)} aria-label="Next workshop photograph">→</button></div></figcaption></figure>
      </div>
      <dl className="field-ledger"><div><dt>Students reached · team count</dt><dd><CountUp value={300}/></dd></div><div><dt>Colleges · NGF site</dt><dd><CountUp value={20}/></dd></div><div><dt>AI credits distributed · NGF site</dt><dd><CountUp value={5000} prefix="$"/></dd></div><div><dt>Technology partner</dt><dd>Lovable</dd></div></dl>
    </section>
    <section className="press-index" aria-labelledby="network-title">
      <div className="report-upper"><span className="press-micro">03　/　LINE DIRECTORY</span><span className="press-micro">ON-RAMP　·　NGF</span></div>
      <div className="index-layout"><h2 id="network-title">Every campus<br/>is an on-ramp.</h2><div className="press-links">{stations.map(([code,label,action,path])=><Link to={path} key={code}><span className="index-disc">{code}</span><div><strong>{label}</strong><small>{action}</small></div><b>↗</b></Link>)}</div></div>
      <footer><RampGlyph/><span>Next Generation Founders</span><button onClick={()=>window.scrollTo({top:0,behavior:reduced?'instant':'smooth'})}>Back to start ↑</button></footer>
    </section>
  </main>
}
