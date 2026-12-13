import {select} from './desk.mjs'
const query=new URLSearchParams(location.search)
if(query.get('crew')==='join')import('./crew.mjs').then(({joinCrew})=>joinCrew())
else if(query.get('benchmark')==='collapse'){
 import('./benchmark.mjs').then(({benchmark})=>benchmark()).catch(error=>{
  document.getElementById('message').textContent='Could not start the benchmark · '+error.message
  console.error(error)
 })
}
else select(query,async options=>{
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
