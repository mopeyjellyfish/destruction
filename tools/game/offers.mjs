import {company,record} from './company.mjs'
import {order} from './orders.mjs'

// Each round offers a choice of clients. Returning to the office keeps
// the same bids and signing one reserves the crew until it is completed.
const clients=[
 {name:'Elm Property Co.',jobs:[12,1003,1001,21,1002,1007,1000,16],margin:1.35,time:1.3,needs:0},
 {name:'Foundry Refits',jobs:[2000,13,14,2003,17,2004,1004,2001,2002],margin:1.7,time:.8,needs:0},
 {name:'Summit Group',jobs:[18,20,23],margin:1.65,time:.92,needs:10}
]
export function offer(state,index){
 const c=company(state.company)
 const round=c.orders,client=clients[index]
 const seed=client.jobs[round%client.jobs.length]
 const job=order(seed)
 // Freeze the equipment discounts and negotiated fee at signature.
 const assets=state.runs.client&&state.clientIndex===index?state.clientAssets:c.assets
 const heavy=typeof job.gear==='string'
 const route=assets.includes('haul')?.5:1
 const setup=Math.ceil((heavy?1500:65)*route)
 const rate=Math.ceil((heavy?450:36)*(assets.includes('service')?.55:1))
 const pay=Math.round(job.pay*client.margin*(assets.includes('broker')?1.15:1)/50)*50
 const par=Math.round(job.par*client.time)
 return {...job,pay,par,salvage:job.selective?Math.round(pay*.4):0,
  offer:{index,round,client:client.name,needs:client.needs,setup,rate}}
}
export function currentOffer(state){
 return offer(state,state.runs.client?state.clientIndex:0)
}
export const expenses=(job,ticks)=>Math.min(Math.floor(job.pay*.45),job.offer.setup+Math.ceil(ticks*job.offer.rate/3600))
export function sign(state,job){
 const {round,index,needs}=job.offer,c=company(state.company)
 if(round!==c.orders||c.reputation<needs||job.seed!==offer(state,index).seed)return
 if(state.runs.client)return state.clientIndex===index?state.runs.client:undefined
 state.clientIndex=index;state.clientAssets=c.assets.slice()
 return state.runs.client=state.next++
}
export function invoice(state,job,run,ticks,score,used=[]){
 const c=company(state.company)
 if(!run||state.runs.client!==run||state.clientIndex!==job.offer.index||c.orders!==job.offer.round)return
 delete state.runs.client;delete state.clientIndex;delete state.clientAssets
 const costs=expenses(job,ticks)
 const bonus=ticks<=job.par*60?Math.round(job.pay*.2):0
 const salvage=score.preserved?job.salvage:0
 const pay=job.pay+bonus+salvage-costs
 const lost=job.selective&&!score.preserved
 const change=lost?-2:bonus?4:2
 const reputation=Math.max(0,Math.min(100,c.reputation+change))
 state.cash+=pay
 record(state,score,pay,used)
 Object.assign(state.company,{orders:c.orders+1,expenses:c.expenses+costs,reputation})
 return {pay,costs,bonus,salvage,change:reputation-c.reputation,reputation}
}
