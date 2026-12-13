import {makeScene} from './scene.mjs'
import {assemble} from './sites.mjs'
import source from '../../assets/level.json' with {type:'json'}
import {initialQuality} from './quality.mjs'
import {stepMs} from './clock.mjs'

const $=id=>document.getElementById(id)
function detail(error){
 const text=error?.message||error?.target?.currentSrc?.split('/').pop()||error?.name||'Browser did not report a reason'
 return String(text).replace(/https?:\/\/[^\s/]+\//g,'').slice(0,160)
}
function report(title,summary,metrics,note,lines,interrupted=false){
 $('loading').hidden=true
 $('perf').hidden=true
 $('complete').hidden=false
 const sheet=document.querySelector('#complete .sheet')
 sheet.innerHTML='<div class="tag">Performance test &nbsp; / &nbsp; 10 floors</div><h2></h2><p></p><div id="highlights"></div><p id="result"></p><p class="small"></p><div class="btns"><button class="primary" id="run">Run again</button><button id="copy">Copy results</button><button id="return">Site office</button></div>'
 sheet.querySelector('h2').textContent=title
 sheet.querySelector('p').textContent=summary
 for(const [value,label] of metrics){
  const cell=document.createElement('div'),num=document.createElement('b')
  num.textContent=value
  cell.append(num,label);$('highlights').append(cell)
 }
 $('result').textContent=note
 sheet.querySelector('.small').style.whiteSpace='pre-line'
 sheet.querySelector('.small').textContent=lines.join('\n')
 $('run').onclick=()=>{
  const url=new URL(location.href)
  url.searchParams.set('retry',Date.now());location.replace(url)
 }
 $('return').onclick=()=>location.replace(location.pathname.endsWith('/benchmark.html')?'./':location.pathname)
 $('copy').disabled=interrupted
 $('copy').onclick=async()=>{
  const message=[summary,metrics.map(([value,label])=>label==='Simulation Hz'?value+' Hz simulation':label==='Peak step'?value+' peak':value+' '+label).join(' · '),note,...lines].join('\n')
  try{await navigator.clipboard.writeText(message);$('copy').textContent='Copied'}
  catch{prompt('Copy results',message)}
 }
}

// Run the normal renderer and worker. If graphics fail, still measure the
// same tower and fixed steps, explicitly separating that result from FPS.
export async function benchmark(){
 const canvas=$('game'),quality=initialQuality(),panel=$('perf')
 let worker,sourceURL,timer,stopped=false,stage='Building tower',reason=''
 const say=s=>{$('message').textContent=s}
 function finish(){
  stopped=true;clearTimeout(timer)
  worker?.terminate()
  if(sourceURL)URL.revokeObjectURL(sourceURL)
 }
 function fail(error){
  if(stopped)return
  finish()
  report('Test interrupted',stage,[],detail(error),['Run again to request a fresh copy.'])
 }
 try{
  say(stage)
  const level=assemble(source,'tower',{floors:10,shape:'spire'})
  level.highRise=true
  level.preview=[-29,22,-20,13]
  level.contract={goal:101,vehicles:[],tools:[0]}
  const view={menu:true,orbit:0,elev:0,dist:14,mode:0,clean:true}
  stage='Starting physics worker'
  say(stage)
  sourceURL=URL.createObjectURL(new Blob([WORKER_SRC],{type:'text/javascript'}))
  worker=new Worker(sourceURL)
  const first=new Promise((resolve,reject)=>{
   worker.onmessage=e=>e.data.type==='failure'?reject(Error(e.data.message)):resolve(e.data)
   worker.onerror=reject
   timer=setTimeout(()=>reject(Error('No response from the physics worker')),30000)
  })
  const params=new URLSearchParams(location.search)
  const requested=params.get('physics')
  const mode=['fast','rapier'].includes(requested)?requested:'auto'
  worker.postMessage({type:'init',benchmark:true,level,walk:true,mode,vehicle:'crane'})
  const initial=await first
  clearTimeout(timer)
  worker.onerror=fail
  let scene
  stage='Loading the scene'
  say(stage)
  if(params.get('graphics')==='off')reason='Graphics disabled for this run'
  else try{
   scene=await Promise.race([
    makeScene(canvas,level,MODEL_DATA,quality,SCENERY_DATA),
    new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Scene loading timed out')),60000)})
   ])
  }catch(error){reason=detail(error)}
  clearTimeout(timer)
  if(stopped)return
  function fallback(error){
   if(!scene)return
   scene=null;reason=detail(error)
   if(frame?.tick)reason+=' during playback'
  }
  let longestFrame=0,lastPacket=0
  let frame,results,last=0,started=0,frames=0,interrupted=false
  function receive(data){
   if(data.type==='report'){results=data;return}
   if(data.type==='failure'){fail(Error(data.message));return}
   lastPacket=performance.now()
   frame=data;view.site=data.site
   try{scene?.apply(frame)}catch(error){fallback(error)}
   const raw=data.data.buffer
   worker.postMessage({type:'recycle',raw},[raw])
  }
  worker.onmessage=e=>receive(e.data)
  receive(initial)
  $('loading').hidden=true
  document.body.append(panel);panel.hidden=false
  stage='Running the collapse'
  const label=()=>scene?'Tower benchmark':'Physics only'
  panel.textContent=label()+' · Preparing scene'
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupted=true})
  canvas.addEventListener('webglcontextlost',()=>fallback(Error('Graphics context lost')))
  function draw(t){
   if(stopped)return
   const now=performance.now()
   if(started)longestFrame=Math.max(longestFrame,t-last)
   if(last&&now-lastPacket>1.6*stepMs)worker.postMessage({type:'pulse'})
   try{
    scene?.draw(Math.min(.09,(t-last)/1000),frame.m,view,frame.score,1)
    if(quality==='auto')scene?.auto.sample(t)
   }catch(error){fallback(error)}
   if(!last){
    worker.postMessage({type:'play'})
    timer=setTimeout(()=>fail(Error('Physics test timed out')),60000)
   }
   last=t
   if(frame.tick>=60){
    if(!started)started=t
    else frames++
    panel.textContent=label()+' · '+Math.min(100,Math.floor((frame.tick-60)/3))+'%'
   }
   if(!results){requestAnimationFrame(draw);return}
   finish()
   const {ms,steps,lost,count,solver}=results
   steps.sort((a,b)=>a-b)
   const fps=started&&t>started?Math.round(frames*1000/(t-started)):0
   const rate=(steps.length*1000/ms).toFixed(1)
   const p95=steps[Math.ceil(steps.length*.95)-1].toFixed(1)
   const peak=steps.at(-1).toFixed(1)
   const missed=steps.filter(n=>n>stepMs).length
   const gaps=(scene?'Longest frame '+Math.round(longestFrame)+' ms · ':'')+'Worker wait '+Math.round(results.gap)+' ms · Warm-up loss '+Math.round(results.cold)+' ms'
   const summary=solver+' · '+(scene?quality+' · '+canvas.width+' × '+canvas.height:'Physics only')+' · '+count+' pieces'
   const metrics=[[rate,'Simulation Hz'],[peak+' ms','Peak step']]
   if(scene)metrics.unshift([fps,'FPS'])
   const lines=[missed+' of '+steps.length+' steps over 16.7 ms · '+Math.round(lost)+' ms dropped',gaps]
   if(reason)lines.unshift('Rendering unavailable · '+reason)
   report(interrupted?'Test interrupted':scene?'Tower collapse':'Physics only',summary,metrics,
    interrupted?'Keep this tab visible and run again.':'95% of steps took '+p95+' ms or less.',lines,interrupted)
  }
  requestAnimationFrame(draw)
 }catch(error){fail(error)}
}
