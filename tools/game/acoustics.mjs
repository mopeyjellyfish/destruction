import {roofMap} from './weather.mjs'

// Test overhead cover at the listener and around them. Removing a whole
// roof leaves less reflected sound than opening a single bay.
export function coverAt(map,x,y,z){
 let total=0
 for(const dx of [-6,0,6])for(const dz of [-6,0,6]){
  const i=Math.floor((x-4)*4)+dx,j=Math.floor((z+6)*4)+dz
  if(i>=0&&i<64&&j>=0&&j<64&&map[j*64+i]>6*y)total+=dx||dz?1:4
 }
 return total/12
}
export function listener(building){
 const map=new Uint8Array(4096)
 let last=-1
 const info={cover:0,cab:false,rain:0}
 return (where,cab,time,rain)=>{
  info.cab=cab
  info.rain=rain
  const {x,y,z}=where
  if(x<3||x>20||z< -7||z>11){info.cover=0;return info}
  if(time<last||time-last>.22){
   roofMap(building.nodes,building.buffer,map)
   last=time
  }
  info.cover=coverAt(map,x,y,z)
  return info
 }
}

// Short early reflections with different delays on each side. The short
// cabin response also damps the direct high frequencies of the tracks.
export function field(c,bus,out,noise,files){
 const direct=c.createBiquadFilter()
 direct.frequency.value=16000;direct.Q.value=-2
 bus.connect(direct);direct.connect(out)
 const sends=[]
 for(const [pan,delay,damping] of [[-.72,.021,3500],[.64,.035,2800],[-.33,.079,1650]]){
  const wet=c.createGain(),echo=c.createDelay(.2),filter=c.createBiquadFilter(),feedback=c.createGain()
  const stereo=c.createStereoPanner?.()||c.createGain()
  if(stereo.pan)stereo.pan.value=pan
  wet.gain.value=0;filter.frequency.value=damping;feedback.gain.value=.22
  echo.delayTime.value=delay
  direct.connect(echo);echo.connect(filter);filter.connect(feedback);feedback.connect(echo)
  filter.connect(wet);wet.connect(stereo);stereo.connect(out);sends.push(wet)
 }
 const rain=c.createBufferSource(),sky=c.createBiquadFilter(),shower=c.createGain()
 rain.loop=true;rain.buffer=noise;rain.start();sky.type='bandpass';sky.frequency.value=2500
 shower.gain.value=0
 rain.connect(sky);sky.connect(shower);shower.connect(bus)
 const loops=[],clips={}
 const loaded=new Set()
 async function load(id){
  if(loaded.has(id))return
  loaded.add(id)
  try{
   const url=files[id]
   const raw=url.startsWith('./')?await (await fetch(url)).arrayBuffer():Uint8Array.from(atob(url),v=>v.charCodeAt(0)).buffer
   const buffer=await c.decodeAudioData(raw)
   if(id==='glass'||id==='timber'){clips[id]=buffer;return}
   const source=c.createBufferSource(),volume=c.createGain()
   volume.gain.value=0;source.loop=true;source.buffer=buffer
   source.connect(volume);volume.connect(bus)
   source.start();loops.push({source,volume,id})
  }catch{ /* The procedural voices work offline and during loading. */ }
 }
 load('glass');load('timber')
 let last=-1
 function update(t,env,m,foot,rev){
  if(!foot){load('diesel');if(m.vehicle!=='crane')load(m.vehicle==='dozer'?'crawler':'backhoe')}
  if(t-last<.05)return
  last=t
  const {cab=false,rain=0,cover=0}=env||{}
  direct.frequency.setTargetAtTime(cab?2880:16000,t,.085)
  shower.gain.setTargetAtTime(rain*(cab?.046:.124-.097*cover),t,.18)
  for(let i=0;i<sends.length;i++){
   sends[i].gain.setTargetAtTime((.035+.246*cover+(cab?.095:0))/(1+i*.54),t,.15)
  }
  const moving=Math.min(1,Math.abs(m.left)+Math.abs(m.right))
  for(const {source,volume,id} of loops){
   const tracks=id==='crawler'
   const base=tracks?1.05:.9,rate=tracks?.17*moving:rev*.19
   const engine=m.vehicle==='crane'?'diesel':'backhoe'
   const power=id===engine?.88:tracks&&m.vehicle==='dozer'?moving*.78:id==='diesel'?.35:0
   source.playbackRate.setTargetAtTime(base+rate,t,.16)
   volume.gain.setTargetAtTime(foot?0:power,t,.085)
  }
 }
 function impact(kind,output,level){
  const glass=kind==='glass'
  const clip=clips[glass?'glass':'timber']
  if(!clip||!glass&&!['wood','grain','bruise','strand','timber','stud','siding'].includes(kind))return
  const src=c.createBufferSource(),amp=c.createGain()
  src.buffer=clip;src.playbackRate.value=(glass?.86:kind==='bruise'?.65:.8)+Math.random()*.22
  amp.gain.value=level*(glass?.67:.89)
  src.connect(amp);amp.connect(output);src.start()
 }
 return {update,impact}
}
