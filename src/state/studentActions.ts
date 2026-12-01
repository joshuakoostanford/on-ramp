import { mayaProfile } from '../data/student'
import type { MentorRequest, StudentBlocker, StudentProfile, TimeBlock } from '../data/student'
import { planRoute, projectTemplates } from '../engine/routeEngine'
import type { RouteAction, RouteProgress, RouteStop } from '../engine/routeEngine'
import { seed } from '../data/seed'
import { useOnRamp } from './store'
import type { AppState } from './store'
import { phaseEvidence } from './slices/student'

type Student = typeof seed.student
const routeIds = (path: RouteStop[]) => path.map(({ variant }) => variant.id)
const emptyProgress = (day: number): RouteProgress => ({ completed: {}, steps: {}, lastActiveDay: day })
type RouteWorkspace = Pick<AppState, 'clock' | 'savedRoutes' | 'student'>
export function hasRouteWork(student: RouteWorkspace['student']) {
  return Boolean(student.studio || student.checkIns.length || student.mentorRequests.length || student.blockers.length ||
    student.validation.length || student.portfolio.length || Object.keys(student.routeProgress.completed).length ||
    Object.keys(student.routeProgress.steps).length)
}
function stashRoute({ savedRoutes, clock, student }: RouteWorkspace) {
  return { id: 1 + savedRoutes.reduce((highest, r) => Math.max(highest, r.id), 0), day: clock.simDay, student }
}

export function reopenRoute(id: number) {
  const state = useOnRamp.getState()
  const previous = state.savedRoutes.find((r) => r.id === id)
  if (!previous) return false
  state.commit('student.route.reopened', 'student', { projectId: previous.student.project.id }, (s) => ({
    student: previous.student,
    savedRoutes: [stashRoute(s), ...s.savedRoutes.filter((r) => r.id !== id)],
  }))
  return true
}

export function beginStudent(profile: StudentProfile, demo = false) {
  useOnRamp.getState().commit('student.route.started', 'student', { id: profile.id, demo, hasIdea: profile.hasIdea }, (s) => {
    const { clock } = s
    const next = { ...profile, startedDay: clock.simDay }
    const routeProgress = demo ? {
      ...structuredClone(seed.student.routeProgress), lastActiveDay: clock.simDay,
      completed: {
        Problem: { day: clock.simDay, variantId: 'problem-note' },
        Audience: { day: clock.simDay, variantId: 'audience-note' },
      },
    } : emptyProgress(clock.simDay)
    const project = demo ? structuredClone(seed.student.project) : {
      id: `project-${next.category}`, name: projectTemplates[next.category].name, audience: '',
      summary: next.goal, provenance: undefined,
    }
    const progress: Student['progress'] = demo ? { Problem: 'done', Audience: 'done' } : {}
    return { savedRoutes: [stashRoute(s), ...s.savedRoutes], student: {
      ...structuredClone(seed.student),
      profile: next, problemId: demo ? 'working-students' : null,
      route: next.hasIdea ? routeIds(planRoute(next, routeProgress, clock).path) : [],
      routeProgress, project, tools: next.tools, minutesAvailable: 30,
      progress,
    } }
  })
}

export function startMayaRoute() {
  beginStudent(mayaProfile, true)
}

export function chooseProblem(problem: { id: string; title: string; category: StudentProfile['category']; people: string }) {
  useOnRamp.getState().commit('student.problem.selected', 'student', { problemId: problem.id }, (s) => {
    const { student, clock } = s
    const profile: StudentProfile = { ...student.profile, category: problem.category, goal: problem.title, hasIdea: true, startedDay: clock.simDay }
    const routeProgress = emptyProgress(clock.simDay)
    return { savedRoutes: student.profile.hasIdea || hasRouteWork(student) ? [stashRoute(s), ...s.savedRoutes] : s.savedRoutes, student: {
      ...student, studio: undefined, profile, routeProgress, progress: {}, blockers: [], checkIns: [], validation: [], portfolio: [], mentorRequests: [], mentorStatus: 'not-started', problemId: problem.id,
      route: routeIds(planRoute(profile, routeProgress, clock).path),
      project: { id: problem.id, name: projectTemplates[problem.category].name, summary: problem.title, audience: problem.people, provenance: profile.provenance },
    } }
  })
}

export function changeTime(minutes: TimeBlock) {
  const { commit, student } = useOnRamp.getState()
  if (student.minutesAvailable === minutes) return
  commit('student.time.changed', 'student', { minutes }, ({ student }) => ({ student: { ...student, minutesAvailable: minutes } }))
}

export function toggleBlocker(blocker: StudentBlocker) {
  const { commit, student } = useOnRamp.getState()
  const active = !student.blockers.includes(blocker)
  commit('student.route.rerouted', 'student', { blocker, active }, ({ student, clock }) => {
    const blockers = active ? [...student.blockers, blocker] : student.blockers.filter((item) => item !== blocker)
    return { student: { ...student, blockers, route: routeIds(planRoute(student.profile, student.routeProgress, { ...clock, blockers }).path) } }
  })
}

export function logRouteAction(requested: RouteAction) {
  const { commit, student, clock } = useOnRamp.getState()
  const action = planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers }).nextAction(student.minutesAvailable)
  if (action?.id !== requested.id) return
  if (action.finishes && action.stop.phase !== 'Recovery' && !phaseEvidence(student, action.stop.phase).met) return
  commit(action.finishes ? 'student.milestone.completed' : 'student.step.logged', 'student', {
    action: action.id, phase: action.stop.phase, minutes: action.minutes, campusId: student.profile.campusId,
    studentId: student.profile.id, projectId: student.project.id, provenance: student.profile.provenance ?? null,
  }, ({ clock, student }) => {
    const { phase, variant } = action.stop
    const previous = student.routeProgress
    const routeProgress = { ...previous, lastActiveDay: clock.simDay }
    const progress = { ...student.progress }
    if (action.finishes && phase === 'Recovery') routeProgress.recoveredDay = clock.simDay
    if (action.finishes && phase !== 'Recovery') {
      routeProgress.completed = { ...previous.completed, [phase]: { day: clock.simDay, variantId: variant.id } }
      progress[phase] = 'done'
    }
    if (!action.finishes) {
      routeProgress.steps = { ...previous.steps, [variant.id]: [...new Set([...(previous.steps[variant.id] ?? []), action.id])] }
    }
    return { student: { ...student, routeProgress, progress, route: routeIds(planRoute(student.profile, routeProgress, { ...clock, blockers: student.blockers }).path) } }
  })
}

export function logCheckIn(checkpoint: number, note: string) {
  const { commit, student, clock } = useOnRamp.getState()
  if (![1, 7, 14, 30].includes(checkpoint) || clock.simDay - student.profile.startedDay < checkpoint || !note.trim() || student.checkIns.some((entry) => entry.checkpoint === checkpoint)) return
  commit('student.check-in.logged', 'student', { checkpoint, note: note.trim() }, ({ clock, student }) => ({
    student: {
      ...student, checkIns: [...student.checkIns, { checkpoint, day: clock.simDay, note: note.trim() }],
      routeProgress: { ...student.routeProgress, lastActiveDay: clock.simDay },
    },
  }))
}

export function requestMentor(note: string) {
  const { student, clock, commit } = useOnRamp.getState()
  if (!note.trim() || student.mentorRequests.some(({ status }) => status === 'requested')) return
  const request: MentorRequest = { id: `${student.profile.id}-${clock.simDay}-${student.mentorRequests.length}`, campusId: student.profile.campusId,
    studentId: student.profile.id, day: clock.simDay, note: note.trim(), status: 'requested' }
  commit('student.mentor.requested', 'student', request, ({ student }): { student: Student } => ({
    student: { ...student, mentorRequests: [...student.mentorRequests, request] },
  }))
}
