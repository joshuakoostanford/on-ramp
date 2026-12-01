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
  worksheet?: { title: string; fields: string[] }
}

export type WorkshopProgram = { title: string; brief: WorkshopBrief; modules: WorkshopModule[]; followUp: string }

export const defaultBrief: WorkshopBrief = {
  duration: 60, attendance: 24, experience: 'first-time', tools: 'Paper, pens, shared browser',
  objective: 'Build a first version of an idea and test it with a partner.',
}

type ModuleTemplate = {
  label: string
  share: number
  content: (brief: WorkshopBrief) => Omit<WorkshopModule, 'id' | 'minutes'>
}

function fixed(label: string, share: number, exercise: string, facilitator: string, materials: string,
  worksheet?: WorkshopModule['worksheet']): ModuleTemplate {
  return { label, share, content: () => ({ title: label, exercise, facilitator, materials, worksheet }) }
}

export const workshopModuleLibrary = {
  arrive: { label: 'Set the brief', share: .12, content: (brief) => ({
    title: 'Set the brief', exercise: brief.objective,
    facilitator: 'Put the goal on screen. Explain that a rough draft is enough. Take attendance locally.',
    materials: 'Agenda and local sign-in.',
  }) },
  frame: { label: 'Frame the problem', share: .20, content: (brief) => ({
    title: brief.experience === 'returning' ? 'Find the weak spot' : 'Name the problem',
    exercise: brief.experience === 'returning'
      ? 'Show your current draft. Name a task a user still cannot finish.' : 'Write who has the problem, when it happens and what they do now.',
    facilitator: 'Pair up. Ask each partner to name what they observed, not what they assume.',
    materials: 'Participant worksheet.',
  }) },
  build: { label: 'Make a first draft', share: .43, content: (brief) => ({
    title: brief.experience === 'returning' ? 'Revise the draft' : 'Make a rough version',
    exercise: 'Make the smallest version a partner could try. Use paper when a device is unavailable.',
    facilitator: 'Walk the room. If someone is stuck, ask them to sketch only the first action. Plan for ' +
      Math.ceil(brief.attendance / 4) + ' tables (illustrative).',
    materials: brief.tools,
    worksheet: { title: 'First draft', fields: ['Who will use this, and when?', 'What should they be able to do?', 'Sketch the first action.'] },
  }) },
  test: fixed('Run a partner test', .15, 'Hand the draft to a partner without explaining it. Record where they stop.',
    'Ask the maker to stay quiet. Swap roles, then turn each observation into a revision.', 'Drafts and a feedback sheet.'),
  depart: fixed('Show and leave a next step', .10, 'Show what changed. Write the next action and a time to do it.',
    'Invite a volunteer to show their draft. Collect only opt-in contact details for follow-up.', 'Project or sketch, plus a follow-up sheet.'),
  'interview-brief': { label: 'Choose an interview topic', share: .12, content: (brief) => ({
    title: 'Choose an interview topic', exercise: brief.objective,
    facilitator: 'Ask everyone to name a recent experience they want to understand. Keep the topic narrow and explain that people may skip any question.',
    materials: 'Paper and pens. No recording device needed.',
  }) },
  'interview-questions': fixed('Write open questions', .20,
    'Write questions about what someone actually did. Replace questions that can be answered with yes or no.',
    'Model these questions: “Tell me about the last time this happened.” “What did you do first?” “Where did you get stuck?” “What happened next?”',
    'Participant worksheet and pens.'),
  'interview-rehearsal': fixed('Rehearse in pairs', .43,
    'Take turns interviewing and answering. Ask about a real example. Write down one detail the other person actually said.',
    'Pair people and ask them to swap roles halfway through. Listen for leading questions and ask each interviewer to try one neutral follow-up.',
    'Participant worksheet and pens. No devices.',
    { title: 'Paired interview rehearsal', fields: ['Write your questions.', 'Record observations: what did your partner say or do?', 'Which answer needs a follow-up question?'] }),
  'interview-observations': fixed('Compare notes', .15,
    'Underline a direct quote or behavior. Put your interpretation on a separate line.',
    'Ask pairs to compare what they heard with what they concluded. Use the feedback sheet to capture one question worth asking differently.',
    'Interview notes and a feedback sheet.'),
  'interview-wrap': fixed('Plan the next interview', .10,
    'Choose a person to ask and rewrite the question that gave you the least useful answer.',
    'Ask each interviewer to name a person they can invite without pressure. Use the follow-up sheet to record when they will ask.',
    'Follow-up sheet.'),
  'website-brief': { label: 'Set the website task', share: .12, content: (brief) => ({
    title: 'Set the website task', exercise: brief.objective,
    facilitator: 'Show a local page in a browser. Ask learners to choose a visitor and one thing the visitor must be able to find or do.',
    materials: 'Agenda, code editor and local browser. Paper for a fallback sketch.',
  }) },
  'website-task': fixed('Sketch the visitor path', .20,
    'Sketch a page with a heading, a short explanation and one visible action linked to the task.',
    'Review the first screen with each pair. Ask them to cut navigation or extra sections that do not help the visitor finish.',
    'Paper or an editor and the participant worksheet.'),
  'website-build': { label: 'Code a single page', share: .43, content: (brief) => ({
    title: 'Code a single page',
    exercise: 'Build one HTML page with a clear heading, short task instructions and a link or button. Open it in a browser.',
    facilitator: 'Code the heading and action in front of the room, then let pairs choose their own task. Open the file locally and check that the action works.',
    materials: brief.tools + '. A code editor and a browser if available.',
    worksheet: { title: 'Single-page website', fields: ['Who is the visitor, and what is their task?', 'List the heading, instructions and action you will build.', 'What will your partner click, and what should happen?'] },
  }) },
  'website-test': fixed('Test the page with a partner', .15,
    'Give your partner only the task. Watch where they click, whether the action works and what confuses them.',
    'Let the partner drive the browser without coaching. Ask the maker to record the first hesitation and then check the link or button themselves.',
    'Local website and a feedback sheet.'),
  'website-wrap': fixed('Show the most useful fix', .10,
    'Show the page before and after one change. Write down what still needs a browser test.',
    'Ask each builder to demo the visitor task, not the code. Capture the next check on the follow-up sheet.',
    'Working page and a follow-up sheet.'),
} satisfies Record<string, ModuleTemplate>

export type WorkshopModuleId = keyof typeof workshopModuleLibrary
export const workshopModuleOptions = (Object.keys(workshopModuleLibrary) as WorkshopModuleId[])
  .map((id) => ({ id, label: workshopModuleLibrary[id].label }))

function moduleFromLibrary(id: WorkshopModuleId, brief: WorkshopBrief, minutes: number): WorkshopModule {
  return { ...workshopModuleLibrary[id].content(brief), id, minutes }
}

export function composeWorkshop(input: WorkshopBrief): WorkshopProgram {
  const brief = {
    ...input,
    duration: Number.isInteger(input.duration) ? Math.max(20, Math.min(180, input.duration)) : defaultBrief.duration,
    attendance: Number.isInteger(input.attendance) ? Math.max(1, Math.min(120, input.attendance)) : defaultBrief.attendance,
    tools: input.tools.trim() || 'Paper and pens',
    objective: input.objective.trim() || defaultBrief.objective,
  }
  const activity = /\binterview\b/i.test(brief.objective) ? 'interview' : /\b(website|web[ -]?(page|site|app)|html)\b/i.test(brief.objective) ? 'website' : 'prototype'
  const moduleIds: WorkshopModuleId[] = activity === 'interview'
    ? ['interview-brief', 'interview-questions', 'interview-rehearsal', 'interview-observations', 'interview-wrap']
    : activity === 'website' ? ['website-brief', 'website-task', 'website-build', 'website-test', 'website-wrap']
    : ['arrive', 'frame', 'build', 'test', 'depart']
  let remaining = brief.duration
  return {
    title: activity === 'interview' ? 'Practice a user interview' : activity === 'website' ? 'Build and test a website' :
      brief.experience === 'returning' ? 'Test the next version' : 'From idea to first build',
    brief,
    modules: moduleIds.map((id, index) => {
      const minutes = index === moduleIds.length - 1 ? remaining : Math.round(brief.duration * workshopModuleLibrary[id].share)
      remaining -= minutes
      return moduleFromLibrary(id, brief, minutes)
    }),
    followUp: activity === 'interview' ? 'Send each participant their revised question. Offer an opt-in check-in after their next interview.' :
      activity === 'website' ? 'Share the participant’s next browser test with them. Ask for one observation from a new visitor at an opt-in check-in.' :
      'Send participants their own next action after the session. Offer an opt-in check-in the following week. Ask what they tried and what blocked them.',
  }
}

export function addWorkshopModule(program: WorkshopProgram, id: WorkshopModuleId): WorkshopProgram {
  if (!Object.hasOwn(workshopModuleLibrary, id) || program.modules.some((module) => module.id === id)) return program
  return { ...program, modules: [...program.modules, moduleFromLibrary(id, program.brief, Math.max(1, Math.round(program.brief.duration * workshopModuleLibrary[id].share)))] }
}

export function arrangeWorkshopModules(program: WorkshopProgram, id: string, action: 'earlier' | 'later' | 'remove'): WorkshopProgram {
  const index = program.modules.findIndex((module) => module.id === id)
  if (index < 0 || program.modules.length < 2) return program
  const modules = [...program.modules]
  if (action === 'remove') modules.splice(index, 1)
  else {
    const target = index + (action === 'earlier' ? -1 : 1)
    if (!modules[target]) return program
    ;[modules[index], modules[target]] = [modules[target], modules[index]]
  }
  return { ...program, modules }
}

export function workshopWorksheets(program: WorkshopProgram) {
  const sheets = program.modules.flatMap(({ worksheet }) => worksheet ? [worksheet] : [])
  if (sheets.length || !program.modules.length) return sheets
  return [{ title: program.modules[0].title, fields: ['What did you try?', 'What did you notice?', 'What will you try next?'] }]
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
