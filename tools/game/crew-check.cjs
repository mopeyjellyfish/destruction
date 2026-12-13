const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
try{
 const [p,d]=await Promise.all([b.newPage({viewport:{width:1050,height:690}}),b.newPage()])
 const base=process.argv[2]||'file://'+process.cwd()+'/play.html'
 for(const pg of [p,d]){
  pg.setDefaultTimeout(45000)
  pg.on('pageerror',e=>console.log('ERROR',e.stack.slice(0,300)))
  pg.on('console',m=>{if(m.type()==='error')console.log('ERROR',m.text().slice(0,140))})
 }
 await Promise.all([p.goto(base+'?sandbox=1&physics=fast&stats=1'),d.goto(base+'?crew=join')])
 await p.click('#start .crewHost')
 await d.selectOption('#crewRole','drive')
 for(const [a,z] of [[p,d],[d,p]]){
  await a.waitForSelector('#crewOut')
  await z.fill('#crewIn',await a.inputValue('#crewOut'))
  await z.click('#crewApply')
  // Pairing codes stay in memory between the two test pages.
 }
 await p.click('#crewDone')
 await p.click('#begin')
 await d.waitForFunction(()=>document.querySelector('video').videoWidth>0)
 await p.waitForFunction(()=>+game.dataset.tick>15)
 const x=await p.evaluate(()=>+game.dataset.x)
 await d.keyboard.down('w')
 await p.waitForFunction(x=>+game.dataset.x>x+.55,x)
 await d.keyboard.up('w')
 await p.mouse.down();await p.waitForFunction(()=>+game.dataset.swing>3);await p.mouse.up()
 console.log('driver moved, operator swung',await d.innerText('#linkState'))
 await d.close();await p.waitForTimeout(3550)
 assert.equal(await p.innerText('#start .crewHost'),'Co-op')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
