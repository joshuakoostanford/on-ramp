import { teamDepartures } from '../../engine/simulator'
import { simulatorActions } from '../../state/slices/simulator'
import { useOnRamp } from '../../state/store'

export function demoFuture() {
  const actions = simulatorActions(useOnRamp.getState)
  actions.seekSimulator(teamDepartures[1].month)
  actions.requestSimulatorVerdict()
  return '/simulator'
}
