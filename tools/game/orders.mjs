import {record} from './company.mjs'
// A ticket number defines the site, required work and loan kit. Friends
// can run the same order even if their careers are at different stages.
const streets=['Elm Street','Grove Road','Foundry Lane','Dock Street','Mill Avenue','Walnut Place','Railway Walk','Orchard Row']
const catalogue=[
 // site, title, scope, equipment, fee, seconds, brief
 ['shed','Door salvage','gates',0,720,60,'Remove both door leaves. Keep the corner posts standing.'],
 ['garage','Roller removal','shutter',1,1850,150,'Strip the roller shutter including its windows. Keep the posts standing.'],
 ['screens','Café refit','glass',0,1400,150,'Remove every pane. Preserve the posts on both screens.'],
 ['twins','Plot division','south',2,2400,160,'Demolish the shed nearest your starting position. Leave the other shed untouched.'],
 ['glasshouse','Nursery refit','glass',0,1700,155,'Remove the panes without dropping the four posts.'],
 ['office','Lobby strip','lobby',0,4350,240,'Strip the street-facing ground floor glazing. Protect the concrete columns.'],
 ['parking','Deck recycling','slabs','excavator',18500,480,'Separate the decks. The client pays extra for keeping the ground floor piers.'],
 ['garage','Workshop removal','clear',2,3900,190,'Bring the whole workshop below the clearance line.'],
 ['office','Business park','clear','crane',32500,490,'Clear the commercial block. Your loan kit includes a dozer.'],
 ['shed','Window salvage','glass',0,800,90,'Remove the windows from both side walls. Keep the corner posts standing.'],
 ['pergola','Garden clearance','clear',1,940,85,'Clear the timber frame.'],
 ['tower','Skyline renewal','clear','crane',59000,660,'Clear the high rise. Your loan kit includes a dozer.']
]
// Coordinates are walkable starting marks inside the furnished ranch.
// Each scope tracks actual fixtures, never the many decorative handles.
const refits=[
 ['Kitchen refit','kitchen',0,2180,170,'Remove the four base cabinets and four wall cabinets. Keep the range and fridge attached.',[11.86,-3.67,Math.PI/2,-.73]],
 ['Appliance pickup','appliances',0,1160,100,'Free the range and refrigerator. Leave the timber cabinets in place.',[13.62,-3.68,Math.PI/2,-.62]],
 ['New front door','leaf',0,840,80,'Take the front door off its hinges. Avoid pulling out the surrounding studs.',[6.69,5.19,0,-.45]],
 ['Bathroom refit','vanity',0,780,75,'Remove the vanity. Keep the surrounding wall studs attached.',[14.38,4.61,0,-.71]],
 ['Bedroom swap','bedroom',0,1430,135,'Free the bed and the dresser. Keep the wall framing intact.',[11.13,7.65,0,-.71]],
 ['Maple removal','tree',2,3150,210,'Fell the garden maple. Protect the house frame as it falls.',[12.02,-8.46,0,-.495]],
 ['Flue removal','flue',3,5300,300,'Remove at least 85% of the brick chimney. Preserve the wall studs.',[9.45,6.04,0,-.228]],
 ['Lounge refit','screen',0,730,65,'Remove the television while preserving the framing behind it.',[14.58,-.13,0,-.61]]
]
// Ground-floor strip-outs. Equipment and protection are scored by body
// and storey, so the same rooms upstairs don't count toward the order.
const commercial=[
 ['IT clearance','desktopLCD',0,1580,100,'Remove the three ground-floor monitors. Leave the desks in place.',[13.38,2.85,0,-.47]],
 ['Records room','archive',0,2210,150,'Remove both filing units on the ground floor. Keep the windows intact.',[10.64,5.25,Math.PI,-.68]],
 ['Market close','stall',0,3380,235,'Remove all six ground-floor stalls. Leave the canopy columns standing.',[13.19,2.85,0,-.77],'market'],
 ['Lighting refit','pendant',0,1490,115,'Remove all three ground-floor pendant lights. Preserve the windows.',[13,1.8,Math.PI,1.067]],
 ['Hotel lounge','loungeSeat',0,2300,150,'Clear the four ground-floor sofas without breaking any windows.',[13.65,5.45,0,-.85],'court']
]
export const commercialSeed=2000
// Each phase has a distinct footprint. A new district changes heights,
// addresses and deadlines while retaining a predictable difficulty curve.
const phases=[
 ['Covered market','market',2,16000,'Open stalls surround a central aisle. Clear the entire canopy.'],
 ['Station arcade','arcade',3,27000,'Clear the shops and the shorter station wings.'],
 ['Courtyard hotel','court',4,41000,'Work around the open courtyard and its inner curtain walls.'],
 ['East terraces','steps',6,58000,'The stepped east wing rises above the lower street frontage.'],
 ['Twin towers','twins',7,74000,'Two separate towers rise from one shared podium. Clear both wings.'],
 ['Summit plaza','spire',9,98000,'Finish the district by clearing the stepped high rise.']
]
export const districtSeed=80000000
export const districtNumber=s=>districtSeed+(s.district||0)%1000000
export const districtOpen=(s,j)=>!!s.records.tower&&j.seed<=districtNumber(s)
export const refitSeed=1000
export const weekOf=day=>Math.floor((day+3)/7)
export const maxSeed=99999999
export const validSeed=n=>Number.isSafeInteger(n)&&n>0&&n<=maxSeed
export const weekSeed=(day,stage)=>9999996+weekOf(day)*120+[1,6,11][stage]
// Walk the same route whether browsing with Q/E or finishing a job.
export const estatesSeed=3000
const estates=[
 ['warehouse','Freight terminal','clear','crane',17400,350,'Remove the steel shed and freight from the old transfer yard.','6 Foundry Way'],
 ['warehouse','Dock overhaul','millShutter',0,2150,125,'Remove both shutters and keep the steel columns standing.','18 Foundry Way',[7.27,.6,0,-.12]],
 ['warehouse','Unclaimed goods','shippingCrate',0,3200,185,'Break down ten crates without damaging the windows.','24 Rail Spur',[10.79,-.03,1.57,-.26]],
 ['barn','Dry Creek barn','clear','excavator',11500,290,'Clear the hay barn and both rows of stacked crates.','402 County Line'],
 ['barn','Barn conversion','barnDoor',0,1750,110,'Take down both timber doors. Leave the jambs intact.','14 Meadow Lane',[7.15,.6,0,-.29]],
 ['barn','Daylight retrofit','glass',0,2500,150,'Remove eight panes along the long walls. Keep the posts.','63 Willow Farm',[11.08,-4.25,-1.57,.45]],
 ['warehouse','Loader trial','clear','loader',15400,390,'Use the compact loader to take down the shed. Finish with the dozer if needed.','53 Foundry Way']
]
export const crewSeed=4000
const paired=[
 ['barn','Double doors','barnDoor',0,1850,45,'Take a door each. Save the posts. Both work for the crew bonus.','21 Willow Farm',[7.15,.6,0,-.29],[7.15,3]],
 ['warehouse','Night shift','millShutter',1,3400,100,'Strip both loading shutters. Keep the uprights intact.','10 Rail Spur',[7.27,.6,0,-.12],[7.27,3]],
 ['barn','Field clearance','clear','loader',14800,220,'Work from opposite flanks with the loader and dozer.','15 County Line',null,[-1.25,-4.15]],
 ['warehouse','Last shipment','clear','crane',19200,275,'Bring the roof down and clear the floor with the dozer.','82 Dock Road',null,[-1.25,-4.15]]
]
export const utilitySeed=5000
const hazards=[
 ['bungalow','Live Gas House','safeprep','excavator',14500,360,'Gas, power & water are ALL LIVE! Press U to scan pipes and E at all 3 shutoff valves for +40% Safe Prep bonus — or wreck it live and watch it BLOW!','27 Alder Lane'],
 ['garage','Propane Blitz','volatile',0,4200,180,'Timber workshop packed with live gas lines & propane tanks. Smash a tank with RMB Power Slam or toss a flare (T) for a domino chain blast!','48 Willow Drive'],
 ['twins','Pyro Twin Sheds','volatile',0,3600,170,'Two sheds rigged with propane racks & fuel drums. Trigger massive chain explosions to flatten both buildings!','24 Allotment Row'],
 ['house','Boiler Blowout','volatile','dozer',27500,460,'Two-story house with live dual boilers, gas risers & heating oil tank. Shut off mains first or drive straight in for a massive fireball!','83 Juniper Way'],
 ['office','High-Voltage Strip','safeprep','crane',46000,520,'Commercial block with live HV transformer, switchgear & multi-floor gas risers. Cut street-side mains first or watch every floor erupt!','6 Station Square'],
 ['warehouse','Fuel Depot Firestorm','volatile','excavator',22000,340,'Industrial warehouse loaded with fuel drums, propane racks & a live boiler. Light the fuse with T or plow straight in!','6 Foundry Way']
]
const routes=[[23,refitSeed],[refitSeed+refits.length-1,commercialSeed],[commercialSeed+commercial.length-1,estatesSeed],[estatesSeed+estates.length-1,crewSeed],[crewSeed+paired.length-1,24]]
export function nextTicket(seed,step=1){
 if(seed>=utilitySeed&&seed<utilitySeed+hazards.length){
  return utilitySeed+(seed-utilitySeed+step+hazards.length)%hazards.length
 }
 for(const [from,to] of routes){
  if(step===1&&seed===from)return to
  if(step===-1&&seed===to)return from
 }
 return (seed+step+maxSeed-1)%maxSeed+1
}
export function order(seed,weekly=false){
 if(!validSeed(seed))throw Error('Invalid ticket')
 const haz=!weekly&&hazards[seed-utilitySeed]
 if(haz){
  const [site,name,hazard,gear,pay,par,brief,address]=haz
  const safe=hazard==='safeprep'
  return {id:'ticket'+seed,side:true,hazardJob:true,hazard,seed,site,scope:'clear',gear,name,pay,par,brief,address,
   layout:{hazard},selective:false,goal:site==='bungalow'||site==='house'?88:84,
   prepPay:safe?Math.round(pay*.4):Math.round(pay*.15),
   hint:safe?'Press U for Utility X-Ray · Press E at valves to shut off gas, power & water!':'RMB charges Power Slam · Press T to toss a burning flare at gas leaks & tanks!'}
 }
 const pair=!weekly&&paired[seed-crewSeed]
 const estate=pair||!weekly&&estates[seed-estatesSeed]
 if(estate){
  const [site,name,scope,gear,pay,par,brief,address,start,second]=estate
  const selective=scope!=='clear'
  return {id:'ticket'+seed,side:true,estate:true,second,crewBonus:pair?Math.round(pay*.3):0,seed,site,scope,gear,name,pay,par,brief,address,start,layout:{},
   selective,goal:selective?100:88,salvage:selective?Math.round(pay*.4):0,
   hint:selective?'F highlights the remaining targets.':'E · Enter your machine at the road.'}
 }
 const shop=!weekly&&seed>=commercialSeed&&seed<commercialSeed+commercial.length?commercial[seed-commercialSeed]:null
 const refit=!weekly&&seed>=refitSeed&&seed<10000?refits[(seed-refitSeed)%refits.length]:null
 const [site,name,scope,gear,fee,seconds,brief,start,shape]=shop?['office',...shop]:refit?['bungalow',...refit]:catalogue[seed%catalogue.length]
 let random=seed
 const pick=n=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return Math.floor(random/4294967296*n)}
 if(!weekly&&seed>=districtSeed&&seed<districtSeed+1000000){
  const stage=(seed-districtSeed)%phases.length
  const [name,shape,base,pay,description]=phases[stage]
  random=Math.imul(seed,0x9e3779b1)>>>0
  const floors=base+pick(2)
  return {id:'ticket'+seed,seed,stage,side:true,district:true,site:floors>=6?'tower':'office',
   scope:'clear',name,gear:'crane',address:(20+pick(180))+' '+streets[pick(streets.length)],
   goal:86+stage,par:260+floors*48,pay:pay+(floors-base)*2200,layout:{shape,floors,width:2},
   brief:description,hint:'E · Enter the crane. Your machines are parked along the road.'}
 }
 const floors=site==='office'?2+pick(4):site==='tower'?6+pick(4):3+pick(3)
 const bays=3+pick(4),length=3+2*pick(3),width=1+pick(2)
 const size=shop?1:site==='screens'?bays/4:site==='garage'&&scope==='clear'?length/5:scope==='lobby'?width/2:
  site==='parking'?floors/4:site==='office'||site==='tower'?floors/(site==='tower'?8:3):1
 const selective=scope!=='clear'
 const deadline=5*Math.ceil(seconds*Math.max(.75,size)*(.9+pick(5)*.06)/5)
 const pay=50*Math.ceil(fee*size*(.94+pick(6)*.03)/50)
 return {id:'ticket'+seed,side:true,seed,weekly,site,scope,selective,gear,name,pay,par:deadline,brief,
  commercial:!!shop,address:(1+pick(199))+' '+streets[pick(streets.length)],start,layout:shop?{floors:shape==='court'?4:2,shape,width:2}:{floors,bays,length,width},
  goal:scope==='flue'?85:selective?100:88+pick(7),salvage:selective?Math.round(pay*.4):0,
  hint:selective?'F shows the targets in amber. Keep protected parts standing.':'Press F to find remaining high sections.'}
}
export function markOrder(level,job){
 const {scope}=job
 const twins=job.site==='twins'
 const front=Math.min(...level.nodes.filter(n=>n.kind==='glass').map(n=>n.p[0]))
 for(const n of level.nodes){
  if(job.estate){
   n.target=scope==='glass'?n.kind==='glass':n.model===scope
   n.protect=job.selective&&(scope==='shippingCrate'?n.kind==='glass':!!n.post)
   continue
  }
  if(job.commercial){
   n.target=n.storey===0&&n.model===scope
   n.protect=scope==='desktopLCD'?n.storey===0&&n.model==='workDesk':
    scope==='stall'?n.post&&n.p[1]<3.28:n.kind==='glass'&&n.p[1]<3.28
   continue
  }
  if(job.start){
   const cupboard=/^room(516|523|530|537|549|553|557|561)$/.test(n.id)
   const appliance=n.id==='room565'||n.id==='room583'
   n.target=scope==='kitchen'?cupboard:scope==='appliances'?appliance:
    scope==='leaf'?n.fitting?.type==='swing':scope==='bedroom'?['bed','dresser'].includes(n.id):
    scope==='tree'?!!n.tree:scope==='flue'?n.material==='masonry':n.model===scope
   n.protect=scope==='kitchen'?appliance:scope==='appliances'?cupboard:n.kind==='stud'
   continue
  }
  if(n.tree)continue
  const [x,y,z]=n.p
  n.target=scope==='gates'?n.model.startsWith('gate'):scope==='glass'?n.kind==='glass':
   scope==='shutter'?['roller','bayGlass','bayFrame'].includes(n.model):
   scope==='south'?z<1.8:scope==='slabs'?n.model==='slabTile':
   scope==='lobby'?n.kind==='glass'&&y<3.28&&x<front+.25:false
  n.protect=job.selective&&!n.target&&(twins?z>1.8:n.post&&y<3.28)
 }
}
export function ticketKit(job){
 const {site,layout,gear}=job
 const heavy=typeof gear==='string'
 const vehicles=job.district?['crane','dozer','excavator']:heavy?[...new Set([gear,'dozer'])]:[]
 const tool=heavy?0:gear
 if(job.start){
  const [x,z,yaw,pitch]=job.start
  return {vehicles,second:job.second,tools:tool?[0,tool]:[0],goal:job.goal,selective:true,treeJob:job.scope==='tree',
   p:{x,y:x<7.66||z< -5.48?0:.225,z,yaw,pitch,tool}}
 }
 const [x,z]=heavy?[-1.25,gear==='loader'?4.11:gear==='crane'?9.95:2.32]:
  site==='garage'?[10.95-(layout.length??5)*.6,1.8]:site==='twins'?[9.06,-3.1]:
  site==='screens'?[9.55,(layout.bays??4)%2?.3:.9]:site==='office'?[7.34,2.4]:
  site==='shed'?(job.scope==='glass'?[11.95,-1.04]:[9.2,1.5]):site==='glasshouse'?[9.06,1.8]:[9.06,-.6]
 return {vehicles,second:job.second,tools:job.hazardJob?[0,1,2,3,4]:tool?[0,tool]:[0],goal:job.goal,selective:job.selective,hazard:job.hazard||null,
  p:{x,y:heavy?0:.225,z,yaw:site==='shed'&&job.scope==='glass'?-Math.PI/2:0,pitch:heavy?0:job.scope==='gates'?-.52:-.29,tool}}
}
export function takeOrder(state,job){
 if(job.district&&!districtOpen(state,job))return
 const slot=job.district?'district':job.weekly?'weekly':'dispatch'
 if(state[slot+'Seed']!==job.seed){
  delete state.runs[slot]
  state[slot+'Seed']=job.seed
 }
 return state.runs[slot]??=state.next++
}
export function weeklyStage(state,day){
 return state.project?.week===weekOf(day)?state.project.stage:0
}
export function weeklyOrder(state,day){
 return order(weekSeed(day,Math.min(2,weeklyStage(state,day))),true)
}
export function closeOrder(state,job,run,ticks,score,day,used=[]){
 const slot=job.district?'district':job.weekly?'weekly':'dispatch'
 if(!run||state.runs[slot]!==run||state[slot+'Seed']!==job.seed)return
 delete state.runs[slot]
 const records=state.times??={}
 const previous=records[job.seed]
 records[job.seed]=Math.min(previous??ticks,ticks)
 // Bound the local scorebook, retaining the current ticket.
 if(Object.keys(records).length>200)delete records[Object.keys(records).find(key=>+key!==job.seed)]
 const salvage=score.preserved?job.salvage:0
 const bonus=ticks<=job.par*60?Math.round(job.pay*.2):0
 let milestone=0
 if(job.weekly){
  const stage=weeklyStage(state,day)
  if(stage<3&&weekSeed(day,stage)===job.seed){
   state.project={week:weekOf(day),stage:stage+1}
   if(stage===2)milestone=20000
  }
 }
 if(job.district&&districtOpen(state,job)&&job.seed===districtNumber(state)){
  state.district=(state.district||0)+1
  if(job.stage===5)milestone=50000
 }
 const crew=score.crewWork===3&&job.crewBonus||0
 const prepBonus=score.utilities?.prepped?(job.prepPay||Math.round(job.pay*.15)):0
 const pay=job.pay+bonus+salvage+milestone+crew+prepBonus
 state.cash+=pay
 record(state,score,pay,used)
 if(!job.weekly&&!job.district)state.nextTicket=nextTicket(job.seed)
 return {previous,salvage,bonus,milestone,crew,prepBonus,pay}
}
export function challengeLink(job,ticks){
 const url=new URL(location.pathname,location.href)
 url.searchParams.set('office','career')
 url.searchParams.set('ticket',job.seed)
 if(ticks){
  url.searchParams.set('beat',ticks)
  const table=scores(job.seed,ticks)
  if(table.encoded)url.searchParams.set('scores',table.encoded)
 }
 return url.href
}
export async function share(job,ticks,notify){
 const link=challengeLink(job,ticks)
 try{await navigator.clipboard.writeText(link);notify('Challenge link copied')}
 catch{prompt('Copy challenge link',link)}
}

// An unsigned scorecard travels with the challenge URL. It is for friends,
// not a verified global ranking. Only anonymous crew tags and ticks travel.
export function ranking(text){
 const table=new Map()
 for(const row of String(text||'').slice(0,500).split(',')){
  if(!/^[A-Z0-9]{5}:[1-9]\d{1,7}$/.test(row))continue
  const [tag,ticks]=row.split(':')
  table.set(tag,Math.min(table.get(tag)??Infinity,Number(ticks)))
 }
 return [...table].sort((a,b)=>a[1]-b[1]||a[0].localeCompare(b[0])).slice(0,8)
}
export function scores(seed,ticks,incoming=''){
 try{
  let tag=localStorage.getItem('lowline-tag')
  if(!/^[A-Z0-9]{5}$/.test(tag||'')){
   tag=Math.floor(Math.random()*36**5).toString(36).padStart(5,'0').toUpperCase()
   localStorage.setItem('lowline-tag',tag)
  }
  const key='lowline-table-'+seed
  const previous=localStorage.getItem(key)||''
  const entries=ranking([previous,incoming.slice(0,180),tag+':'+ticks].join(','))
  const encoded=entries.map(e=>e.join(':')).join(',')
  if(encoded&&encoded!==previous)localStorage.setItem(key,encoded)
  return {tag,entries,encoded}
 }catch{return {entries:[],encoded:''}}
}
