import { seed } from '../../data/seed'

export type MissionSlice = { org: typeof seed.org }

export const createMissionSlice = (): MissionSlice => ({
  org: structuredClone(seed.org),
})
