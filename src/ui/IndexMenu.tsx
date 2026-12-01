import { useRef } from 'react'
import { NavLink } from 'react-router-dom'
import { CommandPalette } from './CommandPalette'
import { workspaces } from './Workspaces'

export function IndexMenu() {
  const index = useRef<HTMLDialogElement>(null)
  const close = () => index.current?.close()
  return <>
    <button className="index-trigger" type="button" aria-haspopup="dialog" onClick={() => index.current?.showModal()}>
      Index <svg viewBox="0 0 18 12" width="16" height="12" aria-hidden="true"><path d="M1 3h16M1 9h16" stroke="currentColor" fill="none"/></svg>
    </button>
    <dialog className="station-index" ref={index} aria-labelledby="station-index-title" onClick={e => {if(e.target === index.current) close()}}>
      <div className="index-page">
        <header><h2 id="station-index-title">Workspaces</h2><button autoFocus type="button" onClick={close}>Close</button></header>
        <nav aria-label="Workspaces">{workspaces.map(({slug,title}, i) =>
          <NavLink key={slug} to={`/${slug}`} onClick={close} style={{animationDelay:`${i * 32}ms`}}>
            <span>{title}</span><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 16 16 4M4 4h12v12" fill="none" stroke="currentColor"/></svg>
          </NavLink>)}</nav>
        <footer><NavLink to="/present" onClick={close}>Demo Mode</NavLink><NavLink to="/film" onClick={close}>Screening room</NavLink><CommandPalette onSelect={close}/></footer>
      </div>
    </dialog>
  </>
}
