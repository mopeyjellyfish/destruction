const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
 try{
 const page=await browser.newPage({viewport:{width:1450,height:1010}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,500))})
 page.on('console',m=>{if(m.type()!=='log'){console.log(m.type(),m.text().slice(0,1200));if(m.type()==='error')errors.push(m.text())}})
 await page.goto(process.argv[2]||'file://'+process.cwd()+'/wall.html')
 if(!await page.locator('body.wallpage').count())await page.click('#loadWall')
 await page.waitForSelector('#viewport canvas',{timeout:15000})
 await page.evaluate(()=>document.fonts.ready)
 const snap=label=>page.screenshot({path:'/tmp/wall-'+label+'.jpg',quality:90})
 await snap('start')
 const results=require('../research/bay-results.json')
 const button=async s=>page.locator(s).click()
 for(const [i,test] of [[1,'stud'],[2,'stud'],[3,'pane'],[5,'rail']]){
  await button('#restore')
  await button('[data-aim="'+test+'"]')
  await page.selectOption('#loadMode',results[i].mode)
  await button('#fire')
  await page.waitForFunction(n=>+document.querySelector('#countLoose').textContent>=n,results[i].released,{timeout:20000})
  await button('#pauseSim')
  console.log(test,i,await page.innerText('#wallResult'))
  assert.equal(+await page.innerText('#countLoose'),results[i].released)
  await snap(i)
  const tm=await page.innerText('#clock')
  await button('#stepSim')
  assert.notEqual(await page.innerText('#clock'),tm)
 }
 await button('#restore')
 assert.equal(+await page.innerText('#countLoose'),0)
 for(const v of ['Frame','Sheets','Kitchen','Front']){
  await button('[data-layer="'+v+'"]')
  await snap(v)
 }
 await page.locator('#viewport canvas').click({position:{x:380,y:210}})
 console.log('target',await page.innerText('#point'))
 for(const width of [768,390,320]){
  await page.setViewportSize({width,height:810})
  if(width===390)await snap('phone')
  assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth+1))
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
})()
