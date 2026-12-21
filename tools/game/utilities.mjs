import {Quaternion,Euler} from 'three'
import {v,quat,clamp,floorHeight} from './machine.mjs'
import {person} from './scale.mjs'
import {sitePoint} from './lots.mjs'
import {blastWave} from './powers.mjs'

const half=Math.PI/2,slab=.225
const tmp=v(),invQ=quat(),origin=v(),dir=v(),localHit=v()

// Catalog of realistic utility components with physical bounds, durability,
// network type and blast response.
export const specs={
 gas_valve:   {net:'gas',  shutoff:true,  volatile:true,  label:'Gas Main Valve',    s:[.32,.66,.38], hp:1.0, tier:3, radius:5.0, force:6.4, kick:18},
 gas_pipe:    {net:'gas',  shutoff:false, volatile:true,  label:'Gas Line',          s:[.14,.14,1.8], hp:.52, tier:2, radius:3.9, force:5.0, kick:15},
 boiler:      {net:'gas',  shutoff:false, volatile:true,  label:'Gas Water Heater',  s:[.62,1.42,.62],hp:.88, tier:3, radius:5.6, force:7.2, kick:20},
 propane:     {net:'fuel', shutoff:false, volatile:true,  label:'Propane Tank',      s:[.40,.92,.40], hp:.52, tier:2, radius:4.6, force:6.0, kick:17.5},
 fuel_drum:   {net:'fuel', shutoff:false, volatile:true,  label:'Fuel Drum',         s:[.60,.94,.60], hp:.62, tier:3, radius:5.2, force:6.8, kick:19},
 elec_panel:  {net:'elec', shutoff:true,  volatile:false, label:'Main Breaker Box',  s:[.24,.72,.52], hp:.92, tier:2, radius:2.4, force:2.8, kick:10},
 elec_conduit:{net:'elec', shutoff:false, volatile:false, label:'Live Power Wiring', s:[.12,.12,1.6], hp:.45, tier:1, radius:1.8, force:1.8, kick:7},
 elec_outlet: {net:'elec', shutoff:false, volatile:false, label:'Live Junction Box', s:[.20,.26,.16], hp:.35, tier:1, radius:1.5, force:1.4, kick:6},
 transformer: {net:'elec', shutoff:false, volatile:true,  label:'HV Transformer',    s:[.95,1.25,.85],hp:1.12,tier:4, radius:6.4, force:7.8, kick:21.5},
 water_valve: {net:'water',shutoff:true,  volatile:false, label:'Water Main Valve',  s:[.30,.62,.34], hp:.88, tier:0, radius:0,   force:0,   kick:0},
 water_pipe:  {net:'water',shutoff:false, volatile:false, label:'Cold Water Pipe',   s:[.13,.13,1.7], hp:.48, tier:0, radius:0,   force:0,   kick:0},
 hot_pipe:    {net:'water',shutoff:false, volatile:false, label:'Hot Water Pipe',    s:[.13,.13,1.6], hp:.48, tier:0, radius:0,   force:0,   kick:0}
}

function rotatedHalf(s,q){
 const [x,y,z,w]=q
 const xx=x*x,yy=y*y,zz=z*z,xy=x*y,xz=x*z,yz=y*z,wx=w*x,wy=w*y,wz=w*z
 const m00=Math.abs(1-2*(yy+zz)),m01=Math.abs(2*(xy-wz)),m02=Math.abs(2*(xz+wy))
 const m10=Math.abs(2*(xy+wz)),m11=Math.abs(1-2*(xx+zz)),m12=Math.abs(2*(yz-wx))
 const m20=Math.abs(2*(xz-wy)),m21=Math.abs(2*(yz+wx)),m22=Math.abs(1-2*(xx+yy))
 return [
  (m00*s[0]+m01*s[1]+m02*s[2])*.5,
  (m10*s[0]+m11*s[1]+m12*s[2])*.5,
  (m20*s[0]+m21*s[1]+m22*s[2])*.5
 ]
}

function footprint(nodes){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,maxY=0
 const wallKinds=new Set(['stud','brick','siding','osb','plate','timber'])
 const structural=nodes.filter(n=>!n.tree&&n.p[1]>=.24&&(n.post||n.model==='pier'||wallKinds.has(n.kind)))
 const list=structural.length?structural:nodes.filter(n=>!n.tree&&n.kind!=='glass'&&n.kind!=='loose')
 for(const n of list){
  const h=rotatedHalf(n.s,n.q)
  minX=Math.min(minX,n.p[0]-h[0])
  maxX=Math.max(maxX,n.p[0]+h[0])
  minZ=Math.min(minZ,n.p[2]-h[2])
  maxZ=Math.max(maxZ,n.p[2]+h[2])
  maxY=Math.max(maxY,n.p[1]+h[1])
 }
 // Also include full roof height in maxY
 for(const n of nodes)if(!n.tree&&n.kind!=='loose')maxY=Math.max(maxY,n.p[1]+rotatedHalf(n.s,n.q)[1])
 if(!Number.isFinite(minX))return {minX:10,maxX:14,minZ:0,maxZ:3.6,maxY:3,cx:12,cz:1.8}
 return {minX,maxX,minZ,maxZ,maxY,cx:(minX+maxX)*.5,cz:(minZ+maxZ)*.5}
}

function nearestHost(nodes,p,maxDist=1.9){
 let best=-1,bestD=maxDist*maxDist
 for(let i=0;i<nodes.length;i++){
  const n=nodes[i]
  if(n.tree||n.kind==='glass'||n.kind==='loose'||n.kind==='wrap'||n.kind==='batt')continue
  const dx=n.p[0]-p[0],dy=n.p[1]-p[1],dz=n.p[2]-p[2]
  const d=dx*dx+dy*dy+dz*dz
  if(d<bestD){bestD=d;best=i}
 }
 return best
}

// Realistic utility profiles per building & lot seed: NOT all buildings have
// gas + electric! Open frames (pergola, windbreaks, stack, basic shed/lockup)
// have none; barns/parking/all-electric homes have electrics without gas, etc.
export function utilityProfile(site,layout={}){
 const hazard=layout?.hazard||null
 const seed=layout?.seed
 const s=seed===undefined?0:Math.abs(seed)
 if(hazard==='safeprep')return {gas:true,elec:true,water:true,propane:true,fuel:false}
 if(hazard==='volatile')return {gas:['garage','bungalow','house','office','tower','warehouse'].includes(site),elec:true,water:true,propane:true,fuel:true}
 switch(site){
  case 'pergola':
  case 'screens':
  case 'stack':
   return {gas:false,elec:false,water:false,propane:false,fuel:false}
  case 'shed':
   if(seed!==undefined&&(layout.windowsBoth||s%3===1))
    return {gas:false,elec:true,water:false,propane:s%2===0,fuel:false}
   return {gas:false,elec:false,water:false,propane:false,fuel:false}
  case 'twins':
   if(seed!==undefined&&s%2===1)
    return {gas:false,elec:true,water:false,propane:false,fuel:false}
   return {gas:false,elec:false,water:false,propane:false,fuel:false}
  case 'glasshouse':
   return {gas:seed!==undefined&&s%3===0,elec:false,water:true,propane:false,fuel:false}
  case 'lockup':
   if(seed!==undefined&&s%2===1)
    return {gas:false,elec:true,water:false,propane:false,fuel:false}
   return {gas:false,elec:false,water:false,propane:false,fuel:false}
  case 'garage':
   if(seed!==undefined&&s%3===1)return {gas:false,elec:true,water:true,propane:true,fuel:false}
   if(seed!==undefined&&s%3===2)return {gas:true,elec:false,water:false,propane:true,fuel:false}
   return {gas:true,elec:true,water:true,propane:true,fuel:false}
  case 'bungalow':
   if(seed!==undefined&&s%4===3)return {gas:false,elec:true,water:true,propane:false,fuel:false}
   return {gas:true,elec:true,water:true,propane:true,fuel:false}
  case 'house':
   return {gas:true,elec:true,water:true,propane:true,fuel:true}
  case 'office':
  case 'tower':
   return {gas:true,elec:true,water:true,propane:false,fuel:false}
  case 'parking':
   return {gas:false,elec:true,water:true,propane:false,fuel:false}
  case 'warehouse':
   return {gas:s%2===0,elec:true,water:true,propane:true,fuel:true}
  case 'barn':
   return {gas:false,elec:true,water:true,propane:false,fuel:true}
  default:
   return {gas:false,elec:false,water:false,propane:false,fuel:false}
 }
}

// Deterministically build realistic, flush-mounted utilities for every site type.
// Called BEFORE layout.turn/offset transform or transformed directly if already shifted.
export function generateUtilities(id,level,layout={},transformed=false){
 const nodes=level.nodes
 if(!nodes?.length)return []
 const items=[]
 const f=footprint(nodes)
 const hazard=layout?.hazard||null
 const site=id||'bungalow'
 const prof=utilityProfile(site,layout)
 if(!prof.gas&&!prof.elec&&!prof.water&&!prof.propane&&!prof.fuel)return []
 const add=(type,x,y,z,yaw=0,opts={})=>{
  const sp=specs[type]
  const s=(opts.s||sp.s).slice()
  const q=new Quaternion().setFromEuler(new Euler(opts.pitch||0,yaw,opts.roll||0,'YXZ'))
  const p=[x,y,z]
  const hostId=opts.ground?-1:(opts.hostId??nearestHost(nodes,p,opts.hostRange??1.65))
  items.push({
   id:items.length,type,net:sp.net,p,q:q.toArray(),s,yaw,
   label:opts.label||sp.label,shutoff:sp.shutoff,volatile:sp.volatile,
   hostId,hp:sp.hp,tier:sp.tier,radius:sp.radius,force:sp.force,kick:sp.kick,
   vertical:!!opts.vertical
  })
 }
 const pipe=(type,x1,y1,z1,x2,y2,z2,opts={})=>{
  const dx=x2-x1,dy=y2-y1,dz=z2-z1
  const len=Math.hypot(dx,dy,dz)
  if(len<.22)return
  const mx=(x1+x2)*.5,my=(y1+y2)*.5,mz=(z1+z2)*.5
  const vertical=Math.abs(dy)>Math.hypot(dx,dz)*1.2
  if(vertical){
   add(type,mx,my,mz,0,{...opts,s:[.14,len,.14],vertical:true})
  }else{
   const yaw=Math.atan2(dx,dz)
   add(type,mx,my,mz,yaw,{...opts,s:[.14,.14,len]})
  }
 }

 const utilVariant=(layout?.seed??0)%3 // 0=Front Street Mains, 1=Side Alley Utility Wall, 2=Rear Utility Annex
 if(site==='bungalow'||site==='house'){
  const frontX=f.minX-.14, backX=f.maxX+.14
  const kitchenZ=Math.min(f.minZ+1.45,f.cz-1.8)
  const breakerZ=Math.min(f.minZ+3.75,f.cz+.2)
  const bathZ=Math.max(f.maxZ-1.55,f.cz+2.2)

  // GAS NETWORK (only if this home has mains gas!)
  if(prof.gas){
   if(utilVariant===1){
    add('gas_valve',f.cx-1.4,slab+.78,f.minZ-.15,Math.PI,{ground:true,label:'Gas Main Valve'})
    pipe('gas_pipe',f.cx-1.4,slab+1.08,f.minZ+.35,f.maxX-.78,slab+1.08,f.minZ+.35,{label:'Kitchen Gas Line'})
   }else if(utilVariant===2){
    add('gas_valve',backX,slab+.78,kitchenZ+.3,half,{ground:true,label:'Rear Gas Main Valve'})
    pipe('gas_pipe',f.maxX-.3,slab+1.08,kitchenZ+.3,f.cx-.8,slab+1.08,f.minZ+.42,{label:'Kitchen Gas Line'})
   }else{
    add('gas_valve',frontX,slab+.78,kitchenZ,-half,{ground:true,label:'Gas Main Valve'})
    pipe('gas_pipe',frontX+.08,slab+1.18,kitchenZ,frontX+.08,slab+1.18,f.minZ+.35)
    pipe('gas_pipe',frontX+.35,slab+1.05,f.minZ+.38,f.cx+1.6,slab+1.05,f.minZ+.38,{label:'Kitchen Gas Line'})
   }
   add('boiler',f.maxX-.78,slab+.71,f.minZ+1.72,Math.PI,{ground:false,label:'Hot Water Boiler'})
   pipe('gas_pipe',f.cx+1.4,slab+1.05,f.minZ+.42,f.maxX-.78,slab+1.05,f.minZ+1.4,{label:'Boiler Gas Feed'})
   pipe('gas_pipe',f.cx+.2,slab+1.05,f.minZ+.42,f.cx+.2,slab+1.05,f.cz-.5,{label:'Hall Gas Branch'})
  }
  if(prof.propane){
   add('propane',frontX-.42,slab+.46,f.minZ+.55,0,{ground:true,label:'BBQ Propane Tank'})
   add('propane',backX+.35,slab+.46,kitchenZ+.6,0,{ground:true,label:'Spare Propane Tank'})
  }

  // ELECTRICAL NETWORK
  if(prof.elec){
   if(utilVariant===2){
    add('elec_panel',f.cx+1.2,slab+1.36,f.minZ-.15,Math.PI,{label:'Main Breaker Panel'})
   }else{
    add('elec_panel',frontX,slab+1.36,breakerZ,-half,{label:'Main Breaker Panel'})
   }
   pipe('elec_conduit',frontX+.06,slab+1.75,breakerZ,frontX+.06,slab+2.52,breakerZ,{label:'Service Mast'})
   pipe('elec_conduit',frontX+.45,slab+2.28,breakerZ,f.maxX-.45,slab+2.28,breakerZ,{label:'Main Power Bus'})
   pipe('elec_conduit',f.maxX-.45,slab+2.28,breakerZ,f.maxX-.45,slab+1.55,f.minZ+.65,{label:'Kitchen Power Wiring'})
   add('elec_outlet',f.cx+.8,slab+1.12,f.minZ+.38,0,{label:'Kitchen Appliance Outlet'})
   add('elec_outlet',f.maxX-.38,slab+1.18,f.cz-.2,-half,{label:'Living Room Outlet'})
   add('elec_outlet',f.cx-.6,slab+1.28,breakerZ,0,{label:'Hallway Junction Box'})
  }

  // PLUMBING NETWORK
  if(prof.water){
   if(utilVariant===1){
    add('water_valve',backX,slab+.58,bathZ-.3,half,{ground:true,label:'Rear Water Main Valve'})
   }else{
    add('water_valve',frontX,slab+.58,bathZ,-half,{ground:true,label:'Water Main Shutoff'})
   }
   pipe('water_pipe',frontX+.35,slab+.82,bathZ,f.maxX-.55,slab+.82,bathZ,{label:'Bathroom Cold Main'})
   pipe('water_pipe',f.maxX-.55,slab+.82,bathZ,f.maxX-.55,slab+1.82,bathZ-.1,{label:'Shower Cold Riser'})
   pipe('hot_pipe',f.maxX-.62,slab+1.35,f.minZ+1.72,f.maxX-.62,slab+1.35,bathZ-.8,{label:'Hot Water Copper Line'})
   pipe('water_pipe',f.cx+1.2,slab+.68,f.minZ+.42,f.maxX-.78,slab+.68,f.minZ+1.45,{label:'Kitchen Sink Supply'})
  }

  if(site==='house'){
   if(prof.gas){
    pipe('gas_pipe',f.maxX-.78,slab+1.42,f.minZ+1.72,f.maxX-.78,slab+3.45,f.minZ+1.72,{label:'2nd Floor Gas Riser'})
    add('boiler',f.maxX-.78,slab+3.36,f.minZ+2.15,Math.PI,{label:'Upstairs Gas Furnace'})
   }
   if(prof.elec){
    pipe('elec_conduit',frontX+.42,slab+2.4,breakerZ,frontX+.42,slab+4.75,breakerZ,{label:'2nd Floor Power Riser'})
    pipe('elec_conduit',frontX+.42,slab+4.75,breakerZ,f.maxX-.55,slab+4.75,breakerZ,{label:'Upstairs Wiring'})
    add('elec_outlet',f.cx,slab+3.85,f.minZ+.55,0,{label:'Upstairs Junction Box'})
   }
   if(prof.water){
    pipe('water_pipe',f.maxX-.55,slab+1.8,bathZ,f.maxX-.55,slab+4.35,bathZ,{label:'Upstairs Plumbing Stack'})
    pipe('hot_pipe',f.maxX-.68,slab+1.8,bathZ-.3,f.maxX-.68,slab+4.35,bathZ-.3,{label:'Upstairs Hot Riser'})
   }
   if(prof.fuel)add('fuel_drum',backX+.45,slab+.47,bathZ-1.1,0,{ground:true,label:'Heating Oil Tank'})
  }
 }else if(site==='shed'||site==='twins'){
  const shifts=site==='twins'?[-3.1,3.1]:[0]
  const baseMinZ=site==='twins'?f.cz-1.8:f.minZ
  const baseMaxZ=site==='twins'?f.cz+1.8:f.maxZ
  for(const dz of shifts){
   const sideZ=baseMaxZ+dz+.13
   const midX=f.cx
   if(prof.elec){
    add('elec_panel',midX-.65,slab+1.26,sideZ,0,{label:'Workshop Breaker Box'})
    pipe('elec_conduit',midX-.65,slab+1.65,sideZ-.22,midX+.75,slab+2.05,sideZ-.22)
    add('elec_outlet',midX+.45,slab+1.25,sideZ-.22,Math.PI,{label:'Bench Power Outlet'})
   }
   if(prof.water){
    add('water_valve',midX+.65,slab+.55,sideZ,0,{ground:true,label:'Garden Water Valve'})
    pipe('water_pipe',midX+.65,slab+.92,sideZ-.18,midX+.65,slab+1.85,sideZ-.18)
   }
   if(prof.propane){
    add('propane',f.maxX+.38,slab+.46,baseMaxZ+dz-.75,0,{ground:true,label:'Workshop Propane Tank'})
   }
   if(hazard==='volatile'){
    add('propane',f.maxX+.38,slab+.46,baseMinZ+dz+.75,0,{ground:true,label:'Reserve Propane Tank'})
    add('fuel_drum',midX,slab+.47,baseMinZ+dz-.48,0,{ground:true,label:'Fuel Canister Drum'})
   }
  }
 }else if(site==='garage'||site==='lockup'){
  const sideA=f.maxZ+.14, sideB=f.minZ-.14
  if(prof.gas){
   add('gas_valve',f.cx-.9,slab+.78,sideA,0,{ground:true,label:'Garage Gas Shutoff'})
   pipe('gas_pipe',f.cx-.9,slab+1.2,sideA-.25,f.cx+1.2,slab+1.2,sideA-.25,{label:'Heater Gas Pipe'})
   add('boiler',f.maxX-.78,slab+.71,f.maxZ-.78,Math.PI,{label:'Workshop Space Heater'})
  }
  if(prof.elec){
   add('elec_panel',f.cx+.85,slab+1.34,sideA,0,{label:'Garage Breaker Panel'})
   pipe('elec_conduit',f.cx+.85,slab+1.85,sideA-.24,f.cx-1.3,slab+2.15,sideA-.24)
   add('elec_outlet',f.cx,slab+1.28,sideA-.24,Math.PI,{label:'Workshop Outlet'})
  }
  if(prof.water){
   add('water_valve',f.cx-.7,slab+.58,sideB,Math.PI,{ground:true,label:'Garage Water Valve'})
   pipe('water_pipe',f.cx-.7,slab+1.0,sideB+.24,f.cx+1.1,slab+1.0,sideB+.24)
  }
  if(prof.propane){
   add('propane',f.maxX+.42,slab+.46,f.cz-.55,0,{ground:true,label:'Welding Propane Tank'})
   add('propane',f.maxX+.42,slab+.46,f.cz+.65,0,{ground:true,label:'Acetylene Cylinder'})
  }
 }else if(site==='office'||site==='tower'||site==='parking'){
  const floors=Math.max(2,Math.round((f.maxY-slab)/3.08))
  const frontX=f.minX-.22
  if(prof.gas)add('gas_valve',frontX,slab+.82,f.minZ+1.2,-half,{ground:true,label:'Building Gas Main'})
  if(prof.elec){
   add('elec_panel',frontX,slab+1.38,f.minZ+2.8,-half,{ground:true,label:'Main Switchgear'})
   add('transformer',frontX-.75,slab+.63,f.minZ+.15,-half,{ground:true,label:'HV Pad Transformer'})
  }
  if(prof.water)add('water_valve',frontX,slab+.68,f.maxZ-1.2,-half,{ground:true,label:'Sprinkler Main Valve'})
  if(prof.gas)add('boiler',f.cx+1.2,slab+.72,f.minZ+1.4,0,{label:'Main Mechanical Boiler'})
  const maxRiserFloors=Math.min(floors,site==='tower'?7:4)
  for(let fl=0;fl<maxRiserFloors;fl++){
   const y0=slab+fl*3.08+.4, y1=y0+2.45
   if(prof.gas)pipe('gas_pipe',f.cx+1.2,y0,f.minZ+1.35,f.cx+1.2,y1,f.minZ+1.35,{label:'Floor '+(fl+1)+' Gas Riser'})
   if(prof.elec)pipe('elec_conduit',f.cx-1.15,y0,f.minZ+1.35,f.cx-1.15,y1,f.minZ+1.35,{label:'Floor '+(fl+1)+' Power Bus'})
   if(prof.water)pipe('water_pipe',f.cx+1.15,y0,f.maxZ-1.35,f.cx+1.15,y1,f.maxZ-1.35,{label:'Floor '+(fl+1)+' Sprinkler Riser'})
   if(prof.gas&&fl>=1&&fl%2===1){
    add('propane',f.cx,slab+fl*3.08+.46,f.cz,0,{label:'Floor '+(fl+1)+' Gas Tank'})
   }
  }
  if(prof.gas)add('boiler',f.cx,f.maxY+.12,f.cz,0,{label:'Rooftop HVAC Gas Unit'})
 }else if(site==='warehouse'||site==='barn'){
  const backX=f.maxX+.18
  if(prof.gas){
   add('gas_valve',backX,slab+.8,f.cz-1.4,half,{ground:true,label:'Industrial Gas Main'})
   pipe('gas_pipe',f.maxX-.25,slab+1.25,f.cz-1.6,f.maxX-.25,slab+1.25,f.cz+1.6,{label:'Rear Gas Header'})
   add('boiler',f.maxX-.68,slab+.72,f.cz-.35,Math.PI,{label:'Industrial Boiler'})
  }
  if(prof.elec){
   add('elec_panel',backX,slab+1.4,f.cz,half,{ground:true,label:'Heavy Switchgear'})
   add('transformer',backX+.58,slab+.63,f.maxZ-.6,half,{ground:true,label:'Yard Transformer'})
   pipe('elec_conduit',f.maxX-.25,slab+2.55,f.cz-1.6,f.maxX-.25,slab+2.55,f.cz+1.6,{label:'3-Phase Conduit'})
  }
  if(prof.water){
   add('water_valve',backX,slab+.65,f.cz+1.4,half,{ground:true,label:'Sprinkler Main Valve'})
   pipe('water_pipe',f.maxX-.25,slab+3.45,f.cz-1.8,f.maxX-.25,slab+3.45,f.cz+1.8,{label:'Sprinkler Pipe'})
  }
  if(prof.fuel){
   add('fuel_drum',f.maxX-.85,slab+.47,f.cz+1.15,0,{ground:true,label:'Flammable Fuel Drum'})
   add('fuel_drum',f.maxX-.85,slab+.47,f.cz+1.95,0,{ground:true,label:'Flammable Fuel Drum'})
  }
  if(prof.propane){
   add('propane',f.maxX-.85,slab+.46,f.cz-1.35,0,{ground:true,label:'Forklift Propane Tank'})
   add('propane',f.maxX-.85,slab+.46,f.cz-2.05,0,{ground:true,label:'Forklift Propane Tank'})
  }
 }else if(site==='glasshouse'){
  const sideZ=f.maxZ+.16
  if(prof.gas){
   add('gas_valve',f.cx-.6,slab+.75,sideZ,0,{ground:true,label:'Heater Gas Valve'})
   add('boiler',f.maxX-.68,slab+.71,f.cz,Math.PI,{label:'Greenhouse Gas Heater'})
  }
  if(prof.water){
   add('water_valve',f.cx+.6,slab+.55,sideZ,0,{ground:true,label:'Irrigation Valve'})
   pipe('water_pipe',f.cx+.6,slab+.95,sideZ-.25,f.cx-.8,slab+.95,sideZ-.25,{label:'Irrigation Line'})
  }
 }

 // Volatile / Chain Blast contract modifier adds extra pressurized toys!
 if(hazard==='volatile'){
  const ring=[
   [f.minX-.52,f.cz-1.4,'propane'],
   [f.maxX+.48,f.cz+1.4,'fuel_drum'],
   [f.cx,f.maxZ+.52,'propane'],
   [f.cx-.9,f.minZ-.52,'fuel_drum']
  ]
  for(const [x,z,kind] of ring){
   add(kind,x,slab+(kind==='fuel_drum'?.47:.46),z,0,{ground:true,label:kind==='fuel_drum'?'Volatile Fuel Drum':'Volatile Propane'})
  }
 }

 if(transformed&&(layout?.turn||layout?.offset)){
  const spin=new Quaternion().setFromEuler(new Euler(0,(layout.turn||0)*half,0))
  for(const it of items){
   const [x,z]=sitePoint(layout,it.p[0],it.p[2])
   it.p=[x,it.p[1],z]
   if(layout.turn){
    it.q=new Quaternion(...it.q).premultiply(spin).toArray()
    it.yaw+=(layout.turn||0)*half
   }
  }
 }
 return items
}

export class Utilities{
 constructor(job,defs=[],saved=null){
  this.job=job
  this.net={gas:true,elec:true,water:true}
  this.blasts=0
  this.blastPieces=0
  this.chainStreak=0
  this.chainUntil=0
  this.shutCount=0
  this.powerSlams=0
  this.failed=null
  this.pendingFail=null
  this.emergencyTicks=0
  this.emergencyActive=false
  this.sparkCaused=false
  this.enforceIsolation=!!(job.contract&&!job.contract.yard&&job.contract.hazard!=='volatile')
  this.flares=[]
  this.flareStock=job.contract?(job.contract.assets?.includes('flare_kit')||job.contract.hazard==='volatile'?99:3):99
  this.dirty=true
  this.items=defs.map(d=>({
   ...d,
   pos:v(...d.p),
   quat:quat().fromArray(d.q),
   state:'live', // live | safe | leaking | arcing | spraying | burning | blown
   hp:d.hp,
   maxHp:d.hp,
   gas:0,
   fuse:0,
   heat:0,
   exploded:false,
   arcTimer:30+Math.floor((d.id*37)%45),
   burnTimer:0,
   sprayTimer:0,
   valve:0,
   hostLive:false
  }))
  if(saved)this.restore(saved)
 }

 hasUtilities(){return this.items.length>0}

 shutoffs(){return this.items.filter(it=>it.shutoff)}

 // Returns live status summary for HUD & scoring.
 summary(){
  let shutoffsTotal=0,shutoffsDone=0,leaks=0,arcs=0,sprays=0,burning=0,gasMax=0
  let gasLive=false,elecLive=false,waterLive=false
  let hasGas=false,hasElec=false,hasWater=false
  for(const it of this.items){
   if(it.net==='gas')hasGas=true
   if(it.net==='elec')hasElec=true
   if(it.net==='water')hasWater=true
   if(it.shutoff){
    shutoffsTotal++
    if(it.state==='safe')shutoffsDone++
    else if(it.state==='live'){
     if(it.net==='gas')gasLive=true
     if(it.net==='elec')elecLive=true
     if(it.net==='water')waterLive=true
    }
   }
   if(it.state==='leaking'){leaks++;gasMax=Math.max(gasMax,it.gas)}
   if(it.state==='arcing')arcs++
   if(it.state==='spraying')sprays++
   if(it.state==='burning')burning++
  }
  const allShutOff=shutoffsTotal>0&&shutoffsDone===shutoffsTotal
  const prepped=allShutOff&&this.blasts===0&&this.shutCount>0
  const reqGas=this.items.some(it=>it.shutoff&&it.net==='gas')
  const reqElec=this.items.some(it=>it.shutoff&&it.net==='elec')
  const needIsolate=this.unisolatedRequired()
  return {
   hasGas,hasElec,hasWater,
   gasOn:this.net.gas&&hasGas,
   elecOn:this.net.elec&&hasElec,
   waterOn:this.net.water&&hasWater,
   gasLive,elecLive,waterLive,
   reqGas,reqElec,needIsolate,
   enforceIsolation:this.enforceIsolation&&!(this.job.contract?.selective||this.job.contract?.glazing||this.job.contract?.decks),
   shutoffsTotal,shutoffsDone,
   leaks,arcs,sprays,burning,
   gasMax:Math.min(1,gasMax),
   blasts:this.blasts,
   blastPieces:this.blastPieces,
   shutCount:this.shutCount,
   powerSlams:this.powerSlams,
   prepped,
   emergencySeconds:this.emergencyActive?Math.ceil(this.emergencyTicks/6)/10:0,
   failed:this.failed,
   flares:this.flareStock,
   hazard:this.job.contract?.hazard||null
  }
 }

 unisolatedRequired(){
  const c=this.job.contract
  if(!this.enforceIsolation||c?.selective||c?.glazing||c?.decks)return false
  const reqGas=this.items.some(it=>it.shutoff&&it.net==='gas')
  const reqElec=this.items.some(it=>it.shutoff&&it.net==='elec')
  return (reqGas&&this.net.gas)||(reqElec&&this.net.elec)
 }

 missedList(){
  const list=[]
  for(const it of this.items){
   if(!it.shutoff)continue
   list.push({net:it.net,label:it.label,isolated:it.state==='safe',state:it.state})
  }
  return list
 }

 scheduleFail(code,title,reason,delay=110){
  if(!this.enforceIsolation||this.failed)return
  if(this.pendingFail&&!(code==='utility_explosion'&&this.pendingFail.code!=='utility_explosion'))return
  this.pendingFail={code,title,reason,at:this.job.tick+delay}
  this.job.fx.push(['callout','safety_fail',0,0,0,0])
  this.dirty=true
 }

 // Check if player is standing near an interactive shutoff valve/breaker.
 nearestInteract(p){
  if(!p?.foot)return null
  let best=null,bestScore=2.55
  const fx=Math.cos(p.yaw),fz=-Math.sin(p.yaw)
  for(const it of this.items){
   if(!it.shutoff||it.state!=='live')continue
   const dx=it.pos.x-p.x,dz=it.pos.z-p.z,dy=it.pos.y-(p.y+1.1)
   const d=Math.hypot(dx,dz)
   if(d>2.45||Math.abs(dy)>1.85)continue
   const dot=(dx*fx+dz*fz)/Math.max(.001,d)
   const score=d-(dot>.4?.45:0)
   if(score<bestScore){bestScore=score;best=it}
  }
  return best
 }

 // Shut off a valve or breaker panel!
 interact(p){
  const it=this.nearestInteract(p)
  if(!it)return false
  it.state='safe'
  it.valve=1
  this.shutCount++
  this.net[it.net]=false
  this.dirty=true
  // Depressurize/de-energize all downstream items on this network!
  for(const other of this.items){
   if(other===it||other.net!==it.net)continue
   if(other.state==='live'){other.state='safe'}
   else if(other.state==='leaking'){other.state='safe';other.gas*=.35;other.fuse=0}
   else if(other.state==='arcing'){other.state='safe'}
   else if(other.state==='spraying'){other.sprayTimer=Math.min(other.sprayTimer,45)}
   else if(other.state==='burning'){other.burnTimer=Math.min(other.burnTimer,35)}
  }
  const code=it.net==='gas'?'gas_off':it.net==='elec'?'elec_off':'water_off'
  this.job.fx.push(['uvalve',it.pos.x,it.pos.y,it.pos.z,1,code])
  this.job.fx.push(['callout',code,it.pos.x,it.pos.y,it.pos.z,0])
  const sum=this.summary()
  if(!sum.needIsolate&&this.emergencyActive){
   this.emergencyActive=false;this.emergencyTicks=0
   this.job.fx.push(['callout','emergency_saved',it.pos.x,it.pos.y+.5,it.pos.z,0])
  }
  if(sum.prepped){
   this.job.fx.push(['callout','house_prepped',it.pos.x,it.pos.y+.5,it.pos.z,sum.shutoffsTotal])
  }
  return true
 }

 // Toss a sizzling road flare that ignites gas leaks & heats propane tanks!
 tossFlare(p){
  if(!p?.foot||this.flareStock<=0)return false
  if(this.flareStock<99)this.flareStock--
  const speed=10.5
  const cx=Math.cos(p.yaw)*Math.cos(p.pitch),sy=Math.sin(p.pitch),sz=-Math.sin(p.yaw)*Math.cos(p.pitch)
  const start=v(p.x+cx*.45,p.y+person.eyes-.12+sy*.35,p.z+sz*.45)
  const vel=v(cx*speed+(p.vx||0)*.5,sy*speed+2.6,sz*speed+(p.vz||0)*.5)
  this.flares.push({pos:start,vel,life:540,age:0})
  this.job.fx.push(['uflare',start.x,start.y,start.z,1,'throw'])
  this.dirty=true
  return true
 }

 // Raycast utility hitboxes for hand tools (sledgehammer, saws, breaker, pulse, TNT).
 raycast(eyePos,rayDir,maxDist){
  let best=maxDist,found=null
  for(const it of this.items){
   if(it.state==='blown')continue
   // Expand thin pipes slightly so hammering them feels snappy & reliable!
   const pad=it.s[0]<.2||it.s[2]<.2?.07:.03
   invQ.copy(it.quat).invert()
   dir.copy(rayDir).applyQuaternion(invQ)
   origin.copy(eyePos).sub(it.pos).applyQuaternion(invQ)
   let t=0,end=best
   for(let i=0;i<3;i++){
    const a=origin.getComponent(i),b=dir.getComponent(i),h=it.s[i]*.5+pad
    if(Math.abs(b)<1e-7){if(Math.abs(a)>h)end=-1;continue}
    const z=(-h-a)/b,w=(h-a)/b
    t=Math.max(t,Math.min(z,w));end=Math.min(end,Math.max(z,w))
   }
   if(t>end||t>=best)continue
   best=t
   localHit.copy(origin).addScaledVector(dir,t)
   found={item:it,distance:t,point:eyePos.clone().addScaledVector(rayDir,t),local:localHit.clone()}
  }
  return found
 }

 // Handle hand tool strike on a utility component!
 damageItem(it,amount,point,sparking=true,source='tool'){
  if(!it||it.state==='blown')return {hit:false}
  const px=point?.x??it.pos.x,py=point?.y??it.pos.y,pz=point?.z??it.pos.z
  it.actor=this.job.secondDriver?1:0
  it.hp=Math.max(0,it.hp-amount)
  this.dirty=true
  // Metallic clang & sparks on pipe/box/tank hits!
  this.job.fx.push(['metal',px,py,pz,clamp(.7+amount*1.1,.6,1.8),'hit'])
  if(sparking){
   this.job.fx.push(['uspark',px,py,pz,clamp(.8+amount,.6,1.6),it.net])
   // Metal-on-metal sparks inside an existing gas cloud can IGNITE IT!
   this.igniteNear(px,py,pz,2.7,source==='power_slam'?1.0:.55)
  }
  if(it.hp>0)return {hit:true,ruptured:false,shock:false}
  return this.rupture(it,sparking,source)
 }

 rupture(it,sparking=false,source='tool'){
  if(!it||it.state==='blown')return {hit:true,ruptured:false,shock:false}
  const {x,y,z}=it.pos
  const isLive=it.net==='fuel'?true:this.net[it.net]
  let shock=false

  if(it.type==='propane'||it.type==='fuel_drum'){
   if(it.state==='leaking'){
    // Second hit on a punctured whistling tank detonates it right away!
    this.detonate(it,'puncture')
    return {hit:true,ruptured:true,shock:false}
   }
   it.state='leaking'
   it.gas=.82
   it.fuse=source==='blast'?14+Math.floor((it.id*13)%16):it.type==='propane'?78:95
   this.dirty=true
   this.job.fx.push(['ugas',x,y,z,1.3,it.type])
   this.job.fx.push(['callout',it.type==='propane'?'propane_puncture':'fuel_leak',x,y,z,0])
   if(sparking&&source==='power_slam')it.fuse=Math.min(it.fuse,34)
   return {hit:true,ruptured:true,shock:false}
  }

  if(it.net==='gas'){
   if(!isLive&&it.state==='safe'){
    // Properly shut off -> breaks cleanly with a harmless metallic clank!
    it.state='blown'
    this.dirty=true
    this.job.fx.push(['metal',x,y,z,1.2,'break'])
    return {hit:true,ruptured:true,shock:false}
   }
   if(it.state!=='leaking'&&it.state!=='burning'){
    it.state='leaking'
    it.gas=it.type==='boiler'||it.type==='gas_valve'?.78:.56
    // Major gas main or boiler rupture builds explosive pressure even without external spark
    it.fuse=it.type==='boiler'?190:it.type==='gas_valve'?230:0
    this.dirty=true
    this.job.fx.push(['ugas',x,y,z,it.type==='gas_valve'?1.5:1.0,it.type])
    this.job.fx.push(['callout',it.type==='boiler'?'boiler_rupture':'gas_leak',x,y,z,0])
    if(it.shutoff&&this.enforceIsolation){
     this.scheduleFail('shutoff_destroyed','GAS MAIN DESTROYED!','You ruptured the live Gas Main Valve before isolating it — gas is pouring out uncontrollably!',95)
    }
   }else{
    it.gas=Math.min(1.5,it.gas+.45)
    if(sparking)this.detonate(it,'spark')
   }
   return {hit:true,ruptured:true,shock:false}
  }

  if(it.net==='elec'){
   if(!isLive&&it.state==='safe'){
    it.state='blown'
    this.dirty=true
    this.job.fx.push(['metal',x,y,z,1.1,'break'])
    return {hit:true,ruptured:true,shock:false}
   }
   if(it.type==='transformer'){
    // Live HV transformer erupts in a huge arc-flash + oil explosion!
    this.job.fx.push(['uarc',x,y,z,2.0,'transformer'])
    this.detonate(it,'transformer')
    return {hit:true,ruptured:true,shock:true}
   }
   if(it.state!=='arcing'){
    it.state='arcing'
    it.arcTimer=8
    this.dirty=true
    this.job.fx.push(['uarc',x,y,z,1.5,it.type])
    this.job.fx.push(['callout','live_arc',x,y,z,0])
    // Immediate spark burst can ignite any gas cloud right nearby!
    this.igniteNear(x,y,z,4.8,1.0,'arc')
    if(it.shutoff&&this.enforceIsolation){
     this.scheduleFail('shutoff_destroyed','BREAKER BOX DESTROYED!','You smashed the live Main Breaker Panel before isolating the electrics!',95)
    }
    shock=true
   }else{
    this.job.fx.push(['uarc',x,y,z,1.3,it.type])
    this.igniteNear(x,y,z,4.8,1.0,'arc')
    if(it.shutoff&&this.enforceIsolation){
     this.scheduleFail('shutoff_destroyed','BREAKER BOX DESTROYED!','You smashed the live Main Breaker Panel before isolating the electrics!',95)
    }
    shock=true
   }
   return {hit:true,ruptured:true,shock}
  }

  if(it.net==='water'){
   if(!isLive&&it.state==='safe'){
    it.state='blown'
    this.dirty=true
    this.job.fx.push(['metal',x,y,z,1.0,'break'])
    return {hit:true,ruptured:true,shock:false}
   }
   if(it.state!=='spraying'){
    it.state='spraying'
    it.sprayTimer=780
    this.dirty=true
    this.job.fx.push(['uwater',x,y,z,1.2,it.type])
    this.job.fx.push(['callout','water_burst',x,y,z,0])
   }
   return {hit:true,ruptured:true,shock:false}
  }
  return {hit:true,ruptured:false,shock:false}
 }

 // Check if an ignition source sets off any nearby leaking gas cloud or volatile tank!
 // As pressurized gas pours out of an unprepped pipe, the cloud expands room-wide (up to 8.2m!)
 // so a spark from an un-decommissioned wire across the room can flash-ignite the whole house!
 igniteNear(x,y,z,range,chance=1.0,source='spark'){
  for(const it of this.items){
   if(it.state==='blown'||it.state==='burning'||it.exploded||!it.volatile)continue
   const d=Math.hypot(it.pos.x-x,it.pos.y-y,it.pos.z-z)
   const cloud=it.state==='leaking'?Math.min(8.5,range+it.gas*4.4):0
   if(it.state==='leaking'&&d<=cloud&&it.gas>=.28){
    if(chance>=1||((this.job.tick+it.id*17)%100)/100<chance){
     // Stagger ignition slightly so player sees the spark -> flash -> BOOM!
     if(!it.fuse&&source==='arc'){
      this.sparkCaused=true
      this.job.fx.push(['callout','spark_ignite',it.pos.x,it.pos.y+.4,it.pos.z,0])
     }
     it.fuse=it.fuse?Math.min(it.fuse,8):8
     this.dirty=true
    }
   }
  }
 }

 // Called whenever ANY explosion happens (Pulse, TNT, or another utility explosion!).
 onBlast(center,radius,tier,fromUtility=true){
  for(const it of this.items){
   if(it.state==='blown'||it.state==='burning'||it.exploded)continue
   const d=it.pos.distanceTo(center)
   if(d>radius+2.6)continue
   if(it.volatile&&(it.net==='fuel'||this.net[it.net])){
    // Domino chain-reaction detonation!
    if(d<radius+1.8){
     if(it.state!=='leaking'){it.state='leaking';it.gas=.9}
     const delay=clamp(Math.round(9+d*3.2),9,28)
     it.fuse=it.fuse?Math.min(it.fuse,delay):delay
     this.dirty=true
    }
   }else if(d<radius*1.05){
    this.rupture(it,false,'blast')
   }
  }
 }

 detonate(it,cause='gas'){
  if(!it||it.state==='blown'||it.state==='burning'||it.exploded)return
  const job=this.job,site=job.site
  const pos=it.pos.clone()
  const wasLiveGas=it.net==='gas'&&this.net.gas
  it.exploded=true
  it.state=wasLiveGas?'burning':'blown'
  it.burnTimer=wasLiveGas?240:0
  it.fuse=0
  it.gas=0
  this.dirty=true

  // Chain explosion tracking!
  const tick=job.tick
  this.chainStreak=tick<=this.chainUntil?this.chainStreak+1:1
  this.chainUntil=tick+150
  this.blasts++

  const amp=job.contract?.assets?.includes('blast_amp')?1.25:1
  const tier=Math.min(4,Math.max(2,it.tier+(this.chainStreak>=3?1:0)))
  const radius=it.radius*Math.sqrt(amp)*(this.chainStreak>=2?1.08:1)
  const damage=it.force*amp
  const kick=it.kick*amp

  // Use the proven structural blast wave engine + soot scorch map!
  const soot=site?.powers?.soot,changed=site?.powers?.changed
  const beforeLive=job.live.length
  const bands=blastWave(job,pos,radius,damage,kick,soot,changed)
  if(site?.powers){
   site.powers.waves.push(bands)
  }else{
   // Even without site (e.g. headless machine test), apply band 0 immediately
   for(const band of bands){
    for(let i=0;i<band.length;i+=8){
     const u=job.units[band[i]]
     if(u&&!u.flat)job.damage(u,band[i+1],v(band[i+2],band[i+3],band[i+4]))
    }
   }
   job.resolve()
  }
  // Estimate pieces affected in the blast wave for fun callouts!
  let affected=0
  for(const band of bands){
   affected+=band.length/8
   for(let i=0;i<band.length;i+=8){
    const u=job.units[band[i]]
    if(u&&!u.live)site?.contribute(u,it.actor===1)
   }
  }
  this.blastPieces+=Math.max(job.live.length-beforeLive,Math.round(affected*.5))

  // Emit distinct 'ublast' fx event (keeps 'burst' test assertions 100% intact!)
  job.fx.unshift(['ublast',pos.x,pos.y,pos.z,tier,it.type])
  const callout=this.chainStreak>=3?'mega_blast':this.chainStreak===2?'chain_blast':
   it.type==='boiler'?'boiler_blast':it.type==='transformer'?'transformer_blast':
   it.type==='propane'||it.type==='fuel_drum'?'tank_blast':'gas_blast'
  job.fx.push(['callout',callout,pos.x,pos.y+.4,pos.z,this.chainStreak>1?this.chainStreak:Math.round(affected)])

  // Thrilling blast pushback on player if standing close (never kills, just knocks back!)
  if(site?.p?.foot){
   const p=site.p
   const dx=p.x-pos.x,dz=p.z-pos.z,d=Math.hypot(dx,p.y+1-pos.y,dz)
   if(d<radius+3.5){
    const hazmat=job.contract?.assets?.includes('hazmat_gear')?.38:1
    const push=(1-d/(radius+3.5))*6.8*hazmat
    const norm=Math.max(.2,Math.hypot(dx,dz))
    p.vx=(p.vx||0)+(dx/norm)*push
    p.vz=(p.vz||0)+(dz/norm)*push
    p.vy=Math.max(p.vy||0,push*.32)
   }
  }

  // If this contract requires isolating Gas/Electrics and a live main utility blew -> FAIL!
  if(this.enforceIsolation&&((it.net==='gas'&&wasLiveGas)||(it.net==='elec'&&this.net.elec))){
   const title=it.type==='transformer'?'TRANSFORMER EXPLODED!':'HOUSE EXPLODED!'
   const reason=it.type==='transformer'
    ?'High-voltage transformer detonated because Main Power was not isolated before demolition!'
    :this.sparkCaused
     ?'Live Gas Main was not isolated and live Electrics sparked the gas leak, blowing up the site!'
     :'Live Gas Main was not isolated — ruptured gas ignited and blew up the site!'
   this.scheduleFail('utility_explosion',title,reason,110)
  }

  // Trigger chain reactions in neighboring volatile tanks/pipes!
  this.onBlast(pos,radius,tier,true)
 }

 // Check heavy machines (excavator bucket, dozer blade, wrecking ball, loader scoop)
 // plowing through live utilities!
 checkMachine(rig){
  if(!this.items.length)return
  for(const b of rig.bodies){
   const reachR=Math.max(b.w,b.h,b.d)*.55+.22
   for(const it of this.items){
    if(it.state==='blown'||it.state==='burning')continue
    const span=reachR+Math.max(...it.s)*.45
    if(it.pos.distanceToSquared(b.p)>span*span)continue
    if(it.state==='live'||it.state==='leaking'||it.state==='arcing'){
     this.damageItem(it,.62,it.pos,true,'machine')
    }
   }
  }
 }

 // Called when a structural node detaches — rips open any pipe/panel mounted to it!
 onNodeRelease(u){
  if(!this.items.length)return
  for(const it of this.items){
   if(it.hostId===u.i&&!it.hostLive&&it.state==='live'){
    it.hostLive=true
    this.rupture(it,false,'collapse')
   }
  }
 }

 step(){
  if(!this.items.length&&!this.flares.length)return
  const job=this.job,tick=job.tick

  // Step burning road flares
  for(let i=this.flares.length-1;i>=0;i--){
   const f=this.flares[i]
   f.age++
   if(f.age>=f.life){this.flares.splice(i,1);this.dirty=true;continue}
   f.vel.y-=9.81/60
   f.pos.addScaledVector(f.vel,1/60)
   const gy=floorHeight(f.pos.x,f.pos.z)+.045
   if(f.pos.y<gy){
    f.pos.y=gy;f.vel.y*=-.28;f.vel.x*=.62;f.vel.z*=.62
    if(Math.abs(f.vel.y)<.15)f.vel.y=0
   }
   f.pos.x=clamp(f.pos.x,-10.5,20.2)
   f.pos.z=clamp(f.pos.z,-10.8,12.5)
   // Ignite any leaking gas cloud nearby!
   if(f.age%6===0){
    this.igniteNear(f.pos.x,f.pos.y,f.pos.z,3.6,1.0)
    // Also heat up intact propane/fuel tanks sitting right next to a burning flare!
    for(const it of this.items){
     if(it.state==='live'&&(it.type==='propane'||it.type==='fuel_drum')){
      if(it.pos.distanceTo(f.pos)<1.25){
       it.heat+=.055
       if(it.heat>=1)this.rupture(it,true,'flare')
      }
     }
    }
   }
  }

  // Collect active water sprays for emergent water+gas & water+electric interactions!
  const sprays=[]
  for(const it of this.items){
   if(it.state==='spraying')sprays.push(it)
  }

  for(const it of this.items){
   if(it.state==='leaking'){
    // Water spray suppresses/dilutes nearby gas leaks!
    let suppressed=false
    for(const w of sprays){
     if(it.pos.distanceTo(w.pos)<3.8){suppressed=true;break}
    }
    const rate=suppressed?-.004:(it.net==='fuel'?.008:.0055)
    it.gas=clamp(it.gas+rate,.12,1.5)
    if(it.fuse>0){
     if(!suppressed||it.fuse<18)it.fuse--
     if(it.fuse<=0){
      this.detonate(it,it.net==='fuel'?'pressure':'gas_flash')
      continue
     }
    }else if(it.gas>=1.35&&!suppressed){
     // Enclosed unchecked major gas leak hits flashpoint!
     this.detonate(it,'flashover')
     continue
    }
   }else if(it.state==='arcing'){
    if(!this.net.elec){it.state='safe';this.dirty=true;continue}
    // Water hitting live electrical panel/conduit causes WILD short-circuit arcs!
    let wetShort=false
    for(const w of sprays){
     if(it.pos.distanceTo(w.pos)<3.4){wetShort=true;break}
    }
    it.arcTimer-=(wetShort?3:1)
    if(it.arcTimer<=0){
     it.arcTimer=wetShort?16+Math.floor((tick+it.id*11)%18):42+Math.floor((tick+it.id*19)%42)
     job.fx.push(['uarc',it.pos.x,it.pos.y,it.pos.z,wetShort?1.9:1.1,wetShort?'short':'arc'])
     // Sparks from live electric arc ignite ANY leaking gas within reach (expanding cloud!)
     this.igniteNear(it.pos.x,it.pos.y,it.pos.z,wetShort?6.8:5.2,1.0,'arc')
    }
   }else if(it.state==='spraying'){
    it.sprayTimer--
    if(it.sprayTimer<=0){it.state='blown';this.dirty=true}
   }else if(it.state==='burning'){
    it.burnTimer--
    if(it.burnTimer%18===0){
     this.igniteNear(it.pos.x,it.pos.y,it.pos.z,4.2,1.0)
    }
    if(it.burnTimer<=0){it.state='blown';this.dirty=true}
   }
  }
  // Enforce mandatory utility isolation on serviced contracts!
  if(this.enforceIsolation&&!this.failed){
   if(this.pendingFail){
    if(tick>=this.pendingFail.at){
     this.failed={...this.pendingFail,missed:this.missedList()}
     this.pendingFail=null
     this.dirty=true
    }
   }else if(this.unisolatedRequired()){
    const c=job.contract
    const selective=!!(c?.selective||c?.glazing||c?.decks)
    const activeIncident=this.items.some(it=>(it.net==='gas'||it.net==='elec')&&(it.state==='leaking'||it.state==='arcing'||it.state==='burning'))
    const clearedPct=job.total>0?Math.floor(100*(1-job.above/job.total)):0
    const heavyDemo=!selective&&clearedPct>=22
    if(activeIncident||heavyDemo){
     if(!this.emergencyActive){
      this.emergencyActive=true
      this.emergencyTicks=300
      this.job.fx.push(['callout','isolate_now',0,0,0,0])
      this.dirty=true
     }else{
      this.emergencyTicks--
      if(this.emergencyTicks<=0){
       const reqGas=this.items.some(it=>it.shutoff&&it.net==='gas')&&this.net.gas
       const reqElec=this.items.some(it=>it.shutoff&&it.net==='elec')&&this.net.elec
       const missing=[reqGas&&'Gas Main',reqElec&&'Main Electrics'].filter(Boolean).join(' & ')
       this.failed={
        code:'unisolated_demo',
        title:'CONTRACT FAILED!',
        reason:'Demolition proceeded without isolating '+missing+'. Always shut off live utilities with E before wrecking!',
        missed:this.missedList()
       }
       this.emergencyActive=false
       this.dirty=true
      }
     }
    }
   }else if(this.emergencyActive){
    this.emergencyActive=false;this.emergencyTicks=0;this.dirty=true
   }
  }
 }

 frame(full){
  if(!full&&!this.dirty&&!this.flares.length&&!this.items.some(it=>it.state==='leaking'||it.state==='arcing'||it.state==='spraying'||it.state==='burning'))return null
  this.dirty=false
  return {
   net:{...this.net},
   items:this.items.map(it=>[
    it.id,it.state,
    Math.round(it.gas*100)/100,
    it.valve,
    it.fuse>0?1:0
   ]),
   flares:this.flares.map(f=>[f.pos.x,f.pos.y,f.pos.z,1-f.age/f.life])
  }
 }

 state(){
  return {
   net:{...this.net},
   blasts:this.blasts,
   blastPieces:this.blastPieces,
   shutCount:this.shutCount,
   powerSlams:this.powerSlams,
   failed:this.failed,
   pendingFail:this.pendingFail,
   emergencyTicks:this.emergencyTicks,
   emergencyActive:this.emergencyActive,
   flareStock:this.flareStock,
   items:this.items.map(it=>[it.state,it.hp,it.gas,it.fuse,it.burnTimer,it.sprayTimer,it.valve,it.hostLive?1:0,it.exploded?1:0])
  }
 }

 restore(s){
  if(s.net)Object.assign(this.net,s.net)
  this.blasts=s.blasts||0
  this.blastPieces=s.blastPieces||0
  this.shutCount=s.shutCount||0
  this.powerSlams=s.powerSlams||0
  this.failed=s.failed||null
  this.pendingFail=s.pendingFail||null
  this.emergencyTicks=s.emergencyTicks||0
  this.emergencyActive=!!s.emergencyActive
  if(Number.isFinite(s.flareStock))this.flareStock=s.flareStock
  if(Array.isArray(s.items)){
   s.items.forEach((row,i)=>{
    const it=this.items[i]
    if(!it||!row)return
    ;[it.state,it.hp,it.gas,it.fuse,it.burnTimer,it.sprayTimer,it.valve]=row
    it.hostLive=!!row[7]
    it.exploded=!!row[8]
   })
  }
  this.dirty=true
 }
}
