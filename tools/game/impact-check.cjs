const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
;(async()=>{
 const {parked}=await import('./site.mjs')
 const url=process.argv[2]||'file://'+process.cwd()+'/play.html?sandbox=1&physics=fast&stats=1'
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
 const errors=[]
 const poses={sds:[9.45,.225,6.04,0,-.228],diagonal:[5.18,0,3.66,0,-.23],collapse:[9.31,.225,6.102,0,-.1999],fiber:[8.97,.225,1.2,Math.PI,-.25],brick:[9.45,.225,6.04,0,-.228],post:[5.18,0,3.54,0,-.23],panel:[6.84,0,4.575,0,-.63],recip:[6.95,0,4.575,0,-.615],chain:[6.84,0,4.575,0,-.606],close:[7.42,0,5.026,0,-1.097],wall:[8.97,.225,1.2,Math.PI,-.25],door:[6.69,0,5.19,0,-.45],stud:[6.68,0,1.4,0,-.25],layers:[6.67,0,1.2,0,-.25]}
 for(const name of (process.argv[3]||'wall,door,stud,layers,panel,recip,chain,close,post').split(',')){
  const page=await b.newPage({viewport:{width:1300,height:816}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,500)))
  page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));errors.push(m.text().slice(0,500))}})
  const [x,y,z,yaw,pitch]=poses[name]
  const state={m:parked('excavator'),pieces:[],wear:[],ties:[],length:require('../../assets/level.json').nodes.length,tick:0,site:{p:{x,y,z,yaw,pitch}}}
  // Pre-damage alternating joints around one course. The shot begins
  // with the shaft still standing, before a player removes one more brick.
  if(name==='collapse'){
   const nodes=require('../../assets/level.json').nodes
   state.pieces=[1,8,7,5,3].map((n,i)=>[nodes.findIndex(u=>u.id==='clay18_'+n),10.6+i*.24,.27,5,0,0,0,1,false])
  }
  await page.addInitScript(save=>{
   if(!localStorage.getItem('lowline-walk-1'))localStorage.setItem('lowline-walk-1',JSON.stringify(save))
  },state)
  if(process.env.CAPTURE)await page.addInitScript(()=>{
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(dest,...args){
    if(dest===this.context.destination){
     window.sound=this.context.createMediaStreamDestination()
     connect.call(this,window.sound)
    }
    return connect.call(this,dest,...args)
   }
  })
  await page.goto(url);await page.click('#continue',{timeout:60000})
  const get=()=>page.locator('#game').evaluate(el=>({...el.dataset}))
  const snap=async label=>{
   const d=await get()
   console.log(name,label,d.target,d.hardware,d.released,d.swing)
   await page.screenshot({path:'/tmp/hit-'+name+'-'+label+'.jpg',quality:94})
  }
  await page.waitForFunction(()=>+document.querySelector('#game').dataset.tick>12)
  const drag=name==='post'||name==='diagonal'
  const saw=drag||['recip','chain','close'].includes(name)
  if(name==='sds'){await page.keyboard.press('4');await page.waitForTimeout(380)}
  if(saw){
   await page.keyboard.press(name==='recip'||name==='diagonal'?'2':'3')
   await page.waitForTimeout(360)
  }
  await snap('before')
  if(process.env.CAPTURE){
   await page.evaluate(()=>{
    const stream=document.querySelector('#game').captureStream(60)
    if(window.sound)stream.addTrack(window.sound.stream.getAudioTracks()[0])
    const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus',videoBitsPerSecond:7300000})
    window.chunks=[];window.rec=rec
    rec.ondataavailable=e=>window.chunks.push(e.data)
    rec.start()
   })
   await page.waitForTimeout(600)
  }
  if(saw){
   if(name==='recip'){
    await page.mouse.down({button:'right'});await page.waitForTimeout(380);await snap('turn')
   }
   const guide=await page.locator('#aim').evaluate(a=>parseFloat(a.style.getPropertyValue('--blade')))
   assert(Math.abs(guide-(name==='recip'?0:-90))<1)
   await page.mouse.down();await page.waitForTimeout(348)
   if(drag){
    const [dx,dy]=name==='post'?[6,0]:[-6,-3]
    for(let i=0;i<19;i++){
     await page.evaluate(([movementX,movementY])=>document.querySelector('#game').dispatchEvent(
      new MouseEvent('mousemove',{movementX,movementY,buttons:1,bubbles:true})),[dx,dy])
     await page.waitForTimeout(40)
     if(i===7)await snap('cut')
    }
   }else await snap('cut')
   await page.waitForTimeout(drag?720:724);await page.mouse.up()
   if(name==='recip')await page.mouse.up({button:'right'})
   await page.waitForTimeout(drag?1850:510)
   await snap('after')
  }else if(name==='sds'){
   await page.mouse.down();await page.waitForTimeout(240);await snap('chip')
   await page.waitForFunction(()=>+document.querySelector('#game').dataset.released>=2,{},{timeout:5000})
   await page.mouse.up();await page.waitForTimeout(1200);await snap('after')
  }else{
  await page.mouse.down();await page.mouse.up()
  await page.waitForFunction(()=>document.querySelector('#game').dataset.hit==='true')
  await page.waitForTimeout(765)
  await snap('after')
  }
  if(name==='fiber'){
   assert.equal((await get()).target,'batt')
   await page.mouse.down();await page.mouse.up();await page.waitForTimeout(1020);await snap('pressed')
   assert.equal((await get()).target,'batt')
   await page.mouse.down();await page.mouse.up();await page.waitForTimeout(1070);await snap('torn')
   assert.equal((await get()).target,'osb')
  }
  if(name==='brick'||name==='collapse'){
   await page.mouse.down();await page.waitForTimeout(1850);await page.mouse.up()
   if(name==='collapse'){
    await page.keyboard.down('s');await page.waitForTimeout(610);await page.keyboard.up('s')
    await page.waitForTimeout(2860)
   }
   await snap('deep')
   const released=+(await get()).released
   if(name==='collapse')assert(released>400)
   else assert.equal(released,1)
  }
  if(name==='wall')assert.notEqual((await get()).target,'gypsum')
  if(process.env.CAPTURE){
   if(name==='wall'||name==='panel'){
    await page.mouse.down();await page.waitForTimeout(2300);await page.mouse.up()
   }
   await page.waitForTimeout(600)
   const clip=await page.evaluate(()=>new Promise(resolve=>{
    window.rec.onstop=()=>{
     const r=new FileReader()
     r.onload=()=>resolve(r.result.split(',')[1])
     r.readAsDataURL(new Blob(window.chunks))
    }
    window.rec.stop()
   }))
   fs.writeFileSync('/tmp/alder-'+name+'.webm',Buffer.from(clip,'base64'))
  }
  if(name==='layers'||name==='stud'){
   await page.mouse.down();await page.waitForTimeout(name==='layers'?5200:8500);await page.mouse.up()
   await page.waitForTimeout(900);await snap('deep')
  }
  await page.keyboard.press('p');await page.waitForFunction(()=>document.getElementById('saved').textContent.includes('saved'))
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('lowline-walk-1')))
  assert(saved.site.cuts.length>0)
  if(name==='sds'){
   assert(saved.site.splits[0].plane.brick)
   assert.equal(saved.pieces.length,2)
   await page.reload();await page.click('#continue');await page.waitForTimeout(840);await snap('resume')
  }
  if(saw){
   const slots=saved.site.cuts.flatMap(([,m])=>m).filter(m=>m[5]===4)
   const split=saved.site.splits?.[0]
   if(drag||name==='chain'||name==='close'){
    assert(split)
    if(drag)assert.equal(Math.abs(split.plane.n[0])>.15,name==='diagonal')
    assert.equal(split.plane.axis,1)
    assert(split.bounds.every(b=>b.size[1]>.05))
    console.log('section heights',split.bounds.map(b=>b.size[1]))
    assert(saved.pieces.some(([i])=>i===split.id))
    assert(!saved.pieces.some(([i])=>i===split.base))
    await page.reload();await page.click('#continue');await page.waitForTimeout(810);await snap('resume')
   }else{
    assert(slots.length>0)
    console.log('kerfs',slots.length,slots[0])
    assert.equal(Math.abs(Math.sin(slots[0][8]))>.707,name==='recip')
   }
  }
  if(name==='door'){
   const d=Object.values(saved.site.doors)[0]
   console.log(d);assert(d.angle>.25)
   await page.reload();await page.click('#continue');await page.waitForTimeout(470);await snap('resume')
  }
  await page.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
