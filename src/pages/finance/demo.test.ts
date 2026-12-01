import { expect, it } from 'vitest'
import { useOnRamp } from '../../state/store'
import { setFinanceShock } from '../../state/slices/finance'
import { demoSponsorLoss } from './demo'

it('applies sponsor loss once through the real scenario command without disturbing other shocks', () => {
  useOnRamp.getState().resetDemo()
  try {
    setFinanceShock(useOnRamp.getState(), 'credits', 1)
    expect(demoSponsorLoss()).toBe(true)
    expect(demoSponsorLoss()).toBe(false)
    expect(useOnRamp.getState().finance.shocks).toMatchObject({ credits: 1, sponsor: 1 })
    expect(useOnRamp.getState().events).toHaveLength(2)
    expect(useOnRamp.getState().events.at(-1)).toMatchObject({
      type: 'finance.shock.applied', source: 'finance', payload: { id: 'sponsor', effects: { cashBalance: 1560 } },
    })
    setFinanceShock(useOnRamp.getState(), 'sponsor', 2)
    expect(demoSponsorLoss()).toBe(false)
    expect(useOnRamp.getState().finance.shocks.sponsor).toBe(2)
  } finally {
    useOnRamp.getState().resetDemo()
  }
})
