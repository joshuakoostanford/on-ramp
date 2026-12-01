import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useRef } from 'react'

const format = new Intl.NumberFormat('en-US')

export function CountUp({ value, prefix = '' }: { value: number; prefix?: string }) {
  const root = useRef<HTMLSpanElement>(null)
  const visible = useInView(root, { once: true, amount: .8 })
  const reduced = useReducedMotion()
  const count = useMotionValue(value)
  const display = useTransform(count, (n) => `${prefix}${format.format(Math.round(n))}+`)

  useEffect(() => {
    if (!visible || reduced) return
    const animation = animate(count, [0, value], { duration: .67, ease: [.2, .8, .2, 1] })
    return () => animation.stop()
  }, [count, reduced, value, visible])

  return <span ref={root} className="count-value"><span className="sr-only">{prefix}{format.format(value)}+</span><motion.span aria-hidden="true">{display}</motion.span></span>
}
