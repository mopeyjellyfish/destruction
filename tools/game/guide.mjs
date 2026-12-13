import {Vector3} from 'three'

// Keep lines a constant pixel width while the projected workpiece moves.
// The motor reticle shows where the blade is, and the uncut trace stays
// visible while the operator's hands temporarily cover the work.
export function cutGuide(){
 const ns='http://www.w3.org/2000/svg'
 const overlay=document.createElementNS(ns,'svg')
 overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none'
 document.getElementById('aim').before(overlay)
 function line(stroke,width,dash,alpha){
  const path=document.createElementNS(ns,'path')
  for(const [key,value] of Object.entries({fill:'none',stroke,'stroke-width':width,'stroke-dasharray':dash,'stroke-linecap':'round',opacity:alpha}))path.setAttribute(key,value)
  overlay.appendChild(path)
  return path
 }
 const other=line('#fff8dd',1.55,'2 5',.65)
 const outline=line('#192023',4,'none',.56)
 const target=line('#fff7db',2,'6 5',.96)
 const ends=line('#84ffeb',5,'none',1)
 const kerf=line('#ffbd48',3.5,'none',1)
 const pos=new Vector3()
 return (g,camera)=>{
  if(!g){if(overlay.style.display!=='none')overlay.style.display='none';return}
  camera.updateMatrixWorld()
  const paths=[],caps=[]
  for(const points of g.cut?[...g.lines,g.cut]:g.lines){
   let d=''
   for(const p of points){
    pos.fromArray(p).project(camera)
    if(pos.z>1||pos.z< -1){overlay.style.display='none';return}
    const x=((pos.x+1)*innerWidth/2).toFixed(1),y=((1-pos.y)*innerHeight/2).toFixed(1)
    d+=(d?'L':'M')+x+' '+y
    if(!paths.length&&(p===points[0]||p===points.at(-1)))caps.push('M'+x+' '+y+'h.3')
   }
   paths.push(d)
  }
  overlay.style.display='block'
  const set=(path,d)=>{if(path.getAttribute('d')!==d)path.setAttribute('d',d)}
  set(kerf,g.cut?paths.pop():'')
  if(g.cut)kerf.setAttribute('stroke',g.deep?'#84ffeb':'#ffbd48')
  set(ends,caps.join(''));set(outline,paths[0]);set(target,paths[0]);set(other,paths.slice(1).join(''))
 }
}
