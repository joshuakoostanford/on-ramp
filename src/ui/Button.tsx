import { useReducedMotion } from 'motion/react'
import type { ButtonHTMLAttributes, PointerEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type ButtonProps = { children: ReactNode; variant?: 'primary' | 'quiet'; className?: string; magnetic?: boolean } & (
  { to: string } | ({ to?: never } & ButtonHTMLAttributes<HTMLButtonElement>)
)

export function Button({ children, variant = 'primary', className = '', magnetic = false, ...props }: ButtonProps) {
  const reduced = useReducedMotion()
  const animated = magnetic && !reduced
  const classes = `ui-button ui-button--${variant} ${animated ? 'ui-button--magnetic' : ''} ${className}`
  const feedback = animated ? {
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (event.pointerType !== 'mouse') return
      const { clientX, clientY, currentTarget } = event
      const rect = currentTarget.getBoundingClientRect()
      currentTarget.style.setProperty('--pull-x', `${((clientX - rect.left) / rect.width - .5) * 11}px`)
      currentTarget.style.setProperty('--pull-y', `${((clientY - rect.top) / rect.height - .5) * 8}px`)
    },
    onPointerLeave(event: PointerEvent<HTMLElement>) {
      event.currentTarget.style.removeProperty('--pull-x')
      event.currentTarget.style.removeProperty('--pull-y')
    },
  } : {}
  if (props.to !== undefined) return <Link to={props.to} viewTransition className={classes} {...feedback}>{children}</Link>
  const { to: _to, type = 'button', ...buttonProps } = props
  return <button {...feedback} {...buttonProps} type={type} className={classes}>{children}</button>
}
