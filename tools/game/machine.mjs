import {Vector3, Quaternion} from 'three'
export const v=(x,y,z)=>new Vector3(x,y,z), quat=()=>new Quaternion()
const up=v(0,1,0), axle=v(0,0,1)
export const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const approach=(a,b,rate)=>a+clamp(b-a,-rate/60,rate/60)
export const floorHeight=(x,z)=>x>7.675&&x<16.225&&z>-5.475&&z<9.075?.204:0
const slab=(x,z)=>clamp(Math.min(x-7.12,16.78-x,z+6,9.6-z),0,1)*.207
const yaw=a=>quat().setFromAxisAngle(up,a)
const pitch=a=>quat().setFromAxisAngle(axle,a)
export const fleet=['excavator','dozer','crane','loader']
export const loaderPivot={x:-1.07,y:1.62},loaderLength=2.42
export const fitted=(vehicle,contract)=>vehicle==='loader'?contract?.forks?'forks':'':vehicle==='excavator'?contract?.head||'':''
export const ballRadius=.405,ballMass=2180
export function spawn(vehicle='excavator'){
 const m={vehicle,x:-.36,z:0,y:0,turn:0,swing:0,a:0,b:0,c:0,d:0,ta:0,tb:0,ts:0,td:null,left:0,right:0,tracks:[0,0],load:0}
 if(vehicle==='loader')m.a=m.ta=-.59
 if(vehicle==='dozer')m.a=m.ta=.15
 if(vehicle==='crane'){
  m.a=m.ta=7.15
  Object.assign(m,{bx:m.x+6.45,by:2,bz:m.z,vx:0,vy:0,vz:0,drop:false})
 }
 return m
}
export function sheave(m){
 const angle=m.turn+m.swing
 return v(m.x+6.45*Math.cos(angle),m.y+9.15,m.z-6.45*Math.sin(angle))
}
export function blade(m){
 return v(4.05,m.a,0).applyQuaternion(yaw(m.turn)).add(v(m.x,m.y,m.z))
}
// The winch sets the maximum cable length. A slack cable cannot push the ball.
function pendulum(m){
 const hub=sheave(m),p=v(m.bx,m.by,m.bz),vel=v(m.vx,m.vy,m.vz)
 const old=p.clone()
 vel.y-=9.81/60
 p.addScaledVector(vel.multiplyScalar(.9993),1/60)
 const dir=p.clone().sub(hub),len=dir.length()
 if(m.drop){
  m.a=m.ta=clamp(Math.max(len,m.a),1.38,8.75)
  if(m.a>=8.75)m.drop=false
 }
 if(len>m.a){
  p.copy(hub).addScaledVector(dir,m.a/len)
  vel.copy(p).sub(old).multiplyScalar(60)
 }
 const floor=ballRadius+(p.x>7.67&&p.x<16.23&&p.z>-5.48&&p.z<9.08?.205:0)
 if(p.y<=floor){
  p.y=floor;vel.y=Math.max(0,-vel.y*.16);vel.x*=.95;vel.z*=.95
  m.drop=false
 }
 Object.assign(m,{bx:p.x,by:p.y,bz:p.z,vx:vel.x,vy:vel.y,vz:vel.z})
}
export function attachments(m){
 const root=v(m.x,m.y,m.z),base=yaw(m.turn),cab=yaw(m.turn+m.swing)
 const arm=cab.clone().multiply(pitch(m.a)),stick=cab.clone().multiply(pitch(m.a+m.b))
 const bucket=stick.clone().multiply(pitch(m.c)),thumb=stick.clone().multiply(pitch(m.d))
 const joint=v(.5,1.57,0).applyQuaternion(cab).add(root)
 const elbow=v(4.541,3.71,0).applyQuaternion(arm).add(joint)
 const wrist=v(.888,-2.748,0).applyQuaternion(stick).add(elbow)
 const tip=v(-.762,-1.701,0).applyQuaternion(bucket).add(wrist)
 const claw=v(-.762,-1.701,0).applyQuaternion(pitch(-.65)).applyQuaternion(thumb).add(wrist)
 const grip=tip.clone().lerp(claw,.5)
 const bodies=[]
 function tool(name,origin,rot,x,y,z,w,h,d,factor,angle=0){
  bodies.push({name,p:v(x,y,z).applyQuaternion(rot).add(origin),q:rot.clone().multiply(pitch(angle)),w,h,d,factor})
 }
 if(m.vehicle==='loader'){
  const lift=base.clone().multiply(pitch(m.a)),tilt=base.clone().multiply(pitch(m.b))
  const pivot=v(loaderPivot.x,loaderPivot.y,0).applyQuaternion(base).add(root)
  const wrist=v(loaderLength,0,0).applyQuaternion(lift).add(pivot)
  const forks=m.head==='forks'
  const tip=v(forks?1.64:1.16,-.18,0).applyQuaternion(tilt).add(wrist)
  if(forks){
   for(const s of [-1,1])tool('edge',wrist,tilt,.926,-.177,s*.532,1.493,.071,.132,1.12)
   tool('back',wrist,tilt,.17,.42,0,.122,.87,1.86,.35)
  }else{
   tool('edge',wrist,tilt,1.046,-.16,0,.27,.113,2.09,1.14)
   tool('sole',wrist,tilt,.539,-.164,0,.996,.098,2.087,.65)
   tool('blade',wrist,tilt,.137,.154,0,.133,.62,2.09,.7)
   for(const s of [-1,1])tool('wing',wrist,tilt,.422,.098,s*1.04,.735,.468,.076,.79,-.28)
  }
  for(const s of [-1,1]){
   tool('boom',pivot,lift,1.19,0,s*.941,2.54,.28,.172,.35)
   tool('belt',root,base,-.12,.41,.836*s,2.36,.811,.433,.52)
  }
  tool('chassis',root,base,-.19,.749,0,2.55,1.021,1.437,.34)
  tool('cab',root,base,.21,1.573,0,1.381,1.375,1.352,.24)
  return {bodies,cab,wrist,tip}
 }
 if(m.vehicle==='dozer'){
  const edge=blade(m),tilt=base.clone().multiply(pitch(m.b))
  tool('edge',edge,tilt,.119,.181,0,.215,.38,5.18,1.34,.68)
  tool('blade',edge,tilt,-.229,1.079,0,.395,1.52,5.05,.88)
  tool('lip',edge,tilt,-.057,1.812,0,.229,.39,5.06,.98,-.35)
  for(const side of [-1,1]){
   tool('wing',edge,tilt,.12,.782,side*2.495,.51,1.47,.16,1.13)
   tool('belt',root,base,0,.647,side*1.34,5.05,1.21,.69,.59)
  }
  tool('chassis',root,base,0,1.6,0,5.15,2.39,2.4,.35)
  tool('cab',root,base,-.97,3.36,0,1.7,1.79,2.1,.25)
  tool('ripper',root,base,-3.18,1.34,0,.55,1.89,.36,1.25)
  return {bodies,cab,wrist:edge.clone().add(v(0,1.9,0)),tip:edge}
 }
 if(m.vehicle==='crane'){
  const ball=v(m.bx,m.by,m.bz)
  tool('ball',ball,quat(),0,0,0,ballRadius*2,ballRadius*2,ballRadius*2,1)
  for(const s of [-1,1])tool('belt',root,base,0,.52,s*1.068,4.16,.979,.803,.46)
  tool('chassis',root,base,0,.945,0,3.39,1.07,2.26,.27)
  tool('cab',root,cab,-.62,1.98,0,4.4,1.7,2.76,.24)
  tool('lattice',root,cab,3.55,5.3,0,9.64,.66,.72,.29,Math.atan2(7.7,5.8))
  return {bodies,cab,tip:ball,wrist:ball}
 }
 tool('teeth',wrist,bucket,-.324,-1.592,0,.967,.174,m.head==='rake'?2:1.15,m.head==='rake'?.59:1.6,.117)
 tool('sole',wrist,bucket,.521,-1.498,0,.893,.183,1.144,1.16,.12)
 tool('heel',wrist,bucket,.942,-.925,0,.273,1.036,1.14,1.15)
 tool('back',wrist,bucket,.35,-.322,0,1.058,.384,1.047,1)
 tool('thumb',wrist,thumb,-1.32,-.694,0,.263,.746,.826,1.07,-.82)
 tool('tine',wrist,thumb,-.615,-.219,0,1.24,.226,.702,1,.328)
 tool('stick',elbow,stick,.454,-1.28,0,.367,2.782,.372,.67,.316)
 tool('boom',joint,arm,3.35,3.44,0,2.48,.502,.469,.55,.172)
 for(const s of [1,-1])tool('belt',root,base,0,.52,s*1.068,4.16,.979,.803,.91)
 tool('chassis',root,base,0,.945,0,3.39,1.07,2.26,.71)
 tool('cab',root,cab,-.623,1.787,0,4.36,1.315,2.74,.52)
 tool('roof',root,cab,.435,2.795,-.873,1.68,1.03,1.084,.48)
 return {bodies,grip,tip,claw,cab,wrist}
}
export function drive(m,input){
 const {keys,dx=0,dy=0,wheel=0,toggle=false}=input
 const axis=(p,n)=>Number(keys.has(p))-Number(keys.has(n)),fine=keys.has('shift')?.35:1
 const travel=axis('w','s'),turn=axis('a','d')
 const dozer=m.vehicle==='dozer',crane=m.vehicle==='crane',loader=m.vehicle==='loader'
 const traction=(m.y>.09?1:Math.abs(m.z)<4?.93:.8)*(1-m.load*(dozer?.42:.76))
 const speed=(loader?3.36:crane?1.41:dozer?2.72:m.siteDrive?1.56:2.65)*travel,steer=(crane?.83:dozer?1.03:1.21)*turn
 const accel=travel?(loader?2.92:dozer?1.88:crane?1.51:m.siteDrive?1.84:3.8):5.4
 m.left=approach(m.left,(speed-steer)*fine*traction,accel)
 m.right=approach(m.right,(speed+steer)*fine*traction,accel)
 m.tracks[0]+=m.left/60;m.tracks[1]+=m.right/60
 m.turn+=(m.right-m.left)/(loader?102:153)
 const f=(m.left+m.right)/120
 m.x=clamp(m.x+Math.cos(m.turn)*f,-8.5,19)
 m.z=clamp(m.z-Math.sin(m.turn)*f,-9.45,11.37)
 m.y=approach(m.y,slab(m.x,m.z),.84)
 if(loader){
  const power=fine*(1-.48*m.load)
  m.ta=clamp(m.ta+(axis('k','i')*.012-dy*.0037)*fine,-.619,.69)
  m.tb=clamp(m.tb+((axis('left','right')+axis('q','e'))*.021-wheel*.0012)*fine,-.94,.68)
  if(toggle){m.ta=-.619;m.tb=0}
  m.b=approach(m.b,m.tb,1.08*power)
  const a=approach(m.a,m.ta,.66*power)
  const reach=m.head==='forks'?1.68:1.196
  const x=loaderPivot.x+loaderLength*Math.cos(a)+reach*Math.cos(m.b)
  const floor=slab(m.x+Math.cos(m.turn)*x,m.z-Math.sin(m.turn)*x)-m.y
  const drop=.218*Math.cos(m.b)-Math.min(.04*Math.sin(m.b),reach*Math.sin(m.b))
  // The lowest lip (or fork heel) follows the slab when crowding down.
  m.a=Math.max(a,Math.asin((floor+drop-loaderPivot.y)/loaderLength))
  return attachments(m)
 }
 if(dozer){
  m.ta=clamp(m.ta+(axis('k','i')*.023-dy*.0047+axis('right','left')*.023)*fine,0,1.65)
  m.tb=clamp(m.tb+(axis('e','q')*.009-wheel*.00077-dx*.0012)*fine,-.31,.36)
  if(toggle){m.ta=0;m.tb=0}
  m.b=approach(m.b,m.tb,.51*fine)
  const edge=blade(m),floor=(edge.x>7.5&&edge.x<16.4&&edge.z>-5.48&&edge.z<9.08?.205:0)
  m.a=Math.max(floor-m.y+Math.max(0,-m.b*.3),approach(m.a,m.ta,1.39*fine*(1-.45*m.load)))
  return attachments(m)
 }
 if(crane){
  m.ts=clamp(m.ts+(axis('z','x')*.012-dx*.0032)*fine,m.swing-.22,m.swing+.22)
  m.swing=approach(m.swing,m.ts,.7*fine)
  const hoist=(axis('e','q')+axis('i','k')+axis('right','left'))*.035+wheel*.002+dy*.006
  if(hoist)m.drop=false
  if(toggle)m.drop=!m.drop
  m.ta=clamp(m.ta+hoist*fine,1.38,8.75)
  m.a=approach(m.a,m.ta,2.11*fine)
  pendulum(m)
  return attachments(m)
 }
 m.ts=clamp(m.ts+(axis('z','x')*.018-dx*.0045)*fine,m.swing-.24,m.swing+.24)
 m.ta=clamp(clamp(m.ta+(axis('k','i')*.0085-dy*.0026)*fine,m.a-.129,m.a+.129),-.63,.68)
 m.tb=clamp(clamp(m.tb+(axis('e','q')*.013-wheel*.00154)*fine,m.b-.44,m.b+.44),-.93,.93)
 const rate=1-.37*m.load
 m.swing=approach(m.swing,m.ts,1.26*rate)
 m.a=approach(m.a,m.ta,.584*rate)
 m.b=approach(m.b,m.tb,.96*rate)
 if(toggle)m.td=(m.td===.65||m.d>=Math.min(.65,m.c+.65)-1e-4)?-.715:.65
 const cmd=clamp(axis('l','j')+axis('right','left'),-1,1)
 if(cmd>0&&m.td===.65)m.td=null
 m.c=clamp(m.c+cmd*fine*rate*.021,Math.max(-.87,m.d-.65),1.12)
 const stop=Math.min(.65,m.c+.65)
 if(axis('u','o')){m.td=null;m.d=clamp(m.d+axis('u','o')*.022*fine,-.715,stop)}
 if(m.td!=null){
  const goal=Math.min(m.td,stop)
  m.d=approach(m.d,goal,1.56*fine)
  if(goal===m.d)m.td=null
 }
 // Project the boom up to the pavement when the linkage reaches its ground stop.
 let rig=attachments(m)
 for(let pass=0;pass<3;pass++){
  let correction=0
  for(const b of rig.bodies.slice(0,6)){
   const t=v(1,0,0).applyQuaternion(b.q).y
   const drop=(Math.abs(t)*b.w+Math.sqrt(Math.max(0,1-t*t))*b.h)/2
   const floor=b.p.x>7.67&&b.p.x<16.23&&b.p.z>-5.48&&b.p.z<9.08?.208:.004
   correction=Math.max(correction,(floor+drop-b.p.y)/Math.max(1,Math.hypot(b.p.x-m.x,b.p.z-m.z)-.5))
  }
  if(correction<.0001)break
  m.a+=correction;m.ta=Math.max(m.ta,m.a);rig=attachments(m)
 }
 return rig
}
