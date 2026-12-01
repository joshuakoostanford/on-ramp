import { useId, useRef, useState } from 'react'
import type { Phase } from '../../../engine/routeEngine'
import { phaseEvidence, recordExternalWork } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { Button } from '../../../ui/Button'
import './evidence.css'

const placeholders: Partial<Record<Phase, string>> = {
  Problem: 'Wrote the problem on paper: evening shifts end after study groups meet.',
  Audience: 'Talked with two coworkers who take night classes.',
  Prototype: 'Built a first screen in Lovable. The draft link is in my notes.',
  Validate: 'Watched a classmate try the draft. She looked for groups after midnight.',
  Pitch: 'Recorded a 30-second pitch on my phone.',
  Launch: 'Sent the draft to my study partner and asked if she would join a group.',
}

/** Replaces "Finish this stop" when the stop has no saved evidence yet. */
export function EvidenceGate({ phase }: { phase: Phase }) {
  const student = useOnRamp((state) => state.student)
  const evidence = phaseEvidence(student, phase)
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [message, setMessage] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  if (phase === 'Give') return <Button to={evidence.href}>{evidence.cta} <span aria-hidden="true">→</span></Button>
  return <div className="evidence-gate">
    <p className="evidence-need"><span className="mono">To finish</span>{evidence.need}</p>
    <div className="evidence-actions">
      <Button to={evidence.href}>{evidence.cta} <span aria-hidden="true">→</span></Button>
      <button type="button" className="evidence-toggle" aria-expanded={open} aria-controls={id} onClick={() => { setOpen(!open); window.setTimeout(() => field.current?.focus(), 0) }}>I did this outside the Studio</button>
    </div>
    {open && <form id={id} className="evidence-form" onSubmit={(event) => {
      event.preventDefault()
      if (note.trim().length < 8) { setMessage('Describe what you made in a few words.'); return }
      setMessage(recordExternalWork(phase, note) ? 'Recorded. The stop is finished.' : 'This stop is not ready yet.')
    }}>
      <label>What did you make, and where is it?<textarea ref={field} rows={2} maxLength={280} value={note} onChange={(event) => setNote(event.target.value)} placeholder={placeholders[phase]} /></label>
      <Button type="submit" variant="quiet">Record and finish</Button>
      {message && <p role="status">{message}</p>}
    </form>}
  </div>
}
