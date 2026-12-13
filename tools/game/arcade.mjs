import * as T from 'three'
import {finish} from './workwear.mjs'

// The handheld control and its readout live in the first-person pass.
// Only the orbiting and marked tokens live in world space.
export function arcade(scene,model,bake,close){
 const parts={}
 model.updateMatrixWorld(true)
 for(const g of model.children)parts[g.name]=new T.Mesh(bake(g.children,0,undefined,finish),close)
 function screen(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const mat=new T.MeshBasicMaterial({map,toneMapped:false})
  return {ctx:c.getContext('2d'),map,mat}
 }
 const {ctx,mat,map}=screen(384,216)
 const display=new T.Mesh(new T.PlaneGeometry(.111,.065),mat)
 display.position.set(0,.13,.062)
 parts.console.add(display)
 const tag=screen(128,56)
 tag.ctx.fillStyle='#161613';tag.ctx.fillRect(0,0,128,56)
 tag.ctx.fillStyle='#fff4d7';tag.ctx.font='bold 46px monospace';tag.ctx.fillText('TNT',22,44)
 for(let i=0;i<4;i++){
  const plane=new T.Mesh(new T.PlaneGeometry(.142,.061),tag.mat)
  plane.rotation.y=i*Math.PI/2
  plane.translateZ(.114);parts.cube.add(plane)
 }
 for(const key of ['cube','pulse']){
  const ring=new T.Mesh(new T.TorusGeometry(key==='cube'?.168:.102,.005,6,40),
   new T.MeshBasicMaterial({color:key==='cube'?0xff5831:0x58fff1,toneMapped:false}))
  ring.rotation.x=1.26;parts[key].add(ring)
 }
 let last=''
 function update(p){
  const cube=p.tool===5,ready=!p.cooldown
  const count=p.placed||0,key=[cube,ready,count,p.target,p.focusMark,p.together,p.cascading].join('/')
  if(key===last)return
  last=key
  const ink=cube?'#ff9d5c':'#64fff1'
  ctx.fillStyle='#081619';ctx.fillRect(0,0,384,216)
  ctx.fillStyle=ink;ctx.font='bold 24px monospace'
  ctx.fillText('LOWLINE   /   0'+(p.tool+1),20,34)
  ctx.font='bold 63px monospace';ctx.fillText(cube?'TNT  '+count+'/4':'PULSE',18,109)
  ctx.fillStyle='#eafcf9';ctx.font='bold 26px monospace'
  ctx.fillText(cube&&p.cascading?'ACTIVE':!ready?'CYCLING':cube?(p.together?'ALL AT ONCE':'CASCADE'):p.target?'LOCKED':'SCANNING',20,157)
  for(let i=0;i<20;i++){
   ctx.fillStyle=(cube?i<count*5:ready)?ink:'#34494b'
   ctx.fillRect(20+i*17.5,177,13,16)
  }
  map.needsUpdate=true
 }
 const pool=[]
 function world(tokens=[],tick){
  for(const item of pool)item.visible=false
  for(let i=0;i<tokens.length;i++){
   const [cube,pos,born,rotation]=tokens[i]
   if(!pos)continue
   if(!pool[i]||pool[i].userData.cube!==cube){
    if(pool[i])scene.remove(pool[i])
    const m=pool[i]=(cube?parts.cube:parts.pulse).clone()
    m.userData.cube=cube;scene.add(m)
   }
   const m=pool[i]
   m.visible=true;m.position.fromArray(pos)
   if(rotation)m.quaternion.fromArray(rotation)
   else m.rotation.set(0,cube?0:(tick-born)*.27,0)
   m.children.at(-1).rotation.z=tick*.1
   m.children.at(-1).rotation.y=.54*Math.sin(tick*.1)
   m.children.at(-1).scale.setScalar(1.12+.12*Math.sin(tick*.25))
  }
 }
 return {hand:parts.console,update,world}
}
