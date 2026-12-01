import { changeTime, toggleBlocker } from '../state/studentActions'
import { useOnRamp } from '../state/store'

export const acts=[
  {title:'After the late shift', stop:'Access', route:'/student', cue:'Maya has 30 minutes. On-Ramp picks her next step.'},
  {title:'Build NightShift', stop:'Agency', route:'/student/build?scene=first-build', cue:'Set when the shift ends, join a group, then download the site.'},
  {title:'Fifteen minutes left', stop:'Continuation', route:'/student', cue:'Switch to 5 min. The next step shrinks to fit.'},
  {title:'Maya offers to mentor', stop:'Giving forward', route:'/student/give', cue:'Maya offered to mentor Sam. Record their first meeting.'},
  {title:'The next workshop lead', stop:'Succession', route:'/campus/succession', cue:'Jordan accepted the handoff. Enter the next workshop.'},
  {title:'Follow the handoff', stop:'Systemic impact', route:'/mission?campus=foothill&view=people', cue:'One record: who led, who took over, who mentors.'},
  {title:'Lose a sponsor', stop:'Financial resilience', route:'/finance/stress', cue:'Switch a shock on or off. The plan redraws.'},
  {title:'A year after graduation', stop:'The future', route:'/simulator', cue:'Drag the month to compare both futures.'},
] as const
const units=import.meta.glob<Record<string,()=>void>>('../pages/**/demo.ts',{eager:true})
function run(unit:string,fn:string){
  const command=units[`../pages/${unit}/demo.ts`]?.[fn]
  if(!command)throw new Error(`This release does not include the ${acts.find(a=>a.route.includes(unit.split('/')[0]))?.stop ?? unit} command.`)
  command()
}
export function applyAct(index:number){
  const s=useOnRamp.getState()
  if(index===1)run('student/build','demoFirstBuild')
  if(index===2){
    if(s.clock.simDay<7)s.advance(7-s.clock.simDay,'present')
    changeTime(15)
    if(!s.student.blockers.includes('credits-expired'))toggleBlocker('credits-expired')
    if(!s.student.blockers.includes('feedback'))toggleBlocker('feedback')
  }
  if(index===3)run('student/build','demoGiveForward')
  if(index===4)run('campus','demoHandoff')
  if(index===6)run('finance','demoSponsorLoss')
  if(index===7)run('simulator','demoFuture')
  s.commit('demo.act.opened','present',{index},()=>({demo:{actIndex:index}}))
}
