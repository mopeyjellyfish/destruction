const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const {adaptive,tiers}=await import('./quality.mjs')
 const a=adaptive(()=>{})
 let t=1
 for(let i=0;i<75;i++)a.sample(t+=50)
 assert.equal(a.tier,'performance')
 assert(a.pixels<tiers.performance.pixels)
 for(let i=0;i<4800;i++)a.sample(t+=16.67)
 assert.equal(a.tier,'balanced')
 assert.equal(a.pixels,tiers.balanced.pixels)
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 const errors=[]
 try{
  const p=await b.newPage({viewport:{width:1512,height:982},deviceScaleFactor:2})
  p.on('pageerror',err=>errors.push(err.message.slice(0,300)))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
  const url=process.argv[2]||'file://'+process.cwd()+'/play.html?sandbox=1'
  await p.goto(url)
  await p.click('#begin')
  await p.keyboard.press('g')
  await p.waitForFunction(()=>document.querySelector('#perf').textContent.includes('FPS'))
  for(const tier of ['performance','high','balanced','auto','performance']){
   await p.keyboard.press('p');await p.selectOption('#quality',tier)
   // Auto starts with Balanced, then can downscale once frames are sampled.
   const initial=await p.locator('canvas').evaluate(c=>c.width*c.height)
   const target=(tiers[tier]||tiers.balanced).pixels
   assert(initial>=target*.99&&initial<=target)
   await p.click('#resume')
   await p.keyboard.down('w');await p.waitForTimeout(550);await p.keyboard.up('w')
   const [w,h]=await p.locator('canvas').evaluate(c=>[c.width,c.height])
   console.log(tier,w,h)
   assert(w*h<=(tiers[tier]||tiers.balanced).pixels)
   assert(w*h>=(tier==='auto'?390000:target)*.99)
   await p.screenshot({path:'/tmp/ll-'+tier+'.jpg',quality:88,scale:'css'})
  }
  await p.reload();await p.waitForSelector('#begin')
  assert.equal(await p.inputValue('#quality'),'performance')
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
