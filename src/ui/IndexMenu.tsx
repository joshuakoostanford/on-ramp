import { useRef, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { workspaces } from './Workspaces'
import { OpticalPass } from './OpticalPass'
declare const __FILM_INCLUDED__: boolean

export function IndexMenu({ label = 'Workspaces' }: { label?: string }) {
  const { pathname } = useLocation()
  const [selected, select] = useState(0)
  const [open, setOpen] = useState(false)
  const index = useRef<HTMLDialogElement>(null)
  const programTools = useRef<HTMLDetailsElement>(null)
  const close = () => index.current?.close()
  function workspaceLink({slug,title,action}:typeof workspaces[number],i:number){
    return <NavLink key={slug} viewTransition to={`/${slug}`} onPointerEnter={()=>select(i)} onFocus={()=>select(i)} onClick={close} style={{animationDelay:`${i*18}ms`}}>
      <span>{action}</span><small>{title}</small>
    </NavLink>
  }
  return <>
    <button className="index-trigger" type="button" aria-haspopup="dialog" onClick={() => {
      const active=workspaces.findIndex(({slug})=>pathname.split('/')[1]===slug)
      select(Math.max(0,active))
      if(programTools.current)programTools.current.open=active>=2
      setOpen(true); index.current?.showModal()
    }}>
      {label} <svg viewBox="0 0 18 12" width="16" height="12" aria-hidden="true"><path d="M1 3h16M1 9h16" stroke="currentColor" fill="none"/></svg>
    </button>
    <dialog className="station-index" ref={index} onClose={()=>setOpen(false)} aria-labelledby="station-index-title" onClick={e => {if(e.target === index.current) close()}}>
      <div className="index-page">
        <header><h2 id="station-index-title">Workspaces</h2><button autoFocus type="button" onClick={close}>Close</button></header>
        {open && <div className="index-preview"><OpticalPass slot={selected}/></div>}
        <nav aria-label="Workspaces">{workspaces.slice(0,2).map(workspaceLink)}
          <details className="program-tools" ref={programTools}><summary>NGF program tools</summary>
            {workspaces.slice(2).map((workspace,i)=>workspaceLink(workspace,i+2))}
          </details></nav>
        <footer><NavLink to="/present" viewTransition onClick={close}>Try a sample project</NavLink>{__FILM_INCLUDED__ && <NavLink to="/film" onClick={close}>Launch film</NavLink>}<CommandPalette onSelect={close}/></footer>
      </div>
    </dialog>
  </>
}
