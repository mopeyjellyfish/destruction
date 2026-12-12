const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),fs=require('node:fs')
const trials=require('../research/bay-results.json')
const rows=['No load · 60 s','Stud · pull','Stud · strike','Pane · strike','Between studs · strike','Rail · strike','Rail · harder strike','Stud · harder pull']
const notes=['No spontaneous release','Skin and battens only','Stud, sheathing and gypsum released','20 glass sectors released','Different pattern, no stud released','Cupboard, rail and six mugs released','Four battens and eight drywall pieces','OSB released, stud stayed attached']
const data=rows.map((name,i)=>{
 const q=trials[i]
 return '<tr>'+[name,q.power.toFixed(2)+'×',q.first?'Tick '+q.first:'—',q.broken,q.released,notes[i]].map(x=>'<td>'+x+'</td>').join('')+'</tr>'
}).join('')
const css=fs.readFileSync('wall.html','utf8').split('<style>')[1].split('</style>')[0]
const src=fs.readFileSync('research/fracture.html','utf8').replace('/*STYLE*/',()=>css).replace('<!--RESULTS-->',()=>data)
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
 try{
 const page=await browser.newPage()
 await page.goto('file://'+process.cwd()+'/research/fracture.html')
 await page.setContent(src)
 await page.emulateMedia({media:'print'})
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))})
 const pads=await page.evaluate(()=>[...document.querySelectorAll('section')].map(s=>Math.round(s.getBoundingClientRect().bottom-s.querySelector('footer').getBoundingClientRect().bottom)))
 console.log('Footer clearance',pads)
 await page.pdf({path:'fracture.pdf',preferCSSPageSize:true,printBackground:true})
 assert(pads.every(x=>x>10),'Layout overflow')
 }finally{await browser.close()}
})()
