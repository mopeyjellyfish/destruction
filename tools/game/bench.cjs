// Counts actual WebGL submissions, including shadow and post passes. No game code hooks.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
 const page=await browser.newPage({viewport:{width:1512,height:982},deviceScaleFactor:2})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,500))})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}})
 await page.addInitScript(()=>{
  let calls=0,tris=0,prev=0
  const gl=WebGL2RenderingContext.prototype
  for(const k of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
   const fn=gl[k]
   gl[k]=function(...a){
    calls++
    if(a[0]===4)tris+=a[k.startsWith('drawArrays')?2:1]*(k.endsWith('Instanced')?a.at(-1):1)/3
    return fn.apply(this,a)
   }
  }
  // EXT_disjoint_timer_query_webgl2 runs asynchronously on supported GPUs.
  const raf=window.requestAnimationFrame.bind(window),pending=[]
  let gpu,ext
  window.requestAnimationFrame=cb=>raf(t=>{
   if(!gpu){
    gpu=document.querySelector('#game')?.getContext('webgl2')
    ext=gpu?.getExtension('EXT_disjoint_timer_query_webgl2')
   }
   if(!ext||cb===sample||!calls&&document.body.dataset.mode!=='hud')return cb(t)
   while(pending.length&&gpu.getQueryParameter(pending[0],gpu.QUERY_RESULT_AVAILABLE)){
    const q=pending.shift()
    if(!gpu.getParameter(ext.GPU_DISJOINT_EXT)){
     const ms=gpu.getQueryParameter(q,gpu.QUERY_RESULT)/1e6
     if(ms>.01)window.timings.push(ms)
    }
    gpu.deleteQuery(q)
   }
   if(pending.length>10)return cb(t)
   const q=gpu.createQuery()
   gpu.beginQuery(ext.TIME_ELAPSED_EXT,q)
   try{return cb(t)}finally{gpu.endQuery(ext.TIME_ELAPSED_EXT);pending.push(q)}
  })
  window.timings=[]
  window.stats=[]
  function sample(t){
   window.stats.push({ms:t-prev,calls,tris})
   prev=t;calls=tris=0
   requestAnimationFrame(sample)
  }
  requestAnimationFrame(sample)
 })
 await page.goto(process.argv[2]||'file://'+process.cwd()+'/play.html?classic=1')
 await page.waitForSelector('#begin',{timeout:60000})
 await page.click('#begin')
 await page.waitForTimeout(1300)
 console.log(await page.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),gl.drawingBufferWidth,gl.drawingBufferHeight]
 }))
 for(const [name,k,ms] of [['swing','z',1200],['return','x',1200],['drive','w',6800],['settle','',2600]]){
  await page.evaluate(()=>{window.stats=[];window.timings=[]})
  if(k)await page.keyboard.down(k)
  await page.waitForTimeout(ms)
  if(k)await page.keyboard.up(k)
  console.log(name,await page.evaluate(()=>{
   const d=window.stats.slice(1),f=d.filter(x=>x.calls),dt=d.reduce((a,b)=>a+b.ms,0)
   const tail=d.map(x=>x.ms).sort((a,b)=>a-b)[Math.floor(.95*d.length)]
   const times=window.timings.sort((a,b)=>a-b)
   const mean=k=>Math.round(f.reduce((a,x)=>a+x[k],0)/f.length)
   return {gpuMs:times[times.length>>1]?.toFixed(2),gpuP95:times[Math.floor(times.length*.95)]?.toFixed(2),fps:Math.round(f.length*10000/dt)/10,p95ms:+tail?.toFixed(2),calls:mean('calls'),triangles:mean('tris'),released:document.querySelector('canvas').dataset.released,clock:document.getElementById('time').textContent,perf:document.getElementById('perf')?.textContent}
  }))
 }
 assert(!errors.length)
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,900));process.exitCode=1})
