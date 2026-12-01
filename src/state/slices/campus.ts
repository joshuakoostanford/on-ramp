import { seed } from '../../data/seed'

export type CampusSlice = { campuses: typeof seed.campuses; cohort: typeof seed.cohort }

export const createCampusSlice = (): CampusSlice => ({
  campuses: structuredClone(seed.campuses),
  cohort: structuredClone(seed.cohort),
})
