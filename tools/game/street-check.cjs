const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const page=await browser.newPage({viewport:{width:1560,height:960}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,480)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,480))})
  const snap=async name=>{
   await page.waitForTimeout(500)
   await page.screenshot({path:'/tmp/alder-'+name+'.jpg',quality:95})
   console.log(name,await page.locator('#game').evaluate(c=>[c.dataset.view,c.dataset.x,c.dataset.z]))
  }
  const url=new URL(process.argv[2]||'file://'+process.cwd()+'/play.html?sandbox=1&physics=fast&quality=high')
  url.searchParams.set('stats','1')
  await page.goto(url.href)
  await page.addStyleTag({content:'#perf {visibility:hidden}'})
  await page.waitForSelector('#begin',{timeout:60000})
  await snap('title')
  await page.click('#begin')
  await snap('front')
  const turn=async(x,y=0)=>{
   await page.evaluate(([x,y])=>{
    const n=Math.ceil(Math.max(Math.abs(x),Math.abs(y))/112)
    for(let i=0;i<n;i++)document.querySelector('#game').dispatchEvent(new MouseEvent('mousemove',{movementX:Math.round(x/n),movementY:Math.round(y/n)}))
   },[x,y])
   await page.waitForTimeout(270)
  }
  await turn(1142)
  await page.keyboard.down('w')
  await page.waitForFunction(()=>Number(document.querySelector('#game').dataset.x)<-7.05,null,{timeout:11000})
  await page.keyboard.up('w')
  await snap('sidewalk')
  await turn(477,94)
  await snap('street')
  await turn(5,274)
  await snap('asphalt')
  await turn(611,-255)
  await snap('apron')
  await page.keyboard.press('f')
  await snap('survey')
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
