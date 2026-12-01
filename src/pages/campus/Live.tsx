import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import { clockDisplay } from '../../engine/workshopComposer'
import type { LiveParticipant, LiveSession } from '../../state/slices/campus'
import { remainingWorkshopSeconds, rosterMatches, workshopForCampus } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { SignBand } from '../../ui/SignBand'
import { Timetable } from '../../ui/Ticket'
import { checkInCampusParticipant, closeCampusWorkshop, openCampusWorkshop } from './commands'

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

function Showcase({ participants, live = false }: { participants: LiveParticipant[]; live?: boolean }) {
  const projects = participants.filter(({ project, nextStep }) => project || (live && nextStep))
  return <section className="live-showcase" aria-label="Project showcase">
    <h3 className="mono">Project showcase <Prov kind="synthetic" /></h3>
    {projects.length ? <dl>{projects.map(({ id, name, project, nextStep }) =>
      <div key={id}><dt>{name}</dt>{project && <dd>{project}</dd>}{live && nextStep && <dd>Next: {nextStep}</dd>}</div>)}</dl> :
      <p>No participant projects have been shared.</p>}
  </section>
}

function LiveRoom({ session, exit }: { session: LiveSession; exit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [now, setNow] = useState(Date.now)
  const [name, setName] = useState('')
  const [choosing, setChoosing] = useState(false)
  const [person, setPerson] = useState(session.participants[0]?.id ?? '')
  const campus = useOnRamp((s) => s.campuses.find(({ id }) => id === session.campusId))
  const cohort = useOnRamp((s) => s.cohort)
  const commit = useOnRamp((s) => s.commit)
  const module = session.program.modules[session.index]
  const active = session.participants.find(({ id }) => id === person)
  const matches = name.trim() ? rosterMatches(cohort, session.campusId, name) : []
  const remaining = remainingWorkshopSeconds(session, now)
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close() }, [])
  useEffect(() => {
    if (session.startedAt === null || remaining === 0) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [session.startedAt, remaining === 0])

  function change(type: string, update: Partial<LiveSession>, participantId?: string) {
    commit(type, 'campus', { campusId: session.campusId, sessionId: session.id ?? null, stop: module.id, participantId: participantId ?? null },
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
      commit('campus.live.project.showcased', 'campus', { campusId: session.campusId, sessionId: session.id ?? null, participantId: active.id, visible: Boolean(value) }, ({ cohort }) => ({
        campusLive: { ...session, participants: session.participants.map((p) => p.id === active.id ? { ...p, project: value } : p) },
        cohort: value ? cohort.map((p) => p.id === active.id && p.campusId === session.campusId && p.stage === 'attended' ? { ...p, stage: 'first-project' } : p) : cohort,
      }))
      return
    }
    if (field !== 'project' && value !== active[field]) {
      change(field === 'completed' ? 'campus.live.exercise.completed' : 'campus.live.next-step.saved',
        { participants: session.participants.map((p): LiveParticipant => p.id === active.id ? { ...p, [field]: value } : p) }, active.id)
    }
  }

  const steps = session.participants.filter(({ nextStep }) => nextStep)
  return <dialog className="campus-live" data-landmark={session.closed ? 'campus-live-recap' : 'campus-live'}
    aria-label={session.closed ? 'Workshop recap' : 'Live workshop'} ref={dialog} onCancel={(e) => { e.preventDefault(); exit() }}>
    <SignBand code="C" title={session.program.title} subtitle={(campus?.name ?? 'Host campus not set') + (session.closed ? ' / Workshop complete' : ' / Live workshop')}
      actions={<Button variant="quiet" onClick={exit}>Leave screen / Esc</Button>} />
    {session.closed ? <div className="live-body live-body--closed">
      <p className="live-record">Session closed{session.host && <> · Facilitator: {session.host.name} <Prov kind={session.host.provenance} /></>}
        {campus?.status === 'illustrative-new' && <> · Host plan <Prov kind="illustrative" /></>}</p>
      <Showcase participants={session.participants} />
      <section className="live-next" aria-label="Follow-up and next steps">
        <h3 className="mono">Follow-up plan <Prov kind="illustrative" /></h3>
        <p>{session.program.followUp}</p>
        <h3 className="mono">Participant next steps <Prov kind="synthetic" /></h3>
        {steps.length ? <dl>{steps.map(({ id, name, nextStep }) => <div key={id}><dt>{name}</dt><dd>{nextStep}</dd></div>)}</dl> :
          <p>No next steps have been recorded.</p>}
      </section>
    </div> : <div className="live-body">
      <div className="live-board">
        <p className="mono"><span className="live-dot" /> On the floor <Prov kind="illustrative" />
          {session.host && <> · Facilitator: {session.host.name} <Prov kind={session.host.provenance} /></>}</p>
        <h2><FlapBoard text={module.title} /></h2>
        <div className="live-timer"><strong className="mono" aria-label={remaining + ' seconds remaining'}>{clockDisplay(remaining)}</strong>
          <Button variant="quiet" disabled={!remaining} onClick={() => {
            const instant = Date.now()
            setNow(instant)
            change(session.startedAt === null ? 'campus.live.timer.started' : 'campus.live.timer.paused',
              session.startedAt === null ? { startedAt: instant } : { startedAt: null, remaining })
          }}>{session.startedAt === null || remaining === 0 ? 'Start timer' : 'Pause timer'}</Button>
        </div>
        <p className="live-exercise">{module.exercise}</p>
        <div className="campus-inline">
          <Button onClick={() => {
            const next = session.program.modules[session.index + 1]
            if (next) change('campus.live.agenda.advanced', { index: session.index + 1, remaining: next.minutes * 60, startedAt: null })
            else closeCampusWorkshop('finished')
          }}>{session.index + 1 === session.program.modules.length ? 'Close workshop' : 'Next exercise →'}</Button>
          {session.index + 1 < session.program.modules.length && <Button variant="quiet" onClick={() => closeCampusWorkshop('early')}>End workshop early</Button>}
        </div>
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
        <h3 className="mono">Local sign-in / {session.participants.length} {session.participants.length === 1 ? 'participant' : 'participants'} <Prov kind="synthetic" /></h3>
        <p>Entries stay in this browser. Other devices cannot join this room.</p>
        <form className="live-signin" onSubmit={(e) => {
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
        </form>
        {session.participants.length > 0 && <label className="live-picker">Participant progress
          <select value={person} onChange={(e) => setPerson(e.target.value)}>{session.participants.map((p) =>
            <option value={p.id} key={p.id}>{p.name} / {p.completed.length} completed</option>)}</select>
        </label>}
        {active && <div className="campus-fields" key={active.id}>
          <Button variant="quiet" disabled={active.completed.includes(module.id)}
            onClick={() => updateLearner('completed', [...active.completed, module.id])}>
            {active.completed.includes(module.id) ? 'Exercise complete' : 'Mark exercise complete'}
          </Button>
          <label>Project to show<input defaultValue={active.project} onBlur={(e) => updateLearner('project', e.target.value.trim())} /></label>
          <label>Next step<input defaultValue={active.nextStep} onBlur={(e) => updateLearner('nextStep', e.target.value.trim())} /></label>
        </div>}
      </section>
      <Showcase participants={session.participants} live />
    </div>}
  </dialog>
}

function WorkshopSchedule({ program }: { program: LiveSession['program'] }) {
  return <Timetable caption="Agenda in order" headings={['Stop', 'Minutes']}
    rows={program.modules.map(({ title, minutes }) => [title, minutes])} />
}

export function Live() {
  const session = useOnRamp((s) => s.campusLive)
  const draft = useOnRamp((s) => s.campusProgram)
  const plans = useOnRamp((s) => s.campusExpansions)
  const campuses = useOnRamp((s) => s.campuses)
  const [params, setParams] = useSearchParams()
  const requested = params.get('campus')
  const campusId = campuses.some(({ id }) => id === requested) && requested ? requested : session?.campusId ?? 'foothill'
  const [open, setOpen] = useState(false)
  const program = workshopForCampus(campusId, draft, plans)
  const savedCampus = campuses.find(({ id }) => id === session?.campusId)?.name ?? 'Unknown campus'
  const newCampus = campuses.find(({ id }) => id === campusId)?.name ?? 'Unknown campus'
  function exit() {
    setOpen(false)
    if (params.has('session')) setParams(campusId ? { campus: campusId } : {}, { replace: true })
  }
  return <section className="campus-content live-setup">
    <header className="campus-heading">
      <h2>Workshop setup</h2><p>Sign-in stays in this browser.</p>
    </header>
    <div className="campus-split live-setup-panels">
      <section className="campus-panel live-preview" aria-labelledby="saved-workshop">
        <h3 id="saved-workshop" className="campus-plate mono">Saved workshop <Prov kind="illustrative" /></h3>
        <div className="campus-fields">{session ? <>
          <p className="mono">{savedCampus} / {session.closed ? 'Closed' : 'Open'}</p>
          <strong className="campus-subtitle">{session.program.title}</strong>
          {session.program.brief.objective.replace(/[.!?]+$/, '') !== session.program.title && <p>{session.program.brief.objective}</p>}
          <Button onClick={() => setOpen(true)}>{session.closed ? 'Review' : 'Resume'} {session.program.title} at {savedCampus}</Button>
          <WorkshopSchedule program={session.program} />
        </> : <p>No saved workshop in this browser.</p>}</div>
      </section>
      <form className="campus-panel campus-form live-preview" aria-labelledby="new-workshop" onSubmit={(e) => {
        e.preventDefault()
        if (openCampusWorkshop(campusId, program)) setOpen(true)
      }}>
        <h3 id="new-workshop" className="campus-plate mono">New workshop <Prov kind="illustrative" /></h3>
        <div className="campus-fields"><label>Host campus<select value={campusId} onChange={(e) => setParams({ campus: e.target.value }, { replace: true })}>
          {campuses.map((campus) => <option value={campus.id} key={campus.id}>{campus.name}</option>)}
        </select></label>
          <strong className="campus-subtitle">{program.title}</strong>
          {program.brief.objective.replace(/[.!?]+$/, '') !== program.title && <p>{program.brief.objective}</p>}
          <p className="mono">{plans.some(({ station }) => station.id === campusId) ? 'Curriculum from the saved expansion plan' : 'Curriculum from Workshop Composer'}</p>
          {session && !session.closed && <p>Starting here closes {session.program.title} at {savedCampus}. Its participant work stays in this browser’s state export.</p>}
          <Button type="submit">{session && !session.closed ? 'Close saved workshop and start' : 'Start workshop'} at {newCampus}</Button>
          <WorkshopSchedule program={program} />
        </div>
      </form>
    </div>
    {session && (open || Boolean(session.id && session.id === params.get('session'))) && <LiveRoom key={session.id} session={session} exit={exit} />}
  </section>
}
