import { seed } from '../../data/seed'

export type SimulatorSlice = { sim: typeof seed.sim }

export const createSimulatorSlice = (): SimulatorSlice => ({
  sim: structuredClone(seed.sim),
})
