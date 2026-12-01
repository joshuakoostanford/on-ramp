import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useId, useRef } from 'react'

export function AcademicClock({ calendarMonth }: { calendarMonth: number }) {
  const reduced = useReducedMotion()
  const hand = useRef<SVGLineElement>(null)
  const dial = useId().replaceAll(':','')
  const angle = useRef(calendarMonth * 30)
  useEffect(() => {
    const node = hand.current
    if (!node) return
    const target = calendarMonth * 30
    const delta = ((target - angle.current + 540) % 360) - 180
    const draw = (value: number) => {
      angle.current = ((value % 360) + 360) % 360
      node.setAttribute('transform', `rotate(${angle.current} 88 88)`)
    }
    if (reduced || !delta) { draw(target); return }
    const animation = animate(angle.current, angle.current + delta, {
      duration: .65, ease: [.2, .8, .2, 1], onUpdate: draw,
    })
    return () => animation.stop()
  }, [calendarMonth, reduced])
  return <figure className="station-clock" aria-hidden="true">
    <svg viewBox="0 0 176 176">
      <defs>
        <linearGradient id={`${dial}-bezel`} x1=".1" x2=".9" y1="0" y2="1" gradientUnits="objectBoundingBox">
          <stop stopColor="#f6faff"/><stop offset=".19" stopColor="#657582"/><stop offset=".33" stopColor="#e1e9ef"/><stop offset=".5" stopColor="#435360"/><stop offset=".77" stopColor="#aebdc7"/><stop offset="1" stopColor="#273540"/>
        </linearGradient>
        <radialGradient id={`${dial}-enamel`} cx=".33" cy=".2" r=".92">
          <stop stopColor="#537594"/><stop offset=".51" stopColor="#233e58"/><stop offset="1" stopColor="#101d2b"/>
        </radialGradient>
        <linearGradient id={`${dial}-crystal`} x1="0" y1="0" x2=".86" y2="1">
          <stop stopColor="#eff8ff" stopOpacity=".21"/><stop offset=".39" stopColor="#e3effb" stopOpacity=".04"/><stop offset=".41" stopColor="#f0f8ff" stopOpacity=".013"/><stop offset=".83" stopColor="#31455e" stopOpacity=".06"/><stop offset="1" stopColor="#abd0ef" stopOpacity=".23"/>
        </linearGradient>
      </defs>
      <circle cx="88" cy="89" r="83" fill="#080e13"/>
      <circle cx="88" cy="88" r="82" fill={`url(#${dial}-bezel)`}/>
      <circle cx="88" cy="88" r="78.5" fill={`url(#${dial}-enamel)`} stroke="#132231"/>
      <circle cx="88" cy="88" r="74" className="sim-dial-rim" />
      {Array.from({ length: 60 }, (_, i) => <line key={i} x1="88" x2="88" y1="15" y2="17.5"
        className="sim-dial-notch" transform={`rotate(${i * 6} 88 88)`} />)}
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="88" x2="88" y1="18" y2={i % 3 === 0 ? 35 : 28} className="clock-tick" transform={`rotate(${i * 30} 88 88)`} />
      ))}
      {['Jan', 'Apr', 'Jul', 'Oct'].map((label, i) => <text key={label} className="sim-dial-month"
        x={88 + Math.sin(Math.PI * i / 2) * 43} y={88 - Math.cos(Math.PI * i / 2) * 43}
        textAnchor="middle" dominantBaseline="central">{label}</text>)}
      <line ref={hand} x1="88" x2="88" y1="101" y2="41" className="clock-hand" transform={`rotate(${angle.current} 88 88)`} />
      <circle cx="88" cy="88" r="6" className="clock-center" />
      <circle cx="88" cy="88" r="2.8" fill={`url(#${dial}-bezel)`}/>
      <circle cx="88" cy="88" r="78" fill={`url(#${dial}-crystal)`} />
    </svg>
  </figure>
}
