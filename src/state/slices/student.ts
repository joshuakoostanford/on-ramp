import { seed } from '../../data/seed'
import { exampleListings } from '../../engine/siteGenerator'
import type { SiteDraft } from '../../engine/siteGenerator'
import type { Assumption, Observation } from '../../engine/feedback'
import type { Iteration } from '../../engine/portfolio'
import { planRoute } from '../../engine/routeEngine'
import type { Phase } from '../../engine/routeEngine'
import { useOnRamp } from '../store'

export type StudentSlice = { student: typeof seed.student & { studio?: StudioProject } }

export const createStudentSlice = (): StudentSlice => ({
  student: structuredClone(seed.student),
})

type ChecklistStep = 'prototype' | 'privacy' | 'reader' | 'share'
export const checklist: Record<ChecklistStep, string> = {
  prototype: 'Test the main action in the exported site.',
  privacy: 'Remove private details from the sample content.',
  reader: 'Name the first person you want to share it with.',
  share: 'Share the file with that person and ask one specific question.',
}
export type StudioBrief = {
  problem: string
  plan: string
  pitch: string
  site: SiteDraft
  checked: ChecklistStep[]
}
export const mentorRoles = {
  'peer-mentor': { name: 'Peer mentor', detail: 'Sit with a student as they turn a problem into a first draft.' },
  facilitator: { name: 'Facilitator', detail: 'Guide a small group through a workshop exercise.' },
  reviewer: { name: 'Reviewer', detail: 'Try a student’s prototype and point out one place they can improve.' },
  ambassador: { name: 'Campus ambassador', detail: 'Introduce a new student to a place they can start.' },
} as const
export type MentorRole = keyof typeof mentorRoles
type MentorHandoff = { role: MentorRole; studentId: string; nextStudentId: string; campusId: string; day: number }
export type StudioProject = {
  key: string
  originalIdea: string
  brief: StudioBrief
  iterations: Iteration[]
  observations: Observation[]
  assumptions: Assumption[]
  zeroDollar: boolean
  handoff?: MentorHandoff
}

type Student = StudentSlice['student']
export function projectStudio(student: Student): StudioProject {
  const { project, profile } = student
  const key = [profile.id, profile.startedDay, project.id].join('/')
  if (student.studio?.key === key) return student.studio
  const nightshift = project.id === 'nightshift'
  const template = nightshift || profile.category === 'work' ? 'matching' : profile.category === 'campus' ? 'event' : profile.category === 'local' ? 'storefront' : 'directory'
  const problem = nightshift ? 'Evening shifts end after most study groups have already met.' : project.summary
  const audience = nightshift ? 'College students who work evening shifts' : project.audience
  const promise = nightshift ? 'Find a study group that starts when your shift ends.' : ''
  return {
    key, originalIdea: nightshift ? profile.goal : project.summary,
    brief: {
      problem, plan: '', pitch: '', checked: [],
      site: { title: project.name, audience, promise, template, theme: 'access', listings: exampleListings(template) },
    },
    iterations: [], observations: [], assumptions: [], zeroDollar: false,
  }
}

function markPhase(student: Student, phase: Phase, simDay: number): Student {
  const stop = planRoute(student.profile, student.routeProgress, { simDay, blockers: student.blockers }).path.find((item) => item.phase === phase)
  const routeProgress = { ...student.routeProgress, lastActiveDay: simDay }
  if (!stop || !stop.ready || stop.done) return { ...student, routeProgress }
  routeProgress.completed = { ...student.routeProgress.completed, [phase]: { day: simDay, variantId: stop.variant.id } }
  return {
    ...student,
    routeProgress,
    progress: { ...student.progress, [phase]: 'done' },
    route: planRoute(student.profile, routeProgress, { simDay, blockers: student.blockers }).path.map(({ variant }) => variant.id),
  }
}

function studioCommit(type: string, details: Record<string, string | number | boolean | null>, update: (studio: StudioProject, day: number) => StudioProject, phases: Phase[] = []) {
  const { commit, emit, student: original } = useOnRamp.getState()
  const payload = { ...details, studentId: original.profile.id, campusId: original.profile.campusId, projectId: original.project.id }
  commit(type, 'student', payload, ({ student, clock }) => {
    const before = projectStudio(student)
    const studio = update(before, clock.simDay)
    const next = { ...student, studio, routeProgress: { ...student.routeProgress, lastActiveDay: clock.simDay } }
    return { student: phases.reduce<Student>((record, phase) => markPhase(record, phase, clock.simDay), next) }
  })
  const { student } = useOnRamp.getState()
  for (const phase of phases) {
    if (!original.routeProgress.completed[phase] && student.routeProgress.completed[phase]) {
      emit('student.milestone.completed', 'student', { ...payload, phase, action: type })
    }
  }
}

export function saveStudioBrief(brief: StudioBrief) {
  const { student } = useOnRamp.getState()
  if (JSON.stringify(projectStudio(student).brief) === JSON.stringify(brief)) return
  studioCommit('student.build.brief.saved', {}, (studio) => ({ ...studio, brief }))
}

export function savePrototype(brief: StudioBrief, decision: string) {
  if (!brief.problem.trim() || !brief.site.audience.trim() || !brief.site.promise.trim() || !brief.site.title.trim()) return false
  const studio = projectStudio(useOnRamp.getState().student)
  const previous = studio.iterations.at(-1)
  if (previous && (!decision.trim() || JSON.stringify(previous.site) === JSON.stringify(brief.site))) return false
  const number = studio.iterations.length + 1
  studioCommit('student.build.prototype.saved', { version: number }, (current, day) => ({
    ...current, brief, iterations: [...current.iterations, { number, day, site: { ...brief.site }, decision: decision.trim() || 'Turned the project brief into a working prototype.' }],
  }), ['Problem', 'Audience', 'Prototype'])
  return true
}

export function setZeroDollar(enabled: boolean) {
  if (projectStudio(useOnRamp.getState().student).zeroDollar === enabled) return
  studioCommit('student.tools.zero-dollar.changed', { enabled }, (studio) => ({ ...studio, zeroDollar: enabled }))
}

export function recordObservation(note: Omit<Observation, 'id' | 'day' | 'version'>) {
  const studio = projectStudio(useOnRamp.getState().student)
  const text = note.text.trim()
  if (!text || studio.observations.some((entry) => entry.origin === note.origin && entry.theme === note.theme && entry.text.toLowerCase() === text.toLowerCase())) return false
  const version = studio.iterations.at(-1)?.number ?? 0
  studioCommit('student.validation.feedback.logged', { theme: note.theme, origin: note.origin, provenance: note.origin === 'simulated' ? 'synthetic' : null, version }, (current, day) => ({
    ...current, observations: [...current.observations, { ...note, text, id: `feedback-${current.observations.length + 1}`, version, day }],
  }), ['Validate'])
  return true
}

export function addAssumption(text: string) {
  const studio = projectStudio(useOnRamp.getState().student)
  const value = text.trim()
  if (!value || studio.assumptions.some((assumption) => assumption.text.toLowerCase() === value.toLowerCase())) return false
  studioCommit('student.validation.assumption.added', { assumption: value }, (current) => ({
    ...current, assumptions: [...current.assumptions, { id: `assumption-${current.assumptions.length + 1}`, text: value, status: 'untested' }],
  }))
  return true
}

export function updateAssumption(id: string, status: Assumption['status']) {
  const assumption = projectStudio(useOnRamp.getState().student).assumptions.find((item) => item.id === id)
  if (!assumption || assumption.status === status) return
  studioCommit('student.validation.assumption.changed', { id, status }, (studio) => ({
    ...studio, assumptions: studio.assumptions.map((item) => item.id === id ? { ...item, status } : item),
  }))
}

export function saveLaunch(brief: StudioBrief) {
  const { student } = useOnRamp.getState()
  const studio = projectStudio(student)
  if (!brief.pitch.trim() || !studio.iterations.length || !student.routeProgress.completed.Validate) return false
  const ready = Object.keys(checklist).every((step) => brief.checked.includes(step as ChecklistStep))
  studioCommit('student.build.launch.updated', { ready }, (current) => ({ ...current, brief }), ready ? ['Pitch', 'Launch'] : ['Pitch'])
  return true
}

export function joinMentor(role: MentorRole, nextStudentId: string) {
  const { student, commit } = useOnRamp.getState()
  if (!student.routeProgress.completed.Launch || projectStudio(student).handoff) return false
  const { profile, project } = student
  const payload = { studentId: profile.id, projectId: project.id, campusId: profile.campusId, role, nextStudentId, provenance: profile.provenance ?? null, nextStudentProvenance: 'synthetic' }
  commit('student.mentor.joined', 'student', payload, ({ student: current, clock }) => ({
    student: {
      ...markPhase(current, 'Give', clock.simDay),
      mentorStatus: 'mentoring',
      studio: { ...projectStudio(current), handoff: { ...payload, day: clock.simDay } },
    },
  }))
  return true
}
