const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--no-sandbox']})
try{
const page=await b.newPage({viewport:{width:1400,height:990}})
const errors=[]
page.on('pageerror',e=>errors.push(e.message))
page.on('console',m=>{if(m.type()==='info')console.log(m.text());if(m.type()==='error')errors.push(m.text())})
await page.goto('file://'+process.cwd()+'/LOWLINE.html')
await page.evaluate(()=>document.fonts.ready)
await page.emulateMedia({media:'print'})
console.log(await page.evaluate(()=>[...document.querySelectorAll("section")].map(s=>[s.id,s.offsetHeight,s.scrollHeight,s.getBoundingClientRect().bottom-s.querySelector("footer").getBoundingClientRect().bottom])))
await page.pdf({path:'LOWLINE.pdf',preferCSSPageSize:true,printBackground:true})
assert(await page.evaluate(()=>[...document.querySelectorAll('section')].every(s=>s.scrollHeight<=s.offsetHeight)))
await page.emulateMedia({media:'screen'})
for(const i of [0,2,3,1]){
 await page.click('[data-view="'+i+'"]')
 assert(await page.evaluate(async()=>{await document.querySelector('#shot').decode();return document.querySelector('#shot').naturalWidth===1920}))
}
await page.click('#lines');await page.click('#lines')
await page.click('[href="#controls"]');await page.click('#start')
await page.waitForSelector('canvas',{timeout:5000})
await page.keyboard.down('k');await page.waitForTimeout(550);await page.keyboard.up('k')
await page.keyboard.down('j');await page.waitForTimeout(500);await page.keyboard.up('j')
await page.waitForTimeout(140);assert.equal(await page.locator('#lab.live canvas').count(),1)
await page.click('#reset')
await page.focus('#slider');await page.keyboard.press('End')
assert.match(await page.innerText('#verdict'),/Clear/)
await page.click('#cards label:first-child')
await page.click('[data-state=done]');assert.equal(await page.locator('#cards label').count(),1)
await page.click('#cards label:first-child')
await page.click('[data-state=all]');assert.equal(await page.locator('#cards label').count(),12)
const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#export')])
await dl.saveAs('LOWLINE-tasks.csv')
await page.click('#choices label:has-text("Native desktop")')
assert.equal(await page.locator('#choices input:checked').first().inputValue(),'Native desktop')
for(const width of [1024,768,390,320]){
 await page.setViewportSize({width,height:800})
 assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('section')].filter(s=>s.scrollWidth>s.offsetWidth+1).map(s=>[s.id,s.scrollWidth])),[])
}
console.log({errors});assert.equal(errors.length,0)
}finally{await b.close()}
})()
