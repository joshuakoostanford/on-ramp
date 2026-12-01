import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useOnRamp } from '../state/store'
import type { AppEvent } from '../state/store'

export function Ripple({ match }: { match?: (event: AppEvent) => boolean }) {
  const event = useOnRamp((state) => {
    if (!match) return state.events.at(-1)
    for (let i = state.events.length - 1; i >= 0; i--) {
      if (match(state.events[i])) return state.events[i]
    }
    return undefined
  })
  const reduced = useReducedMotion()
  return (
    <span className="ui-ripple" aria-hidden="true">
      <AnimatePresence initial={false}>
        {event && !reduced && (
          <motion.span key={event.id} initial={{ scale: .8, opacity: 1 }} animate={{ scale: 4.2, opacity: 0 }}
            exit={{ opacity: 0 }} transition={{ duration: .85, ease: 'easeOut' }} />
        )}
      </AnimatePresence>
    </span>
  )
}
