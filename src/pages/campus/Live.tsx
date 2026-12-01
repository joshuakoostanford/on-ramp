import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import QRCode from 'qrcode'
import { clockDisplay } from '../../engine/workshopComposer'
import type { LiveParticipant, LiveSession } from '../../state/slices/campus'
import { rosterMatches } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { SignBand } from '../../ui/SignBand'
import { Timetable } from '../../ui/Ticket'
import { checkInCampusParticipant, openCampusWorkshop } from './commands'

function DemoQR() {
  const configured = import.meta.env.VITE_DEMO_URL as string | undefined
  const url = configured && /^https?:\/\/[^\s]+$/.test(configured) ? configured : null
  const [qr, setQr] = useState('')
  useEffect(() => {
    if (!url) return
    let mounted = true
    QRCode.toDataURL(url, { margin: 2, width: 192 }).then((image) => { if (mounted) setQr(image) }).catch(() => {})
    return () => { mounted = false }
  }, [url])
  return qr && url ? <div className="campus-qr">
    <img alt="QR code for the hosted On-Ramp demo" src={qr} width="120" height="120" />
    <div><strong>Open the demo</strong><p>{url}</p><p>Viewing the demo does not join this room.</p></div>
  </div> : <p className="live-offline">Use local sign-in. No connection is needed.</p>
}

function LiveRoom({ session, exit }: { session: LiveSession; exit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [now, setNow] = useState(Date.now)
  const [name, setName] = useState('')
  const [choosing, setChoosing] = useState(false)
  const [person, setPerson] = useState(session.participants[0]?.id ?? '')
  const campusName = useOnRamp((s) => s.campuses.find(({ id }) => id === session.campusId)?.name)
  const cohort = useOnRamp((s) => s.cohort)
  const commit = useOnRamp((s) => s.commit)
  const module = session.program.modules[session.index]
  const active = session.participants.find(({ id }) => id === person)
  const matches = name.trim() ? rosterMatches(cohort, session.campusId, name) : []
  const remaining = session.startedAt === null ? session.remaining : Math.max(0, session.remaining - Math.floor(Math.max(0, now - session.startedAt) / 1000))
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close() }, [])
  useEffect(() => {
    if (session.startedAt === null || remaining === 0) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [session.startedAt, remaining === 0])

  function change(type: string, update: Partial<LiveSession>, participantId?: string) {
    commit(type, 'campus', { campusId: session.campusId, stop: module.id, participantId: participantId ?? null },
      () => ({ campusLive: { ...session, ...update } }))
  }

  function join(rosterId?: string) {
    const id = checkInCampusParticipant(name, rosterId)
    if (!id) return
    setPerson(id)
    setName('')
    setChoosing(false)
  }

  function updateLearner(field: 'project' | 'nextStep' | 'completed', value: string | string[]) {
    if (!active) return
    if (field === 'project' && typeof value === 'string' && value !== active.project) {
      commit('campus.live.project.showcased', 'campus', { campusId: session.campusId, participantId: active.id, visible: Boolean(value) }, ({ cohort }) => ({
        campusLive: { ...session, participants: session.participants.map((p) => p.id === active.id ? { ...p, project: value } : p) },
        cohort: value ? cohort.map((p) => p.id === active.id && p.stage === 'attended' ? { ...p, stage: 'first-project' } : p) : cohort,
      }))
      return
    }
    if (field !== 'project' && value !== active[field]) {
      change(field === 'completed' ? 'campus.live.exercise.completed' : 'campus.live.next-step.saved',
        { participants: session.participants.map((p): LiveParticipant => p.id === active.id ? { ...p, [field]: value } : p) }, active.id)
    }
  }

  return <dialog className="campus-live" aria-label="Live workshop" ref={dialog} onCancel={(e) => { e.preventDefault(); exit() }}>
    <SignBand code="C" title="Live workshop" subtitle={campusName} actions={<Button variant="quiet" onClick={exit}>Leave screen / Esc</Button>} />
    <div className="live-body">
      <div className="live-board">
        <p className="mono"><span className="live-dot" /> {session.closed ? 'Session closed' : 'On the floor'} <Prov kind="illustrative" /></p>
        {session.host && <p>Facilitator: {session.host.name} <Prov kind={session.host.provenance} /></p>}
        <h2><FlapBoard text={session.closed ? 'Workshop complete' : module.title} /></h2>
        <div className="live-timer"><strong className="mono" aria-label={remaining + ' seconds remaining'}>{clockDisplay(remaining)}</strong>
          {!session.closed && <Button variant="quiet" disabled={!remaining} onClick={() => {
            const instant = Date.now()
            setNow(instant)
            change(session.startedAt === null ? 'campus.live.timer.started' : 'campus.live.timer.paused',
              session.startedAt === null ? { startedAt: instant } : { startedAt: null, remaining })
          }}>{session.startedAt === null || remaining === 0 ? 'Start timer' : 'Pause timer'}</Button>}
        </div>
        <p>{session.closed ? session.program.followUp : module.exercise}</p>
        {!session.closed && <Button onClick={() => {
          const next = session.program.modules[session.index + 1]
          if (next) change('campus.live.agenda.advanced', { index: session.index + 1, remaining: next.minutes * 60, startedAt: null })
          else change('campus.live.closed', { closed: true, startedAt: null, remaining })
        }}>{session.index + 1 === session.program.modules.length ? 'Close workshop' : 'Next exercise →'}</Button>}
      </div>
      <aside className="live-agenda">
        <h3 className="mono">Agenda <Prov kind="illustrative" /></h3>
        <ol className="campus-tracklist">{session.program.modules.map((stop, index) => <li key={stop.id}
          aria-current={index === session.index ? 'step' : undefined} className={index < session.index ? 'track-passed' : ''}>
          <span className="track-disc" /><span>{stop.title}</span><span className="mono">{stop.minutes} min</span>
        </li>)}</ol>
        <DemoQR />
      </aside>
      <section className="live-participants">
        <h3 className="mono">Local sign-in / {session.participants.length} participants <Prov kind="synthetic" /></h3>
        <p>Entries stay in this browser. Other devices cannot join this room.</p>
        {!session.closed && <form className="campus-fields" onSubmit={(e) => {
          e.preventDefault()
          if (matches.length) setChoosing(true)
          else join()
        }}>
          <div className="campus-inline">
            <input aria-label="Participant name" placeholder="Participant name" required maxLength={48} value={name}
              onChange={(e) => { setName(e.target.value); setChoosing(false) }} />
            <Button variant="quiet" type="submit">Join locally</Button>
          </div>
          {choosing && <div className="campus-inline" role="group" aria-label="Choose a roster identity">
            {matches.map((row, index) => <Button key={row.id} variant="quiet" onClick={() => join(row.id)}>
              Check in {row.name} ({session.participants.some(({ id }) => id === row.id) ? 'already here' : row.stage === 'registered' ? 'registered' : 'on roster'}
              {matches.length > 1 ? ' · entry ' + (index + 1) : ''}) {matches.length > 1 && <Prov kind="synthetic" />}
            </Button>)}
            <Button variant="quiet" onClick={() => join()}>A different person named {name.trim()}</Button>
          </div>}
        </form>}
        {session.participants.length > 0 && <label className="live-picker">Participant progress
          <select value={person} onChange={(e) => setPerson(e.target.value)}>{session.participants.map((p) =>
            <option value={p.id} key={p.id}>{p.name} / {p.completed.length} completed</option>)}</select>
        </label>}
        {active && !session.closed && <div className="campus-fields" key={active.id}>
          <Button variant="quiet" disabled={active.completed.includes(module.id)}
            onClick={() => updateLearner('completed', [...active.completed, module.id])}>
            {active.completed.includes(module.id) ? 'Exercise complete' : 'Mark exercise complete'}
          </Button>
          <label>Project to show<input defaultValue={active.project} onBlur={(e) => updateLearner('project', e.target.value.trim())} /></label>
          <label>Next step<input defaultValue={active.nextStep} onBlur={(e) => updateLearner('nextStep', e.target.value.trim())} /></label>
        </div>}
      </section>
      <section className="live-showcase">
        <h3 className="mono">Project showcase <Prov kind="synthetic" /></h3>
        {session.participants.some((p) => p.project || p.nextStep) ? <dl>{session.participants.filter((p) => p.project || p.nextStep).map((p) =>
          <div key={p.id}><dt>{p.name}{p.project && ' / ' + p.project}</dt><dd>{p.nextStep && 'Next: ' + p.nextStep}</dd></div>)}</dl>
          : <p>Projects and next steps appear here when participants share them.</p>}
      </section>
    </div>
  </dialog>
}

export function Live() {
  const session = useOnRamp((s) => s.campusLive)
  const program = useOnRamp((s) => s.campusProgram)
  const campuses = useOnRamp((s) => s.campuses)
  const navigate = useNavigate()
  const [campusId, setCampus] = useState(session?.campusId ?? 'foothill')
  const [open, setOpen] = useState(false)
  return <section className="campus-content">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">Event desk / Live workshop</p><h2>Put the agenda on screen.</h2><p>Run exercises, keep time and give each participant a next step.</p></div>
    </header>
    <div className="campus-split">
      <form className="campus-panel campus-form" onSubmit={(e) => {
        e.preventDefault()
        if (openCampusWorkshop(campusId, program)) setOpen(true)
      }}>
        <h3 className="campus-plate mono">Host station</h3>
        <div className="campus-fields"><label>Campus<select value={campusId} onChange={(e) => setCampus(e.target.value)}>
          {campuses.map((campus) => <option value={campus.id} key={campus.id}>{campus.name}</option>)}
        </select></label>
          {session ? <Button onClick={() => setOpen(true)}>{session.closed ? 'Review last workshop' : 'Reopen workshop'} →</Button> : <Button type="submit">Open live workshop →</Button>}
          {session?.closed && <Button variant="quiet" type="submit">Start a new workshop</Button>}
        </div>
      </form>
      <aside className="campus-panel live-preview"><h3 className="campus-plate mono">Board preview <Prov kind="illustrative" /></h3><div className="campus-fields">
        <strong className="campus-subtitle">{program.title}</strong><p>{program.brief.objective}</p>
        <Timetable caption="Agenda in order" headings={['Stop', 'Minutes']}
          rows={program.modules.map(({ title, minutes }) => [title, minutes])} />
        <p>Use the same browser for local sign-in. The board does not sync between devices.</p>
      </div></aside>
    </div>
    {open && session && <LiveRoom session={session} exit={() => { setOpen(false); if (session.closed) navigate('/campus/cohort') }} />}
  </section>
}
