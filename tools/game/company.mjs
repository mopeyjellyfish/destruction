import {season,advanceSeason,seasonalPaints,finishesFor} from './honours.mjs'
export const fittings=[
 ['pipe_scanner','Pipe Scanner Pro',550,'Continuously reveals live gas, power & water shutoffs through walls.'],
 ['heavy_sledge','16-lb Power Sledge',750,'Boosts sledgehammer Power Slams (RMB) with wider shockwaves & extra smash force.'],
 ['flare_kit','Road Flare Pack',950,'Unlimited burning road flares (T) to ignite leaking gas & propane tanks.'],
 ['hazmat_gear','Hazmat Suit & Gloves',1600,'Blocks electric shock recoil, cuts blast knockback & boosts Safe Prep bonus to +25%.'],
 ['blast_amp','Blast Amplifier',2200,'Increases Pulse, TNT & triggered gas explosion shockwaves by +28%.'],
 ['grab','Salvage grapple',6200,'Lift pieces up to 220 kg with a reinforced grip.'],
 ['forks','Loader pallet forks',3900,'Two narrow tines for lifting cargo. Refit the scoop here.'],
 ['rake','Sorting rake',8700,'A 2 m edge for sweeping rubble. Reduced breaking force.'],
 ['stores','Salvage depot',13500,'Fit the workshop with lockers. Double material prices.'],
 ['crew','Cleanup crew',19000,'Hand off after 70% of the target for a 10% fee.'],
 ['haul','Transport fleet',34000,'Cut contract hire costs in half.'],
 ['plant','Recycling plant',58000,'Process brick and concrete on the recovery pad.'],
 ['service','Fleet service centre',96000,'Reduce crew and running costs on client jobs by 45%.'],
 ['broker','Regional office',185000,'Negotiate 15% higher fees on client jobs.']
]
export const finishes=['Factory','Harbour','Oxide','Graphite',...seasonalPaints]
export const titles=['Apprentice','Handyman','Contractor','Site specialist','Industrial contractor','Major contractor','Demolition tycoon']
export function company(raw={}){
 const assets=fittings.map(a=>a[0]).filter(k=>Array.isArray(raw?.assets)&&raw.assets.includes(k))
 const count=n=>Number.isSafeInteger(n)&&n>0?n:0
 const skill=Object.fromEntries(Object.entries(raw?.skill||{}).filter(([k,n])=>/^[a-z]{2,12}$/.test(k)&&count(n)))
 const name=typeof raw?.name==='string'?raw.name.replace(/[^a-z0-9 &.'-]/gi,'').trim().slice(0,22):''
 const paint=count(raw?.paint),colors=count(raw?.colors)&15
 return {name:name||'LOWLINE',assets,skill,paint:finishesFor({skill,colors}).includes(paint)?paint:0,
  saved:count(raw?.saved),season:season(raw?.season),seasons:count(raw?.seasons),colors,
  forks:assets.includes('forks')&&raw?.forks===true,
  head:['grab','rake'].includes(raw?.head)&&assets.includes(raw.head)?raw.head:'',
  orders:count(raw?.orders),expenses:count(raw?.expenses),
  prepped:count(raw?.prepped),blasts:count(raw?.blasts),slams:count(raw?.slams),
  reputation:Math.min(100,count(raw?.reputation??raw?.jobs)),jobs:count(raw?.jobs),tonnes:count(raw?.tonnes),best:count(raw?.best),largest:count(raw?.largest),income:count(raw?.income)}
}
export function invest(state,id){
 const item=fittings.find(f=>f[0]===id),c=company(state.company)
 if(!item||state.cash<item[2]||c.assets.includes(id))return false
 state.cash-=item[2];c.assets.push(id);c.assets=fittings.map(f=>f[0]).filter(k=>c.assets.includes(k))
 if(id==='grab'||id==='rake')c.head=id
 if(id==='forks')c.forks=true
 state.company=c
 return true
}
export function record(state,score,pay,used){
 const c=state.company=company(state.company)
 c.jobs++;c.income+=pay;c.reputation=Math.min(100,c.reputation+1)
 c.best=Math.max(c.best,score?.chain?.best||0)
 c.largest=Math.max(c.largest,pay)
 c.tonnes+=score?.kg||0
 if(score?.preserved)c.saved++
 if(score?.utilities?.prepped)c.prepped++
 if(score?.utilities?.blasts)c.blasts+=score.utilities.blasts
 if(score?.utilities?.powerSlams)c.slams+=score.utilities.powerSlams
 advanceSeason(c,score,used)
 for(const id of new Set(used))if(id!=='unknown')c.skill[id]=(c.skill[id]||0)+1
}
export function handoff(goal,assets=[]){
 const crew=assets.includes('crew')
 return {min:Math.ceil(goal*(crew?.7:.89)),rate:crew?.10:.28}
}
export function recovery(kg,assets,pay){
 return Math.min(Math.floor(pay*.35),Math.floor(kg*(assets?.includes('stores')?2:1)))
}
export const pad={x:4.6,z:1.6,w:4,d:4}
