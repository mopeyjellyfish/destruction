const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 const viewport={width:1320,height:816}
 const recordVideo=process.env.CAPTURE?{dir:'/tmp/treevid15',size:viewport}:undefined
 const p=await browser.newPage({viewport,recordVideo}),errors=[]
 try{
  p.on('pageerror',e=>{console.log(e.message.slice(0,240));errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,450));errors.push(1)}})
  const snap=async label=>{
   console.log(label,await p.evaluate(()=>[game.dataset.target,game.dataset.released,feedback.textContent]))
   if(!recordVideo)await p.screenshot({path:'/tmp/tree-'+label+'.jpg',quality:92})
  }
  const move=(x,y=0)=>p.evaluate(([movementX,movementY])=>document.getElementById('game').dispatchEvent(new MouseEvent('mousemove',{bubbles:true,movementX,movementY})),[x,y])
  const wait=t=>p.waitForTimeout(t)
  const url=new URL(process.argv[2]||'file://'+process.cwd()+'/play.html?physics=fast&quality=balanced')
  url.searchParams.set('start','tree')
  await p.goto(url.href);await p.click('#begin',{timeout:60000})
  await wait(680);await snap('guide')
  if(process.env.OVERVIEW){
   await p.keyboard.down('s');await wait(3300);await p.keyboard.up('s')
   for(let i=0;i<4;i++)await move(0,-94)
   await wait(550);await snap('wide');return
  }
  for(let n=0;n<3;n++){
   await p.mouse.down()
   for(let i=0;i<14;i++){await move(n===2?11:-10,n===0?7:0);await wait(50)}
   await wait(n===2?550:680)
   if(n!==2)await snap('stroke'+n)
   await p.mouse.up()
   if(n===1&&process.env.RESTORE){
    await p.keyboard.press('p')
    await p.waitForFunction(()=>localStorage.getItem('lowline-sample-tree'))
    await p.reload();await p.click('#continue',{timeout:60000})
   }
   if(n!==2){await wait(540);await snap('step'+n)}
  }
  await p.keyboard.down('s')
  await wait(550)
  for(let i=0;i<9;i++){await move(32,-33);await wait(34)}
  await p.keyboard.up('s')
  await snap('fall')
  await wait(2800);await snap('damage')
  assert(+(await p.locator('#game').getAttribute('data-released'))>4)
  assert.deepEqual(errors,[])
 }finally{await p.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
