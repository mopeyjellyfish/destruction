import {heightAt,maple} from './lots.mjs'

// Office-scale survey in metres, with the street along the lower edge.
// Keep it independent of the Three.js world and physics asset bundle.
export function sketch({id,layout:l,spec}){
 if(!l)return ''
 const [x,z]=maple(l.seed)
 const rect=(u,v,w,h,a=.34)=>`<rect x="${u-w/2}" y="${v-h/2}" width="${w}" height="${h}" fill-opacity="${a}"/>`
 let plan=''
 if(l.floors){
  for(let i=-1;i<=1;i++)for(let j=-2;j<=2;j++){
   const h=heightAt(l,i,j)
   if(h)plan+=rect(j*2.4,-i*2.4,2.4,2.4,.12+.6*h/l.floors)
  }
 }else if(id==='house'||id==='bungalow'){
  plan=rect(.6*l.trim,0,14.4-1.2*l.trim,8.4)+rect(3,4.95,1.2,1.5)+rect(4.2,1.16,.72,.72,.9)
  plan+='<path d="M1.1 -4.2V'+(1.8-1.2*l.opening)+'M1.1 3V4.2M1.1 -1H7.2"/>'
 }else if(id==='stack')plan=rect(4.2,1.16,.72,.72,.9)
 else if(id==='twins')plan=rect(-3.1,0,3.6,1.2*l.length)+rect(3.1,0,3.6,1.2*l.second)
 else if(id==='screens')plan=rect(-1.5,1.35,1.2*l.bays,.3)+rect(1.5,-1.35,1.2*l.bays,.3)
 else{
  const w=id==='garage'?6:id==='pergola'?l.bays*1.2:id==='lockup'?3.6576:3.6,h=(l.length??3)*(id==='lockup'?1.2192:1.2)
  plan=rect(0,0,w,h)+`<path d="M0 ${-h/2}v${h}"/>`
  for(const s of [-1,1])for(const t of [-1,1])plan+=rect(s*w/2,t*h/2,.4,.4,1)
 }
 return `<svg class="sketch" viewBox="-13 -6 24 14" role="img" aria-label="Site plan · ${spec}">
 <path stroke-dasharray=".54 .38" d="M-7.3 -4.3H7.3V4.3H-7.3Z" fill="none"/>
 <path d="M-13 6.2H11M-5.8 6.2V4.3H2.2V6.2M8.7 -4.2v2m-1-1h2" fill="none"/>
 <circle cx="${z-1.8}" cy="${11.95-x}" r=".95" fill="none"/>
 <g transform="translate(${l.offset||0} 0) rotate(${-90*(l.turn||0)})">${plan}</g></svg>`
}
