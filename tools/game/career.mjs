import {lot,mix,sitePoint} from './lots.mjs'
import {company,record,handoff,recovery} from './company.mjs'
export const store=[
 {id:'hammer',name:'Sledgehammer',price:0,note:'Break fittings and knock timber loose.',key:1},
 {id:'recip',name:'Reciprocating saw',price:350,note:'Make short, precise crosscuts.',key:2},
 {id:'chain',name:'Chainsaw',price:650,note:'Cut thick posts and fell the maple.',key:3},
 {id:'sds',name:'SDS breaker',price:450,note:'Chip brick and split mortar joints.',key:4},
 {id:'pulse',name:'Pulse grenade',price:800,note:'Send a burst through a section of wall.',key:5},
 {id:'tnt',name:'TNT cubes',price:2600,note:'Mark up to four spots for a chain reaction.',key:6},
 {id:'excavator',name:'Excavator',price:4800,note:'Use the hydraulic thumb to pull down walls.'},
 {id:'dozer',name:'D10 dozer',price:10500,note:'Push through wide sections and level debris.'},
 {id:'crane',name:'Wrecking ball',price:22500,note:'Swing a suspended ball into the upper floors.'},
 {id:'loader',name:'Track loader',price:7350,note:'Compact loader for lifting debris and clearing tight sites.'}
]
export const campaign=[
 {id:'shed',name:'Garden shed',address:'12 Clover Court',pay:1250,goal:80,par:120,brief:'An old board-and-batten shed. Break the white corner posts with your sledgehammer to bring down the roof.',hint:'Aim at a white corner post and hold left mouse to swing.'},
 {id:'garage',name:'Garage',address:'48 Willow Drive',pay:5000,goal:84,par:210,need:['recip','chain'],brief:'The garage has a sectional door and a timber frame. Crosscut the white posts low to the ground with either saw.',hint:'Aim low on a white post. Hold left mouse and drag across the guide.'},
 {id:'bungalow',name:'Bungalow',address:'27 Alder Lane',pay:12000,goal:90,par:360,need:['excavator'],brief:'Take the excavator through a furnished ranch. Pull the walls loose, flatten the roof and bring the brick chimney down.',hint:'Press E by the excavator. W drives forward and V changes the view.'},
 {id:'house',name:'Two-story house',address:'83 Juniper Way',pay:24000,goal:92,par:480,need:['dozer'],brief:'Two floors of framing and a tall chimney. Open a route with the dozer and use the bucket to clear stubborn sections.',hint:'Start with the dozer. Press E to enter and Space to level the blade.'},
 {id:'office',name:'Office block',address:'6 Station Square',pay:42000,goal:93,par:540,need:['crane'],brief:'Three floors of concrete piers and ribbon glazing. Swing the ball into the frame, then use the dozer to clear the slab.',hint:'Press E by the crane. Hoist with left mouse and swing with Z or X.'},
 {id:'tower',name:'The tower',need:['crane'],address:'100 Summit Plaza',pay:90000,goal:95,par:660,brief:'Eight floors above a narrow footprint. Bring down the structural bays and push the fallen slabs below the line.',hint:'Use the ball on the lower bays. Switch to the dozer to grade the rubble.'}
]
export const jobs=[...campaign,
 {id:'pergola',name:'Pergola',address:'5 Magnolia Park',pay:850,goal:86,par:70,side:true,brief:'Take down the open cedar frame. The beams are still tied to the corner posts.',hint:'Hold left mouse on the white posts to loosen the frame.'},
 {id:'glasshouse',name:'Glasshouse',address:'18 Orchard Row',pay:980,goal:100,par:95,side:true,glazing:true,panes:48,salvage:400,brief:'Strip the nursery glazing. Free all 48 panes. Keep the four corner posts standing for an extra $400.',hint:'Break the blue panes with the hammer. Keep the white posts intact.'},
 {id:'stack',name:'Brick stack',address:'2 Kiln Yard',pay:3100,goal:88,par:150,side:true,need:['sds'],brief:'A freestanding chimney with 640 bricks. Break through the mortar and bring it below the line.',hint:'Hold left mouse on the lower courses to loosen the brickwork.'},
 {id:'screens',name:'Windbreaks',address:'8 Lakeside Café',pay:1150,goal:100,par:135,side:true,glazing:true,panes:32,salvage:600,brief:'Strip two runs of café glazing for reuse. Leave all ten posts standing for an extra $600.',hint:'Clear the panes on both screens. Spare the posts for the salvage fee.'},
 {id:'twins',name:'Twin sheds',address:'24 Allotment Row',pay:2700,goal:94,par:160,side:true,brief:'Clear two separate storage sheds. The owners pay for the whole lot once both frames are down.',hint:'Check both buildings with F. Each roof has its own supports.'},
 {id:'parking',name:'Parking decks',address:'16 Station Approach',pay:19500,goal:100,decks:true,par:430,side:true,need:['excavator','dozer','crane'],brief:'Dismantle all 48 deck sections on the four-level car park. Leave the broken concrete for the recycling crew.',hint:'Drive in from the open side. Check the upper terrace with F.'},
 {id:'lockup',side:true,name:'Brick garage',address:'31 Hazel Drive',pay:2350,goal:78,par:240,loan:'sds',brief:'Take down the single garage beside the house. The owner has left a breaker for the brickwork.',hint:'Hold left mouse with the breaker. Follow a mortar line along the wall.'}
]
// Earn these independently, across as many runs as the player wants.
// Only working tools and machines entered count. Browsing gear is free.
export const specialty={
 lockup:['Breaker only','sds'],shed:['Hammer only','hammer'],garage:['Saws only','recip','chain'],
 bungalow:['Excavator only','excavator'],house:['Dozer only','dozer'],
 office:['Wrecking ball only','crane'],tower:['Machines only','excavator','dozer','crane','loader'],
 pergola:['Recip saw only','recip'],glasshouse:['Keep all posts'],stack:['Breaker only','sds'],
 screens:['Keep all posts'],twins:['Chainsaw only','chain'],parking:['Excavator only','excavator']
}
export function stamps(job,record){
 return [!!record,!!record&&record.best<=job.par*60,!!record?.specialist]
}
export const stampCount=state=>jobs.reduce((n,j)=>n+stamps(j,state.records[j.id]).filter(Boolean).length,0)
export const money=n=>'$'+n.toLocaleString('en-US')
export const serial=i=>String(i+1).padStart(2,'0')
export const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export const key='lowline-career-1'
export const checkpoint=id=>'lowline-job-'+id
export function fresh(){return {cash:0,owned:['hammer'],records:{},runs:{},next:1}}
export const missing=(state,job)=>job.need&&!job.need.some(id=>state.owned.includes(id))
// Experience belongs to paid work, including smaller jobs. A tower still
// needs a real clearance to unlock the city districts and endless rounds.
const credits={shed:1,lockup:2,garage:3,bungalow:6,house:10,office:16,tower:20,
 pergola:1,glasshouse:1,stack:2,screens:2,twins:2,parking:6}
export const points=job=>credits[job.id]
export const experience=state=>jobs.reduce((sum,j)=>sum+points(j)*(state.records[j.id]?.count||0),0)
export const thresholds=[0,1,4,10,20,36]
export function rank(state){
 const xp=experience(state)
 return state.records.tower?6:thresholds.findLastIndex(n=>n<=xp)
}
export const required=i=>jobs[i].side?(jobs[i].id==='parking'?2:['stack','twins','screens'].includes(jobs[i].id)?1:0):i
export const open=(state,i)=>!!jobs[i]&&(!!state.runs[jobs[i].id]||!!state.records[jobs[i].id]||rank(state)>=required(i))
export const drawNumber=state=>1+jobs.reduce((sum,j)=>sum+(state.records[j.id]?.count||0),0)
export function buy(state,id){
 const item=store.find(s=>s.id===id)
 if(!item||state.owned.includes(id)||state.cash<item.price)return false
 state.cash-=item.price;state.owned.push(id)
 return true
}
// Rental is a deduction from this invoice only. No cash or deposit is
// required, so buying an optional tool cannot strand a career.
export const hireCost=(job,state)=>Math.ceil(job.pay*(state?.company?.assets?.includes('haul')?.13:.26))
export function hire(state,i){
 const j=jobs[i]
 if(!j||!open(state,i)||!missing(state,j)||state.runs[j.id])return
 ;(state.hire??={})[j.id]=j.need[0]
 return accept(state,i)
}
export function careerJob(state,i){
 const job=jobs[i],draw=state.runs[job.id]?state.draws?.[job.id]:drawNumber(state)
 const quote=lot(state,job,i,draw)
 if(quote.extraPay)quote.request=quote.chainGoal?'Chain '+quote.chainGoal+' pieces':specialty[job.id][0]
 return quote
}
// The active jobs stay pinned. Fill spare slots with a step up, a different
// kind of construction, and a job the player already has the kit for.
export function leads(state){
 const active=jobs.flatMap((j,i)=>state.runs[j.id]?[i]:[])
 const offered=new Set(active),draw=drawNumber(state),key=mix(state.world^draw)
 const add=i=>{if(offered.size<3)offered.add(i)}
 add(nextSite(state))
 if(draw===1)add(jobs.findIndex(j=>j.id==='lockup'))
 const pool=jobs.map((_,i)=>i).filter(i=>open(state,i)&&!offered.has(i))
 pool.sort((a,b)=>mix(key+a)-mix(key+b))
 const local=pool.filter(i=>!missing(state,jobs[i]))
 const tier=rank(state),trade=pool.filter(i=>required(i)>=tier-1)
 for(const i of [...trade.slice(0,1),...local,...pool])add(i)
 return [...offered]
}
// After the tower is cleared, recommend a different mix each round.
// Derive the cursor from paid jobs so visiting the desk never skips work.
export function nextSite(state){
 const tier=rank(state)
 if(tier<campaign.length)return tier
 const count=state.route??0
 const round=mix(state.world^Math.floor(count/jobs.length))
 return jobs.map((_,i)=>i).sort((a,b)=>mix(round+a)-mix(round+b))[count%jobs.length]
}
export function accept(state,i,number,draw){
 const job=jobs[i]
 if(!job||!open(state,i)||missing(state,job)&&!state.hire?.[job.id])return
 if(state.runs[job.id])return state.runs[job.id]
 ;(state.lots??={})[job.id]=number??careerJob(state,i).number
 const signed=number===undefined?drawNumber(state):draw
 if(signed)(state.draws??={})[job.id]=signed
 return state.runs[job.id]=state.next++
}
export function settle(state,job,run,ticks,score,used=[]){
 if(!run||state.runs[job.id]!==run)return
 delete state.runs[job.id]
 for(const field of ['lots','draws'])if(state[field]){
  delete state[field][job.id]
  if(!Object.keys(state[field]).length)delete state[field]
 }
 const rental=state.hire?.[job.id]?hireCost(job,state):0
 const assets=state.company?.assets
 const fee=score?.handoff?Math.ceil(job.pay*handoff(job.goal,assets).rate):0
 const scrap=recovery(score?.kg||0,assets,job.pay)
 if(rental)delete state.hire[job.id]
 const bonus=!fee&&ticks<=job.par*60?Math.round(job.pay*.2):0
 const salvage=job.salvage&&score?.preserved?job.salvage:0
 const allowed=specialty[job.id].slice(1)
 const specialist=job.glazing?score?.preserved:used.length>0&&used.every(id=>allowed.includes(id))
 const met=job.chainGoal?score?.chain?.best>=job.chainGoal:specialist
 const extra=!fee&&met?job.extraPay||0:0
 const prepRate=assets?.includes('hazmat_gear')?.25:.15
 const prepBonus=!fee&&score?.utilities?.prepped?Math.round(job.pay*prepRate):0
 const pay=job.pay+bonus+salvage+scrap+extra+prepBonus-rental-fee
 state.cash+=pay
 if(score)record(state,score,pay,used)
 if(state.records.tower)state.route=(state.route??0)+1
 const prev=state.records[job.id]
 state.records[job.id]={count:(prev?.count||0)+1,best:fee?prev?.best??Number.MAX_SAFE_INTEGER:Math.min(prev?.best??ticks,ticks)}
 const peak=Math.max(prev?.peak||0,score?.chain?.best||0)
 if(peak)state.records[job.id].peak=peak
 if(specialist&&!fee||prev?.specialist)state.records[job.id].specialist=true
 const old=stamps(job,prev),earned=stamps(job,state.records[job.id]).map((v,i)=>v&&!old[i])
 return {earned,bonus,salvage,rental,fee,scrap,extra,prepBonus,first:!prev,previous:prev?.best===Number.MAX_SAFE_INTEGER?undefined:prev?.best,pay}
}
export function load(){
 try{
  const s=JSON.parse(localStorage.getItem(key))
  if(s?.owned?.includes('hammer')&&s.records&&s.runs&&Number.isFinite(s.cash))return s
 }catch{}
 return fresh()
}
export function write(state){
 try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}
}
export function loadout(state,job){
 const hire=state.hire?.[job.id]
 if(hire)state={...state,owned:[...state.owned,hire]}
 if(job.loan&&!state.owned.includes(job.loan))state={...state,owned:[...state.owned,job.loan]}
 const tools=store.flatMap(s=>s.key&&state.owned.includes(s.id)?[s.key-1]:[])
 const vehicles=store.filter(s=>!s.key&&state.owned.includes(s.id)).map(s=>s.id)
 const p=job.id==='lockup'?{x:11.95-.6096*(job.layout?.length??4)-.84,y:.225,z:.276,yaw:0,pitch:-.72,tool:3}:
 job.id==='stack'?{x:9.69,y:.225,z:6.04,yaw:0,pitch:-.67,tool:3}:
 job.id==='parking'?{x:-1.25,z:vehicles.includes('excavator')?2.32:vehicles.includes('dozer')?-4.15:9.95,yaw:0}:
 job.id==='screens'?{x:9.55,y:.225,z:-.58,yaw:0,pitch:-.19,tool:0}:
 job.id==='twins'?{x:9.06,y:.225,z:-3.1,yaw:0,pitch:-.42,tool:0}:
 job.id==='glasshouse'?{x:9.07,y:.225,z:1.5,yaw:0,pitch:-.19,tool:0}:
 job.id==='pergola'?{x:9.06,y:.225,z:-.6,yaw:0,pitch:-.4,tool:0}:
 job.id==='shed'?{x:9.06,z:0,y:.225,pitch:-.42,yaw:0,tool:0}:
 job.id==='garage'?{x:7.98,z:0,y:.225,pitch:-.69,yaw:0,tool:tools.includes(2)?2:1}:
 {x:-1.25,z:({bungalow:2.32,house:-4.15,office:9.95,tower:9.95})[job.id],yaw:0}
 const l=job.layout
 if(l){
  if(job.id==='shed'||job.id==='garage'||job.id==='twins'||job.id==='glasshouse')
   p.x-=.6*(l.length-(job.id==='garage'?5:3))
  if(job.id==='pergola')p.z-=.6*(l.bays-4)
  if(job.id==='screens')p.z-=.6*(l.bays-4)
  if(l.turn||l.offset){
   ;[p.x,p.z]=sitePoint(l,p.x,p.z)
   p.yaw+=(l.turn||0)*Math.PI/2
  }
 }
 return {tools,vehicles,p,goal:job.goal,glazing:!!job.glazing,decks:!!job.decks,hazard:job.hazard||null}
}

// Transfer durable progress only. World snapshots belong to a particular
// build and can be large, so leave them on their original device.
export function backup({cash,owned,records,card,times,project,nextTicket,company,district,world,route}){
 return JSON.stringify({format:'lowline-1',cash,owned,records,card,times,project,nextTicket,company,district,world,route})
}
export function restore(text){
 const s=JSON.parse(text),state=fresh()
 const natural=n=>Number.isSafeInteger(n)&&n>=0
 if(s?.format!=='lowline-1'||!natural(s.cash)||!Array.isArray(s.owned)||!s.owned.includes('hammer')||
   !s.records||typeof s.records!=='object'||Array.isArray(s.records))throw Error('Invalid career')
 if(s.card){
  const {day,punches,best,peak,bonus}=s.card
  if(![day,punches,best,peak].every(natural)||!punches||typeof bonus!=='boolean')throw Error('Invalid time card')
  state.card={day,punches,best,peak,bonus}
 }
 if(natural(s.world)&&s.world<=0xffffffff)state.world=s.world
 if(natural(s.route))state.route=s.route
 if(natural(s.district))state.district=s.district
 if(s.company)state.company=company(s.company)
 if(s.project&&natural(s.project.week)&&natural(s.project.stage)&&s.project.stage<=3)state.project={week:s.project.week,stage:s.project.stage}
 if(s.times)state.times=Object.fromEntries(Object.entries(s.times).filter(([key,value])=>/^[1-9]\d{0,7}$/.test(key)&&natural(value)).slice(-200))
 if(natural(s.nextTicket)&&s.nextTicket<=99999999)state.nextTicket=s.nextTicket
 state.cash=s.cash
 state.owned=store.map(item=>item.id).filter(id=>s.owned.includes(id))
 for(const {id} of jobs){
  if(!Object.hasOwn(s.records,id))continue
  const {count,best}=s.records[id]
  if(!natural(count)||!count||!natural(best))throw Error('Invalid record')
  state.records[id]={count,best}
  if(natural(s.records[id].peak)&&s.records[id].peak)state.records[id].peak=s.records[id].peak
  if(s.records[id].specialist===true)state.records[id].specialist=true
 }
 return state
}

// Everyone gets the same site and loaners for one UTC date. This contract
// has its own checkpoint and never grants ownership or campaign stamps.
const rotation=[
 ['shed','chain',30],
 ['stack','sds',120],
 ['parking','excavator dozer',6],
 ['glasshouse','hammer','salvage'],
 ['garage','recip',40],
 ['office','crane dozer',25],
 ['pergola','chain',18],
 ['bungalow','dozer excavator',150],
 ['screens','hammer','salvage'],
 ['twins','recip chain',32]
]
export const shiftDay=()=>Math.floor(Date.now()/86400000)
export const shiftPay=750,extraPay=250,cardPay=1500
export function dispatch(day=shiftDay()){
 const [id,standard,base]=rotation[day%rotation.length]
 // Keep the site calendar, vary kit and objectives on each return visit.
 const cycle=Math.floor(day/rotation.length)
 const alternative={shed:'recip',pergola:'chain',garage:'chain',twins:'chain',parking:'dozer excavator',office:'excavator crane'}
 const kit=cycle%2&&alternative[id]||standard
 const target=typeof base==='number'?Math.round(base*(1-.05*(cycle%5))):base
 const job=jobs.find(j=>j.id===id),equipment=kit.split(' ').map(k=>store.find(item=>item.id===k))
 const owned=['hammer',...equipment.map(item=>item.id)]
 const gear=equipment.map(item=>item.name).join(' + ')
 const label=job.glazing?'Keep every post standing':'Chain '+target+' pieces'
 const contract=loadout({owned},job)
 const first=equipment[0]
 let hint=job.hint
 if(contract.vehicles.length){
  contract.vehicles=equipment.filter(item=>!item.key).map(item=>item.id)
  contract.p={x:-1.25,z:{excavator:2.32,dozer:-4.15,crane:9.95}[first.id],yaw:0}
  if(first.id==='excavator')hint='Press E by the excavator. W drives forward and V changes the view.'
  if(id==='bungalow')hint='Press E to enter the dozer. Drive with W and hold Space to level the blade.'
 }else{
  contract.p.tool=first.key-1
  if(first.key===2||first.key===3)hint='Aim low on a white post. Hold Shift + left mouse for a guided cut or drag across it.'
 }
 return {day,job,contract,target,gear,label,hint}
}
export function takeShift(state,shift){
 if(state.shiftDay!==shift.day){
  delete state.runs.daily
  state.shiftDay=shift.day
 }
 return state.runs.daily??=state.next++
}
export function closeShift(state,shift,run,ticks,score,used=[]){
 if(!run||state.runs.daily!==run||state.shiftDay!==shift.day)return
 delete state.runs.daily
 const card=state.card??={punches:0}
 if(card.day>shift.day)return
 const first=card.day!==shift.day
 const previous=first?undefined:card.best
 const bonus=shift.job.glazing?score.preserved:score.chain.best>=shift.target
 const earned=!!bonus&&(first||!card.bonus)
 if(first)card.punches++
 const full=first&&card.punches%5===0
 const pay=(first?shiftPay:0)+(earned?extraPay:0)+(full?cardPay:0)
 state.cash+=pay
 if(first)record(state,score,pay,used)
 Object.assign(card,{day:shift.day,best:Math.min(previous??ticks,ticks),
  peak:Math.max(first?0:card.peak,score.chain.best),bonus:earned||(!first&&card.bonus)})
 return {previous,pay,first,earned,full}
}
