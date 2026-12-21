const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({
  executablePath:process.env.CHROMIUM||'/usr/bin/chromium',
  args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']
 })
 try{
  const p=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  p.on('dialog',d=>d.accept())
  p.on('pageerror',e=>{console.error('PAGEERROR:',e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){console.error('CONSOLE:',m.text());errors.push(m.text())}})
  const shot=async name=>{await p.waitForTimeout(350);await p.screenshot({path:'/tmp/util-'+name+'.jpg',quality:90})}

  // 1. Test Career Corkboard & new Gas & Hazards contracts!
  await p.goto(process.argv[2]||'file://'+process.cwd()+'/play.html?physics=fast&stats=1')
  await p.waitForSelector('#board',{timeout:8000})
  await p.waitForSelector('#loading',{state:'hidden',timeout:15000})
  await p.click('#career')
  await p.waitForSelector('#hazardsBtn:not([hidden])')
  await p.click('#hazardsBtn')
  await p.waitForTimeout(300)
  const heading=await p.innerText('#brief h1')
  assert.match(heading,/Live Gas House/i)
  await shot('hazards-desk')

  // 2. Enter Live Gas House -> verify live utility HUD chips & X-Ray view!
  await p.click('#accept')
  await p.click('#begin',{timeout:55000})
  await p.waitForFunction(()=>Number(game.dataset.tick)>15,{timeout:15000})
  await p.waitForSelector('#utilities:not([hidden])')
  const utilText=await p.innerText('#utilities')
  assert.match(utilText,/GAS ISOLATE!/i)
  assert.match(utilText,/PWR ISOLATE!/i)
  assert.match(utilText,/H2O LIVE/i)
  // Toggle Utility X-Ray ON and walk forward toward the front utility wall of the house
  await p.keyboard.press('u')
  await p.keyboard.down('Shift')
  await p.keyboard.down('w')
  await p.waitForTimeout(1600)
  await p.keyboard.up('w')
  await p.keyboard.up('Shift')
  await shot('xray-house')

  // Strafe left to the kitchen gas/electric utility wall & fire Pulse Grenade without isolating -> MUST FAIL CONTRACT!
  await p.keyboard.press('5')
  await p.keyboard.down('Shift')
  await p.keyboard.down('a')
  await p.waitForTimeout(1600)
  await p.keyboard.up('a')
  await p.keyboard.up('Shift')
  await p.waitForTimeout(200)
  await p.mouse.down({button:'left'})
  await p.mouse.up({button:'left'})
  await p.waitForSelector('#failed:not([hidden])',{timeout:15000})
  const failHeading=await p.innerText('#failTitle')
  const failChecks=await p.innerText('#failChecklist')
  console.log('Contract Failed screen verified:',failHeading,'|',failChecks.replace(/\n/g,' '))
  assert.match(failChecks,/NOT ISOLATED/i)
  await shot('contract-failed')
  // Verify 1-click Retry resets cleanly!
  await p.click('#failRetry')
  await p.waitForSelector('#hud:not([hidden])',{timeout:10000})

  // 3. Open Career Shed (unserviced starter shed -> NO utility strip!) & test Sledgehammer Power Slam!
  await p.goto('file://'+process.cwd()+'/play.html?physics=fast&stats=1')
  await p.waitForSelector('#board',{timeout:8000})
  await p.waitForSelector('#loading',{state:'hidden',timeout:15000})
  await p.click('#career')
  await p.click('#jobs button:first-child')
  await p.click('#accept')
  await p.click('#begin',{timeout:55000})
  await p.waitForFunction(()=>Number(game.dataset.tick)>10,{timeout:15000})
  const shedHasUtilBar=await p.isVisible('#utilities')
  assert.equal(shedHasUtilBar,false,'Unserviced starter shed should NOT show gas/electric utility bar')
  await shot('shed-unserviced')

  // Charge a Sledgehammer Power Slam (RMB) right in front of the shed post!
  await p.mouse.down({button:'right'})
  await p.waitForTimeout(550)
  const charging=await p.evaluate(()=>document.getElementById('aim').classList.contains('charging'))
  assert(charging,'reticle should display Power Slam charge ring on RMB hold')
  await shot('power-slam-charge')
  await p.mouse.up({button:'right'})
  await p.waitForTimeout(550)
  // Second Power Slam guarantees breaking the structural post!
  await p.mouse.down({button:'right'})
  await p.waitForTimeout(500)
  await p.mouse.up({button:'right'})
  await p.waitForTimeout(600)
  const releasedAfterSlam=Number(await p.evaluate(()=>game.dataset.released||0))
  console.log('Released after Power Slam:',releasedAfterSlam)
  assert(releasedAfterSlam>=1,'Power Slam should break shed pieces')
  await shot('power-slam-hit')

  // Toss a Road Flare (T) and verify it renders cleanly!
  await p.keyboard.press('t')
  await p.waitForTimeout(450)
  await shot('flare-toss')

  // 4. Test Garage Propane Blitz (seed 5001) — live utilities + explosive fireball + shockwave!
  await p.goto('file://'+process.cwd()+'/play.html?office=career&ticket=5001&physics=fast&stats=1')
  await p.waitForSelector('#board',{timeout:8000})
  await p.waitForSelector('#loading',{state:'hidden',timeout:15000})
  await p.click('#accept')
  await p.click('#begin',{timeout:55000})
  await p.waitForFunction(()=>Number(game.dataset.tick)>10,{timeout:15000})
  // Fire a Pulse Grenade (key 5, included in Hazard contracts!) into the garage to trigger live utility blasts!
  await p.keyboard.press('5')
  await p.waitForTimeout(200)
  await p.mouse.down({button:'left'})
  await p.mouse.up({button:'left'})
  await p.waitForTimeout(950)
  await shot('garage-explosion')
  await p.waitForTimeout(700)
  const blastReleased=Number(await p.evaluate(()=>game.dataset.released||0))
  const simRate=Number(await p.evaluate(()=>game.dataset.simRate||0))
  console.log('Garage explosion released:',blastReleased,'simRate:',simRate)
  assert(blastReleased>5,'Explosive garage hit should release pieces')

  // 5. Test Free Play with Random Land & Building Seed (autumn farm + Barn Red palette!)
  await p.goto('file://'+process.cwd()+'/play.html?free=bungalow&seed=101&env=farm&physics=fast&stats=1')
  await p.waitForSelector('#begin',{timeout:55000})
  await p.click('#begin')
  await p.waitForFunction(()=>Number(game.dataset.tick)>15,{timeout:15000})
  await shot('varied-land-farm')

  assert.deepEqual(errors,[])
  console.log('Browser visual & interactive utility/feel check PASSED!')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
