import { seed } from '../../data/seed'

export type FinanceSlice = { finance: typeof seed.finance }

export const createFinanceSlice = (): FinanceSlice => ({
  finance: structuredClone(seed.finance),
})
