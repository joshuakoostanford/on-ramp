/** A 24-hour dial, seen through an angled sapphire crystal. */
export function nightDial() {
  const ticks = Array.from({length:96},(_,i)=>{
    const major=i%4===0
    return `<path d="M0 -99v${major?9:4}" transform="rotate(${i*3.75})" stroke="${major?'#dcedfb':'#8493a8'}" stroke-width="${major?1.8:.8}"/>`
  }).join('')
  const hours = ['00','06','12','18'].map((h,i)=>`<text x="${[0,78,0,-78][i]}" y="${[-74,4,81,4][i]}" text-anchor="middle">${h}</text>`).join('')
  return `<div class="night-clock" aria-hidden="true"><div class="clock-seat"></div><div class="clock-crystal"><svg viewBox="-112 -112 224 224">
    <defs><radialGradient id="face" cx=".36" cy=".18" r=".9"><stop stop-color="#536d8e"/><stop offset=".48" stop-color="#1a2b42"/><stop offset=".87" stop-color="#0c1525"/><stop offset="1" stop-color="#526175"/></radialGradient>
    <linearGradient id="steel" x2=".82" y2="1"><stop stop-color="#eff6ff"/><stop offset=".23" stop-color="#535e71"/><stop offset=".41" stop-color="#d4e1ed"/><stop offset=".7" stop-color="#273445"/><stop offset="1" stop-color="#a4bdcd"/></linearGradient></defs>
    <circle r="109" fill="url(#steel)"/><circle r="106" fill="#131f30" stroke="#f4f9ff" stroke-opacity=".6"/><circle r="103" fill="url(#face)"/>
    ${ticks}${hours}<circle r="62" fill="none" stroke="#7895ab" stroke-opacity=".27"/>
    <g id="clock-window"><circle class="clock-arc" r="62" fill="none" stroke="#a4dfff" stroke-width="2.6" pathLength="1440" stroke-dasharray="240 1440" transform="rotate(-90)"/></g>
    <g id="clock-hand"><path d="M-2 8 0-83 2 8Z" fill="#f5f9ff"/><circle cy="-83" r="3" fill="#a0d7ff"/></g><circle r="4.2" fill="url(#steel)"/>
    </svg></div></div>`
}
