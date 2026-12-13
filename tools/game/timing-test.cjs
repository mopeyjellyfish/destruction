// Exercise clock arithmetic, worker starvation, real solver overload and pause.
// Build a test-only worker in memory so the production game contains no stalls.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild'),fs=require('node:fs'),assert=require('node:assert/strict')
;(async()=>{
 const {Clock}=await import('./clock.mjs')
 for(const cadence of [7,1000/60,1000/17,117]){
  const clock=new Clock()
  let ticks=0
  for(let t=cadence;t<10000;t+=cadence){
   clock.advance(t)
   while(clock.take())ticks++
  }
  clock.advance(10000)
  while(clock.take())ticks++
  assert.equal(ticks,600)
  assert.equal(clock.lost,0)
 }
 // Matching a long WebKit scheduler pause must not turn a 60 Hz
 // simulation into permanent slow motion. Yield after each small batch.
 for(const gap of [278,602,810]){
  const timer=new Clock()
  let ticks=0
  for(let t=gap;t<2000;t+=10){
   timer.advance(t)
   for(let batch=0;batch<3&&timer.take();batch++)ticks++
  }
  timer.advance(2000)
  while(timer.take())ticks++
  assert.equal(ticks,120);assert.equal(timer.lost,0)
 }
 const overloaded=new Clock()
 for(let t=50;t<=1000;t+=50){overloaded.advance(t);overloaded.take()}
 assert(overloaded.lost>0&&overloaded.due<=15)
 const c=new Clock()
 c.advance(1000)
 assert.equal(c.due,15);assert(Math.abs(c.lost-750)<1e-6)
 c.reset(2000);assert.equal(c.due,0)
 assert(!c.pressure(61));assert(!c.pressure(3))
 console.log('10 seconds, 600 ticks at all four wake cadences')
 const worker=fs.readFileSync(__dirname+'/worker.mjs','utf8').replace('job.step(input);',`
  job.step(input)
  if(!job.fast&&job.live.length)while(performance.now()-t<61){}
 `)
 const source=buildSync({stdin:{contents:worker,resolveDir:__dirname},bundle:true,write:false,minify:true}).outputFiles[0].text
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const p=await b.newPage({viewport:{width:1460,height:900},deviceScaleFactor:2})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await p.addInitScript(src=>{
   window.Worker=class extends Worker{constructor(){super(URL.createObjectURL(new Blob([src],{type:'text/javascript'})))}}
  },source)
  await p.goto((process.argv[2]||'file://'+process.cwd()+'/play.html')+'?classic=1&stats=1')
  await p.click('#begin')
  const read=()=>p.evaluate(()=>{
   const d=document.getElementById('game').dataset
   return {t:performance.now(),ticks:+d.tick,rate:+d.simRate,solver:d.solver,lost:+d.lost,broken:+d.released,perf:document.getElementById('perf').textContent}
  })
  await p.waitForTimeout(800)
  const before=await read()
  assert.equal(before.solver,'Rapier')
  await p.keyboard.down('w')
  await p.waitForFunction(()=>document.getElementById('game').dataset.solver==='Fast',null,{timeout:6000})
  const switchPoint=await read()
  assert(switchPoint.broken>0)
  await p.waitForTimeout(5300)
  await p.keyboard.up('w')
  const after=await read()
  const ratio=(after.ticks-before.ticks)*1000/(60*(after.t-before.t))
  console.log('Impact',switchPoint,'After recovery',after,'Game seconds per wall second',ratio.toFixed(3))
  assert(Math.abs(1-ratio)<.035&&after.rate>55&&after.broken>200)
  assert.equal(after.lost,0)
  await p.keyboard.press('p')
  await p.waitForSelector('#resume')
  await p.waitForTimeout(400)
  const paused=await read()
  await p.waitForTimeout(900)
  await p.click('#resume')
  await p.waitForTimeout(1050)
  const delta=(await read()).ticks-paused.ticks
  console.log('Ticks after 1.05s resumed',delta)
  assert(delta>=57&&delta<72)
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,800));process.exitCode=1})
