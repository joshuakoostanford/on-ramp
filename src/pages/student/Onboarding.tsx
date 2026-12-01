import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { interests } from '../../data/student'
import type { StudentProfile } from '../../data/student'
import { tools } from '../../data/tools'
import { phases, planRoute, projectTemplates } from '../../engine/routeEngine'
import { beginStudent, startMayaRoute } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { RouteBullet } from '../../ui/RouteBullet'
import { diagramPath } from '../../ui/diagram'
import type { DiagramPoint } from '../../ui/diagram'
import { RouteMap } from './RouteMap'

type Answers = Pick<StudentProfile, 'category' | 'goal' | 'experience' | 'minutesPerWeek' | 'device' | 'tools' | 'hasIdea'>
const initial: Answers = { category: 'campus', goal: '', experience: 'none', minutesPerWeek: 60, device: 'phone', tools: [], hasIdea: false }
const availableTools = tools.filter(({ id }) => ['lovable', 'replit', 'google-forms', 'google-sheets', 'figma', 'github-pages'].includes(id))
const questions = [
  { name: 'Your interests', prompt: 'What do you care about?', detail: 'Pick the topic you would spend an afternoon on.', options: interests.map(([value, label]) => ({ value, label })) },
  { name: 'What to change', prompt: 'What would you change?', detail: 'Name something that should work better. It does not have to be an idea for a product yet.' },
  { name: 'Experience', prompt: 'What have you built before?', detail: 'We will start with the tools you already know.', options: [
    { value: 'none', label: 'Nothing yet' }, { value: 'low', label: 'A form, site, or no-code project' }, { value: 'code', label: 'A project with code' },
  ] },
  { name: 'Time each week', prompt: 'How much time can you set aside each week?', detail: 'Choose a week you actually have, not an ideal one.', options: [
    { value: 15, label: '15 minutes' }, { value: 30, label: '30 minutes' }, { value: 60, label: '1 hour' }, { value: 120, label: '2 hours' },
  ] },
  { name: 'Device access', prompt: 'What can you build on?', detail: 'We can plan around a shared computer or a phone.', options: [
    { value: 'phone', label: 'My phone' }, { value: 'shared', label: 'A shared computer' }, { value: 'laptop', label: 'My own computer' },
  ] },
  { name: 'Available tools', prompt: 'Which tools can you use today?', detail: 'Select any you can sign in to, including any credits you can use. You can leave these blank.', options: availableTools.map(({ id, name }) => ({ value: id, label: name })) },
  { name: 'First idea', prompt: 'Do you have an idea to try?', detail: 'You can start from your own idea or pick a problem in Radar.', options: [
    { value: true, label: 'Yes, draw my route' }, { value: false, label: 'Not yet, take me to Radar' },
  ] },
]
const answerKeys = ['category', 'goal', 'experience', 'minutesPerWeek', 'device', 'tools', 'hasIdea'] as const
const previewPoints: DiagramPoint[] = [[90, 80], [90, 144], [154, 208], [154, 264], [90, 328], [90, 384], [154, 448]]

function RoutePreview({ count, log }: { count: number; log: string[] }) {
  const reduced = useReducedMotion()
  return <figure className="onboard-preview">
    <figcaption className="mono"><RouteBullet code="S" /> Route in progress</figcaption>
    <svg viewBox="0 0 350 516" aria-hidden="true">
      <path d={diagramPath(previewPoints, 15)} className="preview-guide" />
      {previewPoints.slice(1, count + 1).map((point, i) => <motion.path key={i}
        d={diagramPath([previewPoints[i], point])} className="preview-line"
        initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : .48 }} />)}
      {previewPoints.map(([x, y], index) => <g transform={`translate(${x} ${y})`} key={index} className={index < count ? 'preview-filled' : index === count ? 'preview-current' : ''}>
        <circle r="10" /><text x="22" y="-4">{questions[index].name}</text>
        {log[index] && <motion.text x="22" y="15" className="preview-answer" initial={reduced ? false : { opacity: 0, x: 6 }} animate={{ opacity: 1, x: 22 }}>{log[index].length > 24 ? `${log[index].slice(0, 23)}…` : log[index]}</motion.text>}
      </g>)}
    </svg>
  </figure>
}

export function Onboarding() {
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Answers>(initial)
  const [log, setLog] = useState<string[]>([])
  const [finished, setFinished] = useState(false)
  const [error, setError] = useState('')
  const student = useOnRamp((state) => state.student)
  const clock = useOnRamp((state) => state.clock)
  const current = questions[step]

  function complete(next: Answers) {
    beginStudent({ ...next, id: 'local-student', name: 'Student', campusId: student.profile.campusId, startedDay: clock.simDay })
    if (!next.hasIdea) { navigate('/student/radar?from=onboarding'); return }
    setFinished(true)
  }

  function pick(value: string | number | boolean, label: string) {
    if (step === 5) {
      const id = String(value)
      setAnswers((prev) => ({ ...prev, tools: prev.tools.includes(id) ? prev.tools.filter((tool) => tool !== id) : [...prev.tools, id] }))
      return
    }
    const next = { ...answers, [answerKeys[step]]: value } as Answers
    setAnswers(next)
    setLog((previous) => [...previous.slice(0, step), label])
    if (step === questions.length - 1) complete(next)
    else setStep((n) => n + 1)
  }

  function advance() {
    if (step === 1) {
      const goal = answers.goal.trim()
      if (!goal) { setError('Write a line or use the example below.'); return }
      setAnswers({ ...answers, goal })
      setLog((previous) => [...previous.slice(0, step), goal])
    } else if (step === 5) {
      setLog((previous) => [...previous.slice(0, step), answers.tools.map((id) => availableTools.find((tool) => tool.id === id)?.name).join(', ') || 'Paper and notes'])
    } else return
    setError('')
    setStep((n) => n + 1)
  }

  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if (finished || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || document.querySelector('dialog[open]')) return
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      const index = Number(event.key) - 1
      if (/^[1-9]$/.test(event.key) && current.options?.[index]) {
        event.preventDefault()
        const option = current.options[index]
        pick(option.value, option.label)
      } else if (event.key === 'Enter' && step === 5 && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault()
        advance()
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })

  if (finished) {
    const route = planRoute(student.profile, student.routeProgress, clock)
    return <section className="first-route student-content">
      <p className="mono">Student Studio / Route issued {student.profile.provenance && <Prov kind="synthetic" />}</p>
      <h2>Your first route.</h2>
      <p>{student.profile.goal}</p>
      <RouteMap stops={route.path} minutes={student.minutesAvailable} serial="First route" first />
      <Button to="/student">Go to my route <span aria-hidden="true">→</span></Button>
    </section>
  }

  return <section className="onboarding">
    <div className="onboard-content">
      <div className="onboard-meta mono"><span>Route intake</span><span>{String(step + 1).padStart(2, '0')} / {String(phases.length).padStart(2, '0')}</span></div>
      <AnimatePresence mode="wait">
        <motion.div key={step} className="onboard-question"
          initial={reduced ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduced ? undefined : { opacity: 0, y: -8 }}
          transition={{ duration: reduced ? 0 : .24, ease: [.2, .8, .2, 1] }}>
          <h2>{current.prompt}</h2><p>{current.detail}</p>
          {current.options ? <div className="onboard-choices">{current.options.map(({ value, label }, index) => (
            <button key={label} type="button" onClick={() => pick(value, label)}
              aria-pressed={step === 5 ? answers.tools.includes(String(value)) : undefined}>
              <kbd>{index + 1}</kbd><span>{label}</span><span aria-hidden="true">{step === 5 ? (answers.tools.includes(String(value)) ? '−' : '+') : '→'}</span>
            </button>
          ))}</div> : (
            <form onSubmit={(event) => { event.preventDefault(); advance() }}>
              <label className="sr-only" htmlFor="onboard-goal">What would you change?</label>
              <input autoFocus id="onboard-goal" type="text" maxLength={140} value={answers.goal} placeholder="I want to make it easier to…"
                onChange={(event) => { setError(''); setAnswers({ ...answers, goal: event.target.value }) }} aria-invalid={Boolean(error)} />
              {error && <p role="alert" className="onboard-error">{error}</p>}
              <button className="onboard-example" type="button" onClick={() => setAnswers({ ...answers, goal: projectTemplates[answers.category].example })}>Use example: {projectTemplates[answers.category].example}</button>
              <Button type="submit">Next <span aria-hidden="true">↵</span></Button>
            </form>
          )}
          {step === 5 && <Button onClick={advance}>{answers.tools.length ? 'Continue' : 'Continue without tools'} <span aria-hidden="true">↵</span></Button>}
        </motion.div>
      </AnimatePresence>
      <footer className="onboard-footer">
        {step > 0 ? <button type="button" onClick={() => { setError(''); setStep(step - 1) }}>← Previous question</button>
          : <button type="button" onClick={() => { startMayaRoute(); setFinished(true) }}>Use Maya’s demo answers <span aria-hidden="true">↗</span></button>}
        <Button to="/student" variant="quiet">Exit setup</Button>
      </footer>
    </div>
    <RoutePreview count={step} log={log} />
  </section>
}
