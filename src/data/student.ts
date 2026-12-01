export const interests = [
  ['campus', 'Campus life'],
  ['learning', 'Learning and access'],
  ['work', 'Work and money'],
  ['environment', 'Environment'],
  ['local', 'Local community'],
] as const

export type Category = typeof interests[number][0]
export type Experience = 'none' | 'low' | 'code'
export type Device = 'phone' | 'shared' | 'laptop'
export type TimeBlock = 5 | 15 | 30 | 60
export type StudentProfile = {
  id: string
  name: string
  campusId: string
  goal: string
  provenance?: 'synthetic'
  category: Category
  experience: Experience
  minutesPerWeek: number
  device: Device
  tools: string[]
  hasIdea: boolean
  startedDay: number
  zeroDollar?: boolean
}
export type StudentBlocker = 'credits-expired' | 'no-laptop' | 'feedback'
export type MentorRequest = { id: string; campusId: string; studentId: string; day: number; note: string; status: 'requested' | 'matched' }

export const timeBlocks: TimeBlock[] = [5, 15, 30, 60]

export const blockers: { id: StudentBlocker; label: string }[] = [
  { id: 'credits-expired', label: 'Lovable credits expired' },
  { id: 'no-laptop', label: 'No laptop this week' },
  { id: 'feedback', label: 'Stuck on feedback' },
]

export const mayaProfile: StudentProfile = {
  id: 'maya', name: 'Maya', campusId: 'foothill',
  goal: 'Help students who work nights find a study group',
  provenance: 'synthetic', category: 'work', experience: 'none',
  minutesPerWeek: 60, device: 'laptop', tools: ['lovable', 'google-forms', 'google-sheets'], hasIdea: true, startedDay: 0,
}
