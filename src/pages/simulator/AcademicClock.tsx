import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

export function AcademicClock({ calendarMonth }: { calendarMonth: number }) {
  const reduced = useReducedMotion()
  const hand = useRef<SVGLineElement>(null)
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
      <circle cx="88" cy="88" r="81" className="clock-face" />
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
    </svg>
  </figure>
}
