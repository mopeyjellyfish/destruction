import {headMass} from './tool-motion.mjs'
// Local damage and attachment failure are independent. All thresholds are
// game tuning in effective joules, not measured building specifications.
//                 sound       local   joint  bounce  travel   recip  chain
//                              J       J              metres   work/s at contact
function profile(sound,local,joint,bounce,travel,recip=0,chain=0,skin=false){
 return {sound,local,joint,bounce,travel,recip,chain,skin}
}
const framing=profile('wood',405,630,.56,.013,1.12,1.95)
const upholstery=profile('fiber',130,88,.06,.064,.44)
export const materials={
 gypsum:profile('chalk',47,254,.09,.012,2.6,0,true),
 siding:profile('wood',92,224,.28,.026,2.1,2.72,true),
 osb:profile('strand',147,365,.38,.022,1.54,2.02,true),
 wrap:profile('paper',12,210,.035,.022,3.5,0,true),
 batt:profile('fiber',216,475,.018,.019,1.12,0,true),
 glass:profile('glass',17,18,.03,.004),
 plate:profile('wood',492,744,.61,.007,.92,1.46),
 timber:framing,stud:framing,rafter:framing,
 sash:profile('wood',208,268,.46,.025,1.25,1.82),
 trim:profile('wood',126,112,.31,.032,1.94,2.31),
 deck:profile('strand',183,404,.35,.025,1.32,1.78,true),
 masonry:profile('stone',194,306,.72,.0012),
 brick:profile('stone',203,452,.71,.002),
 ceramic:profile('tile',57,94,.23,.004),
 cabinet:profile('wood',195,238,.36,.021,1.15,1.33),
 appliance:profile('metal',433,640,.52,.015,.16),
 chair:profile('wood',158,126,.34,.038,1.36,1.59),
 loose:profile('loose',61,20,.2,.044),
 flashing:profile('metal',260,133,.32,.032,.64),
 flooring:profile('wood',173,326,.48,.008,1.32,1.86,true),
 panel:profile('wood',185,314,.34,.028,1.34,1.96,true),
 upholstery,door:profile('wood',296,490,.44,.019,1.15,1.58)
}
export function materialFor(u){
 const id=u.material??(u.fitting?'door':u.model==='floor'?'flooring':
  ['gutter','valley','vent'].includes(u.model)?'flashing':
  u.kind==='batt'&&!u.model.includes('_ins')?'upholstery':u.kind)
 const mat=materials[id]
 if(!mat)throw Error('No hand-tool response for '+id)
 return mat
}
export const capacity=12
// Each local mark is two RGBA texels. Signed side is +/- (normal axis + 1).
// Modes: 1 compression, 2 cracking, 3 perforation, 4 kerf, 5 grain split,
// 6 compressed fibre, 7 spalled masonry.
export function axes(side){
 return Math.abs(side)===1?[2,1]:Math.abs(side)===2?[0,2]:[0,1]
}
export function radiusAt(a,b){
 return 1+.086*Math.sin(a*137+b*181)*Math.sin(a*87-b*96)+.046*Math.sin(b*315+a*384)
}
// Kerfs use a tangent in face space. Saves with axis-aligned slots keep
// their original sign convention. An oblique slot also stores its angle.
export function slotAngle(m){return m[8]??(m[6]<0?Math.PI/2:0)}
export function cutBasis(hit,ray,up){
 const [a,b]=axes(hit.side),n=Math.abs(hit.side)-1
 const tangent=up.clone().multiplyScalar(ray.getComponent(n)).addScaledVector(ray,-up.getComponent(n))
 // Carry the cut through the thickness on the same oblique ray.
 const slope=i=>Math.max(-3.99,Math.min(3.99,Math.round(ray.getComponent(i)/ray.getComponent(n)*256)/256))
 hit.sx=slope(a);hit.sy=slope(b)
 const angle=Math.atan2(tangent.getComponent(b),tangent.getComponent(a))
 return angle<0?angle+Math.PI:angle
}
export function perforated(list,p,hammer=false){
 if(!list)return false
 for(const m of list){
  const [x,y,z,r,side,mode,aspect,work]=m
  if(mode!==3&&(mode!==4||work<1||hammer))continue
  const a=Math.abs(side)===1?p.z-z:p.x-x,b=Math.abs(side)===2?p.z-z:p.y-y
  if(mode===4){
   const angle=slotAngle(m),c=Math.cos(angle),s=Math.sin(angle)
   const dz=Math.abs(side)===1?p.x-x:Math.abs(side)===2?p.y-y:p.z-z
   const u=a-(m[9]||0)*dz,v=b-(m[10]||0)*dz
   if(Math.abs(c*u+s*v)<r&&Math.abs(c*v-s*u)<r*Math.abs(aspect))return true
  }else if(a*a+(b/aspect)**2<(r*radiusAt(a,b))**2)return true
 }
 return false
}
// Keep marks in local coordinates, even when a panel detaches and rotates.
// Earlier saves stored spheres and negative-width slots.
export function restoreMark(m){
 if(m.length>=8)return m
 const [x,y,z,r]=m
 return [x,y,z,Math.abs(r),3,r<0?4:3,r<0?.014/-r:1,1]
}
export function accumulate(list,hit,tool,amount,mat){
 const {local:p,side,u}=hit,[a,b]=axes(side),h=p.getComponent(a),v=p.getComponent(b)
 const saw=tool>0
 const angle=hit.angle??(hit.vertical?Math.PI/2:0),c=Math.cos(angle),s=Math.sin(angle)
 let mark=list.find(m=>{
  if(m[4]!==side||(m[5]===4)!==saw)return false
  const x=h-m[a],y=v-m[b]
  if(!saw)return Math.abs(x)<.058&&Math.abs(y)<.054
  return Math.abs(Math.sin(slotAngle(m)-angle))<.18&&Math.abs(c*y-s*x)<.012&&Math.abs(c*x+s*y)<Math.max(.047,m[3]*.93)
 })
 if(!mark){
  if(list.length===capacity){
   // Never heal a hole to make room for another one.
   const replace=list.findIndex(m=>m[5]!==3&&(m[5]!==4||m[7]<1))
   if(replace<0)return null
   list.splice(replace,1)
  }
  mark=[p.x,p.y,p.z,.045,side,saw?4:1,1,0]
  if(saw)mark.push(angle,hit.sx||0,hit.sy||0)
  list.push(mark)
 }
 const was=mark[7]
 mark[7]=Math.min(2,was+amount)
 const d=mark[7],wood=mat.sound==='wood'
 if(saw){
  mark[3]=Math.max(was?mark[3]:0,(tool===1?.112:.174)*Math.min(1,.15+1.07*d))
  mark[6]=(Math.abs(Math.sin(slotAngle(mark)))>.707?-1:1)*(tool===1?.0032:.006)/mark[3]
 }else if(mat===materials.batt){
  // Fibres compact before they separate. A torn opening follows the
  // vertical lay of a batt, with no radial cracks or hard rebound.
  mark[5]=d>=1?3:6
  mark[3]=d>=1?.064+.013*(d-1):.058+.037*d
  mark[6]=1.29
 }else if(mat===materials.masonry){
  mark[5]=7
  mark[3]=.012+.016*Math.min(1,d)
  mark[6]=.76
 }else if(mat.skin){
  mark[5]=d>=1?3:d>.34?2:1
  const size=mat.sound==='chalk'?.106:mat.sound==='paper'?.096:mat.sound==='fiber'?.086:.081
  mark[3]=d<1?.042+.036*d:size*(.91+.23*(d-1)+u.seed*.15)
  mark[6]=wood?.59:mat.sound==='strand'?.76:.93
  if(mat===materials.gypsum&&d>=1){
   // Punching over a stud crushes a smaller patch of the paper face.
   mark[3]*=hit.backed?.63:1
   mark[6]=.86+.19*u.seed
  }
 }else if(wood){
  // Crushed fibres spread slowly. Deep checks are easier to start near
  // the long edges of a narrow face than in the middle of a heavy post.
  const grain=u.grainAxis??u.s.indexOf(Math.max(...u.s))
  const width=grain===b?a:b
  const margin=u.s[width]*.5-Math.abs(p.getComponent(width))
  const threshold=.65+.19*Math.min(1,Math.max(0,margin)/.05)
  mark[5]=d>threshold&&grain!==Math.abs(side)-1?5:1
  mark[3]=.026+Math.sqrt(Math.min(1,d))*.014
  mark[6]=grain===b?1.14:.88
  mark[8]=1 // wood compression, encoded as mode 8 in the surface shader
 }else{
  mark[5]=mat.sound!=='metal'&&d>.22?2:1
  mark[3]=.038+Math.min(1,d)*.027
  mark[6]=.92
 }
 return {mark,opened:was<1&&d>=1}
}
export function impactWork(hit,ray,backed,speed){
 const {u,side}=hit,mat=materialFor(u)
 // Effective face speed peaks near the middle of the stroke. Glancing blows
 // lose their normal component. A stud behind a skin limits its deflection.
 const normal=Math.abs(ray.getComponent(Math.abs(side)-1))
 const energy=.5*headMass*speed*speed*(.09+.91*normal*normal)
 hit.backed=backed
 const support=backed?1.86:1
 if(mat===materials.masonry){
  const [a,b]=axes(side)
  // Recessed mortar at a bed or head joint yields before the fired face.
  const margin=Math.min(...[a,b].map(i=>u.s[i]*.5-Math.abs(hit.local.getComponent(i))))
  hit.joint=margin<.010
  const bond=hit.joint?1.72:1
  return {energy,local:energy/(mat.local*bond),joint:energy*bond/(mat.joint*(.92+.16*u.seed))}
 }
 const thickness=u.material==='panel'?1:mat.skin?Math.max(.61,Math.min(1.95,u.s[Math.abs(side)-1]/({gypsum:.014,osb:.012,siding:.034,wrap:.019,batt:.083,deck:.059}[u.kind]||.02))):1
 const local=energy/(mat.local*support*thickness*(.93+u.seed*.14))
 let joint=energy/(mat.joint*(.86+.28*u.seed))*(backed?.63:1)
 if(mat===framing||mat===materials.plate){
  // End-on loading shortens the timber more readily than it pries it loose.
  const along=u.grainAxis??u.s.indexOf(Math.max(...u.s))
  const end=Math.abs(ray.getComponent(along))
  joint*=1-.55*end*end
  return {energy,local:local*(1-.41*end*end),joint}
 }
 return {energy,local,joint}
}

// A shallow rip along the grain cuts fewer load-bearing fibres than a
// crosscut. A thick member also takes more travel before breakthrough.
export function cuttingWork(hit,tool,power){
 const {u,angle,side}=hit,mat=materialFor(u),[i,j]=axes(side)
 const section=u.fitting?.type==='swing'?.054:u.material==='panel'?.037:u.s[Math.abs(side)-1]
 const grain=u.grainAxis===j?Math.PI/2:u.grainAxis===i||u.kind==='siding'||u.s[i]>u.s[j]?0:Math.PI/2
 const across=mat.sound==='wood'?Math.abs(Math.sin(angle-grain)):1
 const path=section*Math.hypot(1,hit.sx||0,hit.sy||0)
 const resistance=mat.sound==='wood'?Math.max(.76,Math.min(2.6,path/.075)):.96
 const speed=(tool===1?mat.recip:mat.chain)*power*1.16/resistance
 return {local:speed/60,joint:speed/60*(.22+.50*across),energy:speed*2.8,across,section}
}

// Project completed, connected kerfs onto the same line. A crosscut only
// severs a member when it spans its width. Nearby parallel cuts stay separate.
export function spansSection(u,list,cut){
 const [a,b]=axes(cut[4]),angle=slotAngle(cut)
 const c=Math.cos(angle),s=Math.sin(angle)
 // Test the width across the grain even for a steep diagonal.
 const i=cut[12]??(Math.abs(c)>Math.abs(s)?a:b)
 const half=u.s[i]/2
 let min=cut[i],max=min
 const spans=[]
 for(const m of list){
  if(m[5]!==4||m[7]<1||Math.abs(m[4])!==Math.abs(cut[4]))continue
  if(Math.abs(Math.sin(slotAngle(m)-angle))>.15)continue
  if(Math.abs((m[a]-cut[a])*s-(m[b]-cut[b])*c)>.009)continue
  const r=m[3]*Math.abs(i===a?Math.cos(slotAngle(m)):Math.sin(slotAngle(m)))
  spans.push([m[i]-r,m[i]+r])
 }
 for(let i=0;i<spans.length;i++){
  const before=max-min
  for(const [lo,hi] of spans)if(lo<=max+.003&&hi>=min-.003){
   min=Math.min(min,lo);max=Math.max(max,hi)
  }
  if(max-min===before)break
 }
 return min<=-half+.003&&max>=half-.003
}
