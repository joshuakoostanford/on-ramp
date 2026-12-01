import { useId, useMemo, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { academicDate, blockLabels, continuityVerdict, MAX_MONTH, RECENT_SERVICE_MONTHS, teamDepartures, worldIds, worldNames } from '../../engine/simulator'
import type { Snapshot, World } from '../../engine/simulator'
import { Prov } from '../../ui/Prov'
import { ResourceLedger, shortDate } from './Network'
import { useSeen } from '../../ui/motion'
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
  const series = useMemo(()=>Object.fromEntries(worldIds.map(world=>[world,histories[world].map((_,m)=>{
    const v=continuityVerdict(histories[world],m)
    return {mentors:v.mentorsAfterDeparture,campuses:v.independent.length,reuse:v.reuseAfterDeparture}
  })])) as Record<World,Record<Metric,number>[]>,[histories])
  const ceiling = Math.max(1,...worldIds.flatMap(w=>series[w].map(v=>v[metric])))
  const x = (m:number) => 12+576*m/MAX_MONTH
  const y = (world:World,m:number) => 145-128*series[world][m][metric]/ceiling
  const path = (world:World) => series[world].slice(graduation).map((_,i)=>`${i===0?'M':'L'}${x(graduation+i)} ${y(world,graduation+i)}`).join(' ')
  const area = (world:World) => `${path(world)} L${x(MAX_MONTH)} 145 L${x(graduation)} 145Z`
  const shown = month<graduation ? MAX_MONTH : month
  const details=continuityVerdict(histories[record],month)
  return <section id="sim-verdict" className="outcome" tabIndex={-1} aria-labelledby="outcome-title">
    <header className="outcome-head"><h2 id="outcome-title">After graduation</h2><Prov kind="illustrative"/></header>
    <div className="outcome-control">
      <label><span className="sr-only">Compare outcome</span><select value={metric} onChange={e=>setMetric(e.currentTarget.value as Metric)}>
        {Object.entries(metrics).map(([key,label])=><option key={key} value={key}>{label}</option>)}
      </select></label>
      <button type="button" onClick={e=>change(e.currentTarget)}>Change scenario</button>
    </div>
    <div className="outcome-instrument">
      <dl className="outcome-readout" data-ahead={month<graduation?'':undefined} aria-label={`${metrics[metric]} at ${dateOf(shown)}`}>
        {worldIds.map(w=><div key={w} data-world={w}><dt>{worldNames[w]}</dt><dd>{series[w][shown][metric]}</dd></div>)}
      </dl>
      <p className="outcome-when mono">{month<graduation?`Projected · ${dateOf(shown)}`:dateOf(shown)}</p>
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
            setProbe(m>=graduation&&m<=MAX_MONTH?m:null)
          }} onPointerLeave={()=>setProbe(null)}>
          <defs><clipPath id={clip}><rect x="0" y="0" width={x(month)+1} height="160"/></clipPath>
            <clipPath id={clip+'w'}><rect className="outcome-wipe" x="0" y="-30" width="600" height="220"/></clipPath></defs>
          <path className="outcome-grid" d="M12 17H588 M12 59.7H588 M12 102.3H588"/>
          <path className="outcome-rule" d={`M12 145H588 M${x(graduation)} 9V145`}/>
          <g clipPath={`url(#${clip}w)`}>
          {worldIds.map(w=><g key={w} data-world={w}>{w==='onRamp'&&<path className="outcome-area" clipPath={`url(#${clip})`} d={area(w)}/>}
            <path className="outcome-path future" d={path(w)}/>
            <path className="outcome-path" clipPath={`url(#${clip})`} d={path(w)}/>
            {month>=graduation&&<circle cx={x(month)} cy={y(w,month)} r="4.2"/>}
            {probe!==null&&<circle className="outcome-probe-dot" cx={x(probe)} cy={y(w,probe)} r="3.4"/>}</g>)}
          </g>
          {Array.from({length:MAX_MONTH+1},(_,m)=><rect key={m} data-m={m} x={x(m)-288/MAX_MONTH} y="0" width={576/MAX_MONTH} height="160" fill="transparent"/>)}
          <path className="outcome-cursor" d={`M${x(month)} 4V153`}/>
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
      <p>{metric==='campuses'?`Counts locally led sites with a workshop in the last ${RECENT_SERVICE_MONTHS} months and no current stoppage.`:`Counts ${metric==='mentors'?'builders becoming mentors':'workshops using existing curriculum'} from ${dateOf(graduation)} onward.`}</p>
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
