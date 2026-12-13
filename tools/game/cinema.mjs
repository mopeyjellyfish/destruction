// Controls live outside the canvas. Only the rendered site enters the film.
export function cinema(canvas,view,change,getScene,fmt,audio,getFrame){
 const $=id=>document.getElementById(id)
 const controls=$('cinema'),timeline=$('scrub'),save=$('saveFilm'),record=$('recordFilm')
 const supported=!!canvas.captureStream&&!!window.MediaRecorder
 const mime=supported&&['video/webm;codecs=vp9','video/webm;codecs=vp8','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 record.hidden=!mime
 let paused=false,done=false,session=null,download
 function message(label){$('filmNote').textContent=label}
 function playing(run){
  paused=!run
  if(run)audio.start()
  else audio.stop()
  $('playFilm').textContent=run?'Pause':done?'Replay':'Play'
 }
 function restart(){
  getScene().replay.start($('spanFilm').value==='all')
  done=false;view.cut=true;view.angle=$('angle').value
  playing(true)
 }
 function open(){
  const scene=getScene()
  if(!scene.replay.ready)return
  view.survey=false;scene.scan(false)
  message('');restart()
  controls.hidden=false;change('cinema')
 }
 function stop(discard=false){
  const s=session
  if(!s)return
  s.discard=discard
  if(s.recorder.state!=='inactive')s.recorder.stop()
  for(const t of s.stream.getTracks())t.stop()
  for(const el of controls.querySelectorAll('select,input,#playFilm'))el.disabled=false
  record.textContent='Export video'
  session=null
 }
 function revoke(){
  if(download)URL.revokeObjectURL(download)
  download=null;save.hidden=true;save.removeAttribute('href')
 }
 function close(){
  stop(true);revoke();audio.stop()
  view.clip=null;view.cut=true;getScene().restore(getFrame())
  controls.hidden=true;change('complete')
 }
 function toggle(){
  if(session)return
  if(done)restart()
  else playing(paused)
 }
 function seek(value){
  if(session)return
  getScene().replay.seek(value)
  view.cut=true;done=false
  playing(!paused)
 }
 function advance(dt){
  const step=paused?0:dt*Number($('rate').value)
  const clip=getScene().replay.advance(step)
  if(clip.done&&!done){
   done=true;playing(false)
   if(session)stop()
  }
  timeline.value=Math.round(clip.progress*10000)
  $('timeFilm').textContent=fmt(clip.elapsed)+' / '+fmt(clip.duration)
  return {...clip,step}
 }
 function key(k){
  if(k==='escape')close()
  else if(k===' ')toggle()
  else if(!session){
   if(k==='arrowright'||k==='arrowleft'){
    const clip=view.clip
    if(clip)seek(clip.progress+(k==='arrowright'?120:-120)/clip.duration)
   }
   if(k==='c'){
    const el=$('angle')
    el.selectedIndex=(el.selectedIndex+1)%el.options.length
    el.onchange()
   }
  }
 }
 record.onclick=()=>{
  if(session){stop(true);message('Cancelled');return}
  revoke()
  let stream
  try{
   stream=canvas.captureStream(30)
   audio.start()
   const track=audio.recordTrack()
   if(track)stream.addTrack(track)
   const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:7500000})
   const parts=[],s=session={recorder,stream,discard:false}
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
   recorder.onstop=()=>{
    if(s.discard||controls.hidden)return
    if(!parts.length){message('No video available');return}
    const file=new Blob(parts,{type:recorder.mimeType||mime})
    save.href=download=URL.createObjectURL(file)
    save.download='lowline-'+Date.now()+(file.type.includes('mp4')?'.mp4':'.webm')
    save.textContent='Save video · '+(file.size/1048576).toFixed(1)+' MB'
    save.hidden=false;message('')
   }
   recorder.onerror=()=>{stop(true);message('Recording failed')}
   for(const el of controls.querySelectorAll('select,input,#playFilm'))el.disabled=true
   restart()
   record.textContent='Cancel export'
   message('Recording · keep tab visible')
   recorder.start(1000)
  }catch{
   stop(true)
   for(const t of stream?.getTracks()||[])t.stop()
   message('Video unavailable in this browser')
  }
 }
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session){stop(true);message('Export cancelled · tab hidden');playing(false)}
 })
 $('spanFilm').onchange=restart
 $('angle').onchange=()=>{view.angle=$('angle').value;view.cut=true}
 timeline.oninput=()=>seek(timeline.value/10000)
 $('playFilm').onclick=toggle
 $('reel').onclick=open
 $('endReel').onclick=close
 return {key,advance}
}
