const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
const errors=[]
try{
 let [p,d]=await Promise.all([b.newPage({viewport:{width:1050,height:690}}),b.newPage()])
 const base=process.argv[2]||'file://'+process.cwd()+'/play.html'
 for(const pg of [p,d]){
  pg.setDefaultTimeout(45000)
  pg.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.stack.slice(0,300))})
  pg.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text().slice(0,140))})
 }
 await Promise.all([p.goto(base+'?office=career&ticket=4000&physics=fast&stats=1'),d.goto(base+'?crew=join')])
 await p.click('#accept')
 await p.click('#start .crewHost')
 // The guest may replace a stale invitation without refreshing the page.
 await p.waitForSelector('#crewOut')
 await d.fill('#crewIn',await p.inputValue('#crewOut'))
 await d.click('#crewApply')
 await d.click('#crewRetry')
 assert.equal(await d.inputValue('#crewIn'),'')
 // Generate a new offer too. Reusing a discarded offer can leave the
 // peer negotiating with the old answer on the same ICE credentials.
 await p.click('#crewCancel')
 await p.click('#start .crewHost')
 async function pair(){
  for(const [a,z] of [[p,d],[d,p]]){
   await a.waitForSelector('#crewOut')
   await z.fill('#crewIn',await a.inputValue('#crewOut'))
   await z.click('#crewApply')
   // Pairing codes stay in memory between the two test pages.
  }
  await p.click('#crewDone')
 }
 await pair()
 await p.click('#begin')
 await d.waitForFunction(()=>document.querySelector('#linkState').textContent.includes('Live'))
 await d.click('#game')
 await d.keyboard.down('w')
 await d.waitForFunction(()=>+game.dataset.x>7.22)
 await d.keyboard.up('w')
 assert.equal(await p.evaluate(()=>+game.dataset.x),7.15)
 await d.mouse.down()
 await p.waitForFunction(()=>+game.dataset.released===1)
 await d.mouse.up()
 await d.waitForFunction(()=>+game.dataset.released===1)
 console.log('one door down',await d.evaluate(()=>({...game.dataset})))
 await p.keyboard.press('p')
 await d.waitForFunction(()=>document.querySelector('#feedback').textContent.includes('menu'))
 await d.close()
 await p.waitForFunction(()=>document.querySelector('#menu .crewHost').textContent==='Co-op')
 d=await b.newPage()
 d.on('pageerror',e=>errors.push(e.message))
 await d.goto(base+'?crew=join')
 await p.click('#menu .crewHost')
 await pair()
 await d.waitForFunction(()=>+game.dataset.released===1)
 assert.equal(await d.getAttribute('#game','data-crew'),'2')
 await p.click('#resume')
 await p.mouse.down()
 await p.waitForFunction(()=>+game.dataset.released>=2)
 await p.mouse.up()
 await p.waitForSelector('#complete')
 await d.waitForFunction(()=>document.querySelector('#linkState').textContent.includes('complete'))
 assert.match(await p.innerText('#receipt'),/Crew bonus/i)
 console.log(await p.innerText('#receipt'))
 assert.equal(await d.evaluate(()=>localStorage.getItem('lowline-career-1')),null)
 await p.click('#reel')
 await p.selectOption('#spanFilm','all')
 await p.click('#playFilm')
 await p.selectOption('#angle','detail')
 await p.evaluate(()=>{scrub.value=6000;scrub.dispatchEvent(new Event('input'))})
 await p.waitForTimeout(400)
 await p.click('#endReel')
 await p.waitForSelector('#complete')
 assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
