import {Vector3} from 'three'

// Markers are projected independently of the 3D token so the sequence is
// readable at a distance. Don't let a marker cover the aiming dot.
export function markers(){
 const hud=document.getElementById('hud'),point=new Vector3()
 const labels=Array.from({length:4},(_,i)=>{
  const label=document.createElement('div')
  label.className='cubeMark';label.textContent=i+1;label.hidden=true
  hud.append(label)
  return label
 })
 const strip=document.getElementById('sequence')
 const slots=Array.from(strip.querySelectorAll('i'))
 const mode=strip.querySelector('b'),edit=strip.querySelector('span')
 return (site,camera)=>{
  const p=site?.p,show=p?.tool===5&&p.foot
  let n=0
  if(show){
   if(strip.hidden)strip.hidden=false
   const title=p.cascading?'Active':p.together?'Together':'Cascade'
   if(mode.textContent!==title)mode.textContent=title
   const action=p.focusMark?'Remove '+p.focusMark:'Undo'
   if(edit.textContent!==action)edit.textContent=action
   strip.classList.toggle('busy',!!p.cascading)
   strip.classList.toggle('empty',!p.placed)
   if(p.placed)camera.updateMatrixWorld()
   for(const [cube,pos] of site.tokens){
    if(!cube||!pos)continue
    const label=labels[n++]
    point.fromArray(pos).project(camera)
    const x=Math.round((point.x+1)*innerWidth*.5),y=Math.round((1-point.y)*innerHeight*.5)
    label.hidden=point.z>1||point.z< -1||x<12||x>innerWidth-12||y<50||y>innerHeight
    if(label.hidden)continue
    label.classList.toggle('focused',n===p.focusMark)
    label.style.transform='translate('+(x-12)+'px,'+(y-54)+'px)'
   }
   for(const [i,slot] of slots.entries()){
    slot.classList.toggle('filled',i<p.placed)
    slot.classList.toggle('focused',i+1===p.focusMark)
   }
  }else if(!strip.hidden)strip.hidden=true
  for(;n<4;n++)if(!labels[n].hidden)labels[n].hidden=true
 }
}
