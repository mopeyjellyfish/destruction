// Direct pairing with no signalling service. Send only gameplay state
// for two operators, or the canvas for the shared driver seat.
import {publish,receiver} from './crew-wire.mjs'
import {controls} from './partner.mjs'
const $=id=>document.getElementById(id)
const drive=['w','a','s','d','shift']
const info=text=>$('crewInfo').textContent=text
async function describe(pc,kind){
 const desc=kind==='offer'?await pc.createOffer():await pc.createAnswer()
 await pc.setLocalDescription(desc)
 if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
  const timeout=setTimeout(resolve,6500)
  pc.onicegatheringstatechange=()=>{
   if(pc.iceGatheringState==='complete'){clearTimeout(timeout);resolve()}
  }
 })
 if(!pc.localDescription?.sdp.includes('a=candidate:'))throw Error('no-route')
 return btoa(pc.localDescription.sdp)
}
function remote(type){
 const code=$('crewIn').value.trim()
 if(code.length>40000)throw Error()
 const sdp=atob(code)
 if(!sdp.startsWith('v=0')||sdp.includes('m=audio'))throw Error()
 return {type,sdp}
}
function setup(guest){
 const box=document.createElement('dialog')
 box.id='crewBox'
 box.innerHTML=`<div class="tag">LOWLINE · Two-person crew</div>
  <h2>${guest?'Join a crew':'Invite a teammate'}</h2>
  <p>Work side by side with separate tools and machines, or share one seat with a driver. Career progress stays with the host.</p>
  ${guest?'<label><select id="crewRole"><option value="work">Independent operator</option><option value="drive">Shared driver · WASD + Shift</option></select></label>':''}
  <p class="small">Use a trusted local network. Pairing codes contain connection details. Share privately with one teammate.</p>
  <p id="crewInfo" role="status"></p>
  <div id="crewPair">
   <label id="crewOutput" hidden> <span id="crewLabel"></span>
    <textarea readonly id="crewOut" rows="2" spellcheck="false"></textarea></label>
   <button id="crewCopy" hidden>Copy code</button>
   <label id="crewInput">Paste the ${guest?'invite':'reply'} code
   <textarea id="crewIn" rows="2" maxlength="40000" spellcheck="false"></textarea></label>
   <button class="primary" id="crewApply">${guest?'Create reply':'Connect'}</button>
  </div>
  <div class="btns"><button id="crewCancel">${guest?'Leave crew':'Disconnect'}</button><button id="crewRetry" hidden>${guest?'Use new invite':'New invite'}</button><button id="crewDone" hidden>Return to game</button></div>`
 document.body.append(box)
 $('crewCopy').onclick=async()=>{
  $('crewOut').select()
  try{await navigator.clipboard.writeText($('crewOut').value);$('crewCopy').textContent='Copied'}
  catch{info('Copy the selected code to your teammate.')}
 }
 $('crewDone').onclick=()=>box.close()
 box.oncancel=e=>{e.preventDefault();if(!$('crewDone').hidden)box.close();else $('crewCancel').click()}
 return box
}
function code(text,label){
 $('crewLabel').textContent=label;$('crewOut').value=text
 $('crewCopy').hidden=$('crewOutput').hidden=false
 $('crewCopy').textContent='Copy code'
}
export function hostCrew(canvas,onKeys,send,recipe){
 const box=setup(false)
 let pc,stream,channel,last=0,role,ready=false,behind=false
 function close(){
  if(ready)send('partner',{leave:true})
  $('crewRetry').hidden=true;$('crewApply').disabled=false
  role=null;ready=behind=false
  onKeys([]);last=0
  const old=channel;channel=null;old?.close()
  stream?.getTracks().forEach(t=>t.stop());stream=null
  pc?.close();pc=null
  for(const b of document.querySelectorAll('.crewHost'))b.textContent='Co-op'
  $('crewIn').value=$('crewOut').value=''
  box.close()
 }
 $('crewCancel').onclick=close
 window.addEventListener('pagehide',close)
 $('crewRetry').onclick=()=>{close();invitePlayer()}
 for(const button of document.querySelectorAll('.crewHost'))button.onclick=invitePlayer
 async function invitePlayer(){
  box.showModal()
  if(pc)return
  $('crewPair').hidden=$('crewDone').hidden=true
  $('crewOutput').hidden=$('crewCopy').hidden=true
  info('Preparing invite…')
  try{
   const conn=pc=new RTCPeerConnection({iceServers:[]})
   const sender=conn.addTransceiver('video',{direction:'sendonly'}).sender
   const link=channel=conn.createDataChannel(recipe?'operators':'driver')
   link.onmessage=e=>{
    if(link!==channel||typeof e.data!=='string')return
    if(e.data==='leave'){close();return}
    if(!role&&(e.data==='work'||e.data==='drive')){
     $('crewRetry').hidden=true
     role=recipe?e.data:'drive'
     const name=role==='work'?'Operator':'Driver'
     info(role==='work'?'Connected · Loading the second operator’s site…':name+' connected. Return to the game to start.')
     $('crewPair').hidden=true;$('crewDone').hidden=false
     for(const b of document.querySelectorAll('.crewHost'))b.textContent=name+' online'
     if(role==='work')publish(link,{setup:recipe()})
     else{
      stream=canvas.captureStream(30)
      sender.replaceTrack(stream.getVideoTracks()[0]).catch(close)
     }
     return
    }
    if(role==='work'){
     if(e.data==='ready'&&!ready){
      ready=true;send('partner',{join:true})
      info('Both operators ready. Return to the game to start.')
      return
     }
     if(!ready)return
     const input=controls(e.data)
     if(input){last=performance.now();send('partner',{controls:input})}
     return
    }
    if(role!=='drive'||!/^[0-9a-v]$/.test(e.data))return
    const bits=parseInt(e.data,32)
    last=performance.now()
    onKeys(drive.filter((key,i)=>bits&(1<<i)))
   }
   link.onclose=()=>{if(link===channel)close()}
   const invite=await describe(conn,'offer')
   if(pc!==conn)return
   info('Ask your teammate to open '+location.origin+location.pathname+'?crew=join')
   code(invite,'Send this invite code to your teammate')
   $('crewPair').hidden=false
  }catch(error){
   $('crewRetry').hidden=false
   info(error.message==='no-route'?'No local connection found. Check network access and create a new invite.':'Direct pairing is unavailable here. Try a current desktop browser.')
  }
 }
 $('crewApply').onclick=async()=>{
  const conn=pc
  try{
   await conn.setRemoteDescription(remote('answer'))
   if(pc!==conn||role)return
   $('crewApply').disabled=true
   info('Waiting for a direct connection…')
   setTimeout(()=>{
    if(pc!==conn||role)return
    $('crewRetry').hidden=false
    info('Still waiting. Check that both browsers can reach each other on this network, then exchange fresh codes.')
   },12000)
  }
  catch{info('Check the reply code or disconnect and invite again.')}
 }
 let update=0
 function tick(now,mode,frame){
  if(channel?.readyState!=='open'||!role)return
  if(last&&now-last>8000){close();return}
  if(last&&now-last>700){
   if(role==='work')send('partner',{controls:controls('{"keys":[]}')})
   else onKeys([])
  }
  if(behind&&channel.bufferedAmount<65536){
   behind=false;send('partner',{sync:true})
  }
  if(now-update>250){
   update=now
   channel.send(role==='work'?mode:mode==='hud'?(frame.site?.p.foot?'On foot':frame.m.vehicle)+' · '+frame.score.progress+'% cleared':'Host · '+mode)
  }
 }
 tick.broadcast=(frame,weather)=>{
  if(!ready||!frame.site?.partner||channel?.readyState!=='open')return
  // Never drop isolated edits. If the connection falls behind, replace
  // the entire backlog with one fresh snapshot as soon as it drains.
  if(!frame.score.won&&(behind||channel.bufferedAmount>524288)){behind=true;return}
  const {site,m,fx,tick,full,score}=frame
  publish(channel,{site,m,fx,tick,full,score,weather},frame.data)
 }
 return tick
}
export function joinCrew(){
 $('loading').hidden=true
 const box=setup(true)
 const screen=document.createElement('main')
 screen.id='driver'
 screen.innerHTML='<video autoplay muted playsinline></video><footer>WASD · Steer &nbsp; Shift · Speed &nbsp; <b id="linkState">Pairing…</b> <button id="leaveCrew">Leave</button></footer>'
 document.body.append(screen)
 let pc,channel,held=0,operator=false,client
 function disconnect(){
  if(channel?.readyState==='open')channel.send('leave')
  channel?.close();pc?.close()
 }
 window.addEventListener('pagehide',disconnect)
 function leave(){
  disconnect()
  location.replace(location.pathname)
 }
 $('crewCancel').onclick=$('leaveCrew').onclick=leave
 $('crewRetry').onclick=()=>{
  pc?.close();pc=null
  $('crewIn').value=$('crewOut').value=''
  $('crewRetry').hidden=$('crewOutput').hidden=$('crewCopy').hidden=true
  $('crewRole').disabled=$('crewInput').hidden=$('crewApply').hidden=false
  info('Paste a fresh invite from the host.')
 }
 box.showModal()
 info('Ask your operator for an invite code.')
 $('crewApply').onclick=async()=>{
  try{
   const offer=remote('offer')
   pc?.close();pc=new RTCPeerConnection({iceServers:[]})
   pc.ontrack=e=>{screen.querySelector('video').srcObject=new MediaStream([e.track])}
   pc.ondatachannel=e=>{
    channel=e.channel
    operator=channel.label==='operators'&&$('crewRole').value==='work'
    channel.binaryType='arraybuffer'
    const state=$('linkState')
    const read=receiver(async data=>{
     if(!data.setup){client?.apply(data);return}
     try{
      const {remoteSite}=await import('./remote.mjs')
      client=await remoteSite(data.setup,screen,channel)
      if(channel.readyState==='open')channel.send('ready')
     }catch(error){console.error(error);state.textContent='Site unavailable · Check both players use the same game version'}
    })
    channel.onmessage=event=>{
     if(typeof event.data!=='string')read(event.data)
     else if(operator)client?.mode(event.data)
     else state.textContent=event.data.slice(0,80)
    }
    channel.onclose=()=>{held=0;client?.mode('disconnected');state.textContent='Disconnected'}
    channel.onopen=()=>{
     box.close();state.textContent=operator?'Loading your site…':'Connected'
     channel.send(operator?'work':'drive')
    }
    if(channel.readyState==='open')channel.onopen()
   }
   await pc.setRemoteDescription(offer)
   const answer=await describe(pc,'answer')
   $('crewRetry').hidden=false
   $('crewRole').disabled=true
   $('crewInput').hidden=$('crewApply').hidden=true
   code(answer,'Send this reply to the operator')
   info('Keep this screen open while the operator connects.')
  }catch(error){
   info(error.message==='no-route'?'No local connection found. Check network access and try again.':'Check the invite code and try again.')
  }
 }
 function send(){
  if(!operator&&channel?.readyState==='open'&&channel.bufferedAmount<1024)channel.send(held.toString(32))
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(operator||box.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
  const i=drive.indexOf(e.key.toLowerCase())
  if(i<0)return
  e.preventDefault()
  if(type==='keydown')held|=1<<i
  else held&=~(1<<i)
  send()
 })
 window.addEventListener('blur',()=>{held=0;send()})
 setInterval(send,165)
}
