import { useId } from 'react'
import { MAX_MONTH } from '../../engine/simulator'
import { useGlide } from './useGlide'

export function MonthLens({ label, month, date, seek }: {
  label: string; month: number; date: string; seek: (month: number) => void
}) {
  const id = 'ruler-' + useId().replaceAll(':','')
  const width = 960, x = useGlide(month) / MAX_MONTH * width
  return <div className="month-lens">
    <svg aria-hidden="true" viewBox={'-24 0 1008 38'} preserveAspectRatio="none">
      <defs>
        <path id={id+'-ticks'} d={Array.from({length:MAX_MONTH*4+1},(_,i) =>
          `M${i/(MAX_MONTH*4)*width} 24v-${i%12===0?13:i%4===0?9:4}`
        ).join(' ')}/>
        <clipPath id={id+'-window'}><rect x={x-22} y="4" width="44" height="28" rx="12"/></clipPath>
        <linearGradient id={id+'-rim'} x1="0" x2=".15" y1="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".94"/><stop offset=".16" stopColor="#d8eeff" stopOpacity=".6"/>
          <stop offset=".53" stopColor="#79a6c8" stopOpacity=".28"/><stop offset=".87" stopColor="#344f6d" stopOpacity=".66"/>
          <stop offset="1" stopColor="#c7e8ff"/>
        </linearGradient>
      </defs>
      <path d={`M0 24H${width}`} stroke="currentColor" opacity=".44"/>
      <use href={'#'+id+'-ticks'} stroke="currentColor" opacity=".58"/>
      <g clipPath={`url(#${id}-window)`}>
        <rect x={x-22} y="4" width="44" height="28" fill="var(--ruler-bed)"/>
        <g transform={`translate(${x} 24) scale(1.85 1.45) translate(${-x} -24)`}><use href={'#'+id+'-ticks'} stroke="currentColor"/></g>
        <rect x={x-22} y="4" width="44" height="28" rx="12" fill={`url(#${id}-rim)`} stroke="#c6dfef" strokeWidth="2"/>
        <path d={`M${x} 11v14`} stroke="var(--ruler-line)" strokeWidth="2.5"/>
      </g>
    </svg>
    <input type="range" min="0" max={MAX_MONTH} step="1" value={month} aria-label={label} aria-valuetext={date}
      onChange={e=>seek(e.currentTarget.valueAsNumber)}/>
  </div>
}
