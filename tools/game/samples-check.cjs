const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const p=await browser.newPage({viewport:{width:1060,height:680}}),errors=[]
  p.on('pageerror',e=>errors.push(e.message.slice(0,300)))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
  for(const start of ['beam','chimney','wall']){
   const url=new URL(process.argv[2]||'file://'+process.cwd()+'/play.html?physics=fast&quality=auto&v=14')
   url.searchParams.set('start',start)
   await p.goto(url.href)
   await p.click('#begin',{timeout:60000})
   if(start==='chimney')await p.keyboard.press('4')
   const target=start==='beam'?'stud':start==='chimney'?'brick':'gypsum'
   await p.waitForFunction(t=>document.getElementById('game').dataset.target===t,target)
   await p.mouse.down()
   if(start==='beam'){
    await p.waitForTimeout(760)
    assert.equal(+(await p.locator('#game').getAttribute('data-released')),0)
    await p.locator('#game').dispatchEvent('mousemove',{movementX:118,movementY:-29,buttons:1})
   }
   await p.waitForFunction(t=>t==='gypsum'?document.querySelector('#game').dataset.target==='batt':
    +document.querySelector('#game').dataset.released>=(t==='brick'?2:1),target)
   await p.mouse.up()
   await p.keyboard.press('p')
   await p.waitForFunction(key=>localStorage.getItem(key)!==null,'lowline-sample-'+start)
   assert.equal(await p.evaluate(()=>localStorage.getItem('lowline-walk-1')),null)
   console.log(start,'loaded, hit and saved')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
