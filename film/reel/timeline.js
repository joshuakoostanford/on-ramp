import {makeProduct} from './product.js'
async function mount(){
  await Promise.all([document.fonts.load('600 64px Grotesque'),document.fonts.load('500 40px Mono')])
  const draw=await makeProduct(document.querySelector('#negative'))
  const local={seconds:0}
  const seek=()=>draw(local.seconds+10)
  const timeline=window.gsap.timeline({paused:true})
  timeline.to(local,{seconds:48,duration:48,ease:'none',onUpdate:seek},0)
  seek()
  window.__timelines={product:timeline}
  window.drawProduct=draw
}
mount().catch(error=>{window.filmError=String(error);console.error(error)})
