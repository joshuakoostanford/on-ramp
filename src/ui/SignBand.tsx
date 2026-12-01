import type { ReactNode } from 'react'
import { RouteBullet } from './RouteBullet'
import type { RouteCode } from './RouteBullet'

export function SignBand({ code, title, subtitle, actions, as: Heading = 'h1' }: {
  code: RouteCode; title: string; subtitle?: string; actions?: ReactNode; as?: 'h1' | 'h2'
}) {
  return <header className="sign-band">
    <RouteBullet code={code} />
    <div className="sign-heading"><Heading>{title}</Heading>{subtitle && <p>{subtitle}</p>}</div>
    {actions && <div className="sign-actions">{actions}</div>}
  </header>
}
