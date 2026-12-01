import type { ProblemBrief } from '../data/problems'
import type { Category, Experience } from '../data/student'

const experienceRank: Record<Experience, number> = { none: 0, low: 1, code: 2 }

export function radarFit(brief: ProblemBrief, interest: Category | 'all', experience: Experience, minutes: number): number {
  return (interest === 'all' || brief.category === interest ? 2 : 0) +
    (experienceRank[experience] >= experienceRank[brief.minimumExperience] ? 1 : 0) + (minutes >= brief.minutes ? 1 : 0)
}
