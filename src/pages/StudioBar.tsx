import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { BrandLink } from '../ui/Workspaces'
import { IndexMenu } from '../ui/IndexMenu'
import { useDirector } from '../present/Director'
import type { RouteCode } from '../ui/RouteBullet'
import './studio-focus.css'

type StopLink = readonly [string, string]

export function StudioBar({ code, title, links, children }: {
  code: RouteCode; title: string; links?: readonly StopLink[]; children?: ReactNode
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  const { pathname } = useLocation()
  const demo = useDirector().canRestore
  const current = links?.find(([to]) => to.split('?')[0] === pathname.replace(/\/$/, ''))?.[1]
  useEffect(() => {
    const el = menu.current
    if (!el) return
    el.open = false
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !el.contains(event.target)) el.open = false
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [pathname])

  return <header className="studio-bar" data-code={code}>
    <div className="studio-identity"><BrandLink/><div className="studio-address"><small data-demo={demo}>{demo ? 'Sample workspace' : 'My workspace'}</small><h1>{title}</h1></div></div>
    <div className="studio-bar-tools">
      {children}
      {links && <details ref={menu} className="studio-stops" onKeyDown={event => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false
          event.currentTarget.querySelector('summary')?.focus()
        }
      }} onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
      }}>
        <summary aria-label={`Change view: ${current ?? title}`}>{current ?? 'Views'}</summary>
        <nav aria-label={title + ' stations'}>
          {links.map(([path, label]) => <NavLink key={path} to={path} end viewTransition onClick={() => { if (menu.current) menu.current.open = false }}>{label}</NavLink>)}
        </nav>
      </details>}
      <IndexMenu label="Workspaces"/>
    </div>
  </header>
}
