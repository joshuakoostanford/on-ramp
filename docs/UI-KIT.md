# On-Ramp UI kit

Use the system stylesheet in `src/ui/system.css`. Use Access sage, Ignite tan and Community green/cream for routes. Reserve signal for the current stop and vermilion for service interruptions.

| Primitive | Props | Use |
| --- | --- | --- |
| `RouteBullet` | `code: 'A' \| 'S' \| 'C' \| 'M' \| 'O' \| 'X' \| 'D'`, optional `className` | Pair the bullet with a station name. It is hidden from assistive technology. `routeCode(pathname)` returns a route’s bullet/color. |
| `SignBand` | `code`, `title`, optional `subtitle`, `actions`, `as: 'h1' \| 'h2'` | Station heading on an ink band. `as` defaults to `h1`. |
| `FlapBoard` | `text`, optional `className` | Split-flap display for short text. The uncapitalized string is available to screen readers; reduced motion skips the character flip. |
| `ServiceNotice` | `kind: 'change' \| 'restored'`, `children` | State the interruption and give the replacement route or step. Change notices use vermilion; restored notices use green. |
| `StationClock` | `day: number`, `term: string` | A simulation day and term, not a real calendar date. The hand advances with the simulated day. |
| `diagramPath(points, radius?)` | Array of `[x, y]`, optional corner radius (12 by default) | Turns station coordinates into straight and 45° segments with fillets. `octilinear(points)` returns the unrounded points. |
| `Ticket` | `number: string`, `title`, `children` | Printable document with a ticket identifier. Supply your own unique identifier. |
| `Timetable` | `caption`, `headings: string[]`, `rows: ReactNode[][]` | Printable, semantic table. Keep headings and row cells aligned. |
