const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const base=process.argv[2]||'http://localhost:8190/'
  for(const test of ['retry','missing','no-gl']){
   const p=await browser.newPage({viewport:{width:1366,height:768}})
   const errors=[],scripts=[]
   p.on('pageerror',error=>errors.push(error.message))
   p.on('request',req=>{if(/\.js($|\?)/.test(req.url()))scripts.push(req.url())})
   let tries=0
   await p.route(/-garden\.webp/,route=>{
    tries++
    return tries===1||test==='missing'?route.abort():route.continue()
   })
   if(test==='no-gl')await p.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
     return kind==='webgl2'?null:original.call(this,kind,...args)
    }
   })
   await p.goto(base+(test==='retry'?'?benchmark=collapse':'benchmark.html'))
   await p.waitForSelector('#copy',{timeout:100000})
   const text=await p.innerText('#complete')
   console.log(test,tries,text.replace(/\n/g,' '))
   assert.match(text,/861 pieces/i)
   assert.match(text,/300 steps/i)
   if(test!=='no-gl')assert.equal(tries,2)
   if(test==='retry')assert.match(text,/FPS/)
   else{
    assert.match(text,/physics only/i)
    assert.doesNotMatch(text,/FPS/i)
    if(test==='missing')assert.match(text,/garden.webp/i)
   }
   assert.equal(await p.evaluate(()=>localStorage.length),0)
   assert.deepEqual(scripts,[])
   assert.deepEqual(errors,[])
   await p.close()
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
