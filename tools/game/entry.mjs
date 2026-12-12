import {select} from './desk.mjs'
select(new URLSearchParams(location.search),async options=>{
 const message=document.getElementById('message')
 message.textContent='Preparing '+((options.job||options.free)?.name||'Alder Lane')+'…'
 try{
  const {launch}=await import('./main.mjs')
  launch(options)
 }catch(error){
  message.textContent='Could not load the site. Reload to try again.'
  console.error(error)
 }
})
