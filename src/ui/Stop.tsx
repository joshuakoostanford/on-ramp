import type { HTMLAttributes } from 'react'

export type StopState = 'upcoming' | 'done' | 'current'

export function Stop({ state = 'upcoming', className = '', ...props }: HTMLAttributes<HTMLSpanElement> & { state?: StopState }) {
  return <span aria-hidden="true" {...props} className={`ui-stop ui-stop--${state} ${className}`} />
}
