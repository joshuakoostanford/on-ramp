import { seed } from '../../data/seed'

export type ObservatorySlice = { observatory: typeof seed.observatory }

export const createObservatorySlice = (): ObservatorySlice => ({
  observatory: structuredClone(seed.observatory),
})
