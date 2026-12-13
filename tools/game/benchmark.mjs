import {makeScene} from './scene.mjs'
import {assemble} from './sites.mjs'
import source from '../../assets/level.json' with {type:'json'}
import {initialQuality} from './quality.mjs'
import {stepMs} from './clock.mjs'

// A separate entry with no job, checkpoint, player input or network telemetry.
// Run the real gameplay renderer and worker on the same furnished tower.
export async function benchmark(){
 const $=id=>document.getElementById(id)
 const canvas=$('game'),quality=initialQuality()
 const level=assemble(source,'tower',{floors:10,shape:'spire'})
 level.highRise=true
 level.preview=[-29,22,-20,13]
 level.contract={goal:101,vehicles:[],tools:[0]}
 const view={menu:true,orbit:0,elev:0,dist:14,mode:0,clean:true}
 const worker=new Worker(URL.createObjectURL(new Blob([WORKER_SRC],{type:'text/javascript'})))
 const first=new Promise((resolve,reject)=>{worker.onmessage=e=>resolve(e.data);worker.onerror=reject})
 const requested=new URLSearchParams(location.search).get('physics')
 const mode=['fast','rapier'].includes(requested)?requested:'auto'
 worker.postMessage({type:'init',benchmark:true,level,walk:true,mode,vehicle:'crane'})
 const [scene,initial]=await Promise.all([makeScene(canvas,level,MODEL_DATA,quality,SCENERY_DATA),first])
 let longestFrame=0,lastPacket=0
 let frame,report,last=0,started=0,frames=0,interrupted=false
 function receive(data){
  if(data.type==='report'){report=data;return}
  lastPacket=performance.now()
  frame=data;view.site=data.site;scene.apply(frame)
  const raw=data.data.buffer
  worker.postMessage({type:'recycle',raw},[raw])
 }
 worker.onmessage=e=>receive(e.data)
 receive(initial)
 $('loading').hidden=true
 const panel=$('perf')
 document.body.append(panel);panel.hidden=false
 panel.textContent='Tower benchmark · Preparing scene'
 document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupted=true})
 function draw(t){
  const now=performance.now()
  if(started)longestFrame=Math.max(longestFrame,t-last)
  // Match the gameplay wakeup path when the browser defers worker timers.
  if(last&&now-lastPacket>1.6*stepMs)worker.postMessage({type:'pulse'})
  scene.draw(Math.min(.09,(t-last)/1000),frame.m,view,frame.score,1)
  if(!last)worker.postMessage({type:'play'})
  last=t
  if(quality==='auto')scene.auto.sample(t)
  if(frame.tick>=60){
   if(!started)started=t
   else frames++
   panel.textContent='Tower benchmark · '+Math.min(100,Math.floor((frame.tick-60)/3))+'%'
  }
  if(!report){requestAnimationFrame(draw);return}
  worker.terminate()
  panel.hidden=true
  const {ms,steps,lost,count,solver}=report
  steps.sort((a,b)=>a-b)
  const fps=started&&t>started?Math.round(frames*1000/(t-started)):0
  const rate=(steps.length*1000/ms).toFixed(1)
  const p95=steps[Math.ceil(steps.length*.95)-1].toFixed(1)
  const peak=steps.at(-1).toFixed(1)
  const missed=steps.filter(n=>n>stepMs).length
  const gaps='Longest frame '+Math.round(longestFrame)+' ms · Worker wait '+Math.round(report.gap)+' ms · Warm-up loss '+Math.round(report.cold)+' ms'
  const summary=solver+' · '+quality+' · '+canvas.width+' × '+canvas.height+' · '+count+' pieces'
  const result=fps+' FPS · '+rate+' Hz simulation · '+p95+' ms p95 · '+peak+' ms peak'
  const budget=missed+' of '+steps.length+' steps over 16.7 ms · '+Math.round(lost)+' ms dropped'
  $('complete').hidden=false
  document.querySelector('#complete .sheet').innerHTML=`
   <div class="tag">Performance test &nbsp; / &nbsp; 10 floors</div>
   <h2>${interrupted?'Test interrupted':'Tower collapse'}</h2>
   <p>${summary}</p><div id="highlights"><div><b>${fps}</b>FPS</div><div><b>${rate}</b>Simulation Hz</div><div><b>${peak} ms</b>Peak step</div></div>
   <p id="result">${interrupted?'Keep this tab visible and run again.':'95% of steps took '+p95+' ms or less.'}</p>
   <p class="small">${budget}<br>${gaps}</p>
   <div class="btns"><button class="primary" id="run">Run again</button><button id="copy">Copy results</button><button id="return">Site office</button></div>`
  $('run').onclick=()=>location.reload()
  $('return').onclick=()=>location.replace(location.pathname)
  $('copy').disabled=interrupted
  $('copy').onclick=async()=>{
   const message=[summary,result,budget,gaps].join('\n')
   try{await navigator.clipboard.writeText(message);$('copy').textContent='Copied'}
   catch{prompt('Copy results',message)}
  }
 }
 requestAnimationFrame(draw)
}
