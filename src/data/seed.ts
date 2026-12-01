import { financialBaseline } from './financials'
import { mayaProfile } from './student'
import type { MentorRequest, StudentBlocker, TimeBlock } from './student'
import type { RouteProgress } from '../engine/routeEngine'
import { planRoute } from '../engine/routeEngine'

export type CampusStatus = 'documented-active' | 'planned' | 'prospective' | 'illustrative-new'
export type Campus = {
  id: string
  name: string
  status: CampusStatus
  leader: string | null
  successor: string | null
  readiness: Record<string, number>
  knowledge: { id: string; title: string; text: string }[]
  workshops: { id: string; status: 'documented' | 'planned'; title: string; host?: string; detail?: string }[]
} & (
  { locationVerified: true; city: string; lat: number; lon: number } |
  { locationVerified: false; city: null; lat: null; lon: null }
)

const emptyCampus = { leader: null, successor: null, readiness: {}, knowledge: [], workshops: [] } as const
const station = (id: string, name: string, city: string, lat: number, lon: number, status: CampusStatus): Campus => ({
  ...emptyCampus, knowledge: [], workshops: [], id, name, city, lat, lon, status, locationVerified: true,
})

export const quarterCalendar = [
  { id: 'autumn', label: 'Autumn', startDay: 0, endDay: 91 },
  { id: 'winter', label: 'Winter', startDay: 91, endDay: 182 },
  { id: 'spring', label: 'Spring', startDay: 182, endDay: 273 },
  { id: 'summer', label: 'Summer', startDay: 273, endDay: 365 },
]

export const campusSeed: Campus[] = [
  station('stanford', 'Stanford University', 'Stanford', 37.4275, -122.1697, 'prospective'),
  {
    ...station('menlo', 'Menlo College', 'Atherton', 37.4556, -122.1921, 'documented-active'),
    leader: 'Crystal Romero',
    workshops: [{ id: 'menlo-2026', status: 'documented', title: 'International Business Club workshop', host: 'Crystal Romero', detail: 'NGF’s first workshop of 2026.' }],
  },
  {
    ...station('foothill', 'Foothill College', 'Los Altos Hills', 37.3615, -122.1273, 'documented-active'),
    leader: 'Weng Han Fong',
    workshops: [{ id: 'foothill-return', status: 'documented', title: 'Startup Club workshop', host: 'Weng Han Fong', detail: 'NGF was invited back for a second year.' }],
  },
  station('de-anza', 'De Anza College', 'Cupertino', 37.3192, -122.0450, 'prospective'),
  station('canada', 'Cañada College', 'Redwood City', 37.4488, -122.2643, 'prospective'),
  station('csm', 'College of San Mateo', 'San Mateo', 37.5344, -122.3364, 'prospective'),
  station('skyline', 'Skyline College', 'San Bruno', 37.6307, -122.4677, 'prospective'),
  station('west-valley', 'West Valley College', 'Saratoga', 37.2633, -122.0119, 'prospective'),
  {
    ...emptyCampus, knowledge: [], id: 'alvin', name: 'Alvin College', city: null, lat: null, lon: null, locationVerified: false, status: 'planned',
    workshops: [{ id: 'alvin-planned', status: 'planned', title: 'Planned workshop', detail: 'Nov 3, as listed in the midterm materials.' }],
  },
]

export type CohortStage = 'registered' | 'attended' | 'first-project' | 'continued' | 'validated' | 'mentoring'
type Partner = { name: string; status: 'documented' | 'prospective' }
const mayaProgress: RouteProgress = {
  completed: { Problem: { day: 0, variantId: 'problem-note' }, Audience: { day: 0, variantId: 'audience-note' } },
  steps: {}, lastActiveDay: 0,
}

export const seed = {
  clock: { simDay: 0, calendar: quarterCalendar },
  student: {
    profile: mayaProfile,
    route: planRoute(mayaProfile, mayaProgress, { simDay: 0 }).path.map(({ variant }) => variant.id),
    progress: { Problem: 'done', Audience: 'done' } as Record<string, 'upcoming' | 'current' | 'done'>,
    blockers: [] as StudentBlocker[],
    minutesAvailable: 30 as TimeBlock,
    tools: [...mayaProfile.tools],
    problemId: 'working-students' as string | null,
    routeProgress: mayaProgress,
    checkIns: [] as { checkpoint: number; day: number; note: string }[],
    mentorRequests: [] as MentorRequest[],
    project: {
      id: 'nightshift',
      name: 'NightShift',
      audience: 'Students who work nights',
      summary: 'A way to find study partners whose schedules match yours.',
      provenance: 'synthetic' as 'synthetic' | undefined,
    },
    validation: [] as { id: string; feedback: string; simDay: number }[],
    portfolio: [] as { id: string; title: string; summary: string }[],
    mentorStatus: 'not-started' as 'not-started' | 'ready' | 'mentoring',
  },
  cohort: [
    { id: 'maya', campusId: 'foothill', name: 'Maya', stage: 'attended', provenance: 'synthetic' },
    { id: 'sam', campusId: 'foothill', name: 'Sam', stage: 'registered', provenance: 'synthetic' },
    { id: 'lee', campusId: 'menlo', name: 'Lee', stage: 'first-project', provenance: 'synthetic' },
    { id: 'ani', campusId: 'menlo', name: 'Ani', stage: 'continued', provenance: 'synthetic' },
  ] as { id: string; campusId: string; name: string; stage: CohortStage; provenance: 'synthetic' }[],
  campuses: campusSeed,
  org: {
    pools: { credits: 0, volunteerHours: 0, mentorHours: 0, kits: 0 },
    allocations: [] as { campusId: string; resource: 'credits' | 'volunteerHours' | 'mentorHours' | 'kits'; amount: number }[],
    partners: [
      { name: 'Lovable', status: 'documented' },
      { name: 'Replit', status: 'prospective' },
      { name: 'Canva', status: 'prospective' },
      { name: 'StreetCode', status: 'prospective' },
    ] as Partner[],
    memory: [] as { id: string; title: string; text: string }[],
  },
  finance: { inputs: financialBaseline, shocks: {} as Record<string, number> },
  observatory: { selectedCampus: null as string | null },
  sim: { config: {} as Record<string, number | boolean>, interventions: [] as { id: string; simDay: number }[] },
  demo: { actIndex: 0 },
}
