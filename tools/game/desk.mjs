import {table} from './table.mjs'
import {campaign,backup,restore,checkpoint,jobs,store,serial,time,load,money,accept,rank,open,buy,missing,write} from './career.mjs'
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
 $('loading').hidden=true
 document.title='LOWLINE · Demolition career'
 const board=document.createElement('main')
 board.id='board'
 document.body.append(board)
 let state=load(),index=Math.min(rank(state),campaign.length-1),tab=0
 const deskNav=['Job board','Equipment','Free play']
 board.innerHTML=`
  <canvas id="district" aria-label="3D district. Drag to orbit, scroll to inspect."></canvas>
  <div class="shade"></div>
  <header><div class="brand"><i class="logo"></i>Lowline</div>
   <div class="row"><div id="count" class="micro"></div><strong id="wallet"></strong></div>
  </header>
  <section id="listing">
   <div id="jobs" aria-label="Select a job"></div>
   <div id="brief" aria-live="polite"></div>
   <div id="orbit" class="row">
    <button id="prev" aria-label="Previous job">‹</button>
    <button id="inspect">Inspect site</button>
    <button id="next" aria-label="Next job">›</button>
   </div>
  </section>
  <section id="shop" hidden></section>
  <footer><nav>${deskNav.map(label=>'<button>'+label+'</button>').join('')}</nav>
   <div class="controls"><span><kbd>Q</kbd><kbd>E</kbd> Browse</span><span><kbd>Space</kbd> Inspect</span><span>Drag to orbit</span></div>
  </footer>
  <div role="status" id="notice" hidden></div>`
 const map=table(board,pick,params.get('renderer'))
 function pick(i){
  if(index===i)return map.inspect()
  index=i;paint()
 }
 const cycle=d=>pick((index+d+jobs.length)%jobs.length)
 $('prev').onclick=()=>cycle(-1)
 $('next').onclick=()=>cycle(1)
 $('inspect').onclick=()=>map.inspect()
 function key(e){
  if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
  if(e.key==='Escape'){
   if(tab===1)show(0)
   else map.inspect(false)
   return
  }
  if(tab===1)return
  switch(e.code){
   case 'KeyQ':case 'ArrowLeft':cycle(-1);break
   case 'KeyE':case 'ArrowRight':cycle(1);break
   case 'Space':if(e.target.closest('button:focus-visible'))return;map.inspect();break
   case 'Enter':
    if(e.target.closest('button'))return
    $('accept').click();break
   default:return
  }
  e.preventDefault()
 }
 window.addEventListener('keydown',key)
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
  if(n===0&&tab===2)index=Math.min(rank(state),campaign.length-1)
  if(n!==tab)map.inspect(false)
  tab=n;paint()
 }
 Array.from(nav.children).forEach((b,i)=>b.onclick=()=>show(i))
 const sync=()=>{state=load();paint()}
 function leave(){
  clearTimeout(timer)
  window.removeEventListener('storage',sync)
  window.removeEventListener('keydown',key)
  const gpu=map.dispose()
  board.remove();$('loading').hidden=false
  return gpu
 }
 function start(){
  const job=jobs[index]
  if(tab===2){
   return launch({free:job,gpu:leave()})
  }
  state=load()
  if(!open(state,index))return paint()
  if(missing(state,job))return show(1)
  const run=accept(state,index)
  if(!run||!persist())return
  launch({state,job,run,gpu:leave()})
 }
 function paint(){
  const job=jobs[index],unlimited=tab===2,cleared=rank(state)
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===tab)))
  $('wallet').textContent=money(state.cash)
  $('count').textContent=unlimited?'Free play':cleared+' / 6 contracts cleared'
  board.classList.toggle('shopping',tab===1)
  map.update(index,tab===1)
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
   $('shop').insertAdjacentHTML('beforeend','<button id="export">Export career</button><button id="import">Import career</button><input hidden type="file" accept=".json" id="file">')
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
     for(const j of jobs)localStorage.removeItem(checkpoint(j.id))
     index=Math.min(rank(state),campaign.length-1)
     show(0);notify('Career imported')
    }catch{notify('Could not import this file. Select a LOWLINE career export.')}
    e.target.value=''
   }
   return
  }
  const record=state.records[job.id],locked=!unlimited&&!open(state,index)
  const need=!unlimited&&missing(state,job),active=state.runs[job.id]
  const required=job.need?.map(id=>store.find(s=>s.id===id).name).join(' or ')
  const status=unlimited?'Free play':locked?'Locked':active?'In progress':record?'Completed':'Available'
  const action=unlimited?'Enter free play':locked?'Complete '+jobs[index-1].name:need?'Shop equipment':active?'Continue job':record?'Replay job':'Accept job'
  const kind=unlimited?'Practice':job.side?'Side job':'Contract'
  const sub=unlimited?'Every tool and vehicle available':locked?'Finish '+jobs[index-1].name+' to unlock':need?'Requires '+required:record?'Best '+time(record.best/60)+' · '+record.count+' cleared':required||'Sledgehammer included'
  $('brief').innerHTML=`
   <div class="tag">${kind} ${serial(index)} &nbsp; / &nbsp; ${status}</div>
   <h1>${job.name}</h1><div class="micro address">${job.address}</div>
   <p>${job.brief}</p>
   ${unlimited?'':`<div class="facts">
    <div><small>Payout</small>${money(job.pay)}</div>
    <div><small>${job.glazing?'Panes':'Clearance'}</small>${job.goal}%</div>
    <div><small>+20% by</small>${time(job.par)}</div>
   </div>`}
   <button class="primary" id="accept" ${locked?'disabled':''}>
    ${locked?'Site locked':action}${locked?lock:'<span class="arrow">→</span>'}
   </button><div class="sub">${sub}</div>`
  $('accept').onclick=start
  jobs.forEach((j,i)=>{
   const b=$('jobs').children[i]||document.createElement('button')
   const done=state.records[j.id],locked=!unlimited&&!open(state,i)
   b.setAttribute('aria-pressed',String(i===index))
   b.setAttribute('aria-label',j.name+(locked?', locked':''))
   b.classList.toggle('locked',locked)
   b.innerHTML=(locked?lock:done&&!unlimited?'✓':serial(i))+'<span>'+j.name+'</span>'
   b.onclick=()=>pick(i)
   if(!b.isConnected)$('jobs').append(b)
  })
 }
 window.addEventListener('storage',sync)
 paint()
}
