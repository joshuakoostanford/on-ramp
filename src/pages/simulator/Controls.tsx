import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, FormEvent, ReactNode } from 'react'
import {
  academicDate, horizons, infrastructureFields, leverDefinitions, MAX_MONTH, resolveAssumptions,
  sharedFields, teamDepartures, worldIds, worldNames,
} from '../../engine/simulator'
import type {
  AssumptionOverrides, FinanceBaseline, Intervention, LeverKind, SimulationCampus, Snapshot, World,
} from '../../engine/simulator'
import { simulatorActions } from '../../state/slices/simulator'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { annualDollars, shortDate } from './Network'

const dateOf = (month: number) => shortDate.format(academicDate(month).date)
const targetName = (target: Intervention['target']) => target === 'both' ? 'Both worlds' : worldNames[target]
const { addSimulatorIntervention, removeSimulatorIntervention, saveSimulatorAssumptions } = simulatorActions(useOnRamp.getState)

export function Timeline({ month, playing, seek, toggle }: {
  month: number; playing: boolean; seek: (month: number) => void; toggle: () => void
}) {
  return <section className="sim-timeline" aria-label="Academic timeline">
    <div className="sim-timeline-controls">
      <Button onClick={toggle} aria-keyshortcuts="Space">{playing ? 'Pause timeline' : month === MAX_MONTH ? 'Replay timeline' : 'Play timeline'}</Button>
      <span className="mono sim-shortcuts">Space to play / ← → to step</span>
    </div>
    <div className="sim-horizons" role="group" aria-label="Jump to a horizon">
      <span className="mono">Jump to</span>
      {horizons.map(({ label, month: stop }) => <button type="button" key={stop} onClick={() => seek(stop)}
        aria-pressed={stop === month} className="sim-horizon">
        <span>{label} {stop === 1 && <Prov kind="illustrative" />}</span>
      </button>)}
    </div>
    <div className="sim-scrubber" style={{ '--sim-elapsed': month / MAX_MONTH } as CSSProperties}>
      <div className="sim-scrubber-rail" aria-hidden="true"><span /></div>
      <input type="range" min="0" max={MAX_MONTH} step="1" value={month}
        aria-label="Simulation month" aria-valuetext={dateOf(month)} onChange={(event) => seek(event.currentTarget.valueAsNumber)} />
      <div className="sim-graduation-marks">
        {teamDepartures.map(({ month: stop, people }) => <button type="button" key={stop} onClick={() => seek(stop)}
          aria-current={month === stop ? 'date' : undefined}
          className={`mono${month >= stop ? ' sim-graduation-passed' : ''}`} style={{ left: `${stop / MAX_MONTH * 100}%` }}>
          {people.length === 1 ? 'John graduates' : 'Team graduates'} · {dateOf(stop)} <Prov kind="illustrative" />
        </button>)}
      </div>
    </div>
  </section>
}

function Drawer({ title, name, close, children }: { title: string; name: string; close: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])
  return <dialog ref={dialog} className="sim-drawer" aria-labelledby={`sim-drawer-${name}`} onClose={close}>
    <header><div><p className="mono">Continuity Simulator / Signal box</p><h2 id={`sim-drawer-${name}`}>{title}</h2></div>
      <Button variant="quiet" onClick={() => dialog.current?.close()}>Close</Button></header>
    {children}
  </dialog>
}

type Knob = { label: string; min: number; max: number; step?: number; unit?: string }
function Knob({ field, value, change, world }: { field: Knob; value: number; change: (value: number) => void; world?: string }) {
  return <label className="sim-knob">
    {!world && <span>{field.label}</span>}
    {field.unit && <span className="sim-knob-unit" aria-hidden="true">{field.unit}</span>}
    <input type="number" aria-label={world ? `${field.label}: ${world}` : field.label}
      min={field.min} max={field.max} step={field.step ?? 1}
      value={Number.isNaN(value) ? '' : value} onChange={(event) => change(event.currentTarget.valueAsNumber)} required />
    <Prov kind="illustrative" />
  </label>
}

export function AssumptionsDrawer({ config, finance, campuses, close }: {
  config: AssumptionOverrides; finance: FinanceBaseline; campuses: SimulationCampus[]; close: () => void
}) {
  const [draft, setDraft] = useState(config)
  const values = resolveAssumptions(draft, finance)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    saveSimulatorAssumptions(draft)
    close()
  }
  return <Drawer title="Assumptions" name="assumptions" close={close}>
    <form className="sim-drawer-form" onSubmit={submit}>
      <p>Both worlds start from the same campuses, resources and student draws. Only the infrastructure settings differ until you add a lever.</p>
      <p>Cash and credit defaults come from the Financial Sustainability Lab baseline. <Prov kind="projected" /> These are not committed funds.</p>
      <fieldset><legend>Shared inputs</legend>
        {sharedFields.map((field) => <Knob key={field.key} field={field}
          value={draft[field.key] ?? values[field.key]} change={(value) => setDraft((prior) => ({ ...prior, [field.key]: value }))} />)}
      </fieldset>
      <fieldset><legend>Infrastructure by world</legend>
        <div className="sim-knob-worlds"><span />{worldIds.map((world) => <span key={world}>{worldNames[world]}</span>)}</div>
        {infrastructureFields.map((field) => <div key={field.key} className="sim-knob-worlds">
          <span>{field.label}</span>
          {worldIds.map((world) => <Knob key={world} world={worldNames[world]} field={field}
            value={draft[world]?.[field.key] ?? values[world][field.key]}
            change={(value) => setDraft((prior) => ({ ...prior, [world]: { ...prior[world], [field.key]: value } }))} />)}
        </div>)}
      </fieldset>
      <details><summary>Starting campus roster</summary>
        <ul className="sim-starting-campuses">{campuses.map(({ id, name, active, leader, initialLocal }) => <li key={id}>{name}
          <span>{!active ? leader ? `Candidate · host: ${leader}` : 'Candidate · no assigned host'
            : initialLocal ? `Shared local lead: ${leader}` : leader ? `Team support · recorded host: ${leader}` : 'Illustrative founding team support'}</span>
        </li>)}</ul>
      </details>
      <details><summary>How months are calculated</summary>
        <ul className="sim-model-notes">
          <li>Projected cash and credits arrive monthly. Annual renewal applies to the previous year’s projected amount. Unspent balances roll forward. Sponsor losses reduce future receipts, not cash already held.</li>
          <li>Cash pays overhead first, then workshops. Unpaid overhead carries forward without borrowing.</li>
          <li>Builders get follow-up the next month. Without a mentor slot or local lead, follow-up is less effective.</li>
          <li>Campus handover odds average readiness and documented knowledge. A named successor takes over directly. Without one, a failed handover pauses workshops.</li>
          <li>Shared campuses supply hosts, successors, notes and readiness. Readiness contributions are percentage points that add to the campus score.</li>
          <li>Modeled campus conveners rotate in June. These are scenario dates, not estimates of named campus leaders’ graduations.</li>
          <li>Openings wait for a host and spare hours. Founders can host while present. After they leave, assign a successor or set an illustrative local-host rate.</li>
          <li>New mentors start supporting builders the month after they convert. Active mentors leave at the monthly rate above; fractional departures carry forward.</li>
          <li>Shared prototype and mentor milestones seed the follow-up queue and mentor pool in both worlds.</li>
        </ul>
      </details>
      <footer><Button type="submit">Apply assumptions</Button><Button variant="quiet" onClick={() => setDraft({})}>Restore defaults</Button></footer>
    </form>
  </Drawer>
}

export function LeverDrawer({ month, histories, interventions, close, seek }: {
  month: number; histories: Record<World, Snapshot[]>; interventions: Intervention[];
  close: () => void; seek: (month: number) => void
}) {
  const [kind, setKind] = useState<LeverKind>('successor')
  const [target, setTarget] = useState<Intervention['target']>('both')
  const [campusId, setCampusId] = useState('')
  const [value, setValue] = useState<number>()
  const definition = leverDefinitions[kind]
  const snapshots = { baseline: histories.baseline[month], onRamp: histories.onRamp[month] }
  const selected = target === 'both' ? worldIds : [target]
  const campuses = snapshots.baseline.campuses.filter(({ id }) => selected.some((world) => {
    const campus = snapshots[world].campuses.find((station) => station.id === id)
    return campus && (kind === 'successor' || !campus.open && !campus.queued)
  }))
  const campus = campuses.find(({ id }) => id === campusId) ?? campuses[0]
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const base = { id: globalThis.crypto.randomUUID?.() ?? globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-'), target, month }
    if (kind === 'successor' || kind === 'campus') {
      if (!campus) return
      addSimulatorIntervention({ ...base, kind, campusId: campus.id })
    } else {
      addSimulatorIntervention({ ...base, kind, value: value ?? leverDefinitions[kind].value.initial })
    }
    close()
  }
  return <Drawer title="Change the scenario" name="levers" close={close}>
    <form className="sim-drawer-form sim-lever-form" onSubmit={submit}>
      <p>Apply at <strong>{dateOf(month)}</strong> <Prov kind="illustrative" />. Later months replay from this point.</p>
      <label>Change<select aria-label="Change" value={kind} onChange={(event) => { setKind(event.currentTarget.value as LeverKind); setValue(undefined) }}>
        {Object.entries(leverDefinitions).map(([key, { label }]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Apply to<select aria-label="Apply to" value={target} onChange={(event) => setTarget(event.currentTarget.value as Intervention['target'])}>
        <option value="both">Both worlds</option>
        {worldIds.map((world) => <option key={world} value={world}>{worldNames[world]}</option>)}
      </select></label>
      {'campus' in definition ? <label>Campus<select aria-label="Campus" value={campus?.id ?? ''} onChange={(event) => setCampusId(event.currentTarget.value)} required>
        {!campus && <option value="">No eligible campus</option>}
        {campuses.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
      </select></label> : <Knob field={definition.value} value={value ?? definition.value.initial} change={setValue} />}
      <Button type="submit" disabled={'campus' in definition && !campus}>Apply change</Button>
    </form>
    <section className="sim-lever-log" aria-labelledby="sim-dispatch-log">
      <h3 id="sim-dispatch-log">Changes over time</h3>
      {!interventions.length ? <p>No changes applied.</p> : <ol>{[...interventions].sort((a, b) => a.month - b.month).map((entry) => (
        <li key={entry.id}>
          <div><p><strong>{leverDefinitions[entry.kind].label}</strong></p>
            <p>{targetName(entry.target)} · {'campusId' in entry
              ? snapshots.baseline.campuses.find(({ id }) => id === entry.campusId)?.name ?? 'Campus removed'
              : entry.kind === 'sponsor' ? <>{annualDollars.format(entry.value)} requested per year <Prov kind="illustrative" /></>
                : <>{entry.value}{entry.kind === 'followUp' || entry.kind === 'curriculum' ? '%' : entry.kind === 'volunteer' ? ' hours/month' : ' mentors'} <Prov kind="illustrative" /></>}</p>
            {entry.kind === 'sponsor' && (entry.target === 'both' ? worldIds : [entry.target]).map((world) => {
              const effect = histories[world][entry.month].sponsorEffects.find(({ id }) => id === entry.id)
              return effect && <p key={world}>{worldNames[world]}: {annualDollars.format(effect.effective)} cut, {annualDollars.format(effect.remaining)} remaining per year <Prov kind="illustrative" /></p>
            })}
            <button className="sim-log-date" type="button" onClick={() => { seek(entry.month); close() }}>{dateOf(entry.month)} <Prov kind="illustrative" /></button>
          </div>
          <Button variant="quiet" onClick={() => removeSimulatorIntervention(entry.id)}
            aria-label={`Remove: ${leverDefinitions[entry.kind].label}, ${dateOf(entry.month)}`}>Remove</Button>
        </li>
      ))}</ol>}
    </section>
  </Drawer>
}
