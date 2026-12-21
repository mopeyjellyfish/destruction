import {localFootage} from './recording.mjs'
import {cinema} from './cinema.mjs'
import source from '../../assets/level.json' with {type:'json'}
import {achievements,seasonalCard} from './honours.mjs'
import {expenses,invoice} from './offers.mjs'
import {hostCrew} from './crew.mjs'
import {company,handoff,titles} from './company.mjs'
import {rank} from './career.mjs'
import {districtNumber,scores,ticketKit,markOrder,closeOrder,takeOrder,share} from './orders.mjs'
import {sitePoint} from './lots.mjs'
import {assemble} from './sites.mjs'
import {takeShift,closeShift,shiftDay,shiftPay,cardPay,extraPay,accept,careerJob,nextSite,points,specialty,store,jobs,campaign,serial,loadout,load,write,money,settle,checkpoint as jobSave} from './career.mjs'
import {reticle} from './reticle.mjs'
import {hz,stepMs,settleTicks} from './clock.mjs'
import {presets} from './weather.mjs'
import {initialQuality} from './quality.mjs'
import {poseSampler} from './tool-motion.mjs'
import {makeScene} from './scene.mjs'
import {describe} from './fleet.mjs'
import {clamp,fleet} from './machine.mjs'
import {preferences,remember} from './preferences.mjs'
import {Sound} from './audio.mjs'
const params=new URLSearchParams(location.search)
export function launch({free:practice,job,state,run,gpu,daily,beat,yard}){
const task=yard?{name:'Company yard',address:'Workshop & practice lot',id:'yard'}:job||practice,ticket=job?.seed,index=jobs.findIndex(j=>j.id===(job?.site||task?.id))
const slot=ticket?(job.offer?'client':job.district?'district':job.weekly?'weekly':'dispatch'):daily?'daily':job?.id
const firm=company(state?.company)
const contract=yard?{...loadout(state,{}),yard:true,company:firm,photos:campaign.filter(j=>state.records[j.id]).map(j=>j.id),title:titles[rank(state)],goal:101,p:{x:4.8,y:0,z:-1.8,yaw:0,pitch:0}}:ticket?ticketKit(job):daily?daily.contract:job?loadout(state,job):null
if(contract&&(!ticket||job.district)&&!daily){
 const standard=!yard&&!ticket&&!job.glazing&&!job.decks
 Object.assign(contract,{paint:firm.paint,head:firm.head,forks:firm.forks,assets:firm.assets,crewEligible:standard,
  recycle:standard&&contract.vehicles.length>0,plant:firm.assets.includes('plant')})
}
function shiftGoal(score){
 const met=job.glazing?score.preserved:score.chain.best>=daily.target
 if(job.glazing)return met?'All posts standing':'Post lost · Retry for bonus'
 return Math.min(score.chain.best,daily.target)+' / '+daily.target+' chain'+(met?' ✓':'')
}
const $=id=>document.getElementById(id),canvas=$('game')
const audio=new Sound()
const motion=preferences().motion&&!matchMedia('(prefers-reduced-motion: reduce)').matches
$('complete').classList.toggle('animate',motion)
audio.enabled=preferences().sound
const quality=$('quality')
quality.value=initialQuality()
const weather=$('weather')
let forecast=params.get('weather')
try{forecast??=localStorage.getItem('lowline-weather')}catch{}
weather.value=presets.includes(forecast)?forecast:'shift'
weather.onchange=()=>{remember('weather',weather.value);dirty=true}
const walk=params.get('classic')!=='1'
const names=store.filter(s=>s.key).map(s=>s.name)
const labels={excavator:'Excavator',dozer:'D10 dozer',crane:'Wrecking ball',loader:'Track loader'}
const solver=params.get('physics')
let vehicle=fleet.includes(params.get('vehicle'))?params.get('vehicle'):fleet[0]
if(contract)vehicle=contract.vehicles[0]||fleet[0]
let info=describe(vehicle,false)
let stats=params.get('stats')==='1'
const samplePose=poseSampler(),samplePartner=poseSampler()
let lastPacket=0,lastPulse=0,previous=null,previousPlayer=null,phase=0

$('perf').hidden=!stats
let statTime=0,statTick=0,statWorker=0,frames=0,peak=0
function meter(t){
 if(!statTime&&frame.tick===statTick)return
 if(!statTime){statTime=t;statTick=frame.tick;statWorker=frame.measuredAt;frames=0;peak=0;return}
 frames++
 if(t-statTime<1000)return
 const factor=1000/(t-statTime)
 // Measure FPS on the display clock and simulation Hz on the worker
 // clock. A delayed animation callback can receive several poses together.
 const elapsed=frame.measuredAt-statWorker
 const rate=elapsed>0?(frame.tick-statTick)*1000/elapsed:0
 const speed=rate/hz
 $('perf').textContent=Math.round(frames*factor)+' FPS  ·  '+Math.round(rate)+' Hz sim  ·  '+speed.toFixed(2)+'× speed  ·  '+frame.solver+'  ·  '+peak.toFixed(1)+' ms peak'
 $('perf').style.color=speed<.9?'var(--amber)':'var(--cyan)'
 canvas.dataset.simRate=rate.toFixed(2)
 statTime=0
}
function text(id,s){
 const el=$(id)
 if(el.textContent!==s)el.textContent=s
}
const worker=new Worker(URL.createObjectURL(new Blob([WORKER_SRC],{type:'text/javascript'})))
const level=assemble(source,yard?'shed':job?.site||task?.id,job?.layout||(params.has('seed')?{seed:Number(params.get('seed'))||1,trim:Math.abs(Number(params.get('seed'))||0)%3,opening:Math.abs(Number(params.get('seed'))||0)%3,windows:Math.abs(Number(params.get('seed'))||0)%3,length:3+(Math.abs(Number(params.get('seed'))||0)%3),floors:3+(Math.abs(Number(params.get('seed'))||0)%4),profile:Math.abs(Number(params.get('seed'))||0)%4}:{}))
if(yard)for(const n of level.nodes)if(!n.tree)n.p[2]+=4.15
if(ticket)markOrder(level,job)
level.contract=contract
const urlSeed=params.has('seed')?Number(params.get('seed')):undefined
level.mapSeed=job?.layout?.seed??urlSeed
level.shiftSeed=level.mapSeed??(ticket||daily?.day||Math.max(1,index+1))
const envParam=params.get('env')
level.environment=['suburb','farm','town','estate'].includes(envParam)?envParam:job?.environment||(job?.site==='barn'?'farm':job?.site==='warehouse'||job?.site==='parking'?'estate':
 job?.district||job?.commercial||['office','tower'].includes(job?.site||task?.id)?'town':'suburb')

level.highRise=(job?.site||task?.id)==='tower'
if(yard)level.preview=[1.5,3.45,-6,1.87]
else if(job?.estate)level.preview=[-3.1,5.45,-10.65,2.48]
else if(task)level.preview=[
 [4.4,3.05,-3.75,1.46],[1.25,3.5,-5.8,1.59],[-2.2,4.85,-14,1.91],
 [-3.4,5.54,-14.3,3.25],[-3.8,6,-12.6,4.66],[-18.5,13.68,-19.95,12.45],
 [4,3.9,-4.5,1.2],[4.4,3.05,-3.75,1.46],[3,3.5,1,2.4],
 [3.7,4.25,5.8,1.35],[.2,5.1,-6.6,1.4],[-6.3,8.9,-14,5.6],[2.65,3.65,-5.35,1.48]][index]
if(job?.layout?.turn){
 const [x,y,z,h]=level.preview,[a,b]=sitePoint(job.layout,x,z)
 level.preview=[a,y,b-level.offset,h]
}
if(job?.district||job?.number&&['office','tower','parking'].includes(job.id)){
 const h=job.layout.floors*3.08
 const range=Math.max(20,h*1.64+4)
 const court=job.layout.shape==='court'
 level.preview=[11.95-range*.89,court?h+21:h*.78+4,1.8-range*.47,h*.45]
}
const send=(type,extra={})=>worker.postMessage({type,...extra})
const fail=e=>{$('loading').hidden=false;$('message').textContent='Unable to start. '+e.message+' · Please use a browser with WebGL 2 and WebAssembly.';console.error(e)}
worker.onerror=fail
const fmt=t=>[Math.floor(t/3600),Math.floor(t/60)%60].map(n=>('0'+n).slice(-2)).join(':')
const view={lookX:0,lookY:0,pan:0,tilt:0,track:false,orbit:-.90,elev:.327,dist:13.22,menu:true,mode:0,survey:false}
const sample=walk&&['chimney','wall','beam','tree'].includes(params.get('start'))?params.get('start'):null
const checkpoint=yard?'lowline-yard':job?jobSave(slot):practice&&practice.id!=='bungalow'?'lowline-practice-'+practice.id:sample?'lowline-sample-'+sample:walk?'lowline-walk-1':'lowline-alder-1'
const footage=localFootage(checkpoint)
let restoredFilm,savingFilm
let scene,frame,mode='loading',free=false,hasLock=false,fromHome=false,resetting=false,tip='',until=0,save
const pressed=new Set(),driver=new Set()
const crewTick=hostCrew(canvas,keys=>{
 for(const key of driver)if(!keys.includes(key)){
  driver.delete(key)
  if(!pressed.has(key))send('up',{key})
 }
 if(mode==='hud'&&!frame.score.won)for(const key of keys)if(!driver.has(key)){
  driver.add(key);send('down',{key})
 }
},send,walk&&!yard?()=>({
 id:job?.site||task?.id||'bungalow',title,layout:job?.layout,length:level.nodes.length,
 shiftSeed:level.shiftSeed,environment:level.environment,highRise:level.highRise,
 contract:contract&&Object.fromEntries(['vehicles','tools','goal','paint','head','forks','selective','glazing','decks','recycle'].map(k=>[k,contract[k]])),
 marks:level.nodes.flatMap((u,i)=>u.protect||u.target?[[i,!!u.target,!!u.protect]]:[])
}):null)
function message(txt){tip=txt;until=performance.now()+3400}
try{save=JSON.parse(localStorage.getItem(checkpoint))}catch{}
if(yard||job&&save?.run!==run)save=null
// Existing commercial checkpoints have no furniture. Keep their original
// piece IDs, including split ends, for the rest of this session.
if(save&&level.shellSize===save.length&&level.shellSize<level.nodes.length)level.nodes.length=level.shellSize
const fixture={desktopLCD:'monitor',archive:'filing unit',stall:'stall',pendant:'light',loungeSeat:'sofa'}[job?.scope]
const title=task?.name||'Alder Lane'
const desk=order=>{const url=new URL(location);url.searchParams.delete('yard');if(yard&&order==='workshop')url.searchParams.set('workshop','1');if(ticket){if(job.offer)order='offers';else if(job.weekly)order='weekly';else url.searchParams.set('ticket',typeof order==='number'?order:ticket)}if(daily)order=slot;if(typeof order==='string')url.searchParams.set('order',order);for(const key of ['free','start','vehicle','classic','sandbox'])url.searchParams.delete(key);url.searchParams.set('office',practice?'free':'career');location.replace(url.href)}
if(task){
 document.title='LOWLINE · '+title
 $('message').textContent='Preparing '+title+'…'
 document.querySelector('#start h1').textContent=title
 document.querySelector('#start .tag').textContent=(job?(job.draw?job.client?job.client+' property':'Local contract':job.side?'Side job':'Contract '+serial(index)):'Free play')+'   /   '+task.address
 document.querySelector('#start p').textContent=job?.selective||job?.glazing||job?.decks?job.brief:job?task.brief+' Clear '+job.goal+'% of the mass above the 0.90 m line.'+(level.utilities?.length?' Press U for Pipe X-Ray & E at shutoff valves to prep safely — or smash live utilities!':''):'Bring the building below the 0.90 m line and let the rubble settle. Live gas, power & water utilities inside — press U for Pipe X-Ray, E at valves, RMB for Power Slam, T for Road Flare!'
 document.querySelector('#mission strong').textContent=title
 document.querySelector('#complete .tag').textContent=job?'Contract '+serial(index)+'   /   Complete':'Free play   /   Complete'
 if(job)document.querySelector('#mission .bright').textContent=job.selective?(job.goal<100?job.goal+'% goal':'Remove'):job.decks?'Decks':job.glazing?'Glazing':job.goal+'% goal'
}
for(const id of ['backDesk','pauseDesk','failDesk'])$(id).onclick=desk

if(!job&&!yard){
 const rollBtn=document.createElement('button')
 rollBtn.id='rerollLot'
 rollBtn.textContent='🎲 New Land & Building'
 rollBtn.onclick=()=>{
  const url=new URL(location.href)
  const envs=['suburb','farm','town','estate']
  const nextSeed=Math.floor(Math.random()*999999)+1
  url.searchParams.set('free',practice?.id||'bungalow')
  url.searchParams.set('seed',String(nextSeed))
  url.searchParams.set('env',envs[nextSeed%envs.length])
  location.replace(url.href)
 }
 document.querySelector('#start .btns').append(rollBtn)
}
$('continue').hidden=!save?.pieces
function choose(id){
 if(id===vehicle||!fleet.includes(id)||mode==='loading'||mode==='complete'||frame.score.won)return
 vehicle=id;pressed.clear()
 info=describe(id,mode==='menu'&&!fromHome)
 send('vehicle',{vehicle,checkpoint:mode==='menu'&&!fromHome})
 Object.assign(view,{orbit:-.90,elev:.327,dist:13.22,mode:0,survey:false,cut:true})
 scene.scan(false);dirty=true;previous=null
 if(mode==='hud')message(info.title+' · '+info.hint[0])
}
for(const button of $('choices').children)button.onclick=()=>choose(button.dataset.vehicle)
let shown=-1
if(walk){
 $('begin').innerHTML='Enter site <span class="arrow">→</span>'
 $('fleet').hidden=true
 $('garage').insertAdjacentHTML('beforeend','<div id="loadout"><div class="micro">On foot &nbsp; / &nbsp; Starting tool</div><div id="pickers"></div><div id="toolNote">Walk with WASD. Aim at the wall and click to swing.</div></div>')
 $('home').textContent='Return to site'
 for(const [i,name] of names.entries()){
  const b=document.createElement('button')
  b.innerHTML='<span class="micro">0'+(i+1)+'</span>'+name
  b.hidden=!!contract&&!contract.tools.includes(i);b.onclick=()=>send('tool',{id:i});$('pickers').append(b)
 }
}
if(task)$('home').textContent='Job board'
if(yard){
 document.querySelector('#start .tag').textContent=firm.name+'  /  '+contract.title
 document.querySelector('#start p').textContent='Walk inside the workshop and press E to manage the company. Test your tools at the practice shed or drive your fleet.'
 document.querySelector('#mission strong').textContent=firm.name
 $('begin').textContent='Walk the yard'
 $('pauseDesk').textContent='Workshop'
 $('pauseDesk').onclick=()=>desk('workshop')
}
if(ticket){
 const label=job.offer?job.offer.client:(job.weekly?'Weekly project':'Dispatch')+'  /  № '+ticket
 document.querySelector('#start .tag').textContent=label
 document.querySelector('#complete .tag').textContent=label
}
if(daily){
 document.querySelector('#start .tag').textContent='Daily shift  /  '+daily.gear+' on loan'
 document.querySelector('#start p').textContent=daily.hint+' '+daily.label+' for the '+money(extraPay)+' bonus.'
 document.querySelector('#complete .tag').textContent='Daily shift  /  '+job.name
}
if(job){
 $('again').hidden=true
 $('home').classList.add('primary')
 $('bonus').hidden=false
 $('bonus').title=daily?daily.label:'Finish before the bonus expires to earn 20% extra. The base payment is guaranteed.'
 $('begin').innerHTML=(save?'Resume job':'Enter site')+' <span class="arrow">→</span>'
 $('continue').hidden=true
}
function guide(p){
 if(!walk||!p)return
 const id=p.foot?p.tool:names.length+fleet.indexOf(frame.m.vehicle)
 if(id===shown)return
 shown=id
 Array.from($('pickers').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(p.tool===i)))
 if(!p.foot){
  info=describe(frame.m.vehicle,false)
  $('bindings').querySelectorAll('span')[3].innerHTML='<kbd>T</kbd>Track'
  $('guide').insertAdjacentHTML('beforeend','<div><kbd>T</kbd>Track attachment in cab</div><div><kbd>B</kbd>Center cab view</div>')
  $('bindings').lastElementChild.innerHTML='<kbd>R</kbd>Exit'
  $('lesson').textContent+=' Press R to get out. Hold C to look around. B returns to the driver’s seat.'
  return
 }
 const saw=p.tool===1||p.tool===2
 $('toolNote').textContent=p.tool===4?'Click a building piece to send a pulse.':p.tool===5?'Click up to four pieces. Q switches pattern, X removes the selected or last marker. Right click to trigger.':p.tool===3?'Hold left on brick to fracture it. Aim at mortar to loosen a joint.':saw?'Drag across a beam to cut at any angle. Hold Shift + left for a guided crosscut.':'LMB to swing · Hold RMB to charge a heavy Power Slam! Press U for Pipe X-Ray, E at valves to shut off utilities, T to toss a flare.'
 $('lesson').textContent='Press U for Utility X-Ray to spot live gas, power & water pipes inside walls. Press E at shutoff valves/breakers to prep the house safely — or leave them live for explosive chain reactions! Hold RMB with the sledgehammer for a Power Slam, or press T to toss a road flare.'
 if(daily)$('lesson').textContent=daily.hint+' '+daily.label+' for the shift bonus.'+(job.glazing?'':' Release another piece within 1.5 seconds to keep your chain going.')
 else if(job)$('lesson').textContent=job.selective||job.glazing||job.decks?job.brief:job.hint+' Press U to scan utilities or F to survey. Keep '+job.goal+'% of the starting mass below the line for three seconds.'
 if(p.tool>=4)$('lesson').textContent=$('toolNote').textContent
 const shortcuts=[['WASD','Walk'],[contract?contract.tools.map(i=>i+1).join(' / '):'1–6','Tools'],['LMB',p.tool===4?'Pulse':p.tool===5?'Mark':saw?'Drag to saw':p.tool?'Break':'Swing'],!p.tool?['RMB','Power Slam']:p.tool===5?['RMB','Trigger']:saw?['RMB','Rotate saw']:['Shift','Run'],['E','Valve / Cab'],['U','Pipe X-Ray'],['T','Flare'],['F','Survey']]
 $('bindings').innerHTML=shortcuts.map(([k,n])=>'<span><kbd>'+k+'</kbd>'+n+'</span>').join('')
 $('guide').innerHTML=[...shortcuts,['Mouse','Look around'],['Wheel','Cycle tools'],['Space','Jump'],['P / Esc','Pause and save']].map(([k,n])=>'<div><kbd>'+k+'</kbd>'+n+'</div>').join('')
}
function change(next){
 if(!walk&&(next==='start'||next==='menu')){
  $(next==='start'?'garage':'switcher').append($('fleet'))
  info=describe(vehicle,next==='menu'&&!fromHome)
 }
 mode=next;statTime=0;scene?.auto.reset()
 for(const k of ['start','loading','menu','hud','complete','failed'])$(k).hidden=k!==next
 view.menu=next==='start'||next==='menu'&&fromHome
 document.body.dataset.mode=mode
}
function capture(){
 free=false
 if(!canvas.requestPointerLock){free=true;return}
 try{canvas.requestPointerLock()?.catch(()=>{free=true})}catch{free=true}
}
function play(reset=false,state=null){
 clearTimeout(stopSound)
 if(reset){lastTier=0;lastCue=0;chainBar.hidden=true}
 pressed.clear();driver.clear()
 if(reset){
  scene.replay.resume(state&&restoredFilm)
  restoredFilm=null
  xrayOn=!!contract?.assets?.includes('pipe_scanner')
  scene.xray(xrayOn)
  calloutBox.replaceChildren()
  drawBeacons([])
  view.clean=false;$('hud').style.visibility=''
  if(state){vehicle=state.m.vehicle||fleet[0];info=describe(vehicle,false)}
  resetting=true;send('reset',{state,vehicle})
  Object.assign(view,{orbit:-.90,elev:.327,dist:13.22,mode:0,survey:false})
  scene.scan(false)
 }
 if(view.menu)view.cut=true
 lastPacket=performance.now();previous=null;statTick=frame.tick
 change('hud');capture();send('play');audio.start()
}
function pause(){
 fromHome=mode==='start'
 if(mode!=='hud'&&!fromHome)return
 if(!fromHome&&frame.score.won){change('complete');return}
 if(!fromHome&&frame.score.failed){change('failed');return}
 change('menu');pressed.clear()
 $('saved').textContent=fromHome?'Operator guide':'Paused · Saving checkpoint…'
 $('pauseTitle').textContent=fromHome?'Controls':title
 if(daily){
  $('challenge').hidden=false
  $('challenge').textContent='Daily shift · '+shiftGoal(frame.score)
 }else if(ticket){
  $('challenge').hidden=false
  $('challenge').textContent=job.brief+(job.offer?' Running costs '+money(expenses(job,frame.tick))+' · '+money(job.offer.rate)+'/min':'')
 }else if(job){
  const [label,...permitted]=specialty[job.id]
  const valid=job.glazing?frame.score.preserved:frame.site.p.used.every(id=>permitted.includes(id))
  $('challenge').hidden=false
  $('challenge').textContent='Specialist stamp · '+label+' · '+(valid?'Available':'Try again next run')
  if(job.request)$('challenge').textContent+=' · '+job.request+' +'+money(job.extraPay)
 }
 $('handoff').hidden=true
 if(!fromHome&&contract?.crewEligible){
  const terms=handoff(job.goal,firm.assets)
  if(frame.score.progress>=terms.min&&frame.score.progress<job.goal){
   $('handoff').hidden=false
   $('handoff').textContent='Hire cleanup · −'+money(Math.ceil(job.pay*terms.rate))
   $('handoff').onclick=()=>send('crew')
   $('challenge').textContent='Finish now for the reduced fee. No time or specialist stamp.'
  }
 }
 $('resume').textContent=fromHome?'Back':'Resume'
 $('restart').hidden=fromHome;$('restart').textContent='Restart job'
 $('pauseDesk').disabled=!fromHome
 if(!fromHome){send('pause');audio.stop()}
 if(document.pointerLockElement)document.exitPointerLock()
}
function resume(){if(fromHome)change('start');else play()}
const soundLabels=()=>document.querySelectorAll('.sound').forEach(b=>b.textContent=audio.enabled?'Sound on':'Sound off')
soundLabels()
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{audio.enabled=!audio.enabled;remember('sound',audio.enabled);soundLabels()})
document.querySelectorAll('.full').forEach(b=>b.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()?.catch(()=>{}))
document.querySelectorAll('.help').forEach(b=>b.onclick=pause)
quality.onchange=()=>{
 scene.resize(quality.value)
 try{localStorage.setItem('lowline-quality',quality.value)}catch{}
}
$('begin').onclick=()=>job&&save?play(true,save):play()
$('continue').onclick=()=>play(true,save)
$('resume').onclick=resume
$('restart').onclick=()=>{
 if($('restart').textContent==='Restart job'){$('restart').textContent='Confirm restart';return}
 play(true)
}
$('home').onclick=()=>{
 if(task)return desk()
 save=null;$('continue').hidden=true
 send('reset',{vehicle});scene.scan(false);view.cut=true
 change('start')
}
$('again').onclick=()=>play(true)
$('failRetry').onclick=()=>play(true)
$('failReel').onclick=()=>$('reel').click()
$('retry').onclick=()=>{
 const current=load()
 if(current.runs[slot]||daily&&shiftDay()!==daily.day)return desk(slot)
 const nextRun=ticket?takeOrder(current,job):daily?takeShift(current,daily):accept(current,index,job.number||0,job.draw)
 if(!nextRun||!write(current))return desk(job.id)
 run=nextRun
 $('retry').hidden=true
 play(true)
}
const viewer=cinema(canvas,view,change,()=>scene,fmt,audio,()=>frame)
$('photo').onclick=()=>{change('hud');view.survey=false;scene.scan(false);view.mode=2;view.cut=true;message('Drag to orbit · Esc for results')}
document.addEventListener('pointerlockchange',()=>{
 const locked=document.pointerLockElement===canvas
 if(!locked&&hasLock&&mode==='hud'&&!frame.score.won&&!frame.score.failed)pause()
 hasLock=locked
})
document.addEventListener('pointerlockerror',()=>free=true)
window.addEventListener('blur',()=>{if(mode==='hud')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='hud')pause()})
function hold(key){pressed.add(key);send('down',{key})}
function release(key){if(pressed.delete(key)&&!driver.has(key))send('up',{key})}
window.addEventListener('keydown',e=>{
 const key=e.key.toLowerCase()
 if(mode==='cinema'){
  if(key==='escape'||document.activeElement?.tagName!=='SELECT'&&[' ','arrowleft','arrowright','c'].includes(key)){
   e.preventDefault();viewer.key(key)
  }
  return
 }
 if($('crewBox').open)return
 if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return
 if(walk&&/^[1-6]$/.test(key)&&frame?.site?.p.foot&&['start','hud'].includes(mode)){
  if(contract&&!contract.tools.includes(+key-1))message(names[+key-1]+(daily?' · Unavailable this shift':' · Available in the equipment shop'))
  else send('tool',{id:+key-1})
  return
 }
 if(!walk&&'1234'.includes(key)&&!resetting&&['hud','start','menu'].includes(mode)){choose(fleet[+key-1]);return}
 if(mode==='menu'&&(key==='escape'||key==='p')){resume();return}
 if(mode==='start'&&e.key==='Enter'&&document.activeElement===document.body){$('begin').click();return}
 if(mode!=='hud'||resetting)return
 if(key==='escape'||key==='p'){pause();return}
 if(key==='h'){
  view.clean=!view.clean
  $('hud').style.visibility=view.clean?'hidden':''
  return
 }
 if(key==='g'){stats=!stats;$('perf').hidden=!stats;statTime=0;return}
 if(key==='u'||key==='tab'){
  e.preventDefault()
  xrayOn=!xrayOn
  scene.xray(xrayOn)
  message(xrayOn?'Utility X-Ray ON · Gas (yellow) · Power (red) · Water (cyan) · U to hide':'Utility X-Ray OFF')
  return
 }
 if(walk&&frame.site.p.foot&&key==='t'){
  const u=frame.score.utilities
  if(u&&u.flares<=0){message('Out of road flares · Buy Road Flare Pack in Workshop for unlimited flares!');return}
  send('flare')
  message('Road flare tossed! Lights up gas leaks & heats propane tanks')
  return
 }
 if(walk&&((frame.site.p.foot&&key==='e')||(!frame.site.p.foot&&key==='r'))){
  const foot=frame.site.p.foot
  if(foot&&frame.site.p.nearUtility){
   send('interact',{foot:true});return
  }
  if(foot&&yard&&insideShop(frame.site.p))return desk('workshop')
  if(foot&&!frame.site.p.near){message('Move closer to a shutoff valve or machine');return}
  pressed.clear();driver.clear();send('interact',{foot});return
 }
 if(key==='t'&&walk&&!frame.site.p.foot){
  const track=!view.track
  Object.assign(view,{mode:3,survey:false,lookX:0,lookY:0,track})
  scene.scan(false)
  message(track?'Following attachment  ·  T to release':'Fixed cab view')
  return
 }
 if(key==='b'&&walk&&!frame.site.p.foot){
  Object.assign(view,{mode:3,survey:false,cut:true,lookX:0,lookY:0,pan:0,tilt:0,track:false})
  scene.scan(false);message('Cab view · Hold C to look around');return
 }
 if(key==='v'){
  if(walk&&frame.site.p.foot)return
  if(walk){
   Object.assign(view,{mode:(view.mode+1)%4,survey:false,lookX:0,lookY:0,pan:0,tilt:0,track:false,cut:true})
   scene.scan(false);message(['Chase view',info.view+' view','High view','Cab view'][view.mode]);return
  }
  view.mode=(view.mode+1)%3
  Object.assign(view,{orbit:-.90,elev:.327,dist:13.22,survey:false,cut:true})
  scene.scan(false)
  message(['Chase view',info.view+' view','High view'][view.mode]);return
 }
 if(key==='f'){
  release('left');release('right')
  view.survey=!view.survey;view.cut=true;scene.scan(view.survey);return
 }
 if(key===' '){e.preventDefault();send('thumb');return}
 if(key==='shift'||key.length===1&&'wasdzxqeikjluoc'.includes(key)){e.preventDefault();hold(key)}
})
window.addEventListener('keyup',e=>release(e.key.toLowerCase()))
canvas.oncontextmenu=e=>e.preventDefault()
const buttons=['left','middle','right']
canvas.onmousedown=e=>{
 if(mode!=='hud'||!buttons[e.button]||view.survey&&e.button!==1)return
 e.preventDefault();hold(buttons[e.button])
}
window.addEventListener('mouseup',e=>release(buttons[e.button]))
canvas.onmouseleave=()=>{if(free)for(const b of buttons)release(b)}
const looking=()=>pressed.has('middle')||pressed.has('c')||frame.score.won
canvas.onmousemove=e=>{
 if(mode!=='hud'||!hasLock&&!free&&!frame.score.won)return
 let dx=clamp(e.movementX,-130,130),dy=clamp(e.movementY,-130,130)
 if(walk&&view.mode===3&&looking()&&!view.survey&&!frame.score.won){
  view.lookX=clamp(view.lookX-dx*.004,-2.7,2.7);view.lookY=clamp(view.lookY-dy*.004,-1.13,1.37);return
 }
 if(looking()&&(!frame.site?.p.foot||view.survey||frame.score.won)){
  if(!frame.score.won||e.buttons){
   view.orbit+=dx*.006;view.elev=clamp(view.elev+dy*.005,.095,1.435)
   if(frame.score.won)view.mode=0
  }
  return
 }
 if(view.survey)return
 const gain=+$('gain').value/100
 send('move',{dx:dx*gain,dy:dy*gain*($('invert').checked?-1:1),wheel:0})
}
canvas.onwheel=e=>{
 if(mode!=='hud')return
 e.preventDefault()
 const dy=clamp(e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?120:1),-136,136)
 if(looking())view.dist=clamp(view.dist*Math.exp(dy*.0016),5,27)
 else send('move',{dx:0,dy:0,wheel:dy})
}
const chainBar=$('collapse'),digits=chainBar.querySelector('b'),chainLabel=chainBar.querySelector('span'),fuse=chainBar.querySelector('i')
let lastTier=0,lastCue=0,stopSound,xrayOn=false
const calloutCopy={
 gas_off:['🔥 Gas Main Shut Off — SAFE','safe'],
 elec_off:['⚡ Main Power Cut — SAFE','safe'],
 water_off:['💧 Water Main Shut Off — SAFE','safe'],
 house_prepped:['✅ House Prepped! +Safe Prep Bonus','safe'],
 gas_leak:['⚠️ GAS LEAK! Watch for sparks!','danger'],
 boiler_rupture:['⚠️ PRESSURIZED BOILER RUPTURED!','danger'],
 propane_puncture:['💣 PROPANE PUNCTURED — CLEAR OUT!','danger'],
 fuel_leak:['🔥 FUEL DRUM RUPTURED!','danger'],
 live_arc:['⚡ LIVE WIRE ARCING! Cut power!','danger'],
 spark_ignite:['⚡🔥 SPARK IGNITED LEAKING GAS!!','blast'],
 safety_fail:['🚨 CRITICAL SAFETY VIOLATION!','danger'],
 isolate_now:['⚠️ ISOLATE LIVE GAS / POWER NOW!','danger'],
 emergency_saved:['✅ ISOLATED IN TIME — SAFE!','safe'],
 water_burst:['💧 WATER MAIN BURST!','slam'],
 gas_blast:['💥 GAS EXPLOSION!','blast'],
 tank_blast:['💥 TANK EXPLOSION!','blast'],
 boiler_blast:['💥 BOILER EXPLOSION!','blast'],
 transformer_blast:['⚡💥 TRANSFORMER BLAST!','blast'],
 chain_blast:['🔥 CHAIN DETONATION!','blast'],
 mega_blast:['💥 MEGA CHAIN BLAST!!','blast'],
 power_slam:['🔨 POWER SLAM!','slam']
}
const calloutBox=$('callouts')
let lastSlamToast=0
function pushCallout(code,val){
 if(view.clean||mode!=='hud')return
 const entry=calloutCopy[code]
 if(!entry)return
 const [base,cls]=entry
 const label=code==='chain_blast'||code==='mega_blast'?base+' ×'+val:code.endsWith('_blast')&&val>4?base+' · '+val+' PCS':base
 const el=document.createElement('div')
 el.className='toast '+cls
 el.textContent=label
 calloutBox.append(el)
 while(calloutBox.children.length>3)calloutBox.firstChild.remove()
 setTimeout(()=>el.remove(),2600)
}
const beaconLayer=$('beacons')
function drawBeacons(list){
 if(!list?.length){if(beaconLayer.childElementCount)beaconLayer.replaceChildren();return}
 while(beaconLayer.children.length>list.length)beaconLayer.lastChild.remove()
 const placed=[]
 list.forEach((b,i)=>{
  let el=beaconLayer.children[i]
  if(!el){el=document.createElement('div');beaconLayer.append(el)}
  let y=b.y
  for(const prev of placed)if(Math.abs(prev.x-b.x)<125&&Math.abs(prev.y-y)<26)y=prev.y-28
  placed.push({x:b.x,y})
  el.className='uBeacon '+b.cls+(b.close?' close':'')
  el.textContent=b.tag+(b.close?'':' · '+b.dist+'m')
  el.style.left=b.x+'px';el.style.top=y+'px'
 })
}
const chainRanks=['Piece chain','Smashing!','Wrecking crew!','Total collapse!','Earthquake!','Cataclysm!','LEGENDARY!']
function collapse({count,until},tick){
 const left=until-tick
 const tier=count>=500?6:count>=250?5:count>=100?4:count>=50?3:count>=20?2:count>=5?1:0
 const hide=!tier||left<=-35||view.survey||frame.score.won
 if(chainBar.hidden!==hide)chainBar.hidden=hide
 if(hide){lastTier=0;return}
 if(digits.textContent!==String(count))digits.textContent=count
 if(chainLabel.textContent!==chainRanks[tier])chainLabel.textContent=chainRanks[tier]
 fuse.style.transform='scaleX('+clamp(left/90,0,1)+')'
 if(tier>lastTier){
  chainBar.classList.toggle('big',tier>=3)
  if(motion)digits.animate([{transform:'scale(1.26)'},{transform:'scale(1)'}],{duration:210,easing:'ease-out'})
  if(!view.clean&&tick-lastCue>=10){audio.cue(tier);lastCue=tick}
 }
 lastTier=tier
}
function insideShop(p){return p.x>8.5&&p.x<15&&p.z> -4.75&&p.z<1.2}
function status(){
 const {m,score:s,tick}=frame
 collapse(s.chain,tick)
 const u=s.utilities
 const uRow=$('utilities'),gBar=$('gasBar'),eBar=$('emergencyBar')
 if(u&&(u.hasGas||u.hasElec||u.hasWater)){
  const chips=[]
  if(u.hasGas){
   const cls=u.leaks||u.burning?'danger':u.gasOn?'live-gas':'safe'
   const lbl=u.leaks?'LEAK!':u.burning?'FIRE!':u.gasOn?(u.enforceIsolation?'ISOLATE!':'LIVE'):'SAFE ✓'
   chips.push('<span class="uChip '+cls+'">🔥 GAS '+lbl+'</span>')
  }
  if(u.hasElec){
   const cls=u.arcs?'danger':u.elecOn?'live-elec':'safe'
   const lbl=u.arcs?'ARC!':u.elecOn?(u.enforceIsolation?'ISOLATE!':'LIVE'):'SAFE ✓'
   chips.push('<span class="uChip '+cls+'">⚡ PWR '+lbl+'</span>')
  }
  if(u.hasWater){
   const cls=u.sprays?'danger':u.waterOn?'live-water':'safe'
   chips.push('<span class="uChip '+cls+'">💧 H2O '+(u.sprays?'BURST!':u.waterOn?'LIVE':'SAFE ✓')+'</span>')
  }
  if(frame.site?.p.foot)chips.push('<span class="uChip flare">🧨 T:'+(u.flares>=99?'∞':u.flares)+'</span>')
  const html=chips.join('')
  if(uRow.hidden)uRow.hidden=false
  if(uRow.dataset.h!==html){uRow.dataset.h=html;uRow.innerHTML=html}
  const showGas=u.leaks>0&&u.gasMax>.05
  if(gBar.hidden!==!showGas)gBar.hidden=!showGas
  if(showGas)gBar.firstChild.style.width=Math.round(Math.min(1,u.gasMax)*100)+'%'
  const showEmerg=u.emergencySeconds>0&&!s.failed&&!s.won
  if(eBar.hidden!==!showEmerg)eBar.hidden=!showEmerg
  if(showEmerg)eBar.textContent='⚠️ ISOLATE LIVE UTILITIES WITH E — '+u.emergencySeconds.toFixed(1)+'s  (PRESS U FOR X-RAY)'
 }else if(!uRow.hidden||!eBar.hidden){uRow.hidden=true;gBar.hidden=true;eBar.hidden=true}
 const gap=Math.max(0,.65+m.c-m.d)
 text('speed',(Math.abs(m.left+m.right)*1.8).toFixed(1)+' KM/H')
 text('jaw',m.vehicle==='crane'?(m.drop?'Free fall':m.a.toFixed(1)+' m line')+' · '+Math.round(1.09*(m.vx**2+m.vy**2+m.vz**2))+' kJ':
  m.vehicle==='loader'?(m.head==='forks'?'Forks ':'Scoop ')+Math.round((1.62+2.42*Math.sin(m.a))*100)+' cm · '+Math.round(m.b*57.296)+'°':
  m.vehicle==='dozer'?'Blade '+Math.round(m.a*100)+' cm · '+Math.round(m.b*57.296)+'°':s.held?'Grip · '+s.held:gap<.001?'Closed':Math.round(gap*57.296)+'° gap')
 text('time',fmt(tick))
 if(job?.crewBonus){
  const work=frame.site?.crewWork
  text('bonus',work===3?'Crew +'+money(job.crewBonus):'Crew · '+(work?1:0)+' / 2')
 }else if(daily)text('bonus',shiftGoal(s))
 else if(job){
  const remaining=job.par*60-tick
  text('bonus',remaining>=0?'+'+money(Math.round(job.pay*.2))+' by '+fmt(job.par*60):'Base fee '+money(job.pay))
 }
 text('freed',contract?.recycle?s.kg+' kg recovered':s.count+' released')
 text('percent',s.progress+'%')
 if($('progress').style.width!==s.progress+'%')$('progress').style.width=s.progress+'%'
 text('left',job?.selective?s.left+' left · '+(s.preserved?'+'+money(job.salvage):'bonus lost'):job?.decks?s.left+' slabs left':job?.glazing?s.left+' left'+(daily?'':'  ·  '+(s.preserved?'+'+money(job.salvage):'no salvage')):job?(s.stable?'Holding…':'+0.90 m'):s.left?s.left+' above':'Below line')
 let hint=performance.now()<until?tip:''
 if(!hint&&tick<550&&!s.count)hint=info.hint[0]
 else if(!hint&&tick<840&&s.count)hint=info.hint[1]
 if(!hint&&s.left&&s.left<=4)hint='F finds the highest piece · Swap machines to unload debris riding on the tracks'
 if(s.held)hint='Holding '+s.held+' · Raise the boom or use Q to pull · Right to release'
 const p=frame.site?.p
 $('aim').hidden=!p?.foot||view.survey||s.won
 if(p?.foot){
  text('speed',job?'KEY '+(p.tool+1):'0'+(p.tool+1)+' / 06')
  text('jaw',names[p.tool])
  if(performance.now()<until)hint=tip
  else if(p.nearUtility)hint='E  ·  Shut off '+p.nearUtility.label
  else if(p.utilityTarget)hint=p.utilityTarget.label+' ('+(p.utilityTarget.state==='safe'?'SAFE':p.utilityTarget.state.toUpperCase())+')'+(p.utilityTarget.shutoff&&p.utilityTarget.state==='live'?' · Press E up close to shut off safely, or smash to break!':' · Careful — LIVE utility!')
  else if(p.tool>=4)hint=p.tool===4&&!p.target?'Aim at a building piece':''
  else if(p.guide?.stage!=null){
   const g=p.guide
   hint=g.wait?'Release to line up the next cut':(g.stage+1)+' / 3   '+['Drag along the slope   ·   Hold right before starting to flip','Drag across the bottom of the notch','Drag from the opposite side'][g.stage]
  }else if(p.guide)hint=p.guide.assisted?'Guided cut  ·  Release to stop':p.guide.cut?'Follow the dashed line back across the wood':'Drag across  ·  Shift + hold left for a guided cut'
  else if(job&&!s.count&&tick<680)hint=p.near?'E  ·  Enter '+labels[p.near]:daily&&p.tool===daily.contract.p.tool?daily.hint:job.hint
  else if(job&&index<2&&s.posts&&!s.stable&&!p.swing&&!p.motor.power&&!p.near&&s.count)hint=s.posts+' posts standing · '+(index?'Cut low across the white posts':'Break another white corner post')
  else if(p.target||p.swing||p.motor.power>.03||tick<480&&s.count)hint=''
  else if(p.near)hint='E  ·  Enter '+labels[p.near]
  else hint=tick<480&&p.x<5?'Walk up to a wall or press E near a machine':''
  reticle(p,job?.selective)
 }else if(p?.trapped)hint='No room to step out · Drive into open space'
 if(view.survey)hint=s.left?canvas.dataset.survey?'Amber pieces cross the line · F to return':'Striped pieces cross the line · F to return':'All clear · F to return'
 if(p?.foot&&p.tool===5&&!view.survey&&!s.won)hint=''
 else if(job?.decks&&s.left)hint=view.survey?'Highlighted slabs remain attached · F to return':tip&&performance.now()<until?tip:job.hint
 else if(job?.glazing&&s.left)hint='Break the remaining glass · '+s.left+' panes'
 if(!s.left)hint=s.held?'Release your grip':'Waiting for debris to settle'
 if(job?.selective&&s.left&&(!p?.guide||view.survey))hint=view.survey?'Amber · Remove    Green · Keep    F · Return':s.lost?'Preservation lost · Base fee still available':job.brief
 if(job&&!job.selective&&!job.decks&&!job.glazing&&s.progress<job.goal&&s.count&&s.posts===0&&!p?.foot&&!s.held&&!view.survey&&s.progress<85&&tick>840)hint='Frame down · Push the debris below the line'
 if(yard){
  text('percent',money(state.cash));text('freed','Practice')
  text('left',contract.title);document.querySelector('#mission .bright').textContent='HQ';$('progress').style.width='0%'
  if(p?.foot&&!p.near)hint=insideShop(p)?'E · Manage workshop':'Workshop ahead · Practice shed to the right · P for office'
 }
 if(contract?.recycle&&!view.survey&&!p?.foot&&!s.held&&tick<1650)hint='Move loose material onto the green pad for a recycling bonus'
 if(contract?.crewEligible&&s.progress>=handoff(job.goal,firm.assets).min&&s.progress<job.goal&&!view.survey)hint='P · Hire cleanup to finish now for a reduced fee'
 if(s.utilities?.needIsolate&&s.progress>= (job?.goal||80)&&!s.failed){
  hint='⚠️ ISOLATE LIVE GAS / ELECTRICS (E) TO COMPLETE JOB! Press U to locate valves'
 }
 const settling=s.stable>0&&!s.won&&!s.failed
 $('feedback').classList.toggle('settling',settling)
 if(settling){
  const seconds=Math.ceil((settleTicks-s.stable)*10/hz)/10
  hint='Settling  ·  '+seconds.toFixed(1)+' s'
  $('feedback').style.setProperty('--hold',s.stable/settleTicks)
 }
 if(s.won)hint='Drag to orbit · Esc for results'
 if($('feedback').hidden!==!hint)$('feedback').hidden=!hint;text('feedback',hint)
 if(canvas.dataset.gap!==gap.toFixed(4))canvas.dataset.gap=gap.toFixed(4)
}
let ready=false,prev=0,lastMode,dirty=true,lastDraw=-1
const machineFields=['x','y','z','turn','swing','a','b','c','d']
function mixMachine(a,b,t){
 if(!a||t>=1||a.vehicle!==b.vehicle)return b
 const m={...b}
 for(const k of machineFields)m[k]=a[k]+(b[k]-a[k])*t
 if(b.vehicle==='crane')for(const k of ['bx','by','bz'])m[k]=a[k]+(b[k]-a[k])*t
 m.tracks=b.tracks.map((n,i)=>a.tracks[i]+(n-a.tracks[i])*t)
 return m
}
function filmPose(sample,a,b,t){
 if(!a?.foot||!b?.foot||a.tool!==b.tool)return a
 const pose=sample(a,b,t)
 if(pose===b)return a
 pose.yaw=a.yaw+(b.yaw-a.yaw)*t
 pose.pitch=a.pitch+(b.pitch-a.pitch)*t
 return pose
}
function render(t){
 // A 120 Hz display should not submit every 60 Hz simulation pose twice.
 if(mode==='hud'&&t-prev<11&&prev){requestAnimationFrame(render);return}
 const dt=clamp((t-prev)*.001,0,.095);prev=t
 const still=mode!=='hud'&&mode!=='cinema'&&lastMode===mode&&!dirty&&lastDraw>0&&t-lastDraw<260
 lastMode=mode;dirty=false
 if(still){requestAnimationFrame(render);return}
 lastDraw=t
 const now=performance.now()
 crewTick(now,mode,frame)
 const running=mode==='hud'&&!frame.score.won&&!frame.score.failed
 if(running&&now-lastPacket>stepMs*1.6&&now-lastPulse>stepMs){
  lastPulse=now;send('pulse')
 }
 const alpha=running&&previous?clamp(phase+(now-lastPacket)/stepMs,0,1):1
 view.site=frame.site
 view.player=samplePose(previous&&previousPlayer,frame.site?.p,alpha)
 let machine=mixMachine(previous,frame.m,alpha)
 if(mode==='cinema'){
  const clip=view.clip=viewer.advance(dt)
  machine=mixMachine(clip.a.m,clip.b.m,clip.t)
  clip.pose=filmPose(samplePose,clip.a.player,clip.b.player,clip.t)
  const partner=filmPose(samplePartner,clip.a.partner,clip.b.partner,clip.t)
  const others=clip.a.others?.map(car=>{
   const next=clip.b.others?.find(b=>b.vehicle===car.vehicle)
   return next?mixMachine(car,next,clip.t):car
  })
  view.site=frame.site?{...frame.site,partner,partnerVehicle:clip.a.partnerVehicle,others}:null
  if(clip.step&&!clip.done)audio.update(machine,clip.edits.flatMap(e=>e.fx),clip.a.player)
 }
 view.seconds=(view.clip?view.clip.a.tick+(view.clip.b.tick-view.clip.a.tick)*view.clip.t:frame.tick)/hz
 view.weather=view.clip?.a.weather||weather.value
 const projected=scene.draw(running?dt:view.clip?.step||0,machine,view,frame.score,alpha)
 if(running||view.clip)audio.environment=scene.listen(view.seconds,!!frame.site&&!frame.site.p.foot&&view.mode===3&&!view.clip)
 if(mode==='hud'){
  if(!frame.score.won&&!view.survey&&quality.value==='auto')scene.auto.sample(t)
  if(stats)meter(t)
  status()
  drawBeacons(view.beacons)
  if($('label').hidden!==!projected)$('label').hidden=!projected
  if(projected){
   const l=$('label')
   l.textContent=job?.selective?'Remove · '+(fixture||frame.score.kind):frame.score.kind+' · +'+Math.ceil((frame.score.height-1.104)*100)+' cm'
   l.style.left=projected[0]+'px';l.style.top=projected[1]+'px'
  }
 }
 requestAnimationFrame(render)
}
window.addEventListener('resize',()=>dirty=true)
$('quality').addEventListener('change',()=>dirty=true)
function recycle(data){
 const raw=data.data.buffer
 worker.postMessage({type:'recycle',raw},[raw])
}
function boot(){
 if(!scene||!frame||ready)return
 ready=true
 scene.apply(frame);recycle(frame);change('start');render(0)
}
function punchCard(){
 const current=load()
 const bill=closeShift(current,daily,run,frame.tick,frame.score,frame.site?.p.used)
 $('earned').hidden=$('receipt').hidden=$('retry').hidden=true
 $('after').textContent=''
 if(!bill||!write(current)){
  $('result').textContent=bill?'Unable to save this shift. Check available browser storage.':'This shift is already closed.'
  return false
 }
 const {card}=current
 const pb=bill.previous&&frame.tick<bill.previous
 $('result').textContent=(pb?'New best! ':'')+'Best time '+fmt(card.best)+' · Biggest chain '+card.peak+' pieces'
 $('earned').hidden=false
 const punches=card.punches%5||5
 $('earned').innerHTML='<span>✓ '+punches+' / 5 shifts</span>'+(card.bonus?'<span>✓ '+daily.label+'</span>':'')+(bill.full?'<span>Full card</span>':'')
 const row=(item,fee)=>'<div>'+item+'<b>+'+money(fee)+'</b></div>'
 $('receipt').hidden=false
 $('receipt').innerHTML=(bill.first?row('Daily fee',shiftPay):'')+(bill.earned?row('Shift bonus',extraPay):'')+
  (bill.full?row('Full card',cardPay):'')+'<div class="bright">Balance <b>'+money(current.cash)+'</b></div>'
 $('after').textContent=card.bonus?'Paid in full. Next shift at 00:00 UTC.':'Replay to earn '+money(extraPay)+' more. '+daily.label+'.'
 $('retry').hidden=false
 return true
}
worker.onmessage=({data})=>{
 if(data.type==='save'){
  if(!data.auto)$('pauseDesk').disabled=false
  if(yard){$('saved').textContent='Practice yard · Company purchases saved';return}
  if(job){
   if(load().runs[slot]!==run)return
   data.state.run=run
  }
  const tape=scene?.replay.snapshot()
  const id=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)
  if(tape)data.state.film=id
  // The playable checkpoint always commits first, even if video history
  // cannot be stored. An interrupted write cannot attach an older take.
  try{localStorage.setItem(checkpoint,JSON.stringify(data.state))}
  catch{$('saved').textContent='Paused · Browser storage unavailable';return}
  if(!tape)return
  savingFilm=id
  if(!data.auto){
   $('saved').textContent='Paused · Checkpoint saved · Saving footage…'
   $('pauseDesk').disabled=true
  }
  footage.write(tape,id).then(ok=>{
   if(savingFilm!==id||data.auto||mode!=='menu')return
   $('pauseDesk').disabled=false
   $('saved').textContent=ok?'Paused · Checkpoint and footage saved':'Paused · Checkpoint saved · Footage available this session'
  })
  return
 }
 if(resetting&&!data.full){recycle(data);return}
 lastPacket=performance.now()
 previous=!data.full&&frame&&frame.tick+1===data.tick?frame.m:null
 previousPlayer=previous&&frame.site?.p
 phase=data.pending||0
 const changed=frame?.site?.p.foot!==data.site?.p.foot
 data.weather=weather.value
 crewTick.broadcast(data,weather.value)
 frame=data;resetting=false;canvas.dataset.vehicle=frame.m.vehicle
 if(walk){
  const p=frame.site.p
  if(changed||frame.full){
   Object.assign(view,{mode:p.foot?0:3,survey:false,lookX:0,lookY:0,pan:0,tilt:0,track:false,cut:true})
   scene?.scan(false);until=0;shown=-1
   if(!p.foot&&changed)message(labels[frame.m.vehicle]+' · T tracks the tool  ·  C to look  ·  Shift for fine control')
  }
  guide(p)
  Object.assign(canvas.dataset,{view:p.foot?'walk':view.mode===3?'cab':'external',foot:p.foot,tracking:view.track,near:p.near||'',tool:p.tool,placed:p.placed||0,pattern:p.together?'together':'cascade',target:p.target||''})
  if(stats)Object.assign(canvas.dataset,{crew:frame.site.crewWork,partner:frame.site.partner?.x??'',swing:p.swing,hit:p.connected||false,hardware:p.hardware||'',x:p.x.toFixed(2),z:p.z.toFixed(2),mx:frame.m.x.toFixed(2)})
 }
 if(data.full){view.cut=true;dirty=true}
 if(+canvas.dataset.released!==frame.score.count)canvas.dataset.released=frame.score.count
 if(stats){
  canvas.dataset.tick=frame.tick;canvas.dataset.lost=Math.round(frame.lost)
  canvas.dataset.solver=frame.solver
 }
 peak=Math.max(peak,data.cost||0)
 if(!ready){boot();return}
 scene.apply(frame);recycle(frame)
 if(mode==='hud'){
  audio.update(frame.m,frame.fx,frame.site?.p,frame.score?.utilities)
  for(const e of frame.fx||[]){
   if(e[0]==='callout')pushCallout(e[1],e[5])
   else if(e[0]==='slam'&&performance.now()-lastSlamToast>1400){lastSlamToast=performance.now();pushCallout('power_slam',0)}
  }
 }
 if(frame.score.failed&&mode!=='failed'){
  change('failed')
  drawBeacons([])
  $('emergencyBar').hidden=true
  $('failTitle').textContent=frame.score.failed.title||'Contract failed'
  $('failReason').textContent=frame.score.failed.reason||'Live utilities were not isolated before demolition.'
  const checks=(frame.score.failed.missed||[]).map(it=>'<span class="'+(it.isolated?'ok':'miss')+'">'+(it.isolated?'✓ ':'✗ ')+it.label+' — '+(it.isolated?'Isolated':'NOT ISOLATED')+'</span>').join('')
  $('failChecklist').innerHTML=checks
  $('failReel').hidden=!scene.replay.ready
  audio.failAlarm?.()
  stopSound=setTimeout(()=>{if(mode!=='cinema')audio.stop()},1100)
  if(document.pointerLockElement)document.exitPointerLock()
  return
 }
 if(frame.score.won){
  change('complete')
  drawBeacons([])
  $('reel').hidden=!scene.replay.ready
  audio.cue(0,true);stopSound=setTimeout(()=>{if(mode!=='cinema')audio.stop()},950)
  const peak=frame.score.chain.best,us=frame.score.utilities
  const utilStat=us?.blasts?'<div><b>'+us.blasts+'</b> Utility blasts</div>':us?.prepped?'<div><b>✓ SAFE</b> House prepped</div>':''
  $('highlights').innerHTML='<div><b>'+frame.score.count.toLocaleString()+'</b> Pieces released</div><div><b>'+peak.toLocaleString()+'</b> Biggest chain</div><div><b>'+fmt(frame.tick)+'</b> Time</div>'+utilStat
  if(document.pointerLockElement)document.exitPointerLock()
  $('result').textContent='All tracked pieces stayed below the line for three seconds.'
  const previousCareer=job?load():null
  if(daily){
   if(!punchCard())return
  }else if(ticket){
   const current=load()
   const bill=job.offer?invoice(current,job,run,frame.tick,frame.score,frame.site?.p.used):closeOrder(current,job,run,frame.tick,frame.score,shiftDay(),frame.site?.p.used)
   if(!bill||!write(current)){$('result').textContent='Could not close this ticket. Check your career in the office.';return}
   const pb=!bill.previous||bill.previous>frame.tick
   $('result').textContent=job.name+' · '+(pb?'Personal best':'Best '+fmt(bill.previous))+(beat?(frame.tick<beat?' · Challenge beaten':' · Rival '+fmt(beat)):'')
   const row=(name,n)=>'<div>'+name+' <b>'+(typeof n==='string'?n:money(n))+'</b></div>'
   $('receipt').hidden=false
   $('receipt').innerHTML=row('Fee',job.pay)+row('Time',bill.bonus)+(bill.prepBonus?row('Safe utility prep','+'+money(bill.prepBonus)):'')+(job.salvage?row('Preservation',bill.salvage):'')+(bill.crew?row('Crew bonus',bill.crew):'')+(bill.milestone?row('Project',bill.milestone):'')+row('Balance',current.cash)
   $('after').textContent=bill.milestone?'Weekly project complete':job.weekly?'Stage paid in full':'Share this ticket and your finish time.'
   $('again').hidden=false
   $('again').textContent=job.weekly?'Weekly project':'Next ticket'
   if(job.district){
    $('after').textContent=bill.milestone?'District complete · Next district commissioned':'District phase complete'
    $('again').textContent='Next phase'
   }
   $('again').onclick=()=>desk(job.district?districtNumber(current):current.nextTicket)
   $('retry').hidden=false
   if(job.offer){
    $('result').textContent=job.offer.client+' · '+job.name
    $('receipt').innerHTML=row('Fee',job.pay)+row('On time',bill.bonus)+(job.salvage?row('Preservation',bill.salvage):'')+
     row('Setup & operations','−'+money(bill.costs))+row('Net income',money(bill.pay))+row('Balance',current.cash)
    $('after').textContent='Reputation '+bill.reputation+' / 100 ('+(bill.change>=0?'+':'')+bill.change+') · Next round available'
    $('again').textContent='Review offers'
    $('retry').hidden=true
   }else if(!job.weekly&&!job.district){
    const best=current.times[ticket]
    const table=scores(ticket,best)
    const place=table.entries.findIndex(([tag])=>tag===table.tag)
    if(table.entries.length>1)$('after').textContent=(place<0?'Outside top eight':'Rank '+(place+1)+' / '+table.entries.length)+' · Shared scorecard'
    $('copyScore').hidden=false
    $('copyScore').onclick=()=>share(job,best,msg=>$('after').textContent=msg)
   }
  }else if(job){
   const current=load(),prevPeak=current.records[job.id]?.peak,bill=settle(current,job,run,frame.tick,frame.score,frame.site?.p.used)
   if(!bill){$('result').textContent='This contract was already closed.';return}
   const paid=write(current)
   const next=careerJob(current,nextSite(current))
   const best=bill.fee?' Cleanup crew hired.':bill.previous==null?'':frame.tick<bill.previous?' New best, '+((bill.previous-frame.tick)/60).toFixed(2)+'s faster.':' Best '+fmt(bill.previous)+'.'
   $('result').textContent=job.name+' · '+frame.score.progress+'% cleared · +'+points(job)+' XP'+best
   if(prevPeak&&peak>prevPeak)$('highlights').children[1].classList.add('record')
   const fresh=['Cleared','On time',specialty[job.id][0]].filter((_,i)=>bill.earned[i])
   if(rank(current)>rank(previousCareer))fresh.push(titles[rank(current)])
   $('earned').hidden=!fresh.length
   $('earned').innerHTML=fresh.map(label=>'<span>✓ '+label+'</span>').join('')
   $('receipt').hidden=false
   $('receipt').innerHTML='<div>Contract fee <b>'+money(job.pay)+'</b></div><div>Time bonus <b>'+money(bill.bonus)+'</b></div>'+(bill.prepBonus?'<div>Safe utility prep <b>+'+money(bill.prepBonus)+'</b></div>':'')+(job.request?'<div>'+job.request+' <b>'+money(bill.extra)+'</b></div>':'')+(bill.fee?'<div>Cleanup <b>−'+money(bill.fee)+'</b></div>':'')+(bill.scrap?'<div>Recovered <b>+'+money(bill.scrap)+'</b></div>':'')+(bill.rental?'<div>Hire <b>−'+money(bill.rental)+'</b></div>':'')+(job.salvage?'<div>Post salvage <b>'+money(bill.salvage)+'</b></div>':'')+'<div class="bright">Balance <b>'+money(current.cash)+'</b></div>'
   if(!paid){
    $('after').textContent='Unable to save payment. Free some browser storage and resume the job.'
    return
   }
   $('retry').hidden=!!bill.rental
   const nextGear=store.find(s=>!current.owned.includes(s.id)&&s.price>0&&s.price<=current.cash)
   $('after').textContent=next.name+' · '+next.address+' · '+money(next.pay)+(nextGear?' · Can afford '+nextGear.name+'!':'')
   $('again').textContent='Review new quotes'
   $('again').hidden=false
   $('again').onclick=()=>desk('leads')
   $('home').classList.remove('primary')
   if(bill.first&&index===campaign.length-1){
    document.querySelector('#complete h2').textContent='Districts unlocked'
    $('after').textContent='New district commissioned · Six phases · $50,000 completion bonus'
    $('again').hidden=false;$('again').textContent='Enter district'
    $('again').onclick=()=>location.replace(location.pathname+'?office=career&ticket='+districtNumber(current))
   }
  }
  if(previousCareer){
   const current=load(),old=achievements(previousCareer)
   const awards=achievements(current).filter((a,i)=>a.done&&!old[i].done).map(a=>a.name)
   if((current.company?.seasons||0)>(previousCareer.company?.seasons||0))awards.push(seasonalCard(current.company).paint+' paint unlocked')
   if(awards.length){
    const tray=$('earned')
    if(tray.hidden)tray.replaceChildren()
    tray.hidden=false
    for(const award of awards){
     const stamp=document.createElement('span')
     stamp.textContent='★ '+award
     tray.append(stamp)
    }
   }
  }
  try{localStorage.removeItem(checkpoint)}catch{}
  footage.clear()
 }
}
send('init',{level,walk,vehicle,sample,mode:['fast','rapier'].includes(solver)?solver:'auto'})
Promise.all([makeScene(canvas,level,MODEL_DATA,quality.value,SCENERY_DATA,gpu),footage.load(save)])
 .then(([result,film])=>{scene=result;restoredFilm=film;boot()}).catch(fail)

}
