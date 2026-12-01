import { describe, expect, it } from 'vitest'
import { financeDefaults as defaults, modelFinance, normalizeInput } from './finance'
import { latestFinanceEffects, latestFinanceShock, setFinanceInput, setFinanceShock } from '../state/slices/finance'
import { useOnRamp } from '../state/store'

describe('annual financial model', () => {
  const baseline = modelFinance(defaults)
  it('reproduces the projected income statement', () => {
    expect(baseline).toMatchObject({
      planned: 24, seats: 25, attendees: 600, cashLines: [8000, 5000, 2000],
      cashSupport: 15000, inKindSupport: 12000, totalSupport: 27000, creditsUsed: 12000,
      cashExpenses: 8440, totalExpenses: 20440, surplus: 6560, deliveryCost: 5040, fixedCost: 3400,
      suppliesPerWorkshop: 150, travelPerWorkshop: 60, perWorkshop: 210,
    })
    expect(baseline.costPerAttendee).toBeCloseTo(14.07)
    expect(baseline.costPerBuilder).toBeCloseTo(46.89)
    expect(baseline.hhi).toBeCloseTo(4133.33)
    expect(baseline.impactEfficiency).toBeCloseTo(21.33)
  })

  it('handles no funding or attendance without dividing by zero', () => {
    expect(modelFinance({ ...defaults, grants: 0, corporate: 0, individual: 0, workshops: 0 })).toMatchObject({
      fundingGap: 3400, costPerAttendee: null, costPerBuilder: null, hhi: null, impactEfficiency: 0,
    })
    expect(normalizeInput('continuation', 120)).toBe(100)
    expect(normalizeInput('attendance', -4)).toBe(0)
    expect(normalizeInput('attendance', NaN)).toBe(25)
  })

  it('limits continued building by mentors and records unused in-kind support separately', () => {
    expect(modelFinance({ ...defaults, mentorHours: 12, continuation: 100, credits: 13000 })).toMatchObject({
      potentialBuilders: 600, builders: 12, inKindSupport: 13000, creditsUsed: 12000, surplus: 6560,
    })
  })

  it('charges staffing hours and adds infrastructure at scale thresholds', () => {
    expect(modelFinance({ ...defaults, staffing: 8 }).cashExpenses).toBe(8680)
    expect(modelFinance({ ...defaults, workshops: 25 })).toMatchObject({ tier: 1, paidHours: 48, infrastructure: 900 })
    expect(modelFinance({ ...defaults, workshops: 49 })).toMatchObject({ tier: 2, paidHours: 120, infrastructure: 2400 })
  })

  it('reduces corporate cash and supplies fewer sessions as a mitigation', () => {
    expect(modelFinance(defaults, { sponsor: 1 })).toMatchObject({ cashSupport: 10000, surplus: 1560 })
    expect(modelFinance(defaults, { sponsor: 2 })).toMatchObject({ planned: 18, attendees: 450, surplus: 2820 })
    expect(modelFinance(defaults, { sponsor: 2, demand: 1 })).toMatchObject({ demand: 900, attendees: 450, waitlisted: 450 })
  })

  it('caps leader-dependent delivery and charges for a handover', () => {
    expect(modelFinance(defaults, { leader: 1 }).workshops).toBe(12)
    expect(modelFinance(defaults, { leader: 2 })).toMatchObject({ workshops: 21, staffingCost: 240 })
  })

  it('removes credits without changing cash and models the no-credit route', () => {
    expect(modelFinance(defaults, { credits: 1 })).toMatchObject({ creditGap: 12000, cashExpenses: 8440, builders: 90 })
    expect(modelFinance(defaults, { credits: 2 }).builders).toBe(144)
  })

  it('reduces workshop capacity when volunteer hours drop and charges for replacements', () => {
    expect(modelFinance(defaults, { volunteers: 1 }).workshops).toBe(12)
    expect(modelFinance(defaults, { volunteers: 2 })).toMatchObject({ workshops: 17, staffingCost: 960 })
  })

  it('turns excess demand into a waitlist and charges for larger sessions', () => {
    expect(modelFinance(defaults, { demand: 1 })).toMatchObject({ demand: 900, waitlisted: 300 })
    expect(modelFinance(defaults, { demand: 2 })).toMatchObject({ attendees: 768, waitlisted: 132, perWorkshop: 238 })
    expect(modelFinance(defaults, { demand: 2 })).toMatchObject({ cashExpenses: 9112, creditGap: 3360, builders: 180 })
    expect(modelFinance({ ...defaults, attendance: 32 }).cashExpenses).toBe(modelFinance(defaults, { demand: 2 }).cashExpenses)
  })

  it('adds capacity costs during expansion, including when shocks are stacked', () => {
    expect(modelFinance(defaults, { expansion: 1, volunteers: 1 })).toMatchObject({ campuses: 5, planned: 48, workshops: 32, infrastructure: 2400 })
    expect(modelFinance(defaults, { expansion: 2 })).toMatchObject({ campuses: 3, planned: 32, infrastructure: 900 })
    expect(modelFinance(defaults, { expansion: 2 })).toMatchObject({ demand: 1200, waitlisted: 400 })
  })

  it('flags operating capacity as unfunded when there is no cash support', () => {
    expect(modelFinance({ ...defaults, grants: 0, corporate: 0, individual: 0 })).toMatchObject({
      workshops: 24, attendees: 600, cashCovered: false, fundingGap: 8440,
    })
  })
})

describe('shared finance events', () => {
  it('publishes atomic scenario effects and exposes them to other environments', () => {
    useOnRamp.getState().resetDemo()
    try {
      setFinanceShock(useOnRamp.getState(), 'leader', 2)
      expect(useOnRamp.getState().events).toHaveLength(0)
      setFinanceShock(useOnRamp.getState(), 'leader', 1)
      expect(latestFinanceShock(useOnRamp.getState().events)).toMatchObject({ source: 'finance', type: 'finance.shock.applied' })
      expect(latestFinanceEffects(useOnRamp.getState().events)).toMatchObject({ workshops: 12 })
      setFinanceShock(useOnRamp.getState(), 'leader', 2)
      expect(latestFinanceEffects(useOnRamp.getState().events)).toMatchObject({ workshops: 21 })
      setFinanceShock(useOnRamp.getState(), 'leader', 0)
      setFinanceInput(useOnRamp.getState(), 'grants', 0)
      expect(latestFinanceShock(useOnRamp.getState().events)?.type).toBe('finance.shock.cleared')
      expect(latestFinanceEffects(useOnRamp.getState().events)).toMatchObject({ workshops: 24, cashBalance: -1440 })
    } finally {
      useOnRamp.getState().resetDemo()
    }
  })

  it('publishes incremental effects and keeps synthetic and historical records unchanged', () => {
    useOnRamp.getState().resetDemo()
    const { student, campuses, cohort } = useOnRamp.getState()
    try {
      setFinanceShock(useOnRamp.getState(), 'expansion', 1)
      expect(latestFinanceShock(useOnRamp.getState().events)?.payload).toMatchObject({
        network: { campusCount: 5, campusDelta: 3 }, effects: { cashBalance: -3640 },
      })
      setFinanceShock(useOnRamp.getState(), 'expansion', 0)
      setFinanceShock(useOnRamp.getState(), 'demand', 1)
      expect(latestFinanceShock(useOnRamp.getState().events)?.payload).toMatchObject({
        pathways: { waitlisted: 300, waitlistDelta: 300, continuingBuilderDelta: 0 },
      })
      setFinanceShock(useOnRamp.getState(), 'credits', 1)
      expect(latestFinanceShock(useOnRamp.getState().events)?.payload).toMatchObject({
        resources: { creditSupportDelta: -12000, unavailableToolIds: ['lovable'] },
        pathways: { creditAffectedStudentIds: ['maya'], continuingBuilderDelta: -90 },
      })
      expect(useOnRamp.getState()).toMatchObject({ student, campuses, cohort })
    } finally {
      useOnRamp.getState().resetDemo()
    }
  })
})
