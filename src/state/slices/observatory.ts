import { seed } from '../../data/seed'
import { multiplierDefaults } from '../../engine/impact'
import type { MultiplierInputs } from '../../engine/impact'
import type { AppState } from '../store'

export type ObservatorySlice = { observatory: typeof seed.observatory & { failed?: number[]; multiplier?: MultiplierInputs; theoryFocus?: number; flowStage?: number } }

export const createObservatorySlice = (): ObservatorySlice => ({
  observatory: structuredClone(seed.observatory),
})

type ObservatoryActions = Pick<AppState, 'observatory' | 'commit'>

export function selectCampus({ commit, observatory }: ObservatoryActions, selectedCampus: string | null) {
  if (observatory.selectedCampus === selectedCampus) return
  commit('observatory.campus.selected', 'observatory', { selectedCampus }, () => ({ observatory: { ...observatory, selectedCampus } }))
}

export function inspectFlowStage({ commit, observatory }: ObservatoryActions, flowStage: number, label: string) {
  if ((observatory.flowStage ?? 2) === flowStage) return
  commit('observatory.stage.inspected', 'observatory', { stage: label, campusId: observatory.selectedCampus },
    () => ({ observatory: { ...observatory, flowStage } }))
}

export function inspectTheoryLink({ commit, observatory }: ObservatoryActions, theoryFocus: number) {
  if ((observatory.theoryFocus ?? 2) === theoryFocus) return
  commit('observatory.theory.inspected', 'observatory', { link: theoryFocus }, () => ({ observatory: { ...observatory, theoryFocus } }))
}

export function changeTheoryLink({ commit, observatory }: ObservatoryActions, link: number) {
  const prior = observatory.failed ?? []
  const failed = prior.includes(link) ? prior.filter((item) => item !== link) : [...prior, link]
  commit('observatory.theory.changed', 'observatory', { link, blocked: failed.includes(link) }, () => ({ observatory: { ...observatory, failed } }))
}

export function setMultiplier({ commit, observatory }: ObservatoryActions, key: keyof MultiplierInputs, value: number) {
  const multiplier = observatory.multiplier ?? multiplierDefaults
  if (value === multiplier[key]) return
  commit('observatory.multiplier.changed', 'observatory', { key, value }, () => ({ observatory: { ...observatory, multiplier: { ...multiplier, [key]: value } } }))
}
