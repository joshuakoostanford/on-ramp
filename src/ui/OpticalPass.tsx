import { useId } from 'react'
import type { PointerEvent } from 'react'
import { workspaces } from './Workspaces'
import field from '../assets/pass-field.png?inline'
import optic from '../assets/pass-optic.png?inline'

const lanes = [0, -11, 8, -19, 15, -6]

export function OpticalPass({ slot = 0 }: { slot?: number }) {
  const id = 'pass-' + useId().replace(/:/g, '')
  const label = workspaces[slot].short
  const serial = String(slot + 1).padStart(2, '0')
  function inspect(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion:reduce)').matches) return
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--pitch', `${(.5 - (e.clientY - rect.top) / rect.height) * 24}deg`)
    e.currentTarget.style.setProperty('--yaw', `${((e.clientX - rect.left) / rect.width - .5) * 28}deg`)
  }
  return <div className="optical-pass" aria-hidden="true" onPointerMove={inspect}
    onPointerLeave={e => { e.currentTarget.style.removeProperty('--pitch'); e.currentTarget.style.removeProperty('--yaw') }}>
    <div className="pass-cast">
      <svg viewBox="0 0 440 240" focusable="false">
        <defs>
          <clipPath id={id+'-cut'}><path fillRule="evenodd" clipRule="evenodd" d="M31 10H409Q429 10 429 30V129a9 9 0 0 0 0 18v63q0 20-20 20H31q-20 0-20-20v-63a9 9 0 0 0 0-18V30q0-20 20-20ZM394 48a6 6 0 1 0-12 0 6 6 0 0 0 12 0Z"/></clipPath>
          <filter id={id+'-bend'} filterUnits="userSpaceOnUse" x="0" y="0" width="440" height="240" colorInterpolationFilters="sRGB">
            <feImage href={field} x="0" y="0" width="440" height="240" result="normal"/>
            <feDisplacementMap in="SourceGraphic" in2="normal" scale="32" xChannelSelector="R" yChannelSelector="G"/>
          </filter>
          <linearGradient id={id+'-lake'} x2=".9" y2="1" gradientUnits="objectBoundingBox">
            <stop stopColor="#f1f7fa"/><stop offset=".44" stopColor="#becfdc"/><stop offset=".74" stopColor="#eef4f8"/><stop offset="1" stopColor="#9bb2c5"/>
          </linearGradient>
        </defs>
        <g clipPath={`url(#${id}-cut)`}>
          <rect width="440" height="240" fill={`url(#${id}-lake)`}/>
          <g filter={`url(#${id}-bend)`}>
            <g key={slot} className="pass-tracks" fill="none" transform={`translate(0 ${lanes[slot]})`}>
              {Array.from({length: 18}, (_, i) =>
                <path key={i} d={`M-16 ${172+i*2.7}H88c58 0 86-85 148-85h51c50 0 77-66 166-66`}
                  stroke={i === 7 ? '#f7fcff' : i%3===0 ? '#52758e' : '#87a2b6'} strokeWidth={i===7?1.9:.85} />)}
            </g>
            <path d="M349 0v240" stroke="#57768f" strokeWidth="1.2" strokeDasharray="2 4"/>
          </g>
          <image href={optic} width="440" height="240"/>
          <g fill="#213448" fontFamily="Departure Mono, monospace" fontSize="8" letterSpacing="1">
            <text x="35" y="40">ON-RAMP</text><text x="35" y="207">NEXT GENERATION FOUNDERS</text>
            <text transform="translate(385 203) rotate(-90)">TRANSFER / {serial}</text>
          </g>
          <text key={label} className="pass-name" x="32" y="106" fill="#203448" fontFamily="Bricolage, sans-serif" fontWeight="550" fontSize="51" letterSpacing="-2.5">{label}</text>
          <g stroke="#456478">{Array.from({length:37},(_,i)=><path key={i} d={`M${37+i*7} 216v${i%4===0?-4:-2}`} strokeWidth=".7"/>)}</g>
        </g>
      </svg>
      <span className="pass-glint"/>
    </div>
  </div>
}
