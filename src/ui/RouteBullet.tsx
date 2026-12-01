export type RouteCode = 'A' | 'S' | 'C' | 'M' | 'O' | 'X' | 'D'

export function RouteBullet({ code, className = '' }: { code: RouteCode; className?: string }) {
  return <span className={`route-bullet route-code-${code} ${className}`} aria-hidden="true">{code}</span>
}

export function routeCode(pathname: string): RouteCode {
  switch (pathname.split('/')[1]) {
    case 'student': return 'S'
    case 'campus': return 'C'
    case 'mission': return 'M'
    case 'observatory': case 'finance': return 'O'
    case 'simulator': return 'X'
    case 'present': case 'launch': case 'film': return 'D'
    default: return 'A'
  }
}
