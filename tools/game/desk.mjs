import {jobs,store,serial,time,load,money,accept,rank,open,buy,missing,write} from './career.mjs'
const $=id=>document.getElementById(id)
const icons=[
 'M12 15 32 3l7 2 5 9-2 6-8 5 15 25-6 4-15-25-7 4-6-2-5-10z',
 'M2 22h30l7-5h21l7 6v22H55V32H40l-9-5H2zm44-1v7h13v-7z',
 'M1 21q-5 6 2 10l36 2 4 8h26v-8H57l-2-16H43V8h-5v14zm51-5v-6H40v3h8v3z',
 'M7 20h22l7-6h25l7 6v25H56V31H43v13h-6V30l-9-5H7L0 23zm48-2v8h8v-8z'
]
function icon(i){
 if(i>=4)return $('choices').children[i-4].querySelector('svg').outerHTML
 return '<svg viewBox="-2 0 75 55" aria-hidden="true"><path fill-rule="evenodd" d="'+icons[i]+'"/></svg>'
}
const lock='<svg viewBox="0 0 20 20" aria-label="Locked"><path d="M6 9V6a4 4 0 0 1 8 0v3M4 9h12v9H4z" stroke="currentColor" stroke-width="1.8" fill="none"/></svg>'
export function select(params,launch){
 const free=jobs.find(j=>j.id===params.get('free'))
 if(free||params.get('classic')==='1'||params.has('start')||params.has('vehicle')||params.has('sandbox'))return launch({free})
 const photos=JOB_PHOTOS
 const art=id=>'data:image/webp;base64,'+photos[id]
 $('loading').hidden=true
 document.title='LOWLINE · Demolition career'
 const board=document.createElement('main')
 board.id='board'
 document.body.append(board)
 let state=load(),index=Math.min(rank(state),jobs.length-1),tab=0
 const deskNav=['Job board','Equipment','Free play']
 board.innerHTML='<header><div class="brand"><i class="logo"></i>Lowline</div><nav>'+deskNav.map(label=>'<button>'+label+'</button>').join('')+'</nav><div id="wallet" class="row"><span class="micro">Balance</span><strong></strong></div></header><section id="listing"><div id="hero"><img id="portrait" alt=""><div id="brief"></div></div><div id="dispatch"><div class="between micro"><span id="track"></span><span id="count"></span></div><div id="jobs"></div></div></section><section id="shop" hidden></section><div role="status" id="notice" hidden></div>'
 const nav=board.querySelector('nav')
 let timer
 function notify(t){
  $('notice').textContent=t;$('notice').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>{if(board.isConnected)$('notice').hidden=true},3600)
 }
 function persist(){
  if(write(state))return true
  state=load()
  notify('Career needs browser storage. Enable storage or choose Free play.')
  return false
 }
 function show(n){
  if(n===2&&tab!==2)index=2
  if(n===0&&tab===2)index=Math.min(rank(state),jobs.length-1)
  tab=n;paint()
 }
 Array.from(nav.children).forEach((b,i)=>b.onclick=()=>show(i))
 const sync=()=>{state=load();paint()}
 function leave(){
  clearTimeout(timer)
  window.removeEventListener('storage',sync)
  board.remove();$('loading').hidden=false
 }
 function start(){
  const job=jobs[index]
  if(tab===2){
   leave()
   return launch({free:job})
  }
  state=load()
  if(!open(state,index))return paint()
  if(missing(state,job))return show(1)
  const run=accept(state,index)
  if(!run||!persist())return
  leave()
  launch({state,job,run})
 }
 function paint(){
  const job=jobs[index],unlimited=tab===2,cleared=rank(state)
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===tab)))
  $('wallet').lastChild.textContent=money(state.cash)
  $('listing').hidden=tab===1
  $('shop').hidden=tab!==1
  if(tab===1){
   const required=missing(state,job)?job.need:[]
   $('shop').innerHTML='<div class="tag">Company assets &nbsp; / &nbsp; '+state.owned.length+' of 7 owned</div><h2>Equipment</h2><p>Purchases stay with you on every contract. Machines arrive parked at the property edge.</p><div id="inventory"></div><button id="toJobs" class="primary">Back to jobs <span class="arrow">→</span></button>'
   store.forEach((s,i)=>{
    const own=state.owned.includes(s.id),short=s.price-state.cash
    const b=document.createElement('button')
    b.disabled=own||short>0;b.dataset.item=s.id
    const fit=required.includes(s.id)
    b.classList.toggle('recommended',fit)
    b.innerHTML=icon(i)+'<div><small class="micro">'+(fit?'For '+job.name:s.key?'Hand tool  /  '+s.key:'Heavy equipment')+'</small><strong>'+s.name+'</strong><span>'+s.note+'</span></div><b>'+(own?'✓ Owned':short>0?money(s.price):'Buy · '+money(s.price))+'</b>'
    b.onclick=()=>{
     state=load()
     if(buy(state,s.id)&&persist())notify(s.name+' purchased · Available on site')
     paint()
    }
    $('inventory').append(b)
   })
   $('toJobs').onclick=()=>show(0)
   return
  }
  const record=state.records[job.id],locked=!unlimited&&!open(state,index)
  const need=!unlimited&&missing(state,job),active=state.runs[job.id]
  const required=job.need?.map(id=>store.find(s=>s.id===id).name).join(' or ')
  const status=unlimited?'Free play':locked?'Locked':active?'In progress':record?'Completed':'Available'
  const action=unlimited?'Enter free play':locked?'Complete '+jobs[index-1].name:need?'Shop equipment':active?'Continue job':record?'Replay job':'Accept job'
  $('portrait').src=art(job.id)
  $('brief').innerHTML='<div class="tag">'+(unlimited?'Practice':'Contract '+serial(index))+' &nbsp; / &nbsp; '+status+'</div><h1>'+job.name+'</h1><div class="micro address">'+job.address+'</div><p>'+job.brief+'</p>'+
   (unlimited?'<p class="bright">All gear available · No career payout</p>':'<div class="facts"><div><small>Payment</small>'+money(job.pay)+'</div><div><small>Clearance</small>'+job.goal+'%</div><div><small>+20% by</small>'+time(job.par)+'</div></div>')+
   '<div class="row"><button class="primary" id="accept" '+(locked?'disabled':'')+'>'+action+(locked?lock:'<span class="arrow">→</span>')+'</button><span class="sub">'+(unlimited?'Clear all pieces below 0.90 m':need&&!locked?'Requires '+required:record?'Best '+time(record.best/60)+' · '+record.count+' cleared':index===0?'Sledgehammer included':locked?'':required||'Full fleet ready')+'</span></div>'
  $('accept').onclick=start
  $('track').textContent=unlimited?'Practice sites':cleared===jobs.length?'Career complete':'Career progression'
  $('count').textContent=unlimited?'All sites open':cleared+' / 6 jobs cleared'
  $('jobs').replaceChildren()
  jobs.forEach((j,i)=>{
   const b=document.createElement('button'),done=state.records[j.id],locked=!unlimited&&!open(state,i)
   b.setAttribute('aria-pressed',String(i===index))
   b.classList.toggle('locked',locked)
   b.innerHTML='<img alt=""><span><small>'+serial(i)+'</small>'+j.name+'</span>'+(locked?lock:done&&!unlimited?'<em>✓</em>':'')
   b.firstChild.src=art(j.id)
   b.onclick=()=>{index=i;paint();$('jobs').children[i].focus({preventScroll:true})}
   $('jobs').append(b)
  })
 }
 window.addEventListener('storage',sync)
 paint()
}
