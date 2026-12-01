import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { KeyboardEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { environments } from '../data/environments'
import { toolById } from '../data/tools'
import { searchItems } from '../engine/search'
import type { SearchItem } from '../engine/search'
import { isFreshStudent, useOnRamp } from '../state/store'
import { Prov } from './Prov'
import type { Provenance } from './Prov'

type Entry = SearchItem & { provenance?: Provenance }
declare const __FILM_INCLUDED__: boolean
const stationEntries: Entry[] = [
  { id: 'home', title: 'Landing', category: 'Station', to: '/', detail: 'Return to the first stop' },
  ...environments.filter(({path})=>__FILM_INCLUDED__ || (path!=='/film' && path!=='/launch')).map(({ path, title, description, label }) => ({
    id: path, title: path === '/film' ? 'Launch film' : title, category: 'Station', to: path, detail: description, keywords: label,
  })),
]

const target = (path: string, key: string, value: string) => `${path}?${new URLSearchParams({ [key]: value })}`

export function CommandPalette({onSelect}: {onSelect?:()=>void}) {
  const [open, setOpen] = useState(false)
  const [closing, setClosing] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const campuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const student = useOnRamp((state) => state.student)
  const fresh = useOnRamp(isFreshStudent)
  const memory = useOnRamp((state) => state.org.memory)
  const partners = useOnRamp((state) => state.org.partners)
  const entries: Entry[] = [
    ...stationEntries,
    ...campuses.map(({ id, name, city, status }): Entry => ({
      id: `campus-${id}`, title: name, category: 'Campus', to: target('/mission', 'campus', id),
      detail: city ?? 'Planned workshop · location not verified', provenance: status === 'documented-active' || status === 'planned' ? 'documented' : undefined,
    })),
    ...[student.profile, ...cohort.filter(({ id }) => id !== student.profile.id)].map(({ id, name, provenance }): Entry => ({
      id: `student-${id}`, title: name, category: 'Student', to: fresh && id === student.profile.id ? '/present' : target(id === student.profile.id ? '/student' : '/campus/cohort', 'student', id), provenance,
    })),
    { id: student.project.id, title: student.project.name, category: fresh ? 'Sample project' : 'Project', to: fresh ? '/present' : '/student/build', provenance: student.project.provenance },
    ...Array.from(new Set([...student.tools, ...partners.filter(({ status }) => status === 'documented').map(({ name }) => name.toLowerCase())])).map((id): Entry => ({
      id: `tool-${id}`, title: toolById(id)?.name ?? id, category: 'Tool', to: target('/student/tools', 'tool', id),
    })),
    ...memory.map(({ id, title, text }): Entry => ({
      id: `memory-${id}`, title, category: 'Memory', to: target('/mission', 'memory', id), keywords: text,
    })),
  ]
  const results = searchItems(entries, query).slice(0, 10)
  const selected = Math.min(active, results.length - 1)

  function show() {
    if (dialog.current?.open) return
    setQuery('')
    setActive(0)
    setClosing(false)
    dialog.current?.showModal()
    setOpen(true)
    input.current?.focus()
  }

  useEffect(() => {
    function onShortcut(event: globalThis.KeyboardEvent) {
      if ((!event.metaKey && !event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      show()
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  useEffect(() => {
    if (open && selected >= 0) document.getElementById(`search-option-${selected}`)?.scrollIntoView({ block: 'nearest' })
  }, [open, selected])

  function select(entry: SearchItem) {
    setClosing(true)
    onSelect?.()
    navigate(entry.to)
  }

  function onKeys(event: KeyboardEvent<HTMLInputElement>) {
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && results.length) {
      event.preventDefault()
      setActive((selected + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length)
    }
    if (event.key === 'Enter' && selected >= 0) {
      event.preventDefault()
      select(results[selected])
    }
  }

  return (
    <>
      <button type="button" className="palette-trigger mono" onClick={show} aria-label="Search On-Ramp" aria-haspopup="dialog" aria-expanded={open} aria-keyshortcuts="Meta+K Control+K">Search <kbd>⌘K</kbd></button>
      {createPortal(<dialog ref={dialog} className={`command-palette paper ${closing ? 'palette-closing' : ''}`} aria-labelledby="palette-title"
        onCancel={(event) => { event.preventDefault(); setClosing(true) }}
        onClose={() => { setOpen(false); setClosing(false) }}
        onClick={(event) => { if (event.target === event.currentTarget) setClosing(true) }}
        onAnimationEnd={(event) => { if (event.target === event.currentTarget && closing) dialog.current?.close() }}>
        <div className="palette-inner">
          <header className="palette-head mono"><h2 id="palette-title">Search On-Ramp</h2><button onClick={() => setClosing(true)} aria-label="Close search" type="button"><kbd>Esc</kbd></button></header>
          <label className="sr-only" htmlFor="palette-query">Search On-Ramp</label>
          <input ref={input} id="palette-query" type="text" role="combobox" value={query} autoComplete="off"
            placeholder="Campus, person or tool"
            aria-expanded={open} aria-controls="palette-results" aria-autocomplete="list"
            aria-activedescendant={selected >= 0 ? `search-option-${selected}` : undefined}
            onChange={(event) => { setQuery(event.target.value); setActive(0) }} onKeyDown={onKeys} />
          <ul className="palette-results" id="palette-results" role="listbox" aria-label="Search results">
            {results.map((entry, index) => (
              <li key={entry.id} id={`search-option-${index}`} role="option" aria-selected={index === selected}
                onMouseDown={(event) => event.preventDefault()} onClick={() => select(entry)}>
                <span className="palette-dot" aria-hidden="true" />
                <span className="palette-title">{entry.title}</span>
                {entry.provenance && <Prov kind={entry.provenance} />}
                <span className="palette-category mono">{entry.category}</span>
              </li>
            ))}
          </ul>
          {!results.length && <p className="palette-empty" role="status">No matches. Try another name or tool.</p>}
          <footer className="palette-foot mono"><span><kbd>↑ ↓</kbd> Move</span><span><kbd>↵</kbd> Open</span></footer>
        </div>
      </dialog>, document.body)}
    </>
  )
}
