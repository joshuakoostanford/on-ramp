import { changeTime, toggleBlocker } from '../state/studentActions'
import { useOnRamp } from '../state/store'

export const acts=[
  {title:'Maya’s workshop', stop:'Access', route:'/student', seconds:9, cue:'Maya wants a study group that meets after work.'},
  {title:'The first build', stop:'Agency', route:'/student/build?scene=first-build', seconds:13, cue:'Find a NightShift group, join it or download the prototype.'},
  {title:'Fifteen minutes left', stop:'Continuation', route:'/student/tools', seconds:11, cue:'A week later, Maya’s credits expire. She has 15 minutes to work.'},
  {title:'Maya becomes a mentor', stop:'Giving forward', route:'/student/give', seconds:10, cue:'Maya saves her test notes and offers to mentor Sam.'},
  {title:'A new campus lead', stop:'Succession', route:'/campus/succession', seconds:13, cue:'The graduating lead hands the workshop plan to a successor.'},
  {title:'Campus activity', stop:'Systemic impact', route:'/mission', seconds:10, cue:'Choose a campus to see its students, mentors and lead.'},
  {title:'Sponsor loss', stop:'Financial resilience', route:'/finance/stress', seconds:11, cue:'Remove projected sponsor cash. Tool credits can’t pay for travel.'},
  {title:'After graduation', stop:'The future', route:'/simulator', seconds:13, cue:'Advance past graduation to see which campuses can still host workshops.'},
] as const
export type Playback={index:number; applied:number; timed:boolean; playing:boolean; remaining:number; done:boolean}
export const startPlayback=(timed:boolean):Playback=>({index:0,applied:0,timed,playing:timed,remaining:acts[0].seconds,done:false})
const units=import.meta.glob<Record<string,()=>void>>('../pages/**/demo.ts',{eager:true})
function run(unit:string,fn:string){
  const command=units[`../pages/${unit}/demo.ts`]?.[fn]
  if(!command)throw new Error(`This build can’t open the ${acts.find(a=>a.route.includes(unit.split('/')[0]))?.stop ?? unit} chapter. Choose Exit to restore your workspace.`)
  command()
}
export function applyAct(index:number){
  const s=useOnRamp.getState()
  if(index===1)run('student/build','demoFirstBuild')
  if(index===2){
    if(s.clock.simDay<7)s.advance(7-s.clock.simDay,'present')
    changeTime(15)
    if(!s.student.blockers.includes('credits-expired'))toggleBlocker('credits-expired')
  }
  if(index===3)run('student/build','demoGiveForward')
  if(index===4)run('campus','demoHandoff')
  if(index===6)run('finance','demoSponsorLoss')
  if(index===7)run('simulator','demoFuture')
  s.commit('demo.act.opened','present',{index},()=>({demo:{actIndex:index}}))
}
