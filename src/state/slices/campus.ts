import { seed } from '../../data/seed'
import type { CohortStage } from '../../data/seed'
import { composeWorkshop, defaultBrief } from '../../engine/workshopComposer'
import type { WorkshopProgram } from '../../engine/workshopComposer'
import type { Succession } from '../../engine/succession'
import type { ExpansionPlan } from '../../engine/replication'

export type LiveParticipant = { id: string; name: string; completed: string[]; project: string; nextStep: string }
export type LiveSession = {
  campusId: string
  program: WorkshopProgram
  index: number
  remaining: number
  startedAt: number | null
  closed: boolean
  participants: LiveParticipant[]
}

export type CampusSlice = {
  campuses: typeof seed.campuses
  cohort: typeof seed.cohort
  campusProgram: WorkshopProgram
  campusLive: LiveSession | null
  campusHandoffs: Record<string, Succession>
  campusExpansions: ExpansionPlan[]
}

function exampleHandoff(lead: string, candidates: string[], room: string): Succession {
  return { lead, candidates, graduateDay: 273, successor: null, received: [], items: [
    { id: 'run-sheet', title: 'Facilitator run sheet', category: 'Knowledge',
      text: 'Open with a paper example. Pair builders before they open a tool. Leave time for a partner test.' },
    { id: 'access', title: 'Room and access check', category: 'Responsibility',
      text: 'Confirm room layout and accessibility with the venue. Bring paper for anyone without a device.' },
    { id: 'intro', title: 'Student club introduction', category: 'Relationship',
      text: 'Ask ' + room + ' organizers who can receive an introduction. Do not assume the room or date is confirmed.' },
    { id: 'follow-up', title: 'Participant follow-up', category: 'Responsibility',
      text: 'Send next steps only to participants who opted in. Note common blockers for the next facilitator.' },
  ] }
}

export const createCampusSlice = (): CampusSlice => ({
  campuses: structuredClone(seed.campuses),
  cohort: structuredClone(seed.cohort),
  campusProgram: composeWorkshop(defaultBrief),
  campusLive: null,
  campusHandoffs: {
    foothill: exampleHandoff('Avery Chen', ['Jordan Patel', 'Riley Santos'], 'Startup Club'),
    menlo: exampleHandoff('Casey Flores', ['Sasha Kim', 'Remy Singh'], 'International Business Club'),
  },
  campusExpansions: [],
})

export const cohortStages: { id: CohortStage; label: string; prompt: string }[] = [
  { id: 'registered', label: 'Registered', prompt: 'Send a room, a time and a paper-first option before the workshop.' },
  { id: 'attended', label: 'Attended', prompt: 'Leave time for everyone to make a rough version before they leave.' },
  { id: 'first-project', label: 'First project', prompt: 'Ask each maker to schedule a short return session.' },
  { id: 'continued', label: 'Continued', prompt: 'Pair returning makers with someone outside their team for a test.' },
  { id: 'validated', label: 'Validated', prompt: 'Offer an opt-in introduction to a first-time builder.' },
  { id: 'mentoring', label: 'Mentoring', prompt: 'Share a short facilitator brief before the next session.' },
]

export function cohortSnapshot(cohort: CampusSlice['cohort'], student: typeof seed.student) {
  const current = cohort.find(({ id, campusId }) => id === student.profile.id && campusId === student.profile.campusId)
  const previous = current ? cohortStages.findIndex(({ id }) => id === current.stage) : -1
  const completed = student.routeProgress.completed
  const stage = student.mentorStatus === 'mentoring' ? 5
    : student.validation.length || completed.Validate ? 4
    : student.checkIns.length ? 3
    : completed.Prototype ? 2 : 0
  if (!current && stage === 0 && !student.mentorRequests.length && student.profile.provenance !== 'synthetic') return cohort
  const next = { id: student.profile.id, campusId: student.profile.campusId, name: student.profile.name,
    stage: cohortStages[Math.max(previous, stage)].id, provenance: 'synthetic' as const }
  return current ? cohort.map((row) => row === current ? next : row) : [...cohort, next]
}
