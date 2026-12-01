import type { ReactNode } from 'react'
import { Prov } from '../../ui/Prov'
import type { Provenance } from '../../ui/Prov'

export function Reading({ children, kind = 'illustrative' }: { children: ReactNode; kind?: Provenance }) {
  return <span className="mc-reading"><span>{children}</span> <Prov kind={kind} /></span>
}

export function ConsoleHeading({ title }: { title: string }) {
  return <header className="mc-heading">
    <h2>{title}</h2>
  </header>
}
