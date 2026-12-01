import { setFinanceShock } from '../../state/slices/finance'
import { useOnRamp } from '../../state/store'

export function demoSponsorLoss() {
  const state = useOnRamp.getState()
  if (state.finance.shocks.sponsor) return false
  setFinanceShock(state, 'sponsor', 1)
  return true
}
