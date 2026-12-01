import { seed } from '../../data/seed'
import { exampleListings, parseListings } from '../../engine/siteGenerator'
import type { SiteDraft, SiteTemplate } from '../../engine/siteGenerator'
import { sameNote } from '../../engine/feedback'
import type { Assumption, Observation } from '../../engine/feedback'
import type { Iteration } from '../../engine/portfolio'
import { milestoneGraph, planRoute } from '../../engine/routeEngine'
import type { Phase } from '../../engine/routeEngine'
import { useOnRamp } from '../store'
import type { AppState } from '../store'

export type MentorAssignment = {
  id: string; campusId: string; mentorId: string; mentorName: string; role: MentorRole; roleName: string
  nextStudentId: string; nextStudentName: string; projectId: string; projectName: string; task: string; workPath: string; day: number; provenance: 'synthetic' | null
}
export type StudentSlice = { student: typeof seed.student & { studio?: StudioProject }; studentMentors: MentorAssignment[] }

export const createStudentSlice = (): StudentSlice => ({
  student: structuredClone(seed.student),
  studentMentors: [],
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
  drafts?: Partial<Record<SiteTemplate, string>>
}
export const mentorRoles = {
  'peer-mentor': { name: 'Peer mentor', detail: 'Sit with a student as they turn a problem into a first draft.' },
  facilitator: { name: 'Facilitator', detail: 'Guide a small group through a workshop exercise.' },
  reviewer: { name: 'Reviewer', detail: 'Try a student’s prototype and point out one place they can improve.' },
  ambassador: { name: 'Campus ambassador', detail: 'Introduce a new student to a place they can start.' },
} as const
export type MentorRole = keyof typeof mentorRoles
type MentorHandoff = { role: MentorRole; studentId: string; nextStudentId: string; campusId: string; day: number }
export type ExternalWork = { note: string; day: number }
export type StudioProject = {
  key: string
  originalIdea: string
  brief: StudioBrief
  iterations: Iteration[]
  observations: Observation[]
  assumptions: Assumption[]
  external?: Partial<Record<Phase, ExternalWork>>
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
    iterations: [], observations: [], assumptions: [],
  }
}

export const evidencePhases = ['Problem', 'Audience', 'Prototype', 'Validate', 'Pitch', 'Launch'] as const
export type Evidence = { met: boolean; source: 'studio' | 'external' | null; need: string; href: string; cta: string }
const allChecked = (brief: StudioBrief) => Object.keys(checklist).every((step) => brief.checked.includes(step as ChecklistStep))

/** One completion rule for Route, Build and Give Forward: a stop finishes only with saved Studio work or an explicit note about work done elsewhere. */
export function phaseEvidence(student: Student, phase: Phase): Evidence {
  const studio = projectStudio(student)
  const { brief } = studio
  const external = studio.external?.[phase]
  const prototype = studio.iterations.length > 0 || Boolean(studio.external?.Prototype)
  const rule: Record<Phase, [boolean, string, string, string]> = {
    Problem: [Boolean(brief.problem.trim()), 'Write the problem statement in Build.', '/student/build', 'Write the problem'],
    Audience: [Boolean(brief.site.audience.trim()), 'Name the target audience in Build.', '/student/build', 'Name the audience'],
    Prototype: [studio.iterations.length > 0, 'Save a first prototype in Build.', '/student/build', 'Open Build'],
    Validate: [prototype && studio.observations.length > 0, 'Log one observation about a saved version in the Validation Lab.', '/student/validate', 'Open Validation Lab'],
    Pitch: [Boolean(brief.pitch.trim()), 'Write and save a pitch in Build.', '/student/build?desk=launch', 'Write the pitch'],
    Launch: [prototype && Boolean(brief.pitch.trim()) && allChecked(brief), 'Save the pitch and every launch checklist step.', '/student/build?desk=launch', 'Open launch checklist'],
    Give: [Boolean(studio.handoff), 'Choose a role in Give Forward.', '/student/give', 'Open Give Forward'],
  }
  const [studioMet, need, href, cta] = rule[phase]
  const outside = phase !== 'Give' && Boolean(external?.note.trim())
  return { met: studioMet || outside, source: studioMet ? 'studio' : outside ? 'external' : null, need, href, cta }
}

const routeIds = (student: Student, routeProgress: Student['routeProgress'], simDay: number) =>
  planRoute(student.profile, routeProgress, { simDay, blockers: student.blockers }).path.map(({ variant }) => variant.id)

function markPhase(student: Student, phase: Phase, simDay: number, variantId?: string): Student {
  const stop = planRoute(student.profile, student.routeProgress, { simDay, blockers: student.blockers }).path.find((item) => item.phase === phase)
  const routeProgress = { ...student.routeProgress, lastActiveDay: simDay }
  if (!stop || !stop.ready || stop.done || !phaseEvidence(student, phase).met) return { ...student, routeProgress }
  routeProgress.completed = { ...student.routeProgress.completed, [phase]: { day: simDay, variantId: variantId ?? stop.variant.id } }
  return { ...student, routeProgress, progress: { ...student.progress, [phase]: 'done' }, route: routeIds(student, routeProgress, simDay) }
}

/** Reopens finished stops whose evidence was removed, walking back from the furthest stop until one still holds. */
export function reconcileEvidence(student: Student, simDay: number): { student: Student; reopened: Phase[] } {
  if (student.routeProgress.completed.Give) return { student, reopened: [] }
  const completed = { ...student.routeProgress.completed }
  const progress = { ...student.progress }
  const reopened: Phase[] = []
  for (const phase of [...evidencePhases].reverse()) {
    if (!completed[phase]) continue
    if (phaseEvidence(student, phase).met) break
    delete completed[phase]
    delete progress[phase]
    reopened.push(phase)
  }
  if (!reopened.length) return { student, reopened }
  const routeProgress = { ...student.routeProgress, completed }
  return { student: { ...student, routeProgress, progress, route: routeIds(student, routeProgress, simDay) }, reopened }
}

type CommitOptions = { phases?: Phase[]; variants?: Partial<Record<Phase, string>>; profile?: (student: Student) => Partial<Student> }
function studioCommit(type: string, details: Record<string, string | number | boolean | null>, update: (studio: StudioProject, day: number) => StudioProject, options: CommitOptions = {}) {
  const { commit, emit, student: original } = useOnRamp.getState()
  const payload = { ...details, studentId: original.profile.id, campusId: original.profile.campusId, projectId: original.project.id }
  let reopened: Phase[] = []
  commit(type, 'student', payload, ({ student, clock }) => {
    const studio = update(projectStudio(student), clock.simDay)
    const next = { ...student, ...options.profile?.(student), studio, routeProgress: { ...student.routeProgress, lastActiveDay: clock.simDay } }
    const marked = (options.phases ?? []).reduce<Student>((record, phase) => markPhase(record, phase, clock.simDay, options.variants?.[phase]), next)
    const reconciled = reconcileEvidence(marked, clock.simDay)
    reopened = reconciled.reopened
    return { student: reconciled.student }
  })
  const { student } = useOnRamp.getState()
  for (const phase of options.phases ?? []) {
    if (!original.routeProgress.completed[phase] && student.routeProgress.completed[phase]) {
      emit('student.milestone.completed', 'student', { ...payload, phase, action: type, variantId: student.routeProgress.completed[phase]!.variantId })
    }
  }
  for (const phase of reopened) emit('student.milestone.reopened', 'student', { ...payload, phase, action: type })
}

export function saveStudioBrief(brief: StudioBrief) {
  const { student } = useOnRamp.getState()
  const studio = projectStudio(student)
  if (studio.handoff && brief.checked.length !== studio.brief.checked.length) return
  if (JSON.stringify(studio.brief) === JSON.stringify(brief)) return
  studioCommit('student.build.brief.saved', {}, (current) => ({ ...current, brief }), { phases: ['Problem', 'Audience'] })
}

export function savePrototype(brief: StudioBrief, decision: string) {
  if (!brief.problem.trim() || !brief.site.audience.trim() || !brief.site.promise.trim() || !brief.site.title.trim()) return false
  const { entries, errors } = parseListings(brief.site.template, brief.site.listings)
  if (!entries.length || errors.length) return false
  const studio = projectStudio(useOnRamp.getState().student)
  const previous = studio.iterations.at(-1)
  if (previous && (!decision.trim() || JSON.stringify(previous.site) === JSON.stringify(brief.site))) return false
  const number = studio.iterations.length + 1
  studioCommit('student.build.prototype.saved', { version: number, method: 'studio-template', template: brief.site.template, title: brief.site.title.trim() }, (current, day) => ({
    ...current, brief, iterations: [...current.iterations, { number, day, site: { ...brief.site }, decision: decision.trim() || 'Turned the project brief into a working prototype.' }],
  }), {
    phases: ['Problem', 'Audience', 'Prototype'], variants: { Prototype: 'prototype-studio' },
    profile: (student) => ({ project: { ...student.project, name: brief.site.title.trim(), audience: brief.site.audience.trim() } }),
  })
  return true
}

export function setZeroDollar(enabled: boolean) {
  const { commit, student } = useOnRamp.getState()
  if (Boolean(student.profile.zeroDollar) === enabled) return
  commit('student.tools.zero-dollar.changed', 'student', { enabled, studentId: student.profile.id, campusId: student.profile.campusId, projectId: student.project.id }, ({ student: current, clock }) => {
    const next = { ...current, profile: { ...current.profile, zeroDollar: enabled } }
    return { student: { ...next, route: routeIds(next, next.routeProgress, clock.simDay) } }
  })
}

export function recordObservation(note: Omit<Observation, 'id' | 'day' | 'version'>) {
  const studio = projectStudio(useOnRamp.getState().student)
  const text = note.text.trim()
  const version = studio.iterations.at(-1)?.number ?? 0
  if (!text || (!version && !studio.external?.Prototype) || studio.observations.some((entry) => sameNote(entry, { ...note, text, version }))) return false
  studioCommit('student.validation.feedback.logged', { theme: note.theme, origin: note.origin, provenance: note.origin === 'simulated' ? 'synthetic' : null, version }, (current, day) => ({
    ...current, observations: [...current.observations, { ...note, text, id: `feedback-${current.observations.length + 1}`, version, day }],
  }), { phases: ['Validate'] })
  return true
}

export function recordExternalWork(phase: Phase, note: string) {
  const { student, clock } = useOnRamp.getState()
  const text = note.trim()
  const stop = planRoute(student.profile, student.routeProgress, { simDay: clock.simDay, blockers: student.blockers }).path.find((item) => item.phase === phase)
  if (!(evidencePhases as readonly Phase[]).includes(phase) || text.length < 8 || !stop?.ready || stop.done) return false
  studioCommit('student.route.external.recorded', { phase, note: text, variantId: stop.variant.id }, (current, day) => ({
    ...current, external: { ...current.external, [phase]: { note: text, day } },
  }), { phases: [phase] })
  return Boolean(useOnRamp.getState().student.routeProgress.completed[phase])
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
  if (studio.handoff || !brief.pitch.trim() || !phaseEvidence(student, 'Prototype').met || !student.routeProgress.completed.Validate) return false
  const ready = allChecked(brief)
  studioCommit('student.build.launch.updated', { ready }, (current) => ({ ...current, brief }), { phases: ready ? ['Pitch', 'Launch'] : ['Pitch'] })
  return true
}

const firstStop = milestoneGraph[0].variants[0]
export const firstTask = `${firstStop.label}: ${firstStop.actions[2]}`

export function joinMentor(role: MentorRole, nextStudentId: string) {
  const { student, commit, cohort } = useOnRamp.getState()
  if (!student.routeProgress.completed.Launch || !phaseEvidence(student, 'Launch').met || projectStudio(student).handoff) return false
  const { profile, project } = student
  const nextStudentName = cohort.find(({ id }) => id === nextStudentId)?.name ?? nextStudentId
  const workPath = '/student/portfolio'
  const payload = { studentId: profile.id, projectId: project.id, campusId: profile.campusId, role, nextStudentId, nextStudentName,
    provenance: profile.provenance ?? null, nextStudentProvenance: 'synthetic', task: firstTask, workPath }
  commit('student.mentor.joined', 'student', payload, ({ student: current, clock, cohort: rows, studentMentors }) => {
    const assignment: MentorAssignment = { id: `${profile.campusId}/${profile.id}/${nextStudentId}`, campusId: profile.campusId, mentorId: profile.id, mentorName: profile.name,
      role, roleName: mentorRoles[role].name, nextStudentId, nextStudentName, projectId: project.id, projectName: project.name, task: firstTask, workPath,
      day: clock.simDay, provenance: profile.provenance ?? null }
    const withHandoff = { ...current, mentorStatus: 'mentoring' as const, studio: { ...projectStudio(current), handoff: { role, studentId: profile.id, nextStudentId, campusId: profile.campusId, day: clock.simDay } } }
    return {
      student: markPhase(withHandoff, 'Give', clock.simDay),
      cohort: rows.map((row) => row.id === profile.id && row.campusId === profile.campusId ? { ...row, stage: 'mentoring' as const } : row),
      studentMentors: [...(studentMentors ?? []).filter(({ id }) => id !== assignment.id), assignment],
    }
  })
  return true
}

/** Deduplicated mentor assignments for Campus Studio and Mission Control, newest last. */
export function mentorAssignments(state: Pick<AppState, 'studentMentors'>, campusId?: string) {
  return (state.studentMentors ?? []).filter((item) => !campusId || item.campusId === campusId)
}
