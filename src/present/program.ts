import { changeTime, toggleBlocker } from '../state/studentActions'
import { useOnRamp } from '../state/store'

export const acts=[
  {title:'A place at the table', stop:'Access', route:'/student', seconds:9, cue:'Maya works evenings. Her first idea is a study group that starts after her shift.'},
  {title:'The first build', stop:'Agency', route:'/student/build?scene=first-build', seconds:13, cue:'NightShift is a working prototype. Filter a group, join it, or take the whole site home.'},
  {title:'Fifteen minutes left', stop:'Continuation', route:'/student', seconds:11, cue:'A week later, Maya can’t meet a tester after work. Instead, she sends the draft with one question.'},
  {title:'Leave the light on', stop:'Giving forward', route:'/student/give', seconds:10, cue:'Maya records what she learned and offers to help the next builder.'},
  {title:'A change of hands', stop:'Succession', route:'/campus/succession', seconds:13, cue:'The lead graduates. The next lead inherits the plan and runs the next workshop.'},
  {title:'Read the whole line', stop:'Systemic impact', route:'/mission', seconds:10, cue:'One student, one mentor, one campus handoff. All three are visible beyond this workshop.'},
  {title:'Pull the sponsorship', stop:'Financial resilience', route:'/finance/stress', seconds:11, cue:'Remove the projected sponsor cash. Credits are not cash: they cannot cover the trip or the room.'},
  {title:'After graduation', stop:'The future', route:'/simulator', seconds:13, cue:'Move past graduation. Which campuses can still run a workshop, and what limits the others?'},
] as const
export type Playback={index:number; applied:number; timed:boolean; playing:boolean; remaining:number; done:boolean}
export const startPlayback=(timed:boolean):Playback=>({index:0,applied:0,timed,playing:timed,remaining:acts[0].seconds,done:false})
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
