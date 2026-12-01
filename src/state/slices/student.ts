import { seed } from '../../data/seed'

export type StudentSlice = { student: typeof seed.student }

export const createStudentSlice = (): StudentSlice => ({
  student: structuredClone(seed.student),
})
