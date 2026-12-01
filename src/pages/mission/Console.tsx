import type { ReactNode } from 'react'
import { Prov } from '../../ui/Prov'
import type { Provenance } from '../../ui/Prov'

export function Reading({ children, kind = 'illustrative' }: { children: ReactNode; kind?: Provenance }) {
  return <span className="mc-reading"><span>{children}</span> <Prov kind={kind} /></span>
}

export function ConsoleHeading({ label, title, children }: { label: string; title: string; children: ReactNode }) {
  return <header className="mc-heading">
    <div><p className="mono mc-kicker">{label}</p><h2>{title}</h2></div>
    <p>{children}</p>
  </header>
}
