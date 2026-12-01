import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { RouteBullet } from '../ui/RouteBullet'
import type { RouteCode } from '../ui/RouteBullet'
import './studio-focus.css'

type StopLink = readonly [string, string]

export function StudioBar({ code, title, links, children }: {
  code: RouteCode; title: string; links?: readonly StopLink[]; children?: ReactNode
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  const { pathname } = useLocation()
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

  return <header className="studio-bar">
    <h1><RouteBullet code={code} />{title}</h1>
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
        <summary>Stations</summary>
        <nav aria-label={title + ' stations'}>
          {links.map(([path, label]) => <NavLink key={path} to={path} end onClick={() => { if (menu.current) menu.current.open = false }}>{label}</NavLink>)}
        </nav>
      </details>}
    </div>
  </header>
}
