export type WorkshopBrief = {
  duration: number
  attendance: number
  experience: 'first-time' | 'returning'
  tools: string
  objective: string
}

export type WorkshopModule = {
  id: string
  title: string
  minutes: number
  exercise: string
  facilitator: string
  materials: string
}

export type WorkshopProgram = { title: string; brief: WorkshopBrief; modules: WorkshopModule[]; followUp: string }

export const defaultBrief: WorkshopBrief = {
  duration: 60, attendance: 24, experience: 'first-time', tools: 'Paper, pens, shared browser',
  objective: 'Build a first version of an idea and test it with a partner.',
}

export function composeWorkshop(input: WorkshopBrief): WorkshopProgram {
  const brief = {
    ...input,
    duration: Number.isInteger(input.duration) ? Math.max(20, Math.min(180, input.duration)) : defaultBrief.duration,
    attendance: Number.isInteger(input.attendance) ? Math.max(1, Math.min(120, input.attendance)) : defaultBrief.attendance,
    tools: input.tools.trim() || 'Paper and pens',
    objective: input.objective.trim() || defaultBrief.objective,
  }
  const tableCount = Math.ceil(brief.attendance / 4)
  const minutes = [.12, .20, .43, .15].map((share) => Math.round(brief.duration * share))
  const returning = brief.experience === 'returning'
  return {
    title: returning ? 'Test the next version' : 'From idea to first build',
    brief,
    modules: [
      { id: 'arrive', title: 'Set the brief', minutes: minutes[0], exercise: brief.objective,
        facilitator: 'Put the goal on screen. Explain that a rough draft is enough. Take attendance locally.',
        materials: 'Agenda and local sign-in.' },
      { id: 'frame', title: returning ? 'Find the weak spot' : 'Name the problem', minutes: minutes[1],
        exercise: returning ? 'Show your current draft. Name a task a user still cannot finish.' : 'Write who has the problem, when it happens and what they do now.',
        facilitator: 'Pair up. Ask each partner to name what they observed, not what they assume.',
        materials: 'A note sheet per participant.' },
      { id: 'build', title: returning ? 'Revise the draft' : 'Make a rough version', minutes: minutes[2],
        exercise: 'Make the smallest version a partner could try. Use paper when a device is unavailable.',
        facilitator: 'Walk the room. If someone is stuck, ask them to sketch only the first action. Plan for ' + tableCount + ' tables (illustrative).',
        materials: brief.tools },
      { id: 'test', title: 'Run a partner test', minutes: minutes[3],
        exercise: 'Hand the draft to a partner without explaining it. Record where they stop.',
        facilitator: 'Ask the maker to stay quiet. Swap roles, then turn each observation into a revision.',
        materials: 'Drafts and a feedback sheet.' },
      { id: 'depart', title: 'Show and leave a next step', minutes: brief.duration - minutes.reduce((sum, end) => sum + end, 0),
        exercise: 'Show what changed. Write the next action and a time to do it.',
        facilitator: 'Invite a volunteer to show their draft. Collect only opt-in contact details for follow-up.',
        materials: 'Project or sketch, plus a follow-up sheet.' },
    ],
    followUp: 'Send participants their own next action after the session. Offer an opt-in check-in the following week. Ask what they tried and what blocked them.',
  }
}

export function workshopTimeline(modules: WorkshopModule[]) {
  let elapsed = 0
  return modules.map((module) => {
    const start = elapsed
    elapsed += module.minutes
    return { ...module, start, end: elapsed }
  })
}

export function clockDisplay(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':')
}
