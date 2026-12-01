import { changeTime, toggleBlocker } from '../state/studentActions'
import { useOnRamp } from '../state/store'

export const acts=[
  {title:'After the late shift', stop:'Access', route:'/student', cue:'Maya needs a study group that meets after work.'},
  {title:'Build NightShift', stop:'Agency', route:'/student/build?scene=first-build', cue:'Find a late group. Join it. Download the site.'},
  {title:'Fifteen minutes left', stop:'Continuation', route:'/student', cue:'No time for a meeting. Ask one question by message.'},
  {title:'Maya offers to mentor', stop:'Giving forward', route:'/student/give', cue:'Sam is next. The offer is recorded; no session has happened yet.'},
  {title:'The next workshop lead', stop:'Succession', route:'/campus/succession', cue:'The new lead accepted the kit and opened the next workshop.'},
  {title:'Follow the handoff', stop:'Systemic impact', route:'/mission?campus=foothill&view=people', cue:'Foothill’s lead, successor and mentor offer share one campus record.'},
  {title:'Lose a sponsor', stop:'Financial resilience', route:'/finance/stress', cue:'Software credits can’t pay for the room.'},
  {title:'A year after graduation', stop:'The future', route:'/simulator', cue:'Which campuses still run workshops without the founders?'},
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
