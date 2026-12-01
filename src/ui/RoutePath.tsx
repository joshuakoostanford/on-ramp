import { motion, useReducedMotion } from 'motion/react'
import type { ComponentProps } from 'react'

type RoutePathProps = ComponentProps<typeof motion.path> & { draw?: boolean; duration?: number }

export function RoutePath({ draw = true, duration = 1, ...props }: RoutePathProps) {
  const reduced = useReducedMotion()
  return (
    <motion.path
      fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      initial={draw && !reduced ? { pathLength: 0 } : false}
      animate={{ pathLength: 1 }}
      transition={{ duration: draw && !reduced ? duration : 0, ease: [.2, .75, .25, 1] }}
      {...props}
    />
  )
}
