// Rollover uses UTC, like the daily punch card. Earned finishes survive
// rollover and repeat each year so there is no one-time unlock window.
const seasons=[
 ['Winter','Glacier',0xa8d4de,'Use the sledgehammer',3,['hammer']],
 ['Spring','Fern',0x457755,'Use either saw on a job',3,['recip','chain']],
 ['Summer','Copper',0xb55d2c,'Operate a machine on a job',2,['excavator','crane','dozer','loader']],
 ['Autumn','Burgundy',0x88364b,'Use the breaker on a job',2,['sds']]
]
export const seasonalPaints=seasons.map(s=>s[1])
export const paintColors=[0,0x287f83,0xc9472d,0x414850,...seasons.map(s=>s[2])]
export function quarter(date=new Date()){
 return date.getUTCFullYear()*4+Math.floor((date.getUTCMonth()+1)/3)
}
export function season(raw,id=quarter()){
 const same=raw?.id===id
 const get=k=>same&&Number.isSafeInteger(raw[k])&&raw[k]>0?raw[k]:0
 return {id,jobs:get('jobs'),special:get('special'),best:get('best'),done:same&&raw.done===true}
}
export function seasonalCard(c,id=quarter()){
 const [name,paint,,action,count]=seasons[id%4],s=season(c.season,id)
 const goals=[['Complete paid jobs',s.jobs,6],[action,s.special,count],['Release a chain in one job',s.best,30]]
 const end=new Date(Date.UTC(Math.floor(id/4),id%4*3+2,0))
 return {name,paint,goals,done:s.done,until:end.toLocaleDateString('en-US',{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'})}
}
export function advanceSeason(c,score,used,id=quarter()){
 const s=c.season=season(c.season,id)
 if(s.done)return
 s.jobs++
 if(seasons[id%4][5].some(k=>used.includes(k)))s.special++
 s.best=Math.max(s.best,score?.chain?.best||0)
 if(seasonalCard(c,id).goals.every(([,n,target])=>n>=target)){
  s.done=true
  c.colors|=1<<(id%4)
  c.seasons++
 }
}
export function finishesFor(c){
 const mastery=Math.max(0,...Object.values(c.skill))
 const result=[0]
 for(let i=1;i<=3;i++)if(mastery>=3*i)result.push(i)
 for(let i=0;i<4;i++)if(c.colors&(1<<i))result.push(4+i)
 return result
}
export function achievements(state){
 const c=state.company||{}
 const owned=state.owned||[],record=state.records||{}
 const goals=[
  ['First invoice','Finish a paid job',Math.max(c.jobs||0,Object.keys(record).length),1],
  ['Clockwork','Daily punches',state.card?.punches,5],
  ['A clean break','Preservation bonuses',c.saved,5],
  ['Domino effect','Longest release chain',c.best,100],
  ['Salvage dealer','Kilograms recovered',c.tonnes,1000],
  ['Steady hand','Jobs using your favourite tool',Math.max(0,...Object.values(c.skill||{})),9],
  ['On the books','Client jobs',c.orders,10],
  ['Full fleet','Own the original three machines',['excavator','dozer','crane'].filter(k=>owned.includes(k)).length,3],
  ['Skyline','Clear the tower',record.tower?.count,1],
  ['City works','District phases',state.district,6],
  ['Seven figures','Total income',c.income,1000000],
  ['All year','Seasonal challenges',c.seasons,4],
  ['Safety inspector','Clean Safe-Prep utility clearances',c.prepped,3],
  ['Kaboom!','Gas & utility explosions triggered',c.blasts,5],
  ['Heavy hitter','Sledgehammer Power Slams landed',c.slams,15],
  ['Chain master','Release 250 pieces in one chain',c.best,250]
 ]
 return goals.map(([name,description,n=0,goal])=>({name,description,n:Math.min(n,goal),goal,done:n>=goal}))
}
