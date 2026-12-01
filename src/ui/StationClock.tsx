import { motion, useReducedMotion } from 'motion/react'

export function StationClock({ day, term }: { day: number; term: string }) {
  const reduced = useReducedMotion()
  return <figure className="station-clock">
    <svg viewBox="0 0 176 176" aria-hidden="true">
      <circle cx="88" cy="88" r="81" className="clock-face" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="88" x2="88" y1="18" y2={i % 3 === 0 ? 35 : 28} className="clock-tick" transform={`rotate(${i * 30} 88 88)`} />
      ))}
      <motion.line x1="88" x2="88" y1="101" y2="41" className="clock-hand" style={{ originX: '88px', originY: '88px' }}
        initial={false} animate={{ rotate: day * 30 }} transition={{ duration: reduced ? 0 : .65, ease: [.2, .8, .2, 1] }} />
      <circle cx="88" cy="88" r="6" className="clock-center" />
    </svg>
    <figcaption><span className="mono">Academic simulation / {term}</span><strong>Day {day}</strong></figcaption>
  </figure>
}
