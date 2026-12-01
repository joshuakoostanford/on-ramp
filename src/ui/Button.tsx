import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

type ButtonProps = { children: ReactNode; variant?: 'primary' | 'quiet'; className?: string } & (
  { to: string } | ({ to?: never } & ButtonHTMLAttributes<HTMLButtonElement>)
)

export function Button({ children, variant = 'primary', className = '', ...props }: ButtonProps) {
  const classes = `ui-button ui-button--${variant} ${className}`
  if (props.to !== undefined) return <Link to={props.to} className={classes}>{children}</Link>
  const { to: _to, type = 'button', ...buttonProps } = props
  return <button {...buttonProps} type={type} className={classes}>{children}</button>
}
