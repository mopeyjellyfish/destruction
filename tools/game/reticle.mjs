import {fov} from './scale.mjs'
export function reticle(p,selective){
 const aim=document.getElementById('aim')
 const charging=!p.tool&&(p.motor.charge||0)>.02
 const slamming=!p.tool&&(p.motor.slam||0)>0&&p.connected&&p.motor.age>=0&&p.motor.age<10
 aim.classList.toggle('strike',p.connected&&p.motor.age>=0&&p.motor.age<8)
 aim.classList.toggle('slam',slamming)
 aim.classList.toggle('charging',charging)
 aim.style.setProperty('--charge',charging?String(Math.round((p.motor.charge||0)*360))+'deg':'0deg')
 aim.classList.toggle('waiting',!!p.queued)
 aim.classList.toggle('wrong',!!p.unsuitable)
 aim.classList.toggle('target',!!p.target||!!p.utilityTarget)
 aim.classList.toggle('hazard',!!p.utilityTarget&&p.utilityTarget.state!=='safe')
 if(selective){
  aim.classList.toggle('remove',p.role===1)
  aim.classList.toggle('protect',p.role===-1)
 }
 aim.style.setProperty('--blade',(-90*p.motor.roll)+'deg')
 const saw=p.tool===1||p.tool===2
 const scale=innerHeight/(2*Math.tan(fov.walk*Math.PI/360)*Math.max(.05,p.motor.extension))
 aim.style.translate=saw?(p.motor.slideX*scale)+'px '+(-p.motor.slideY*scale)+'px':''
 aim.classList.toggle('blade',saw&&!p.unsuitable)
}
