// Direct crew sessions. No matchmaking, public signalling service or
// persistent connection data. Only the game canvas leaves the host.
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
  <h2>${guest?'Driver seat':'Invite a driver'}</h2>
  <p>${guest?'The operator handles the tools. You move the player or steer the machine with WASD and Shift.':'You control the view and tools. Your driver sees the game and controls WASD and Shift. Progress stays with you.'}</p>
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
  <div class="btns"><button id="crewCancel">${guest?'Leave crew':'Disconnect'}</button><button id="crewDone" hidden>Return to game</button></div>`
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
export function hostCrew(canvas,onKeys){
 const box=setup(false)
 let pc,stream,channel,last=0
 function close(){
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
 for(const button of document.querySelectorAll('.crewHost'))button.onclick=async()=>{
  box.showModal()
  if(pc)return
  $('crewPair').hidden=$('crewDone').hidden=true
  $('crewOutput').hidden=$('crewCopy').hidden=true
  info('Preparing invite…')
  try{
   const conn=pc=new RTCPeerConnection({iceServers:[]})
   stream=canvas.captureStream(30)
   conn.addTrack(stream.getVideoTracks()[0],stream)
   const link=channel=conn.createDataChannel('driver')
   link.onopen=()=>{
    if(link!==channel)return
    info('Driver connected. Return to the game to start.')
    $('crewPair').hidden=true;$('crewDone').hidden=false
    for(const b of document.querySelectorAll('.crewHost'))b.textContent='Driver online'
   }
   link.onmessage=e=>{
    if(link===channel&&e.data==='leave'){close();return}
    if(link!==channel||typeof e.data!=='string'||!/^[0-9a-v]$/.test(e.data))return
    const bits=parseInt(e.data,32)
    last=performance.now()
    onKeys(drive.filter((key,i)=>bits&(1<<i)))
   }
   link.onclose=()=>{if(link===channel)close()}
   const invite=await describe(conn,'offer')
   if(pc!==conn)return
   info('Ask your teammate to open '+location.origin+location.pathname+'?crew=join')
   code(invite,'Send this invite code to the driver')
   $('crewPair').hidden=false
  }catch{info('Canvas streaming is unavailable here. Disconnect and try a current desktop browser.')}
 }
 $('crewApply').onclick=async()=>{
  try{await pc.setRemoteDescription(remote('answer'));info('Waiting for a direct connection…')}
  catch{info('Check the reply code or disconnect and invite again.')}
 }
 let update=0
 return (now,mode,frame)=>{
  if(channel?.readyState!=='open')return
  if(last&&now-last>2800){close();return}
  if(last&&now-last>700)onKeys([])
  if(now-update>250){
   update=now
   channel.send(mode==='hud'?(frame.site?.p.foot?'On foot':frame.m.vehicle)+' · '+frame.score.progress+'% cleared':'Host · '+mode)
  }
 }
}
export function joinCrew(){
 $('loading').hidden=true
 const box=setup(true)
 const screen=document.createElement('main')
 screen.id='driver'
 screen.innerHTML='<video autoplay muted playsinline></video><footer>WASD · Steer &nbsp; Shift · Speed &nbsp; <b id="linkState">Pairing…</b> <button id="leaveCrew">Leave</button></footer>'
 document.body.append(screen)
 let pc,channel,held=0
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
 box.showModal()
 info('Ask your operator for an invite code.')
 $('crewApply').onclick=async()=>{
  try{
   const offer=remote('offer')
   pc?.close();pc=new RTCPeerConnection({iceServers:[]})
   pc.ontrack=e=>{screen.querySelector('video').srcObject=new MediaStream([e.track])}
   pc.ondatachannel=e=>{
    channel=e.channel
    channel.onmessage=event=>{$('linkState').textContent=String(event.data).slice(0,80)}
    channel.onclose=()=>{held=0;$('linkState').textContent='Disconnected'}
    channel.onopen=()=>{box.close();$('linkState').textContent='Connected'}
    if(channel.readyState==='open')channel.onopen()
   }
   await pc.setRemoteDescription(offer)
   const answer=await describe(pc,'answer')
   $('crewInput').hidden=$('crewApply').hidden=true
   code(answer,'Send this reply to the operator')
   info('Keep this screen open while the operator connects.')
  }catch{info('Check the invite code and try again.')}
 }
 function send(){
  if(channel?.readyState==='open'&&channel.bufferedAmount<1024)channel.send(held.toString(32))
 }
 for(const type of ['keydown','keyup'])window.addEventListener(type,e=>{
  if(box.open||e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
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
