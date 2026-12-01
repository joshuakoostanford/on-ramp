import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useOnRamp } from '../state/store'
import { Prov } from './Prov'

export function Notebook(){
  const dialog=useRef<HTMLDialogElement>(null)
  const events=useOnRamp(s=>s.events),clock=useOnRamp(s=>s.clock.simDay)
  const [confirm,setConfirm]=useState(false),[notice,setNotice]=useState('')
  return <>
    <footer className="local-foot"><span>On-Ramp <b>/</b> Next Generation Founders</span><nav aria-label="Workspace tools"><Link to="/finance">Financial Lab</Link><Link to="/launch">Launch theatre</Link><button onClick={()=>{setNotice('');setConfirm(false);dialog.current?.showModal()}}>Local notebook　↗</button></nav></footer>
    <dialog ref={dialog} className="local-book paper" aria-labelledby="notebook-title"><div className="book-header"><span className="mono">Device copy　/　Day {clock}</span><button autoFocus onClick={()=>dialog.current?.close()}>Close　×</button></div>
      <h2 id="notebook-title">Local notebook</h2><p>This browser keeps the work. Nothing is sent to a campus, sponsor, or another device. Save a copy before clearing site data.</p>
      <div className="book-actions"><button onClick={()=>{useOnRamp.getState().exportState();setNotice('JSON copy prepared for download.')}}>Export workspace JSON　↓</button><button onClick={()=>setConfirm(true)}>Reset to demo data</button></div>
      {confirm&&<div className="book-warning" role="group" aria-label="Confirm workspace reset"><p>Replace this workspace with Maya’s sample? Unexported work in this copy will be lost.</p><button onClick={()=>{useOnRamp.getState().resetDemo();setConfirm(false);setNotice('Sample workspace restored.')}}>Replace this copy</button><button onClick={()=>setConfirm(false)}>Keep my work</button></div>}
      <p role="status">{notice}</p>
      <details><summary>What the labels mean</summary><dl className="book-key">
        <div><dt><Prov kind="documented"/></dt><dd>NGF’s published material or the team’s original project record. The public site lists 200+ students; the team count is 300+.</dd></div>
        <div><dt><Prov kind="projected"/></dt><dd>The year-one financial statement. Grants, sponsorships and credits in this budget are projections, not awards.</dd></div>
        <div><dt><Prov kind="synthetic"/></dt><dd>Maya, NightShift, the example cohort and demo feedback are fictional. They are not evidence of measured impact.</dd></div>
        <div><dt><Prov kind="illustrative"/></dt><dd>Scenario choices and model outputs. Change assumptions before drawing conclusions.</dd></div>
      </dl><p><a href="https://nextgenerationfounders.org/" target="_blank" rel="noreferrer">NGF site ↗</a>　<a href="https://github.com/jkdreamr/urbanst133midterm" target="_blank" rel="noreferrer">Original project materials ↗</a></p></details>
      <details><summary>Continuity diagram</summary><a href={`${import.meta.env.BASE_URL}press/continuity-figure.svg`} target="_blank" rel="noreferrer"><img loading="lazy" src={`${import.meta.env.BASE_URL}press/continuity-figure.svg`} alt="Illustrative: the graduate returns as a mentor for the next workshop. Open full diagram."/></a></details>
      <details><summary>Activity register · {events.length}</summary>{events.length?<ol className="book-log">{events.slice(-24).reverse().map(e=><li key={e.id}><span className="mono">Day {e.t} / {e.source}</span><strong>{e.type.split('.').join(' › ')}</strong></li>)}</ol>:<p>No activity yet. Finish a step in Student Studio to start the register.</p>}</details>
    </dialog>
  </>
}
