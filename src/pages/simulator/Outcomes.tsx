import { useId, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { academicDate, blockLabels, continuityVerdict, MAX_MONTH, RECENT_SERVICE_MONTHS, teamDepartures, worldIds, worldNames } from '../../engine/simulator'
import type { Snapshot, World } from '../../engine/simulator'
import { ResourceLedger, shortDate } from './Network'
import { useSeen } from '../../ui/motion'
import { useGlide } from './useGlide'
import './outcomes.css'

const graduation = teamDepartures[teamDepartures.length - 1].month
const metrics = {mentors:'New mentors', campuses:'Locally led campuses', reuse:'Workshops reusing the kit'} as const
type Metric = keyof typeof metrics
const dateOf = (m:number) => shortDate.format(academicDate(m).date)

export function Outcomes({month,histories,sponsor,scrubber,change}: {
  month:number; histories:Record<World,Snapshot[]>; sponsor?:number; scrubber?:ReactNode; change:(origin:HTMLButtonElement)=>void
}) {
  const [metric,setMetric] = useState<Metric>('mentors')
  const [record,setRecord] = useState<World>('onRamp')
  const clip = useId().replaceAll(':','')
  const [chart,seen] = useSeen<HTMLDivElement>()
  const [probe,setProbe] = useState<number|null>(null)
  const series = useMemo(()=>Object.fromEntries(worldIds.map(world=>[world,(()=>{ let mentors=0, reuse=0
    return histories[world].map((snapshot,m)=>{
      mentors+=snapshot.flow.mentorsTrained; reuse+=snapshot.flow.reused
      return {mentors,reuse,campuses:continuityVerdict(histories[world],m).independent.length}
    })})()])) as Record<World,Record<Metric,number>[]>,[histories])
  const ceiling = Math.max(1,...worldIds.flatMap(w=>series[w].map(v=>v[metric])))
  const x = (m:number) => 12+576*m/MAX_MONTH
  const y = (world:World,m:number) => 145-128*series[world][m][metric]/ceiling
  const path = (world:World) => series[world].map((_,i)=>`${i===0?'M':'L'}${x(i)} ${y(world,i)}`).join(' ')
  const area = (world:World) => `${path(world)} L${x(MAX_MONTH)} 145 L${x(0)} 145Z`
  const shown = month===0 ? MAX_MONTH : month
  const t = useGlide(month)
  const at = (world:World,m:number) => { const a=Math.floor(m), b=Math.min(MAX_MONTH,a+1); return series[world][a][metric]+(series[world][b][metric]-series[world][a][metric])*(m-a) }
  const yt = (world:World,m:number) => 145-128*at(world,m)/ceiling
  const read = month===0 ? MAX_MONTH : t
  const lead = Math.round(at('onRamp',read))-Math.round(at('baseline',read))
  const details=continuityVerdict(histories[record],month)
  return <section id="sim-verdict" className="outcome" tabIndex={-1} aria-labelledby="outcome-title">
    <h2 id="outcome-title" className="sr-only">After graduation</h2>
    <div className="outcome-control">
      <label><span className="sr-only">Compare outcome</span><select value={metric} onChange={e=>setMetric(e.currentTarget.value as Metric)}>
        {Object.entries(metrics).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <button type="button" onClick={e=>change(e.currentTarget)}>Change scenario</button>
    </div>
    <div className="outcome-instrument">
      <dl className="outcome-readout" data-ahead={month===0?'':undefined} aria-label={`${metrics[metric]} at ${dateOf(shown)}`}>
        {worldIds.map(w=><div key={w} data-world={w}><dt>{worldNames[w]}</dt><dd>{Math.round(at(w,read))}</dd></div>)}
      </dl>
      <p className="outcome-when"><b data-up={lead>0||undefined}>{lead>0?'▲':lead<0?'▼':''} {Math.abs(lead)} {lead<0?'fewer':'more'} with On-Ramp</b><span>{dateOf(shown)}</span></p>
      <div className="outcome-chart" ref={chart} data-seen={seen}
        onPointerMove={e=>{
          if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion:reduce)').matches)return
          const box=e.currentTarget.getBoundingClientRect(), el=e.currentTarget
          el.style.setProperty('--ry',((e.clientX-box.left)/box.width-.5)*26+'deg')
          el.style.setProperty('--rx',(.5-(e.clientY-box.top)/box.height)*14+'deg')
        }} onPointerLeave={e=>{e.currentTarget.style.removeProperty('--ry');e.currentTarget.style.removeProperty('--rx')}}>
        <div className="outcome-3d">
        <i className="outcome-floor" aria-hidden="true"/>
        {[6,5,4,3,2,1].map(k=><svg key={k} className="outcome-depth" aria-hidden="true" data-motion="own" style={{'--z':k} as CSSProperties} viewBox="0 0 600 160" preserveAspectRatio="none">
          {worldIds.map(w=><path key={w} data-world={w} className="outcome-path" clipPath={`url(#${clip})`} d={path(w)}/>)}
        </svg>)}
        <svg aria-hidden="true" data-motion="own" viewBox="0 0 600 160" preserveAspectRatio="none"
          onPointerMove={e=>{
            if(e.pointerType==='touch')return
            const m=Number((e.target as Element).getAttribute('data-m')??NaN)
            setProbe(m>=0&&m<=MAX_MONTH?m:null)
          }} onPointerLeave={()=>setProbe(null)}>
          <defs><clipPath id={clip}><rect x="0" y="-20" width={x(t)+1} height="200"/></clipPath>
            <linearGradient id={clip+'g'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4fa5ff" stopOpacity=".42"/><stop offset="1" stopColor="#4fa5ff" stopOpacity="0"/></linearGradient>
            <clipPath id={clip+'w'}><rect className="outcome-wipe" x="0" y="-30" width="600" height="220"/></clipPath></defs>
          <path className="outcome-grid" d="M12 17H588 M12 59.7H588 M12 102.3H588"/>
          <path className="outcome-rule" d={`M12 145H588 M${x(graduation)} 9V145`}/>
          <g clipPath={`url(#${clip}w)`}>
          {worldIds.map(w=><g key={w} data-world={w}>{w==='onRamp'&&<path className="outcome-area" style={{fill:`url(#${clip}g)`}} clipPath={`url(#${clip})`} d={area(w)}/>}
            <path className="outcome-path future" d={path(w)}/>
            <path className="outcome-path" clipPath={`url(#${clip})`} d={path(w)}/>
            {t>0&&<>{w==='onRamp'&&<circle className="outcome-halo" cx={x(t)} cy={yt(w,t)} r="4.2"/>}<circle cx={x(t)} cy={yt(w,t)} r="4.2"/></>}
            {probe!==null&&<circle className="outcome-probe-dot" cx={x(probe)} cy={y(w,probe)} r="3.4"/>}</g>)}
          </g>
          {Array.from({length:MAX_MONTH+1},(_,m)=><rect key={m} data-m={m} x={x(m)-288/MAX_MONTH} y="0" width={576/MAX_MONTH} height="160" fill="transparent"/>)}
          <path className="outcome-cursor" d={`M${x(t)} 4V153`}/>
          {probe!==null&&<path className="outcome-probe" d={`M${x(probe)} 4V153`}/>}
        </svg>
        {probe!==null&&<div className="outcome-probe-chip" aria-hidden="true" style={{left:`${x(probe)/6}%`}} data-side={probe>MAX_MONTH*.8?'left':'right'}>
          {worldIds.map(w=><b key={w} data-world={w}>{series[w][probe][metric]}</b>)}<span>{dateOf(probe)}</span>
        </div>}
        </div>
        <div className="outcome-dates"><span>{dateOf(0)}</span><span>Graduation</span><span>{dateOf(MAX_MONTH)}</span></div>
      </div>
    </div>
    {scrubber}
    <div className="outcome-meta">
      {sponsor!==undefined&&<span>Sponsor cash · ${sponsor.toLocaleString('en-US')}/year in both futures{sponsor?' (override)':''}.</span>}
    </div>
    <details className="outcome-record"><summary>Inspect model</summary>
      <label>Scenario <select aria-label="Scenario" value={record} onChange={e=>setRecord(e.currentTarget.value as World)}>{worldIds.map(w=><option key={w} value={w}>{worldNames[w]}</option>)}</select></label>
      <p>{metric==='campuses'?`Counts locally led sites with a workshop in the last ${RECENT_SERVICE_MONTHS} months and no current stoppage.`:`Counts ${metric==='mentors'?'builders becoming mentors':'workshops using existing curriculum'} since ${dateOf(0)}.`}</p>
      <details><summary>Campus workshop history</summary><ul className="sim-handover-register">
        {details.campusService.map(c=><li key={c.id}><strong>{c.name}</strong><span>{c.staffing}{c.host?` · ${c.host}`:''}</span>
          <span>{c.lastHandover===null?'No completed handover':`Handover: ${dateOf(c.lastHandover)}`}</span>
          <span>{c.lastLocalWorkshop===null?'No locally delivered workshop':`Local workshop: ${dateOf(c.lastLocalWorkshop)}${c.recent?' · Recent service':''}`}</span>
          <span>Current limit: {c.limit?blockLabels[c.limit]:'None'}</span><span>{c.workshops} workshops to date</span></li>)}
      </ul></details>
      <details><summary>Resources and constraints</summary><ResourceLedger history={histories[record]} month={month} label={worldNames[record]}/>
        <ul>{details.interventions.map(r=><li key={r}>{r}</li>)}</ul>
      </details>
    </details>
  </section>
}
