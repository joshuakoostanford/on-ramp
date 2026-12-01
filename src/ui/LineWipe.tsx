import type { RouteCode } from './RouteBullet'

export function LineWipe({ code }: { code: RouteCode }) {
  return <div className={`line-wipe route-code-${code}`} aria-hidden="true"><span /><i /></div>
}
