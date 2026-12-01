export type DiagramPoint = readonly [x: number, y: number]

export function octilinear(points: readonly DiagramPoint[]): DiagramPoint[] {
  const route: DiagramPoint[] = []
  for (const point of points) {
    const last = route.at(-1)
    if (last) {
      const dx = point[0] - last[0]
      const dy = point[1] - last[1]
      if (dx === 0 && dy === 0) continue
      if (dx && dy && Math.abs(dx) !== Math.abs(dy)) {
        const diagonal = Math.min(Math.abs(dx), Math.abs(dy))
        if (Math.abs(dx) > Math.abs(dy)) route.push([point[0] - Math.sign(dx) * diagonal, last[1]])
        else route.push([last[0], point[1] - Math.sign(dy) * diagonal])
      }
    }
    route.push(point)
  }
  return route
}

export function diagramPath(points: readonly DiagramPoint[], radius = 12): string {
  const route = octilinear(points)
  if (!route.length) return ''
  const parts = [`M${route[0].join(' ')}`]
  const moveToward = (from: DiagramPoint, to: DiagramPoint, limit: number): DiagramPoint => {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1])
    const t = Math.min(limit / length, .5)
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  }
  for (let i = 1; i < route.length - 1; i++) {
    const from = moveToward(route[i], route[i - 1], radius)
    const to = moveToward(route[i], route[i + 1], radius)
    parts.push(`L${from.join(' ')}Q${route[i].join(' ')} ${to.join(' ')}`)
  }
  if (route.length > 1) parts.push(`L${route[route.length - 1].join(' ')}`)
  return parts.join('')
}
