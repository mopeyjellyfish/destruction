import {utilitySeed,crewSeed,estatesSeed,commercialSeed,districtSeed,districtOpen,districtNumber,refitSeed,scores,order,takeOrder,validSeed,weeklyOrder,weeklyStage,share,nextTicket} from './orders.mjs'
import {utilityProfile} from './utilities.mjs'
import {achievements,finishesFor,seasonalCard} from './honours.mjs'
import {currentOffer,expenses,offer,sign} from './offers.mjs'
import {company,invest,fittings,titles,finishes} from './company.mjs'
import {sketch} from './plot-sketch.mjs'
import {hire,hireCost,careerJob,nextSite,leads,points,experience,thresholds,required} from './career.mjs'
import {office} from './office.mjs'
import {preferences,remember} from './preferences.mjs'
import {officeSound} from './office-sound.mjs'
import {dispatch,takeShift,shiftPay,extraPay,cardPay,shiftDay,stamps,stampCount,specialty,backup,restore,checkpoint,jobs,store,serial,time,load,money,accept,rank,open,buy,missing,write} from './career.mjs'
const $=id=>document.getElementById(id)
const icons=[
 'M12 15 32 3l7 2 5 9-2 6-8 5 15 25-6 4-15-25-7 4-6-2-5-10z',
 'M2 22h30l7-5h21l7 6v22H55V32H40l-9-5H2zm44-1v7h13v-7z',
 'M1 21q-5 6 2 10l36 2 4 8h26v-8H57l-2-16H43V8h-5v14zm51-5v-6H40v3h8v3z',
 'M7 20h22l7-6h25l7 6v25H56V31H43v13h-6V30l-9-5H7L0 23zm48-2v8h8v-8z'
]
function icon(i){
 if(i===4)return '<svg viewBox="0 0 72 56"><circle cx="34" cy="28" r="23"/><path fill="#f4dfba" d="M6 26h56v5H6zM20 7l8-3 4 20h-3zM40 32h4l5 15-7 4z"/></svg>'
 if(i===5)return '<svg viewBox="0 0 72 56"><path d="M8 12 32 2l25 10-25 10zM8 16l22 9v29L8 43zM34 25l23-9v27L34 54z"/></svg>'
 if(i>=6)return $('choices').children[i-6].querySelector('svg').outerHTML
 return '<svg viewBox="-2 0 75 55" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[i]+'"/></svg>'
}
const image=file=>file.startsWith('./')?file:'data:image/webp;base64,'+file
const pages=['career','equipment','free','settings']
const back='<button class="back"><kbd>Esc</kbd> Office</button>'
const day=['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const timestamp=d=>d.toTimeString().slice(0,5)

export function select(params,launch){
 if(params.has('yard')){
  $('loading').classList.add('travel')
  return launch({yard:true,state:load()})
 }
 const free=jobs.find(j=>j.id===params.get('free'))
 if(free||params.get('classic')==='1'||params.has('start')||params.has('vehicle')||params.has('sandbox')){
  $('loading').classList.add('travel');$('clockStamp').textContent='Free play'
  return launch({free})
 }
 const board=document.createElement('main'),prefs=preferences(),sound=officeSound(prefs)
 const abort=new AbortController(),opts={signal:abort.signal}
 const photos=OFFICE_PHOTOS,clock=$('loading'),start=performance.now(),date=new Date()
 let state=load(),index=nextSite(state),page='home',focus=0,prior='home'
 let directory=false
 let awards=params.has('awards'),workshop=params.has('workshop'),daily=null,ticket=null
 const linkSeed=Number(params.get('ticket')),beat=Number(params.get('beat'))
 const rival=job=>job.seed===linkSeed&&Number.isSafeInteger(beat)&&beat>0?beat:0
 let timer,entrance,leaving=false,stamped=false
 const done=()=>Object.values(state.records).reduce((n,r)=>n+r.count,0)
 const shift=()=>String(done()+1).padStart(2,'0')
 const returning=params.get('office')
 board.id='board';board.dataset.page=page
 board.classList.toggle('quiet',!prefs.motion)
 document.title='LOWLINE · Demolition Co.'
 board.innerHTML=`
  <div id="room"><img id="plate" alt="" src="${image(OFFICE_ART)}"><canvas id="trailer" aria-hidden="true"></canvas>
   <div id="lobby">
    <div class="windowSign" data-at="393,113,2.24">LOWLINE<small>Demolition Co.</small></div>
    <div class="drizzle" data-at="402,235,2.25"></div><i class="light"></i><i class="tuner"></i>
    <nav aria-label="Site office">
     <button data-at="845,268,2.19" id="career">Career</button>
     <button data-at="251,446,1.45" id="equipment">Equipment</button>
     <button data-at="478,619,1.42" id="free">Free play</button>
     <button data-at="1138,492,1.48" id="settings">Settings</button>
    </nav>
   </div>
  </div>
  <div id="hints"><span><kbd>←</kbd> <kbd>→</kbd> Look around &nbsp; &nbsp; <kbd>↵</kbd> Select</span>
   <span id="shift"></span></div>
  <div id="darken"></div>
  <section id="listing" hidden>
   <div class="officeTop">${back}<div id="count"></div><button id="hazardsBtn">⚡ Gas &amp; Hazards</button><button id="listMode">All jobs</button><button id="special">More work</button><button id="offers">Clients</button><button id="dispatch">Dispatch</button><button id="project">Weekly</button><button id="daily"></button><button id="shopLink"></button></div>
   <div id="brief" aria-live="polite"></div>
   <div id="quotes" hidden></div>
   <div id="dispatchRow" hidden><button id="hazardJobs">⚡ Hazards</button><button id="district">Districts</button><button id="crewJobs">Co-op</button><button id="estates">Estates</button><button id="commercial">Commercial</button><button id="refits">Refits</button><button id="ticketLink">Copy challenge</button><button id="ticketBack">Work orders</button></div>
   <div id="jobs" aria-label="Work orders"></div>
   <div class="officeBottom"><button id="prev"><kbd>Q</kbd> Previous</button>
    <div class="actions"><button id="hire" hidden></button><button id="accept"></button></div><button id="next">Next <kbd>E</kbd></button></div>
  </section>
  <section id="shop" hidden></section><section id="options" hidden></section>
  <div role="status" id="notice" hidden></div>`
 document.body.insertBefore(board,clock)
 const nav=board.querySelector('nav'),buttons=Array.from(nav.children)
 const status=()=>{$('shift').textContent='Shift '+shift()+'   /   '+timestamp(new Date())}
 const interval=setInterval(()=>{
  status()
  if(page==='career'&&daily&&daily.day!==shiftDay()){daily=dispatch();workOrder()}
 },15000)
 status()
 for(let j=0;j<45;j++){
  const drop=document.createElement('i')
  drop.style.cssText='left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;animation-delay:-'+Math.random()*3+'s;animation-duration:'+(1.1+Math.random()*2.3)+'s'
  board.querySelector('.drizzle').append(drop)
 }
 $('clockId').textContent='№ '+shift().padStart(4,'0')
 $('clockDay').textContent=day[date.getDay()]
 $('clockTime').textContent=timestamp(date)
 $('message').textContent='Clocking in'
 const skip=()=>{
  clearTimeout(entrance);clock.hidden=true;stamped=true
 }
 const finish=()=>{
  if(stamped||leaving)return
  stamped=true;clock.classList.add('stamped')
  entrance=setTimeout(skip,returning||matchMedia('(prefers-reduced-motion: reduce)').matches||!prefs.motion?0:Math.max(310,950-(performance.now()-start)))
 }
 const room=office(board,params.get('renderer'),prefs,finish,highlight)
 // A blocked graphics adapter must never block the office controls.
 const watchdog=setTimeout(finish,3500)
 clock.onclick=skip
 function notify(t){
  $('notice').textContent=t;$('notice').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>{$('notice').hidden=true},3300)
 }
 function persist(){
  if(write(state))return true
  state=load();notify('Enable browser storage for career saves or choose Free play.')
  return false
 }
 function highlight(n){
  focus=(n+4)%4
  buttons.forEach((b,j)=>{b.classList.toggle('lit',j===focus);b.tabIndex=focus===j?0:-1})
 }
 buttons.forEach((b,j)=>{
  b.onpointerenter=()=>highlight(j)
  b.onfocus=()=>highlight(j)
  b.onclick=()=>show(pages[j])
 })
 function show(name){
  if(leaving)return
  if(name==='home'||name==='free'){daily=null;ticket=null}
  if(name==='equipment')prior=page
  if(page==='equipment'&&name!=='equipment')awards=false
  if(name==='career'&&state.world===undefined){
   state.world=crypto.getRandomValues(new Uint32Array(1))[0]
   persist()
  }
  if(name==='career'&&page!=='equipment'){
   directory=false
   index=leads(state)[0]
  }
  if(name==='free'&&page!=='equipment')index=2
  if(name!=='home')highlight(pages.indexOf(name))
  else if(page!=='home')highlight(pages.indexOf(page))
  page=name;board.dataset.page=name
  $('lobby').inert=name!=='home'
  $('listing').hidden=!['career','free'].includes(name)
  $('shop').hidden=name!=='equipment'
  $('options').hidden=name!=='settings'
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur()
  $('notice').hidden=true
  room.go(name)
  paint()
 }
 function paint(){
  status()
  if(page==='career'||page==='free')workOrder()
  if(page==='equipment')shop()
  if(page==='settings')settings()
 }
 function startJob(){
  if(leaving)return
  const job=jobs[index]
  if(page==='free')return leave({free:job})
  state=load()
  if(ticket){
   if(ticket.offer){
    const run=sign(state,ticket)
    if(!run){ticket=currentOffer(state);workOrder();return}
    if(persist())leave({job:ticket,state,run})
    return
   }
   if(ticket.weekly&&ticket.seed!==weeklyOrder(state,shiftDay()).seed){ticket=weeklyOrder(state,shiftDay());return workOrder()}
   if(ticket.district&&!districtOpen(state,ticket))return workOrder()
   if(!ticket.district&&!ticket.weekly&&state.runs.dispatch&&state.dispatchSeed!==ticket.seed&&!confirm('Replace the current dispatch checkpoint?'))return
   const run=takeOrder(state,ticket)
   if(persist())leave({job:ticket,state,run,beat:rival(ticket)})
   return
  }
  if(daily){
   if(daily.day!==shiftDay()){daily=dispatch();return workOrder()}
   const run=takeShift(state,daily)
   if(persist())leave({state,job:daily.job,run,daily})
   return
  }
  if(!open(state,index))return workOrder()
  if(missing(state,job)&&!state.hire?.[job.id])return show('equipment')
  const run=accept(state,index)
  if(!run||!persist())return
  leave({state,job:careerJob(state,index),run})
 }
 function leave(payload){
  leaving=true
  abort.abort()
  clearTimeout(entrance);clearTimeout(watchdog);clearTimeout(timer);clearInterval(interval)
  sound.play('stamp')
  $('brief').classList.add('signed')
  document.activeElement?.blur()
  board.inert=true
  setTimeout(()=>{
   const gpu=room.dispose()
   sound.close()
   board.remove()
   clock.onclick=null;clock.hidden=false
   clock.classList.add('travel')
   $('clockStamp').textContent=payload.free?'Free play':'Signed'
   $('clockId').textContent=payload.yard?'Company yard':ticket?.offer?ticket.offer.client:ticket?'№ '+ticket.seed:daily?'Daily shift':'№ '+serial(index).padStart(4,'0')
   launch({...payload,gpu})
  },prefs.motion?370:0)
 }
 function switchList(all){
  daily=ticket=null
  directory=all
  const pickFrom=leads(state)
  if(!all&&!pickFrom.includes(index))index=pickFrom[0]
  sound.play('paper');workOrder()
 }
 $('listMode').onclick=()=>switchList(!directory&&!ticket&&!daily)
 $('special').onclick=()=>{daily=dispatch();sound.play('paper');workOrder()}
 function move(dir){
  if(ticket||daily||directory||page==='free')return pick(index+dir)
  const options=leads(state)
  pick(options[(options.indexOf(index)+dir+options.length)%options.length])
 }
 function pick(n){
  if(ticket?.offer){
   ticket=offer(state,(ticket.offer.index+n-index+3)%3)
   sound.play('paper');return workOrder()
  }
  if(daily||ticket?.weekly||ticket?.district)return
  if(ticket){
   const seed=nextTicket(ticket.seed,n-index)
   ticket=order(seed);sound.play('paper');return workOrder()
  }
  ticket=null;daily=null
  index=(n+jobs.length)%jobs.length
  sound.play('paper');workOrder()
 }
 $('hire').onclick=()=>{
  state=load()
  const run=hire(state,index)
  if(run&&persist())leave({job:careerJob(state,index),state,run})
  else paint()
 }
 $('offers').onclick=()=>{
  daily=null
  ticket=ticket?.offer?null:currentOffer(state)
  sound.play('paper');workOrder()
 }
 $('dispatch').onclick=()=>{
  daily=null
  ticket=ticket&&!ticket.weekly&&!ticket.offer?null:order(state.runs.dispatch?state.dispatchSeed:state.nextTicket||12)
  sound.play('paper');workOrder()
 }
 $('project').onclick=()=>{
  daily=null;ticket=ticket?.weekly?null:weeklyOrder(state,shiftDay())
  sound.play('paper');workOrder()
 }
 $('ticketBack').onclick=()=>{ticket=null;workOrder()}
 $('hazardsBtn').onclick=()=>{daily=null;ticket=order(utilitySeed);sound.play('paper');workOrder()}
 $('hazardJobs').onclick=()=>{ticket=order(ticket.hazardJob?12:utilitySeed);workOrder()}
 $('district').onclick=()=>{ticket=order(ticket.district?12:districtNumber(state));workOrder()}
 $('crewJobs').onclick=()=>{ticket=order(ticket.crewBonus?12:crewSeed);workOrder()}
 $('estates').onclick=()=>{ticket=order(ticket.estate&&!ticket.crewBonus?12:estatesSeed);workOrder()}
 $('commercial').onclick=()=>{ticket=order(ticket.commercial?12:commercialSeed);workOrder()}
 $('refits').onclick=()=>{ticket=order(ticket.start&&!ticket.commercial&&!ticket.estate?12:refitSeed);workOrder()}
 $('ticketLink').onclick=()=>share(ticket,state.times?.[ticket.seed],notify)
 $('daily').onclick=()=>{
  ticket=null
  daily=daily?null:dispatch()
  sound.play('paper');workOrder()
 }
 function dailyOrder(){
  const {job,gear,label,day,hint}=daily,card=state.card
  const done=card?.day===day,active=state.runs.daily&&state.shiftDay===day
  const filled=card?.punches%5||(done?5:0)
  const date=new Date(day*86400000).toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'})
  const goal=job.decks?'Detach 48 slabs':job.glazing?'Free all '+job.panes+' panes':'Clear '+job.goal+'% below 0.90 m'
  const bonus=done&&card.bonus?'✓ Paid':'+'+money(extraPay)
  $('count').textContent='Daily shift   /   Changes at 00:00 UTC'
  $('brief').innerHTML=`
   <div class="snapshot"><img alt="${job.name}" src="${image(photos[job.id])}"><em>${job.address}</em>
    <div class="punches">${Array.from({length:5},(_,i)=>'<b class="'+(i<filled?'punched':'')+'">'+(i<filled?'✓':i+1)+'</b>').join('')}
     <strong>5 shifts · +${money(cardPay)}</strong></div></div>
   <div class="order dispatch">
    <div class="printHead">LOWLINE <small>Daily shift &nbsp; / &nbsp; ${date}</small></div>
    <h1>${job.name}</h1><small>On loan · ${gear}</small>
    <div class="terms">${goal}<br>${label} · ${bonus}</div>
    <div class="pencil">${done?'Best time '+time(card.best/60)+' · Biggest chain '+card.peak+'. '+(card.bonus?'Both fees paid. Can you beat your time?':'Replay to get the bonus.'):hint}</div>
    <div class="fee">${done?'Paid':money(shiftPay)}</div>
    <small class="reset">One punch per day<br>No streak required</small>
   </div><div class="signature">Signed</div>`
  $('accept').disabled=false
  $('accept').innerHTML='<kbd>↵</kbd>'+(active?'Continue shift':done?'Replay shift':'Take daily shift')
  for(const button of $('jobs').children)button.setAttribute('aria-pressed','false')
 }
 function offerOrder(){
  const j=ticket,c=company(state.company),bid=j.offer
  const reserved=!!state.runs.client,active=reserved&&state.clientIndex===bid.index
  const locked=c.reputation<bid.needs
  const price=expenses(j,j.par*60),net=j.pay-price
  $('count').textContent='Reputation '+c.reputation+' / 100'
  const photo=photos[j.scope]||photos[j.site]
  const kit=store.find(s=>s.id===j.gear||s.key===j.gear+1).name
  $('brief').innerHTML=`<div class="snapshot"><img src="${image(photo)}" alt="${j.name}"><em>${j.address}</em>
    <div class="punches"><strong>${active?'Crew reserved':'Choose one of three'} · ${kit} on loan</strong></div>
   </div><div class="order dispatch bid">
    <div class="printHead">${bid.client} <small>Round ${c.orders+1}</small></div>
    <h1>${j.name}</h1><small>${money(bid.setup)} setup + ${money(bid.rate)}/min · Max 45%</small>
    <div class="terms">Net at ${time(j.par)} · ${money(net)} before bonuses<br>On time +${money(Math.round(j.pay*.2))} · ${j.selective?'Protect +'+money(j.salvage):'Clear '+j.goal+'%'}</div>
    <div class="pencil">${j.brief}</div>
    <div class="fee">Fee &nbsp; ${money(j.pay)}</div></div>`
  $('quotes').replaceChildren()
  for(let i=0;i<3;i++){
   const t=offer(state,i),button=document.createElement('button')
   button.textContent=t.offer.client+' · '+(t.offer.needs>c.reputation?t.offer.needs+' rep':money(t.pay))
   button.setAttribute('aria-pressed',String(i===bid.index))
   button.onclick=()=>{ticket=t;workOrder()}
   $('quotes').append(button)
  }
  $('accept').disabled=locked||reserved&&!active
  $('accept').textContent=active?'Resume client job':reserved?'Crew already booked':locked?'Requires '+bid.needs+' reputation':'Sign with '+bid.client
 }
 function ticketOrder(){
  const j=ticket,slot=j.district?'district':j.weekly?'weekly':'dispatch'
  const stage=weeklyStage(state,shiftDay()),active=state.runs[slot]&&state[slot+'Seed']===j.seed
  const target=rival(j),best=state.times?.[j.seed]
  const table=j.weekly?null:scores(j.seed,best,j.seed===linkSeed?params.get('scores')||'':'')
  const label=j.hazardJob?(j.hazard==='safeprep'?'Safe Prep   /   № ':'Volatile Blast   /   № ')+j.seed:j.crewBonus?'Co-op   /   № '+j.seed:j.district?'District '+(1+Math.floor((j.seed-districtSeed)/6))+' · '+(1+j.stage)+' / 6':j.weekly?'Weekly project   /   '+(stage===3?'Complete':(stage+1)+' of 3'):'Dispatch   /   № '+j.seed
  const kit=store.find(s=>s.id===j.gear||s.key===j.gear+1).name
  $('count').textContent=label
  const photo=j.estate?j.site:j.district?'district'+j.stage:j.start?j.scope:j.site
  $('brief').innerHTML=`<div class="snapshot"><img alt="${j.name}" src="${image(photos[photo]||photos[j.site])}"><em>${j.address}</em>
    <div class="punches">${j.hazardJob?'<strong>'+(j.hazard==='safeprep'?'⚡ Shut off Gas, Power & Water · +'+money(j.prepPay):'💥 Live Gas & Propane · Chain Blasts!')+'</strong>':j.crewBonus?'<strong>Both contribute · +'+money(j.crewBonus)+'</strong>':j.weekly?'<strong>Finish all three · +$20,000</strong>':'<strong>'+(best?'Best '+time(best/60):'Open contract')+(target?' · Beat '+time(target/60):'')+'</strong>'}</div></div>
   <div class="order dispatch"><div class="printHead">LOWLINE <small>${label}</small></div>
    <h1>${j.name}</h1><small>${j.district?'All machines on loan':j.hazardJob?kit+' + hand tools + flares on loan':kit+(typeof j.gear==='string'?' + dozer':'')+' on loan'}</small>
    <div class="terms">${j.hazardJob&&j.hazard==='safeprep'?'Safe utility prep +'+money(j.prepPay)+' · Clear '+j.goal+'%':j.selective?'Preservation +'+money(j.salvage):'Clear '+j.goal+'% below 0.90 m'}<br>Bonus +${money(Math.round(j.pay*.2))} within ${time(j.par)}</div>
    <div class="pencil">${j.brief}</div>
    <div class="fee">${money(j.pay)}</div></div>`
  if(table?.entries.length){
   const panel=$('brief').querySelector('.punches')
   panel.classList.add('times')
   panel.replaceChildren()
   table.entries.forEach(([tag,ticks],i)=>{
    const row=document.createElement('span')
    row.textContent=(i+1)+'  '+(tag===table.tag?'YOU':tag)+'  '+time(ticks/60)+'.'+String(Math.floor(ticks%60*100/60)).padStart(2,'0')
    if(tag===table.tag)row.className='personal'
    panel.append(row)
   })
   panel.title='Times from shared links · Unverified'
  }
  const locked=j.district&&!districtOpen(state,j)
  $('accept').disabled=locked
  $('accept').textContent=locked?'Finish the tower to unlock':active?'Continue order':j.weekly&&stage===3?'Replay finale':'Sign work order'
 }
 function workOrder(){
  if(ticket?.offer)ticket=offer(state,ticket.offer.index)
  const practice=page==='free',job=practice?jobs[index]:careerJob(state,index),record=state.records[job.id]
  const special=!!(ticket||daily),shortlist=leads(state)
  if(!practice&&!special&&!directory&&!shortlist.includes(index))directory=true
  const local=!practice&&!special&&!directory
  $('listing').dataset.mode=special?'special':local?'local':'directory'
  for(const id of ['dispatch','project','offers','daily'])$(id).hidden=!special
  $('special').hidden=practice||special
  $('hazardsBtn').hidden=practice||special
  $('special').textContent=state.runs.client?'Client job · More work':'More work'
  $('listMode').hidden=practice
  $('listMode').textContent=local?'All jobs':'Job board'
  $('jobs').hidden=special
  $('offers').textContent=ticket?.offer?'Work orders':state.runs.client?'Client job':'Clients'
  $('quotes').hidden=!ticket?.offer
  $('dispatchRow').hidden=!ticket||!!ticket.offer
  $('prev').hidden=$('next').hidden=!!(daily||ticket?.weekly||ticket?.district)
  $('hazardJobs').textContent=ticket?.hazardJob?'Construction':'⚡ Hazards'
  $('district').hidden=!!ticket?.weekly
  $('district').textContent=ticket?.district?'Dispatch':'Districts'
  $('crewJobs').textContent=ticket?.crewBonus?'Construction':'Co-op'
  $('estates').textContent=ticket?.estate&&!ticket.crewBonus?'Construction':'Estates'
  $('ticketLink').hidden=$('hazardJobs').hidden=$('crewJobs').hidden=$('estates').hidden=$('commercial').hidden=$('refits').hidden=!!(daily||ticket?.weekly||ticket?.district)
  $('commercial').textContent=ticket?.commercial?'Construction':'Commercial'
  $('refits').textContent=ticket?.start&&!ticket.commercial&&!ticket.estate?'Construction':'Renovations'
  $('hire').hidden=true
  const locked=!practice&&!open(state,index),need=!practice&&missing(state,job)&&!state.hire?.[job.id],active=state.runs[job.id]
  const gear=job.need?.map(id=>store.find(s=>s.id===id).name).join(' or ')
  const action=practice?'Enter free play':locked?'Locked':need?'Get equipment':active?'Continue job':record?'Sign new site':'Sign work order'
  const rule=practice?'All equipment included':locked?'Unlock at '+thresholds[required(index)]+' XP':need?'Requires '+gear:active?'Job in progress':job.loan?'SDS breaker included':record?.best===Number.MAX_SAFE_INTEGER?'Crew clearance':record?'Best '+time(record.best/60)+(record.peak?' · Best collapse '+record.peak:' · '+record.count+' cleared'):gear||'Sledgehammer included'
  const name=practice?'Free play':job.number?'Site '+job.number:job.side?'Side job':'Work order'
  const earned=stamps(job,record)
  const checklist=['Cleared','On time',specialty[job.id][0]]
  const tier=rank(state),xp=experience(state)
  const target=tier<5?(thresholds[tier+1]-xp)+' XP to '+(tier===0?'Timber garage':jobs[tier+1].name):tier===5?'Clear the tower':done()+' sites cleared'
  $('count').textContent=practice?'Free play   /   All sites open':local?titles[tier]+'  ·  '+target:stampCount(state)+' / '+jobs.length*3+' stamps · '+xp+' XP'
  $('shopLink').textContent='Equipment  ·  '+money(state.cash)
  $('daily').setAttribute('aria-pressed',String(!!daily))
  $('daily').textContent=state.card?.day===shiftDay()?'✓ Daily shift':'Daily shift'
  if(ticket?.offer)return offerOrder()
  if(ticket)return ticketOrder()
  if(daily)return dailyOrder()
  if(!locked&&need){
   $('hire').hidden=false
   $('hire').textContent='Hire '+store.find(s=>s.id===job.need[0]).name+' · −'+money(hireCost(job,state))+' at finish'
  }
  const prof=utilityProfile(job.id,job.layout)
  const services=[prof.gas&&'🔥 Gas',prof.elec&&'⚡ Electrics',prof.water&&'💧 Water'].filter(Boolean)
  const utilLine=services.length?'Utilities: '+services.join(' · ')+(prof.gas||prof.elec?' (Isolate before demo!)':''):'Utilities: None — clear to wreck'
  $('brief').innerHTML=`
   <div class="snapshot"><div class="sitePhoto"><img alt="${job.name}" src="${image(photos[job.id])}">${sketch(job)}</div><em>${job.address}</em>
     ${practice?'':'<div class="stamps">'+checklist.map((label,i)=>'<span class="'+(earned[i]?'ink':'')+'">'+(earned[i]?'✓ ':'')+label+'</span>').join('')+'</div>'}</div>
   <div class="order${job.request?' extra':''}">
    <div class="printHead">LOWLINE <small>${name} &nbsp; ${job.spec?' / '+(job.client?job.client+' · ':'')+job.environment:serial(index).padStart(3,'0')}</small></div>
    <h1>${job.name}</h1><small>${rule}</small>
    <div class="terms">${practice?'Clear everything below 0.90 m<br>Career progress stays unchanged':
    (job.decks?'Detach '+(job.slabs??48)+' slabs':job.glazing?'Free all '+job.panes+' panes':'Clear '+job.goal+'% below 0.90 m')+'<br>Bonus +'+money(Math.round(job.pay*.2))+' within '+time(job.par)+(job.request?'<br>'+job.request+' +'+money(job.extraPay):'')}<br>${utilLine}</div>
    <div class="pencil">${job.spec?'<b>'+job.spec+'</b><br>':''}${practice&&(job.glazing||job.decks)?'Bring down the whole structure.':job.brief}</div>
    <div class="fee">${practice?'Practice':locked?'Locked  ·  '+money(job.pay):'Fee &nbsp; '+money(job.pay)}</div>
    ${practice?'':'<span class="xp">+'+points(job)+' XP</span>'}
   </div><div class="signature">${practice?'Approved':'Signed'}</div>`
  const accept=$('accept')
  accept.disabled=locked;accept.innerHTML=(locked?'':'<kbd>↵</kbd>')+action
  const choices=local?shortlist:jobs.map((_,i)=>i)
  const tabs=$('jobs')
  tabs.classList.toggle('slips',local)
  tabs.classList.toggle('compact',choices.length>3)
  tabs.setAttribute('aria-label',local?'Local quotes':'Job directory')
  while(tabs.children.length>choices.length)tabs.lastChild.remove()
  choices.forEach((k,pos)=>{
   const j=practice?jobs[k]:careerJob(state,k)
   const b=tabs.children[pos]||document.createElement('button')
   b.dataset.site=j.id
   b.setAttribute('aria-pressed',String(k===index))
   const closed=!practice&&!open(state,k)
   b.setAttribute('aria-label',j.name+(closed?', locked':''))
   b.title=j.name
   b.classList.toggle('closed',closed)
   const progress=state.runs[j.id]
   b.innerHTML=local?`<img alt="" src="${image(photos[j.id])}"><span>${j.name}<small>${progress?'Resume':money(j.pay)} · +${points(j)} XP</small></span>`
    :j.name+(practice?'':closed?' · '+thresholds[required(k)]+' XP':progress?' ↻':state.records[j.id]?' ✓':'')
   b.onclick=()=>pick(k)
   if(!b.isConnected)$('jobs').append(b)
  })
 }
 $('accept').onclick=startJob
 $('prev').onclick=()=>move(-1)
 $('next').onclick=()=>move(1)
 $('shopLink').onclick=()=>show('equipment')
 function workbench(){
  const c=company(state.company)
  const mastery=Math.max(0,...Object.values(c.skill))
  $('shop').innerHTML=`<div class="officeTop">${back}<button id="supply">Equipment</button><button id="honours">Awards</button><button id="yard">Walk the yard →</button></div>
   <div class="ledger" id="workbench">
    <div class="printHead">${titles[rank(state)]} <small>Workshop &nbsp; ${money(state.cash)}</small></div>
    <div class="profile"><button id="rename"></button><button id="paint"></button></div>
    <div class="figures">${c.jobs} jobs · ${money(c.income)} billed · ${c.tonnes} kg recovered · ${c.best} best chain</div>
    <div id="inventory"></div>
    <div class="figures">Rep ${c.reputation}/100 · ${c.orders} client jobs · ${money(c.expenses)} costs</div>
    <div class="figures">Mastery · ${mastery} jobs on one tool · Paint unlocks at 3 / 6 / 9</div>
   </div><div class="officeBottom"><button id="stock">Standard bucket</button><button id="walkYard">Visit workshop →</button></div>`
  $('rename').textContent=c.name+'  ✎'
  $('rename').onclick=()=>{
   const name=prompt('Company name (22 letters)',c.name)
   if(!name)return
   state.company=company({...c,name});persist();paint()
  }
  $('paint').textContent='Fleet paint · '+finishes[c.paint]
  $('paint').onclick=()=>{
   const available=finishesFor(c)
   if(available.length<2)return notify('Complete three jobs using the same tool or finish the season')
   c.paint=available[(available.indexOf(c.paint)+1)%available.length]
   state.company=c;persist();paint()
  }
  for(const [id,name,price,note] of fittings){
   const own=c.assets.includes(id),head=id==='grab'||id==='rake',forks=id==='forks'
   const b=document.createElement('button')
   b.disabled=own?!forks&&(!head||c.head===id):state.cash<price
   b.classList.toggle('recommended',forks?c.forks:c.head===id)
   b.innerHTML='<div><strong>'+name+'</strong><span>'+note+'</span></div><b>'+(own?(forks?(c.forks?'Refit scoop':'Fit forks'):head?(c.head===id?'Fitted':'Fit'):'Owned'):money(price))+'</b>'
   b.onclick=()=>{
    state=load()
    if(!own&&!invest(state,id))return paint()
    if(own&&forks)state.company.forks=!state.company.forks
    else if(own)state.company.head=id
    if(persist())notify(forks?(state.company.forks?'Forks fitted':'Scoop fitted'):name+(head?' fitted':' purchased'))
    paint()
   }
   $('inventory').append(b)
  }
  $('stock').disabled=!c.head
  $('stock').onclick=()=>{c.head='';state.company=c;persist();paint()}
  $('honours').onclick=()=>{awards=true;paint()}
  $('supply').onclick=()=>{workshop=false;paint()}
  $('yard').onclick=$('walkYard').onclick=visit
 }
 function visit(){leave({yard:true,state:load()})}
 function honours(){
  const c=company(state.company),badges=achievements(state),card=seasonalCard(c)
  const progress=(n,target)=>`<i style="--earned:${100*Math.min(1,n/target)}%"></i>`
  $('shop').innerHTML=`<div class="officeTop">${back}<button id="supply">Equipment</button><button id="bench">Workshop</button></div>
   <div class="ledger" id="awards">
    <div class="printHead">Company awards <small>${badges.filter(b=>b.done).length} / ${badges.length} stamps</small></div>
    <div class="season">
     <div><strong>${card.name} challenge</strong><small>Through ${card.until} UTC</small>
      <em>${card.done?card.paint+' paint unlocked':'Earn '+card.paint+' fleet paint'}</em></div>
     <div>${card.goals.map(([goal,n,target])=>`<div>${goal} <b>${Math.min(n,target)}/${target}</b>${progress(n,target)}</div>`).join('')}</div>
    </div>
    <div class="stamps">${badges.map(b=>`<div class="${b.done?'earned':''}">
     <strong>${b.name}</strong><span>${b.description}</span>
     ${b.done?'<em>✓ Earned</em>':progress(b.n,b.goal)+'<small>'+b.n.toLocaleString()+' / '+b.goal.toLocaleString()+'</small>'}
    </div>`).join('')}</div>
   </div>`
  $('supply').onclick=()=>{awards=workshop=false;paint()}
  $('bench').onclick=()=>{awards=false;workshop=true;paint()}
 }
 function shop(){
  if(awards)return honours()
  if(workshop)return workbench()
  const c=company(state.company)
  const job=jobs[index]
  const required=!daily&&open(state,index)&&missing(state,job)?job.need:[]
  $('shop').innerHTML=`<div class="officeTop">${back}<span>Equipment &nbsp; / &nbsp; ${money(state.cash)}</span><button id="honours">Awards</button><button id="bench">Workshop</button><button id="yard">Yard</button><button id="toJobs">${prior==='free'?'Free play':'Work orders'} →</button></div>
   <div class="ledger"><div class="printHead">LOWLINE <small>Inventory &nbsp; ${state.owned.length} / ${store.length}</small></div>
   <div id="inventory"></div></div>
   <div class="officeBottom"><button id="export">Export career</button><button id="import">Import career</button><input hidden type="file" accept=".json" id="file"></div>`
   store.forEach((s,i)=>{
    const own=state.owned.includes(s.id),short=s.price-state.cash
    const b=document.createElement('button')
    b.disabled=own||short>0;b.dataset.item=s.id
    const fit=required.includes(s.id)
    b.classList.toggle('recommended',fit)
    b.innerHTML=icon(i)+'<div><small class="micro">'+(fit?'For '+job.name:s.key?(s.key>=5?'Arcade  /  ':'Hand tool  /  ')+s.key:'Heavy equipment')+(c.skill[s.id]?' · '+c.skill[s.id]+' jobs':'')+'</small><strong>'+s.name+'</strong><span>'+s.note+'</span></div><b>'+(own?'✓ Owned':short>0?money(s.price):'Buy · '+money(s.price))+'</b>'
    b.onclick=()=>{
     state=load()
     if(buy(state,s.id)&&persist())notify(s.name+' purchased · Available on site')
     paint()
    }
    $('inventory').append(b)
   })
   $('honours').onclick=()=>{awards=true;paint()}
   $('bench').onclick=()=>{workshop=true;paint()}
   $('yard').onclick=visit
   $('toJobs').onclick=()=>show(prior==='free'?'free':'career')
   $('export').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([backup(load())],{type:'application/json'}))
    a.download='lowline-career.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),10000)
    notify('Career exported. On-site checkpoints stay in this browser.')
   }
   $('import').onclick=()=>$('file').click()
   $('file').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    try{
     if(file.size>65536)throw Error()
     const incoming=restore(await file.text())
     if(!board.isConnected||!confirm('Replace your career and active contracts with this save? Balance '+money(incoming.cash)+' · '+experience(incoming)+' XP.'))return
     incoming.next=load().next
     state=incoming
     if(!persist())return
     for(const slot of ['daily','weekly','district','dispatch','client'])localStorage.removeItem(checkpoint(slot))
     daily=null
     for(const j of jobs)localStorage.removeItem(checkpoint(j.id))
     index=nextSite(state)
     import('./recording.mjs').then(({localFootage})=>{
      for(const id of ['daily','weekly','district','dispatch','client',...jobs.map(j=>j.id)])localFootage(checkpoint(id)).clear()
     })
     show('career');notify('Career imported')
    }catch{notify('Could not import this file. Select a LOWLINE career export.')}
    e.target.value=''
   }
 }
 function settings(){
  $('options').innerHTML=`<div class="officeTop">${back}</div>
   <div class="receiver"><div class="dial"><b>LOWLINE</b><span>FM &nbsp; 96.5</span></div>
   <label>Graphics<select id="graphics">${$('quality').innerHTML}</select></label>
   <label>Sound<input type="checkbox" id="audioSwitch"></label>
   <label>Camera motion<input type="checkbox" id="motionSwitch"></label>
   <button id="expand">${document.fullscreenElement?'Exit full screen':'Full screen'}</button>
   </div>`
  $('graphics').value=prefs.quality
  $('graphics').onchange=e=>{
   prefs.quality=e.target.value;remember('quality',prefs.quality);room.size()
  }
  $('audioSwitch').checked=prefs.sound
  $('audioSwitch').onchange=e=>{
   prefs.sound=e.target.checked;remember('sound',prefs.sound);sound.play('click')
  }
  $('motionSwitch').checked=prefs.motion
  $('motionSwitch').onchange=e=>{
   prefs.motion=e.target.checked;remember('motion',prefs.motion)
   board.classList.toggle('quiet',!prefs.motion);room.go(page)
  }
  $('expand').hidden=!document.fullscreenEnabled
  $('expand').onclick=async()=>{
   try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
   catch{notify('Full screen unavailable')}
  }
 }
 function key(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.repeat||leaving)return
  if(!clock.hidden){skip();e.preventDefault();return}
  const k=e.key.toLowerCase()
  if(k==='escape'){
   if(page==='career'&&(daily||ticket||directory))switchList(false)
   else if(page!=='home')show(page==='equipment'?prior:'home')
   return
  }
  if(e.target instanceof Element&&e.target.matches('select,input'))return
  const dir=['arrowright','arrowdown','e','d'].includes(k)?1:['arrowleft','arrowup','q','a'].includes(k)?-1:0
  if(dir&&page==='home'){
   highlight(focus+dir);buttons[focus].focus({preventScroll:true});sound.play('click')
  }else if(dir&&!$('listing').hidden){
   move(dir);document.activeElement.blur()
  }else if(k==='enter'||k===' '){
   if(e.target.matches('button:focus-visible')&&!e.target.closest('#jobs'))return
   if(page==='home')buttons[focus].click()
   else if(!$('listing').hidden)$('accept').click()
   else return
  }else return
  e.preventDefault()
 }
 board.addEventListener('click',e=>{
  if(e.target.closest('.back'))show('home')
  if(!leaving&&e.target.closest('button')&&!e.target.closest('#jobs,#prev,#next'))sound.play('click')
 },opts)
 document.addEventListener('fullscreenchange',()=>{if(page==='settings')settings()},opts)
 window.addEventListener('keydown',key,opts)
 window.addEventListener('storage',()=>{state=load();paint()},opts)
 highlight(0)
 if(returning==='career'||returning==='free'){
  show(returning)
  if(workshop||awards)show('equipment')
  const targetIndex=jobs.findIndex(j=>j.id===params.get('order'))
  if(returning==='career'&&validSeed(linkSeed)){ticket=order(linkSeed);workOrder()}
  if(returning==='career'&&params.get('order')==='offers'){ticket=currentOffer(state);workOrder()}
  if(returning==='career'&&params.get('order')==='weekly'){ticket=weeklyOrder(state,shiftDay());workOrder()}
  if(returning==='career'&&params.get('order')==='daily'){daily=dispatch();workOrder()}
  if(returning==='career'&&targetIndex>=0&&open(state,targetIndex)){
   index=targetIndex
   if(missing(state,jobs[index])&&!state.hire?.[jobs[index].id])show('equipment')
   else paint()
  }
  const url=new URL(location);url.searchParams.delete('awards');url.searchParams.delete('workshop');url.searchParams.delete('scores');url.searchParams.delete('ticket');url.searchParams.delete('beat');url.searchParams.delete('office');url.searchParams.delete('order');history.replaceState(null,'',url)
 }
}
