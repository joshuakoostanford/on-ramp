import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { rehearsalKey,useOnRamp,useRehearsalStorage } from '../state/store'
import { acts, applyAct } from './program'
import { Wordmark } from '../ui/Wordmark'
import './director.css'

declare const __FILM_INCLUDED__: boolean
const shotTargets=['','.build-preview','.route-dispatch','.handoff-map','.handoff-box','.mc-signal-box','.finance-stress','#sim-verdict']
const runKey='onramp:rehearsal',backupKey='onramp:before-rehearsal'
type DirectorAPI={start:(index?:number)=>void;restore:()=>void;canRestore:boolean}
const DirectorContext=createContext<DirectorAPI|null>(null)
export const useDirector = () => useContext(DirectorContext)!
type Rehearsal = { index:number; applied:number; done:boolean; chaptersByEntry: Record<string, number> }
function readRun(entryKey: string): Rehearsal | null {
  try{
    const run=JSON.parse(sessionStorage.getItem(runKey)??'null')
    if (!run || !Number.isInteger(run.index) || !acts[run.index] || !sessionStorage.getItem(backupKey)) return null
    return { index:run.index, applied:run.applied, done:!!run.done, chaptersByEntry: { ...run.chaptersByEntry, [entryKey]: run.index } }
  }catch{return null}
}
export async function fullscreen(){
  if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
  else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen().catch(()=>{})
}
export function Director({children}:{children:ReactNode}){
  const nav=useNavigate()
  const location = useLocation()
  const navigationType = useNavigationType()
  const previousLocation = useRef(location)
  const [run,setRun]=useState(() => readRun(location.key))
  const [error,setError]=useState('')
  const [collapsed,setCollapsed]=useState(true)
  const backup=useRef<string|null>(null)
  const chapter=run?.index
  useEffect(()=>{
    if(chapter===undefined || !shotTargets[chapter])return
    let spot:Element|null=null
    const id=requestAnimationFrame(()=>{
      const el=document.querySelector(shotTargets[chapter])
      if(!el)return
      el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
      el.classList.add('sample-spot');spot=el
    })
    return ()=>{cancelAnimationFrame(id);spot?.classList.remove('sample-spot')}
  },[chapter])
  useEffect(()=>{try{if(run)sessionStorage.setItem(runKey,JSON.stringify(run));else sessionStorage.removeItem(runKey)}catch{/* Current run still works in memory. */}},[run])
  const start=(index=0)=>{
    if(!backup.current){
      try{backup.current=sessionStorage.getItem(backupKey)}catch{/* No session storage. */}
      if(!backup.current)backup.current=JSON.stringify(useOnRamp.getState())
      try{sessionStorage.setItem(backupKey,backup.current)}catch{/* No reload recovery. */}
    }
    useRehearsalStorage(true);useOnRamp.getState().resetDemo()
    let applied=0
    setError('')
    try{for(let i=0;i<=index;i++){applyAct(i);applied=i}}
    catch(e){setError(e instanceof Error?e.message:'This step could not be loaded.')}
    setRun({index:applied,applied,done:false,chaptersByEntry:run?.chaptersByEntry ?? {}});setCollapsed(true);nav(acts[applied].route)
  }
  const restoreWorkspace=useCallback(()=>{
    let saved=backup.current
    try{saved??=sessionStorage.getItem(backupKey)}catch{/* Memory fallback. */}
    if(saved){try{
      useOnRamp.setState(JSON.parse(saved))
      useRehearsalStorage(false)
      void useOnRamp.persist.rehydrate()
    }catch{setError('The saved workspace could not be read. Export this run before leaving.');return false}}
    setRun(null);backup.current=null;try{sessionStorage.removeItem(backupKey);sessionStorage.removeItem(runKey);sessionStorage.removeItem(rehearsalKey)}catch{/* Memory fallback. */}
    setError('')
    return true
  },[])
  const restore=()=>{if(restoreWorkspace())nav('/student',{replace:true})}
  const go=useCallback((index:number,source:'controls'|'history'='controls')=>{
    if(!run)return
    if(index>=acts.length){setRun({...run,done:true});return}
    if(index<0)return
    try{
      const rewind=index<run.applied
      if(rewind)useOnRamp.getState().resetDemo()
      for(let i=rewind?0:run.applied+1;i<=index;i++)applyAct(i)
      setRun({...run,index,applied:index,done:false})
      setError('')
      if(source==='controls')nav(acts[index].route)
    }catch(e){setError(e instanceof Error?e.message:'This step could not be loaded.')}
  },[run,nav])
  useLayoutEffect(() => {
    if (previousLocation.current === location) return
    previousLocation.current = location
    if (!run) return

    // Chapters can share a URL, and a presenter can visit other studios mid-chapter.
    // Associate each router history entry with the chapter that created it.
    if (navigationType !== 'POP') {
      setRun(current => current && ({
        ...current,
        chaptersByEntry: { ...current.chaptersByEntry, [location.key]: current.index },
      }))
      return
    }

    const chapter = run.chaptersByEntry[location.key]
    if (chapter === undefined) restoreWorkspace()
    else if (chapter !== run.index || run.done) go(chapter, 'history')
  }, [location, navigationType, run, restoreWorkspace, go])
  useEffect(()=>{
    if(!run||run.done)return
    function key(e:KeyboardEvent){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||(e.target instanceof HTMLElement && (e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))))return
      if(e.target instanceof Element && !e.target.closest('.director') && e.target.closest('button,a,summary,[role=slider]'))return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();go(run!.index+(e.key==='ArrowRight'?1:-1))}
      if(e.key.toLowerCase()==='f'){e.preventDefault();void fullscreen()}
      if(e.key==='Escape')setCollapsed(false)
    }
    window.addEventListener('keydown',key,true);return ()=>window.removeEventListener('keydown',key,true)
  },[run,go])
  const act=acts[run?.index??0]
  return <DirectorContext.Provider value={{start,restore,canRestore:!!run}}>
    <div ref={node=>node?.toggleAttribute('inert',!!run?.done)} className="director-stage">{children}</div>
    {run&&!run.done&&<svg key={run.index} aria-hidden="true" focusable="false" className="director-aperture" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">
      <defs><mask id="gate-punch"><rect x="-100" y="-100" width="200" height="200" fill="white"/><circle className="gate-hole" r="4" fill="black"/></mask></defs>
      <g mask="url(#gate-punch)"><rect x="-100" y="-100" width="200" height="200" fill="#192d3b"/><path d="M-100 0H100M0 -100V100" stroke="#6a7c81" strokeWidth=".12"/>
        <circle r="6" fill="none" stroke="var(--ice)" strokeWidth=".22"/>{Array.from({length:12},(_,i)=><path key={i} d="M0 -7v2" transform={`rotate(${i*30})`} stroke="#f5f1e6" strokeWidth=".18"/>)}</g>
    </svg>}
    {run&&!run.done&&<aside className={`director${collapsed?' slim':''}`} aria-label="Sample controls">
      <div className="director-track" aria-hidden="true">{acts.map((a,i)=><i key={a.title} style={{flexGrow:1}}><b style={{transform:`scaleX(${i<=run.index?1:0})`}}/></i>)}</div>
      <div className="director-line"><button className="director-index" onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed}>Sample {run.index+1}/{acts.length}</button>
        <div className="director-cue" key={run.index}><strong>{act.title}</strong><p>{act.cue}</p></div>
        <div className="director-controls"><button onClick={()=>go(run.index-1)} disabled={!run.index} aria-label="Previous chapter">←</button>
        <button onClick={()=>go(run.index+1)}>{run.index===acts.length-1?'Finish':'Next'} →</button>
        {!collapsed&&<><button onClick={()=>void fullscreen()} aria-label="Toggle fullscreen"><svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="1.3"><path d="M1 4V1h3M8 1h3v3M11 8v3H8M4 11H1V8"/></svg></button><button onClick={()=>start()}>Restart</button></>}<button onClick={restore}>Exit sample</button></div>
      </div>
      {error&&<p role="alert">{error}</p>}
    </aside>}
    {run?.done&&<section className="director-end" role="dialog" aria-modal="true" aria-label="End of the demonstration">
      <svg aria-hidden="true" className="end-linework" viewBox="0 0 600 800" preserveAspectRatio="xMinYMax slice"><path pathLength="1" d="M600 -80 402 118v100L218 402v75L-16 711"/><path pathLength="1" d="M720 -80 482 158v100L298 442v75L64 751"/><path pathLength="1" d="M840 -80 562 198v100L378 482v75L144 791"/>{[[402,118],[218,402],[298,442],[378,482]].map(([x,y])=><circle key={x} cx={x} cy={y} r="12"/>)}</svg>
      <p>NightShift</p><h2>Sample complete.</h2><div><button autoFocus onClick={restore}>Return to my workspace　↗</button><button onClick={()=>start()}>Start over</button></div></section>}
  </DirectorContext.Provider>
}
export function DemoHub(){
  const api=useContext(DirectorContext)!
  return <main id="main-content" className="demo-hub">
    <div className="sample-jacket">
      <svg className="night-orbits" viewBox="0 0 600 400" aria-hidden="true" focusable="false">
        <defs><linearGradient id="night-foil" x1="0" y1="1" x2="1" y2="0"><stop stopColor="#526170"/><stop offset=".34" stopColor="#b6d3e9"/><stop offset=".48" stopColor="#485462"/><stop offset=".82" stopColor="#e6f3fb"/><stop offset="1" stopColor="#8199ad"/></linearGradient></defs>
        <g transform="translate(300 200) rotate(-24)"><g className="orbit-print">{Array.from({length:25},(_,i)=><ellipse key={i} cx={i*2} rx={180-i*4} ry={64+i*.6} fill="none" stroke="url(#night-foil)" strokeWidth={i===0?2:1.1}/>)}</g>
        <path d="M-65 0a68 68 0 1 0 121-41A59 59 0 0 1-65 0Z" fill="url(#night-foil)" stroke="#d0e0e7" strokeWidth="1"/></g>
      </svg>
      <header><p className="mono">Sample project</p><h1>NightShift</h1>
        <p>Maya’s study-group finder for students who work late. Try it without changing your workspace.</p>
        <button className="ui-button ui-button--primary" onClick={()=>api.start(1)}>Open NightShift →</button>
      </header>
      <details className="sample-steps"><summary>Choose a step</summary><ol className="demo-manifest">{acts.map((a,i)=><li key={a.stop}><button onClick={()=>api.start(i)}>
        <span className="mono">{String(i+1).padStart(2,'0')}</span><strong>{a.title}</strong></button></li>)}</ol></details>
    </div>
    <footer className="demo-foot">{api.canRestore ? <button type="button" onClick={api.restore}>Return to my workspace　↗</button> : <Link to="/student">Open my workspace　↗</Link>}</footer>
  </main>
}
export function LaunchScreen(){
  const [failed,setFailed]=useState(false),[play,setPlay]=useState(false)
  const api=useContext(DirectorContext)!
  const src=`${import.meta.env.BASE_URL}film/on-ramp-launch.mp4`
  const available=__FILM_INCLUDED__&&!failed
  return <main id="main-content" className="launch-theatre">
    {play&&!failed?<video src={src} autoPlay controls playsInline onError={()=>setFailed(true)} onEnded={()=>api.start()} aria-label="On-Ramp launch film"/>:<div className="theatre-slate">
      <p className="mono">NEXT GENERATION FOUNDERS　 /　 LAUNCH FILM</p><Wordmark/><h1>Every idea deserves a way in.</h1>
      {available?<button onClick={()=>setPlay(true)}>Play film　▷</button>:<><p role="status">{failed?'This browser couldn’t play the film.':'The film isn’t in this copy.'}</p><button onClick={()=>api.start()}>Open the sample　→</button></>}
    </div>}
    <nav aria-label="Theatre controls"><button onClick={()=>void fullscreen()}>Fullscreen</button>{available&&<button onClick={()=>api.start()}>Skip to sample　→</button>}<Link to="/present">Sample project</Link></nav>
  </main>
}
