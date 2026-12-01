import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

export function ServiceNotice({ kind, children }: { kind: 'change' | 'restored'; children: ReactNode }) {
  const reduced = useReducedMotion()
  return <motion.aside className={`service-notice service-notice--${kind}`}
    initial={reduced ? false : { clipPath: 'inset(0 100% 0 0)' }} animate={{ clipPath: 'inset(0 0% 0 0)' }}
    transition={{ duration: .5, ease: [.2, .8, .2, 1] }} aria-live="polite">
    <span className="mono">{kind === 'change' ? 'Service change' : 'Service restored'}</span><div>{children}</div>
  </motion.aside>
}
