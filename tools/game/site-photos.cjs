// Capture each playable level using its actual inspection camera.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
;(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const p=await browser.newPage({viewport:{width:1664,height:936}})
  p.on('pageerror',e=>console.log(e.message.slice(0,350)))
  const {jobs}=await import('./career.mjs')
  for(const {id} of jobs){
   if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
   await p.goto('file://'+process.cwd()+'/play.html?quality=high&physics=fast&free='+id)
   await p.waitForSelector('#begin',{timeout:45000})
   await p.addStyleTag({content:'.screen,.wash{display:none!important}'})
   await p.waitForTimeout(600)
   const path='assets/office/'+id+'.webp'
   await p.screenshot({path:'/tmp/lowline-'+id+'.png'})
   execFileSync('magick',['/tmp/lowline-'+id+'.png','-resize','768x432','-quality','83',path])
   console.log(id)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
