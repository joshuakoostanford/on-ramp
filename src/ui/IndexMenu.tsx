import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { workspaces } from './Workspaces'
import { OpticalPass } from './OpticalPass'
declare const __FILM_INCLUDED__: boolean

export function IndexMenu({ label = 'Index' }: { label?: string }) {
  const { pathname } = useLocation()
  const [selected, select] = useState(0)
  const [open, setOpen] = useState(false)
  const index = useRef<HTMLDialogElement>(null)
  const close = () => index.current?.close()
  return <>
    <button className="index-trigger" type="button" aria-haspopup="dialog" onClick={() => {
      select(Math.max(0, workspaces.findIndex(({slug})=>pathname.split('/')[1]===slug)))
      setOpen(true); index.current?.showModal()
    }}>
      {label} <svg viewBox="0 0 18 12" width="16" height="12" aria-hidden="true"><path d="M1 3h16M1 9h16" stroke="currentColor" fill="none"/></svg>
    </button>
    <dialog className="station-index" ref={index} onClose={()=>setOpen(false)} aria-labelledby="station-index-title" onClick={e => {if(e.target === index.current) close()}}>
      <div className="index-page">
        <header><h2 id="station-index-title">Workspaces</h2><button autoFocus type="button" onClick={close}>Close</button></header>
        {open && <div className="index-preview"><OpticalPass slot={selected}/></div>}
        <nav aria-label="Workspaces">{workspaces.map(({slug,title,action}, i) =>
          <NavLink key={slug} to={`/${slug}`} onPointerEnter={()=>select(i)} onFocus={()=>select(i)} onClick={close} style={{animationDelay:`${i * 22}ms`}}>
            <span>{title}</span><small>{action}</small>
          </NavLink>)}</nav>
        <footer><NavLink to="/present" onClick={close}>Guided demo</NavLink>{__FILM_INCLUDED__ && <NavLink to="/film" onClick={close}>Launch film</NavLink>}<CommandPalette onSelect={close}/></footer>
      </div>
    </dialog>
  </>
}
