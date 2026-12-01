import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router-dom'
import { rehearsalKey,useOnRamp,useRehearsalStorage } from '../state/store'
import { acts, applyAct, startPlayback } from './program'
import type { Playback } from './program'
import { Wordmark } from '../ui/Wordmark'
import './director.css'

declare const __FILM_INCLUDED__: boolean
const shotTargets=['','.build-preview','.route-dispatch','.handoff-map','.handoff-box','.mc-signal-box','.finance-stress','#sim-verdict']
const runKey='onramp:rehearsal',backupKey='onramp:before-rehearsal'
type DirectorAPI={start:(timed:boolean,index?:number)=>void;restore:()=>void;canRestore:boolean}
const DirectorContext=createContext<DirectorAPI|null>(null)
export const useDirector = () => useContext(DirectorContext)!
type Rehearsal = Playback & { chaptersByEntry: Record<string, number> }
function readRun(entryKey: string): Rehearsal | null {
  try{
    const run=JSON.parse(sessionStorage.getItem(runKey)??'null')
    if (!run || !Number.isInteger(run.index) || !acts[run.index] || !sessionStorage.getItem(backupKey)) return null
    return { ...run, playing: false, chaptersByEntry: { ...run.chaptersByEntry, [entryKey]: run.index } }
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
    const id=requestAnimationFrame(()=>{
      const el=document.querySelector(shotTargets[chapter])
      if(el)el.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
    })
    return ()=>cancelAnimationFrame(id)
  },[chapter])
  useEffect(()=>{try{if(run)sessionStorage.setItem(runKey,JSON.stringify(run));else sessionStorage.removeItem(runKey)}catch{/* Current run still works in memory. */}},[run])
  const start=(timed:boolean,index=0)=>{
    if(!backup.current){
      try{backup.current=sessionStorage.getItem(backupKey)}catch{/* No session storage. */}
      if(!backup.current)backup.current=JSON.stringify(useOnRamp.getState())
      try{sessionStorage.setItem(backupKey,backup.current)}catch{/* No reload recovery. */}
    }
    useRehearsalStorage(true);useOnRamp.getState().resetDemo()
    let applied=0
    setError('')
    try{for(let i=0;i<=index;i++){applyAct(i);applied=i}}
    catch(e){setError(e instanceof Error?e.message:'This chapter could not be loaded.');timed=false}
    setRun({...startPlayback(timed),index:applied,applied,remaining:acts[applied].seconds,chaptersByEntry:run?.chaptersByEntry ?? {}});setCollapsed(true);nav(acts[applied].route)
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
    if(index>=acts.length){setRun({...run,playing:false,done:true});return}
    if(index<0)return
    try{
      const rewind=index<run.applied
      if(rewind)useOnRamp.getState().resetDemo()
      for(let i=rewind?0:run.applied+1;i<=index;i++)applyAct(i)
      setRun({...run,index,applied:index,remaining:acts[index].seconds,done:false,playing:source==='controls'&&run.playing})
      setError('')
      if(source==='controls')nav(acts[index].route)
    }catch(e){setError(e instanceof Error?e.message:'This chapter could not be loaded.');setRun({...run,playing:false})}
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
    if(!run?.playing||run.done)return
    const id=setTimeout(()=>{
      if(document.hidden){setRun({...run,playing:false});return}
      if(run.remaining<=1)go(run.index+1)
      else setRun({...run,remaining:run.remaining-1})
    },1000)
    return ()=>clearTimeout(id)
  },[run,go])
  useEffect(()=>{
    if(!run||run.done)return
    function key(e:KeyboardEvent){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')||(e.target instanceof HTMLElement && (e.target.isContentEditable||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))))return
      if(e.code==='Space' && e.target instanceof Element && e.target.closest('button,summary'))return
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();e.stopImmediatePropagation();go(run!.index+(e.key==='ArrowRight'?1:-1))}
      if(e.code==='Space'&&!run!.done){e.preventDefault();e.stopImmediatePropagation();setRun({...run!,playing:!run!.playing,timed:true})}
      if(e.key.toLowerCase()==='f'){e.preventDefault();void fullscreen()}
      if(e.key==='Escape'&&!run!.done){setRun({...run!,playing:false});setCollapsed(false)}
    }
    window.addEventListener('keydown',key,true);return ()=>window.removeEventListener('keydown',key,true)
  },[run,go])
  const act=acts[run?.index??0]
  const pauseForWork=()=>{if(run?.playing)setRun(current=>current&&({...current,playing:false}))}
  return <DirectorContext.Provider value={{start,restore,canRestore:!!run}}>
    <div ref={node=>node?.toggleAttribute('inert',!!run?.done)} className="director-stage"
      onPointerDownCapture={pauseForWork} onFocusCapture={e=>{if(e.target.matches('input,textarea,select'))pauseForWork()}}>{children}</div>
    {run&&!run.done&&<svg key={run.index} aria-hidden="true" focusable="false" className="director-aperture" viewBox="-100 -100 200 200" preserveAspectRatio="xMidYMid slice">
      <defs><mask id="gate-punch"><rect x="-100" y="-100" width="200" height="200" fill="white"/><circle className="gate-hole" r="4" fill="black"/></mask></defs>
      <g mask="url(#gate-punch)"><rect x="-100" y="-100" width="200" height="200" fill="#192d3b"/><path d="M-100 0H100M0 -100V100" stroke="#6a7c81" strokeWidth=".12"/>
        <circle r="6" fill="none" stroke="var(--ice)" strokeWidth=".22"/>{Array.from({length:12},(_,i)=><path key={i} d="M0 -7v2" transform={`rotate(${i*30})`} stroke="#f5f1e6" strokeWidth=".18"/>)}</g>
    </svg>}
    {run&&!run.done&&<aside className={`director${collapsed?' slim':''}`} aria-label="Guided demo controls">
      <div className="director-track" aria-hidden="true">{acts.map((a,i)=><i key={a.title} style={{flexGrow:a.seconds}}><b style={{transform:`scaleX(${i<run.index?1:i>run.index?0:1-run.remaining/a.seconds})`}}/></i>)}</div>
      <div className="director-line"><button className="director-index" onClick={()=>setCollapsed(!collapsed)} aria-expanded={!collapsed}>Demo　{run.index+1}/8　{collapsed?'＋':'−'}</button>
        <div className="director-cue" key={run.index}><strong>{act.title}</strong>{!collapsed&&<p>{act.cue}</p>}</div>
        <div className="director-controls"><button onClick={()=>go(run.index-1)} disabled={!run.index} aria-label="Previous chapter">←</button>
        <button onClick={()=>setRun({...run,timed:true,playing:!run.playing})}>{run.playing?`Pause · ${run.remaining}s`:run.timed?'Resume':'Auto'}</button>
        <button onClick={()=>go(run.index+1)}>{run.index===7?'Finish':'Next'} →</button>
        {!collapsed&&<><button onClick={()=>void fullscreen()} aria-label="Toggle fullscreen">⛶</button><button onClick={()=>start(run.timed)}>Restart</button></>}<button onClick={restore}>Exit demo</button></div>
      </div>
      {error&&<p role="alert">{error}</p>}
    </aside>}
    {run?.done&&<section className="director-end" role="dialog" aria-modal="true" aria-label="End of the demonstration">
      <svg aria-hidden="true" className="end-linework" viewBox="0 0 600 800" preserveAspectRatio="xMinYMax slice"><path pathLength="1" d="M600 -80 402 118v100L218 402v75L-16 711"/><path pathLength="1" d="M720 -80 482 158v100L298 442v75L64 751"/><path pathLength="1" d="M840 -80 562 198v100L378 482v75L144 791"/>{[[402,118],[218,402],[298,442],[378,482]].map(([x,y])=><circle key={x} cx={x} cy={y} r="12"/>)}</svg>
      <p>Guided demo</p><h2>End of the walkthrough.</h2><div><button autoFocus onClick={restore}>Return to my workspace　↗</button><button onClick={()=>start(run.timed)}>Replay</button></div></section>}
  </DirectorContext.Provider>
}
export function DemoHub(){
  const api=useContext(DirectorContext)!
  const [cue,setCue]=useState<number|null>(null)
  const seconds=cue===null?90:acts.slice(0,cue).reduce((t,a)=>t+a.seconds,0)
  return <main id="main-content" className="demo-hub">
    <header className="demo-heading"><h1>Guided demo<span>.</span></h1>
      <p>Try On-Ramp with Maya’s sample project.</p></header>
    <div className="demo-program"><div className="demo-start">
      <button className="demo-play" onClick={()=>api.start(true)} aria-label="Start 90-second run">
        <span className="cue-instrument" aria-hidden="true"><svg viewBox="0 0 400 310" focusable="false">
          <g className="cue-graduations">{Array.from({length:91},(_,i)=><path key={i} d={`M200 9v${i%5===0?13:5}`} transform={`rotate(${-135+i*3} 200 152)`}/>)}</g>
          <g className="cue-arm" style={{transform:`rotate(${-135+seconds*3}deg)`}}><path d="M196 3h8l-4 13z"/></g>
          <path className="cue-guide" d="M9 152h23m336 0h23M200 278v14"/></svg>
          <span className="demo-duration">{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</span></span>
        <span>Play 90 seconds　→</span></button>
      <button className="demo-explore" onClick={()=>api.start(false)}>Explore at my pace　↗</button>
      <p>Your workspace stays separate.</p></div>
      <ol className="demo-manifest" aria-label="Start at a chapter" onPointerLeave={()=>setCue(null)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setCue(null)}}>{acts.map((a,i)=><li key={a.stop}><button onFocus={()=>setCue(i)} onPointerEnter={()=>setCue(i)} onClick={()=>api.start(false,i)}>
        <span className="mono">{String(i+1).padStart(2,'0')}</span><strong>{a.title}</strong><small>{a.seconds}s</small></button></li>)}</ol>
    </div>
    <footer className="demo-foot"><span>← →　Chapter　　 Space　Pause　　 F　Fullscreen</span>{api.canRestore ? <button type="button" onClick={api.restore}>Return to my workspace　↗</button> : <Link to="/student">Open my workspace　↗</Link>}</footer>
  </main>
}
export function LaunchScreen(){
  const [failed,setFailed]=useState(false),[play,setPlay]=useState(false)
  const api=useContext(DirectorContext)!
  const src=`${import.meta.env.BASE_URL}film/on-ramp-launch.mp4`
  const available=__FILM_INCLUDED__&&!failed
  return <main id="main-content" className="launch-theatre">
    {play&&!failed?<video src={src} autoPlay controls playsInline onError={()=>setFailed(true)} onEnded={()=>api.start(false)} aria-label="On-Ramp launch film"/>:<div className="theatre-slate">
      <p className="mono">NEXT GENERATION FOUNDERS　 /　 LAUNCH FILM</p><Wordmark/><h1>Every idea deserves a way in.</h1>
      {available?<button onClick={()=>setPlay(true)}>Play film　▷</button>:<><p role="status">{failed?'This browser couldn’t play the film.':'The film isn’t in this copy.'}</p><button onClick={()=>api.start(false)}>Enter the live demo　→</button></>}
    </div>}
    <nav aria-label="Theatre controls"><button onClick={()=>void fullscreen()}>Fullscreen</button>{available&&<button onClick={()=>api.start(false)}>Skip to live product　→</button>}<Link to="/present">Guided demo</Link></nav>
  </main>
}
