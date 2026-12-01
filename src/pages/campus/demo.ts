import { effectiveCustody } from '../../engine/succession'
import { useOnRamp } from '../../state/store'
import { advanceCampusCalendar, appointCampusSuccessor, openCampusWorkshop, transferCampusItem } from './commands'

const campusId = 'foothill'
const sessionId = 'foothill-demo-handoff'

export function demoHandoff() {
  const handoff = useOnRamp.getState().campusHandoffs[campusId]
  if (!handoff) return
  advanceCampusCalendar(campusId, handoff.graduateDay)
  const candidate = handoff.candidates[0]
  if (candidate) appointCampusSuccessor(campusId, candidate)
  while (transferCampusItem(campusId)) {}
  const { campusHandoffs, campusProgram, campusLive, clock, events } = useOnRamp.getState()
  if (effectiveCustody(campusHandoffs[campusId], clock.simDay).phase !== 'continued') return
  if (campusLive?.id === sessionId || events.some(({ type, payload }) => type === 'campus.live.opened' &&
    payload && typeof payload === 'object' && !Array.isArray(payload) && payload.sessionId === sessionId)) return
  openCampusWorkshop(campusId, campusProgram, sessionId)
}
