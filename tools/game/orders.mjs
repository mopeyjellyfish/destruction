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
export const weekOf=day=>Math.floor((day+3)/7)
export const maxSeed=99999999
export const validSeed=n=>Number.isSafeInteger(n)&&n>0&&n<=maxSeed
export const weekSeed=(day,stage)=>9999996+weekOf(day)*120+[1,6,11][stage]
export function order(seed,weekly=false){
 if(!validSeed(seed))throw Error('Invalid ticket')
 const [site,name,scope,gear,fee,seconds,brief]=catalogue[seed%catalogue.length]
 let random=seed
 const pick=n=>{random=(Math.imul(random,1664525)+1013904223)>>>0;return Math.floor(random/4294967296*n)}
 const floors=site==='office'?2+pick(4):site==='tower'?6+pick(4):3+pick(3)
 const bays=3+pick(4),length=3+2*pick(3),width=1+pick(2)
 const size=site==='screens'?bays/4:site==='garage'&&scope==='clear'?length/5:scope==='lobby'?width/2:
  site==='parking'?floors/4:site==='office'||site==='tower'?floors/(site==='tower'?8:3):1
 const selective=scope!=='clear'
 const deadline=5*Math.ceil(seconds*Math.max(.75,size)*(.9+pick(5)*.06)/5)
 const pay=50*Math.ceil(fee*size*(.94+pick(6)*.03)/50)
 return {id:'ticket'+seed,side:true,seed,weekly,site,scope,selective,gear,name,pay,par:deadline,brief,
  address:(1+pick(199))+' '+streets[pick(streets.length)],layout:{floors,bays,length,width},
  goal:selective?100:88+pick(7),salvage:selective?Math.round(pay*.4):0,
  hint:selective?'F shows the targets in amber. Keep protected parts standing.':'Press F to find remaining high sections.'}
}
export function markOrder(level,job){
 const {scope}=job
 const twins=job.site==='twins'
 const front=Math.min(...level.nodes.filter(n=>n.kind==='glass').map(n=>n.p[0]))
 for(const n of level.nodes){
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
 const vehicles=heavy?[...new Set([gear,'dozer'])]:[]
 const tool=heavy?0:gear
 const [x,z]=heavy?[-1.25,gear==='crane'?9.95:2.32]:
  site==='garage'?[10.95-layout.length*.6,1.8]:site==='twins'?[9.06,-3.1]:
  site==='screens'?[9.55,layout.bays%2?.3:.9]:site==='office'?[7.34,2.4]:
  site==='shed'?(job.scope==='glass'?[11.95,-1.04]:[9.2,1.5]):site==='glasshouse'?[9.06,1.8]:[9.06,-.6]
 return {vehicles,tools:tool?[0,tool]:[0],goal:job.goal,selective:job.selective,
  p:{x,y:heavy?0:.225,z,yaw:site==='shed'&&job.scope==='glass'?-Math.PI/2:0,pitch:heavy?0:job.scope==='gates'?-.52:-.29,tool}}
}
export function takeOrder(state,job){
 const slot=job.weekly?'weekly':'dispatch'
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
 const slot=job.weekly?'weekly':'dispatch'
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
 const pay=job.pay+bonus+salvage+milestone
 state.cash+=pay
 record(state,score,pay,used)
 if(!job.weekly)state.nextTicket=job.seed%maxSeed+1
 return {previous,salvage,bonus,milestone,pay}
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
