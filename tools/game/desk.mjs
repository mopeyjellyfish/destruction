import {office} from './office.mjs'
import {preferences,remember} from './preferences.mjs'
import {officeSound} from './office-sound.mjs'
import {dispatch,takeShift,shiftPay,extraPay,cardPay,shiftDay,stamps,stampCount,specialty,campaign,backup,restore,checkpoint,jobs,store,serial,time,load,money,accept,rank,open,buy,missing,write} from './career.mjs'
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
 const free=jobs.find(j=>j.id===params.get('free'))
 if(free||params.get('classic')==='1'||params.has('start')||params.has('vehicle')||params.has('sandbox')){
  $('loading').classList.add('travel');$('clockStamp').textContent='Free play'
  return launch({free})
 }
 const board=document.createElement('main'),prefs=preferences(),sound=officeSound(prefs)
 const abort=new AbortController(),opts={signal:abort.signal}
 const photos=OFFICE_PHOTOS,clock=$('loading'),start=performance.now(),date=new Date()
 let state=load(),index=Math.min(rank(state),campaign.length-1),page='home',focus=0,prior='home'
 let daily=null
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
   <div class="officeTop">${back}<div id="count"></div><button id="daily"></button><button id="shopLink"></button></div>
   <div id="brief" aria-live="polite"></div>
   <div id="jobs" aria-label="Work orders"></div>
   <div class="officeBottom"><button id="prev"><kbd>Q</kbd> Previous</button>
    <button id="accept"></button><button id="next">Next <kbd>E</kbd></button></div>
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
  if(name==='home'||name==='free')daily=null
  if(name==='equipment')prior=page
  if(name==='career'&&page!=='equipment'){
   const current=jobs.findIndex(j=>state.runs[j.id])
   index=current<0?Math.min(rank(state),campaign.length-1):current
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
  if(daily){
   if(daily.day!==shiftDay()){daily=dispatch();return workOrder()}
   const run=takeShift(state,daily)
   if(persist())leave({state,job:daily.job,run,daily})
   return
  }
  if(!open(state,index))return workOrder()
  if(missing(state,job))return show('equipment')
  const run=accept(state,index)
  if(!run||!persist())return
  leave({state,job,run})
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
   $('clockId').textContent=daily?'Daily shift':'№ '+serial(index).padStart(4,'0')
   launch({...payload,gpu})
  },prefs.motion?370:0)
 }
 function pick(n){
  daily=null
  index=(n+jobs.length)%jobs.length
  sound.play('paper');workOrder()
 }
 $('daily').onclick=()=>{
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
 function workOrder(){
  const job=jobs[index],practice=page==='free',record=state.records[job.id]
  const locked=!practice&&!open(state,index),need=!practice&&missing(state,job),active=state.runs[job.id]
  const gear=job.need?.map(id=>store.find(s=>s.id===id).name).join(' or ')
  const action=practice?'Enter free play':locked?'Locked':need?'Get equipment':active?'Continue job':record?'Sign again':'Sign work order'
  const rule=practice?'All equipment included':locked?'Finish '+jobs[index-1].name+' to unlock':need?'Requires '+gear:active?'Job in progress':record?'Best '+time(record.best/60)+(record.peak?' · Best collapse '+record.peak:' · '+record.count+' cleared'):gear||'Sledgehammer included'
  const name=practice?'Free play':job.side?'Side job':'Work order'
  const earned=stamps(job,record)
  const checklist=['Cleared','On time',specialty[job.id][0]]
  $('count').textContent=practice?'Free play   /   All sites open':rank(state)+' / 6 contracts   ·   '+stampCount(state)+' / '+jobs.length*3+' stamps'
  $('shopLink').textContent='Equipment  ·  '+money(state.cash)
  $('daily').hidden=practice
  $('daily').setAttribute('aria-pressed',String(!!daily))
  $('daily').textContent=daily?'Work orders':state.card?.day===shiftDay()?'✓ Daily shift':'Daily shift  +'+money(shiftPay)
  if(daily)return dailyOrder()
  $('brief').innerHTML=`
   <div class="snapshot"><img alt="${job.name}" src="${image(photos[job.id])}"><em>${job.address}</em>
     ${practice?'':'<div class="stamps">'+checklist.map((label,i)=>'<span class="'+(earned[i]?'ink':'')+'">'+(earned[i]?'✓ ':'')+label+'</span>').join('')+'</div>'}</div>
   <div class="order">
    <div class="printHead">LOWLINE <small>${name} &nbsp; ${serial(index).padStart(3,'0')}</small></div>
    <h1>${job.name}</h1><small>${rule}</small>
    <div class="terms">${practice?'Clear everything below 0.90 m<br>Career progress stays unchanged':
    (job.decks?'Detach 48 slabs':job.glazing?'Free all '+job.panes+' panes':'Clear '+job.goal+'% below 0.90 m')+'<br>Bonus +'+money(Math.round(job.pay*.2))+' within '+time(job.par)}</div>
    <div class="pencil">${practice&&(job.glazing||job.decks)?'Bring down the whole structure.':job.brief}</div>
    <div class="fee">${practice?'Practice':locked?'Locked  ·  '+money(job.pay):'Fee &nbsp; '+money(job.pay)}</div>
   </div><div class="signature">${practice?'Approved':'Signed'}</div>`
  const accept=$('accept')
  accept.disabled=locked;accept.innerHTML=(locked?'':'<kbd>↵</kbd>')+action
  jobs.forEach((j,k)=>{
   const b=$('jobs').children[k]||document.createElement('button')
   b.setAttribute('aria-pressed',String(k===index))
   const closed=!practice&&!open(state,k)
   b.setAttribute('aria-label',j.name+(closed?', locked':''))
   b.title=j.name
   b.classList.toggle('closed',closed)
   b.innerHTML=serial(k)+(practice?'':closed?'<span aria-hidden="true"> ▪</span>':state.records[j.id]?'<span aria-hidden="true"> ✓</span>':'')
   b.onclick=()=>pick(k)
   if(!b.isConnected)$('jobs').append(b)
  })
 }
 $('accept').onclick=startJob
 $('prev').onclick=()=>pick(index-1)
 $('next').onclick=()=>pick(index+1)
 $('shopLink').onclick=()=>show('equipment')
 function shop(){
  const job=jobs[index]
  const required=!daily&&open(state,index)&&missing(state,job)?job.need:[]
  $('shop').innerHTML=`<div class="officeTop">${back}<span>Equipment &nbsp; / &nbsp; ${money(state.cash)}</span><button id="toJobs">${prior==='free'?'Free play':'Work orders'} →</button></div>
   <div class="ledger"><div class="printHead">LOWLINE <small>Inventory &nbsp; ${state.owned.length} / ${store.length}</small></div>
   <div id="inventory"></div></div>
   <div class="officeBottom"><button id="export">Export career</button><button id="import">Import career</button><input hidden type="file" accept=".json" id="file"></div>`
   store.forEach((s,i)=>{
    const own=state.owned.includes(s.id),short=s.price-state.cash
    const b=document.createElement('button')
    b.disabled=own||short>0;b.dataset.item=s.id
    const fit=required.includes(s.id)
    b.classList.toggle('recommended',fit)
    b.innerHTML=icon(i)+'<div><small class="micro">'+(fit?'For '+job.name:s.key?(s.key>=5?'Arcade  /  ':'Hand tool  /  ')+s.key:'Heavy equipment')+'</small><strong>'+s.name+'</strong><span>'+s.note+'</span></div><b>'+(own?'✓ Owned':short>0?money(s.price):'Buy · '+money(s.price))+'</b>'
    b.onclick=()=>{
     state=load()
     if(buy(state,s.id)&&persist())notify(s.name+' purchased · Available on site')
     paint()
    }
    $('inventory').append(b)
   })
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
     if(!board.isConnected||!confirm('Replace your career and active contracts with this save? Balance '+money(incoming.cash)+' · '+rank(incoming)+' contracts cleared.'))return
     incoming.next=load().next
     state=incoming
     if(!persist())return
     localStorage.removeItem(checkpoint('daily'))
     daily=null
     for(const j of jobs)localStorage.removeItem(checkpoint(j.id))
     index=Math.min(rank(state),campaign.length-1)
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
   if(page!=='home')show(page==='equipment'?prior:'home')
   return
  }
  if(e.target instanceof Element&&e.target.matches('select,input'))return
  const dir=['arrowright','arrowdown','e','d'].includes(k)?1:['arrowleft','arrowup','q','a'].includes(k)?-1:0
  if(dir&&page==='home'){
   highlight(focus+dir);buttons[focus].focus({preventScroll:true});sound.play('click')
  }else if(dir&&!$('listing').hidden){
   pick(index+dir);document.activeElement.blur()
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
  const order=jobs.findIndex(j=>j.id===params.get('order'))
  if(returning==='career'&&params.get('order')==='daily'){daily=dispatch();workOrder()}
  if(returning==='career'&&order>=0&&open(state,order)){
   index=order
   if(missing(state,jobs[index]))show('equipment')
   else paint()
  }
  const url=new URL(location);url.searchParams.delete('office');url.searchParams.delete('order');history.replaceState(null,'',url)
 }
}
