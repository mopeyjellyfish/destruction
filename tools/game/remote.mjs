import source from '../../assets/level.json' with {type:'json'}
import {assemble} from './sites.mjs'
import {makeScene} from './scene.mjs'
import {initialQuality} from './quality.mjs'
import {Sound} from './audio.mjs'
import {preferences} from './preferences.mjs'
import {reticle} from './reticle.mjs'
import {clamp} from './machine.mjs'

const $=id=>document.getElementById(id)
const names=['Sledgehammer','Recip saw','Chainsaw','Breaker']
export async function remoteSite(plan,screen,link){
 const canvas=$('game'),quality=initialQuality(),audio=new Sound()
 audio.enabled=preferences().sound
 for(const k of ['floors','bays','width','length','second']){
  const n=plan.layout?.[k]
  if(n!=null&&(!Number.isInteger(n)||n<1||n>32))throw Error('Unknown site size')
 }
 if(plan.layout?.seed!==undefined){
  const {seed,trim,opening,windows,offset=0,turn=0}=plan.layout
  if(!Number.isInteger(seed)||seed<0||seed>0xffffffff||![-1,0,1].includes(turn)||!Number.isFinite(offset)||Math.abs(offset)>2||
   ['house','bungalow'].includes(plan.id)&&![trim,opening,windows].every(n=>Number.isInteger(n)&&n>=0&&n<=2))throw Error('Unknown lot')
 }
 if(plan.id==='lockup'&&plan.layout&&(![3,4,5].includes(plan.layout.length)||![1,2,3].includes(plan.layout.window)||plan.layout.window>=plan.layout.length-1))throw Error('Unknown garage')
 const level=assemble(source,plan.id,plan.layout)
 if(plan.length!==level.nodes.length&&plan.length!==level.shellSize)throw Error('Different site versions')
 level.nodes.length=plan.length
 const {environment,highRise,contract,shiftSeed}=plan
 Object.assign(level,{remote:true,mapSeed:plan.layout?.seed,environment,highRise,contract,shiftSeed})
 for(const [i,target,protect] of plan.marks)Object.assign(level.nodes[i],{target,protect})
 const scene=await makeScene(canvas,level,MODEL_DATA,quality,SCENERY_DATA)
 screen.hidden=true
 $('hud').hidden=false
 $('time').replaceWith($('linkState'))
 $('linkState').className='micro panel'
 $('pause').replaceWith($('leaveCrew'))
 $('leaveCrew').className='icon'
 document.querySelector('#mission strong').textContent=plan.title
 document.querySelector('#mission .bright').textContent=contract?.selective?'Remove':'Clearance'
 document.body.dataset.mode='hud'
 const view={lookX:0,lookY:0,pan:0,tilt:0,track:false,orbit:-.90,elev:.327,dist:13.22,menu:false,mode:0,survey:false,cut:true}
 let current,last=0,mode='start',active=false,queued={},sent=0
 const keys=new Set()
 function flush(){
  if(link.readyState!=='open'||link.bufferedAmount>2048)return
  sent=performance.now()
  link.send(JSON.stringify({keys:[...keys],...queued}))
  queued={}
 }
 function release(){
  keys.clear();queued={};active=false;flush()
 }
 setInterval(()=>{if(performance.now()-sent>140)flush()},120)
 const running=()=>mode==='hud'&&current&&!current.score.won
 const camera=mode=>Object.assign(view,{mode,lookX:0,lookY:0,track:false,cut:true})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onmousedown=e=>{
  if(!running())return
  if(!active){
   active=true;audio.start()
   canvas.requestPointerLock?.()?.catch(()=>{})
   return
  }
  if(view.survey)return
  keys.add(['left','middle','right'][e.button]);flush()
 }
 window.addEventListener('mouseup',e=>{keys.delete(['left','middle','right'][e.button]);flush()})
 document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement)release()})
 window.addEventListener('blur',release)
 window.addEventListener('keydown',e=>{
  if(!running()||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
  const k=e.key.toLowerCase(),foot=current.site.p.foot
  if(k==='f'){
   keys.delete('left');keys.delete('right')
   view.survey=!view.survey;scene.scan(view.survey);view.cut=true
  }else if(!foot&&k==='v')camera((view.mode+1)%4)
  else if(!foot&&k==='b')camera(3)
  else if(!foot&&k==='t'){const track=!view.track;camera(3);view.track=track}
  else if(k==='e'&&foot)queued.enter=true
  else if(k==='r'&&!foot)queued.exit=true
  else if(k===' '){e.preventDefault();queued.toggle=true}
  else if(foot&&/^[1-4]$/.test(k))queued.tool=+k-1
  else if(k==='shift'||k.length===1&&'wasdzxqeikjluoc'.includes(k))keys.add(k)
  flush()
 })
 window.addEventListener('keyup',e=>{if(keys.delete(e.key.toLowerCase()))flush()})
 canvas.onmousemove=e=>{
  if(!active||!running())return
  const x=clamp(e.movementX,-130,130),y=clamp(e.movementY,-130,130)
  if((keys.has('middle')||keys.has('c'))&&!current.site.p.foot){
   if(view.mode===3){view.lookX=clamp(view.lookX-x*.004,-2.7,2.7);view.lookY=clamp(view.lookY-y*.004,-1.13,1.37)}
   else{view.orbit+=x*.006;view.elev=clamp(view.elev+y*.005,.095,1.435)}
  }else if(!view.survey){
   queued.dx=(queued.dx||0)+x*.84;queued.dy=(queued.dy||0)+y*.84
  }
 }
 canvas.onwheel=e=>{
  e.preventDefault()
  if(running()){queued.wheel=clamp(e.deltaY,-136,136);flush()}
 }
 function apply(f){
  // Both screens use the same camera, tool guides and material renderer.
  const s=f.site,host=s.p,driver=f.m.vehicle
  if(s.partnerVehicle&&s.partnerVehicle!==driver){
   const i=s.others.findIndex(m=>m.vehicle===s.partnerVehicle)
   ;[f.m,s.others[i]]=[s.others[i],f.m]
  }
  s.p=s.partner;s.partner=host;s.partnerVehicle=host.foot?null:driver
  const p=s.p
  if(!current||p.foot!==current.site.p.foot||f.full){
   camera(p.foot?0:3);view.survey=false;scene.scan(false)
  }
  current=f
  scene.apply(f)
  if(running())audio.update(f.m,f.fx,p)
  if(f.score.won){audio.stop();document.exitPointerLock?.()}
  Object.assign(canvas.dataset,{x:p.x,z:p.z,foot:p.foot,tick:f.tick,released:f.score.count,tool:p.tool,crew:s.crewWork,vehicle:f.m.vehicle})
 }
 function draw(t){
  requestAnimationFrame(draw)
  if(queued.dx||queued.dy)flush()
  if(!current||t-last<(running()?11:150))return
  const {m,site,score,weather,tick}=current,p=site.p,seconds=tick/60
  Object.assign(view,{site,weather,seconds,player:p})
  scene.draw(Math.min(.095,(t-last)*.001),m,view,score,1)
  last=t
  if(quality==='auto'&&running())scene.auto.sample(t)
  audio.environment=scene.listen(seconds,!p.foot&&view.mode===3)
  $('percent').textContent=score.progress+'%'
  $('progress').style.width=score.progress+'%'
  $('left').textContent=score.left+' left'
  $('freed').textContent=score.count+' released'
  $('aim').hidden=!p.foot||view.survey||score.won
  if(p.foot)reticle(p,contract?.selective)
  $('speed').textContent=p.foot?'Key '+(p.tool+1):'Cab'
  $('jaw').textContent=p.foot?names[p.tool]:m.vehicle
  $('linkState').textContent=score.won?'Job complete':running()?'Crew • Live':mode==='disconnected'?'Disconnected':'Waiting for host'
  $('feedback').hidden=false
  $('feedback').textContent=score.won?'Job complete · Host keeps the payout':!running()?'Host · '+mode:!active?'Click to control your operator':
   view.survey?'F · Back to work':!p.foot?'R · Exit    V · Camera    T · Track':p.near?'E · Enter '+p.near:
   p.guide?'Drag to cut · Shift for assistance':'WASD · Walk    F · Survey    Tools · '+(contract?.tools||[0,1,2,3]).filter(i=>i<4).map(i=>i+1).join(' ')
 }
 requestAnimationFrame(draw)
 return {apply,mode(value){
  if(mode===value)return
  mode=value
  if(!running()){release();audio.stop();document.exitPointerLock?.()}
 }}
}
