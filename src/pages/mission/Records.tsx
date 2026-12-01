import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { summarize, workshopOffers } from '../../engine/allocator'
import { highlight, memoryKinds, memorySeed, searchMemory } from '../../engine/memory'
import type { MemoryDoc } from '../../engine/memory'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { Ticket, Timetable } from '../../ui/Ticket'
import { ConsoleHeading, Reading } from './Console'

const relationships: Record<string, { history: string; value: string; ask: string; goal: string; next: string }> = {
  Lovable: {
    history: 'The NGF midterm lists Lovable as its technology partner. No future credits are committed in this plan.',
    value: 'Students can try a first build. Lovable could hear where new builders get stuck, through opt-in feedback.',
    ask: 'Ask whether workshop credits could be reserved before dispatch.',
    goal: 'Keep credit availability from deciding who gets to build.',
    next: 'Confirm eligibility, expiry and the volume available for the next workshop.',
  },
  Replit: {
    history: 'Listed as a prospect. No relationship or contribution is confirmed.',
    value: 'Students could try a browser-based coding workflow. Replit could learn where beginners need better examples.',
    ask: 'Explore a starter template and workshop account terms.',
    goal: 'Offer a code route that works without a local install.',
    next: 'Test the public Starter plan against the workshop run sheet.',
  },
  Canva: {
    history: 'Listed as a prospect. No relationship or contribution is confirmed.',
    value: 'Students could prepare a clear project brief. Canva could hear which templates help first-time founders explain their work.',
    ask: 'Explore reusable briefing templates and eligibility for any education offering.',
    goal: 'Give first-time builders a format for showing what they made.',
    next: 'Check current terms and test a template with a facilitator.',
  },
  StreetCode: {
    history: 'Listed as a prospect. No relationship or contribution is confirmed.',
    value: 'Learners could find another place to keep building. StreetCode could review a workshop format for fit with its programs.',
    ask: 'Explore sharing facilitator materials or an optional referral path.',
    goal: 'Give participants a way to keep building after campus workshops.',
    next: 'Review public program information before proposing a conversation.',
  },
}

export function Partnerships() {
  const org = useOnRamp((state) => state.org)
  const mission = useOnRamp((state) => state.mission)
  const cohort = useOnRamp((state) => state.cohort)
  const campuses = useOnRamp((state) => state.campuses)
  const emit = useOnRamp((state) => state.emit)
  const [partnerName, setPartnerName] = useState(org.partners[0]?.name)
  const [draft, setDraft] = useState<'proposal' | 'impact'>('proposal')
  const partner = org.partners.find(({ name }) => name === partnerName) ?? org.partners[0]
  const entry = partner && relationships[partner.name]
  const plan = summarize(workshopOffers, mission.selected)
  const covered = workshopOffers.filter(({ id }) => plan.selected.includes(id))
  const documentTitle = draft === 'proposal' ? `${partner?.name ?? 'NGF'} / Sponsor proposal` : 'NGF / Impact brief'
  return <section>
    <div className="no-print"><ConsoleHeading label="Relationship desk" title="Partnership studio">Separate the partners on record from the conversations still to have.</ConsoleHeading></div>
    <div className="mc-workbench mc-partners">
      <div className="mc-stack no-print">
        <section className="mc-bank" aria-label="Relationship register">
          <header className="mc-bank-title"><h3>Relationship register</h3><span className="mono mc-muted">Local only</span></header>
          {org.partners.map(({ name, status }) => <button key={name} type="button" className="mc-list-switch" aria-pressed={partner?.name === name}
            onClick={() => { setPartnerName(name); emit('mission.partnership.inspected', 'mission', { name }) }}>
            <strong>{name}</strong><span>{status === 'documented' ? <Prov kind="documented" /> : 'Prospect · not committed'}</span>
          </button>)}
        </section>
        {entry && <section className="mc-bank mc-partner-file" aria-label="Relationship file">
          <header className="mc-bank-title"><h3>{partner.name}</h3><span className="mono mc-muted">Relationship file</span></header>
          <dl>{Object.entries({ 'On the record': entry.history, 'Mutual value': entry.value, 'Proposed ask': entry.ask, Objective: entry.goal, 'Next step': entry.next })
            .map(([key, value]) => <div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        </section>}
      </div>
      <section className="mc-export" aria-label="Printable draft">
        <div className="mc-export-toolbar no-print">
          <div className="mc-switches" role="group" aria-label="Draft type">
            {([['proposal', 'Sponsor proposal'], ['impact', 'Impact brief']] as const).map(([kind, label]) =>
              <button type="button" aria-pressed={draft === kind} key={kind} onClick={() => {
                setDraft(kind)
                emit('mission.partnership.draft.generated', 'mission', { kind, partner: partner?.name ?? null })
              }}>{label}</button>)}
          </div>
          <Button onClick={() => {
            emit('mission.partnership.draft.printed', 'mission', { kind: draft, partner: partner?.name ?? null })
            window.print()
          }}>Print draft</Button>
        </div>
        <Ticket number={`NGF-${draft === 'proposal' ? partner?.name.toUpperCase() ?? 'SPONSOR' : 'IMPACT'}`} title={documentTitle}>
          <p className="mono mc-ticket-status">Draft / not sent / no commitment</p>
          <p>{draft === 'proposal' ? entry?.ask ?? 'No proposed contribution on file.' : 'Results reported in the midterm, separate from the current demo plan.'}</p>
          {draft === 'proposal' && entry && <><p>{entry.history}</p><p>{entry.value}</p></>}
          <Timetable caption="NGF record" headings={['Measure', 'Reported']} rows={[
            ['Students reached (NGF team count)', <Reading kind="documented">300+</Reading>],
            ['Colleges reached', <Reading kind="documented">20+</Reading>],
            ['AI credits distributed', <Reading kind="documented">$5,000+</Reading>],
          ]} />
          <Timetable caption="Current demo state" headings={['Planning line', 'Current']} rows={[
            ['Active workshop plan', covered.length ? covered.map(({ name }) => name).join(' / ') : 'No workshops allocated'],
            ['Workshop slots in plan', <Reading>{plan.reach}</Reading>],
            ['AI credits reserved', <Reading>{plan.used.credits}</Reading>],
            ['Documented campus stops on file', <Reading kind="documented">{campuses.filter(({ status }) => status === 'documented-active').length}</Reading>],
            ['Students in the demo cohort', <Reading kind="synthetic">{cohort.length}</Reading>],
          ]} />
          <p className="mc-ticket-end">{draft === 'proposal' && entry ? `Next step: ${entry.next}` : 'Demo workshop slots are planning estimates, not attendance or outcomes.'}</p>
        </Ticket>
      </section>
    </div>
  </section>
}

function Highlight({ text, query }: { text: string; query: string }) {
  return <>{highlight(text, query).map(({ text, hit }, index) => hit ? <mark key={index}>{text}</mark> : text)}</>
}

export function Memory() {
  const [params, setParams] = useSearchParams()
  const memory = useOnRamp((state) => state.org.memory)
  const commit = useOnRamp((state) => state.commit)
  const emit = useOnRamp((state) => state.emit)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<MemoryDoc['kind'] | ''>('')
  const [writing, setWriting] = useState(false)
  const localSelection = useRef<string | null>(null)
  const docs = memory.length ? memory : memorySeed
  const results = searchMemory(filter ? docs.filter(({ kind }) => kind === filter) : docs, query)
  const requested = params.get('memory')
  const selected = results.find(({ id }) => id === requested) ?? results[0]

  useEffect(() => {
    if (requested === localSelection.current) return
    localSelection.current = requested
    setQuery('')
    setFilter('')
  }, [requested])

  function openRecord(id: string) {
    localSelection.current = id
    setParams({ memory: id })
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const title = String(fields.get('title') ?? '').trim()
    const body = String(fields.get('body') ?? '').trim()
    if (!title || !body) return
    const note: MemoryDoc = {
      id: crypto.randomUUID(), title, text: body, kind: fields.get('kind') as MemoryDoc['kind'], provenance: 'synthetic',
    }
    commit('mission.memory.note.saved', 'mission', { id: note.id, kind: note.kind }, ({ org }) =>
      ({ org: { ...org, memory: [...(org.memory.length ? org.memory : memorySeed), note] } }))
    setQuery('')
    setFilter('')
    openRecord(note.id)
    setWriting(false)
  }

  return <section>
    <ConsoleHeading label="Archive desk" title="Organizational memory">Keep the materials, decisions and handoff notes the next lead will need.</ConsoleHeading>
    <div className="mc-archive-search">
      <label><span className="mono">Find in the archive</span><input type="search" value={query}
        onChange={(event) => setQuery(event.target.value)} placeholder="Try facilitator, credits or Foothill" /></label>
      <label><span className="mono">Record type</span><select value={filter} onChange={(event) => {
        const kind = event.target.value as typeof filter
        setFilter(kind)
        emit('mission.memory.filtered', 'mission', { kind })
      }}><option value="">All records</option>{memoryKinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
      <Button onClick={() => setWriting((value) => !value)} aria-expanded={writing}>{writing ? 'Close note editor' : 'Add handoff note'}</Button>
    </div>
    <div className="mc-workbench mc-memory">
      <section className="mc-bank" aria-label="Archive results">
        <header className="mc-bank-title"><h3>File index</h3><span className="mono mc-muted">Local archive</span></header>
        {results.map((doc) => <button type="button" className="mc-file-row" key={doc.id} aria-pressed={selected?.id === doc.id} onClick={() => {
          openRecord(doc.id)
          emit('mission.memory.record.opened', 'mission', { id: doc.id })
        }}>
          <span className="mono mc-muted"><Highlight text={doc.kind} query={query} /></span>
          <strong><Highlight text={doc.title} query={query} /></strong><Prov kind={doc.provenance} />
        </button>)}
        {!results.length && <p className="mc-bank-note" role="status">No matching files. Try a different word or record type.</p>}
      </section>
      {writing ? <form onSubmit={save} className="mc-dossier mc-note">
        <p className="mono mc-kicker">Local demo record</p><h3>New handoff note</h3>
        <label>Title<input name="title" required maxLength={100} /></label>
        <label>Record type<select name="kind" defaultValue="Facilitator notes">{memoryKinds.map((kind) => <option key={kind}>{kind}</option>)}</select></label>
        <label>What should the next lead know?<textarea name="body" rows={4} required maxLength={1500} /></label>
        <p>Saved in this browser and marked synthetic. Leave personal information out.</p>
        <Button type="submit">Save note</Button>
      </form> : selected ? <article className="mc-dossier">
        <p className="mono mc-kicker"><Highlight text={selected.kind} query={query} /></p>
        <h3><Highlight text={selected.title} query={query} /></h3>
        <Prov kind={selected.provenance} />
        <p className="mc-file-body"><Highlight text={selected.text} query={query} /></p>
        <footer>{selected.provenance === 'documented' ? 'Source: NGF midterm materials, as summarized in the project record.' : 'Practice material. Not a record of a workshop or outcome.'}</footer>
      </article> : <div className="mc-dossier"><p>Choose a file to read it here.</p></div>}
    </div>
  </section>
}
