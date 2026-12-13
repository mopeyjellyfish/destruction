import {field} from './acoustics.mjs'
export class Sound {
 enabled=true
 start(){
  if(!this.enabled||!window.AudioContext)return
  if(this.ctx){this.ctx.resume();return}
  const c=this.ctx=new AudioContext()
  this.bus=c.createGain();this.bus.gain.value=.34;const limiter=c.createDynamicsCompressor()
  limiter.threshold.value=-6;limiter.knee.value=5;limiter.ratio.value=12
  limiter.attack.value=.002;limiter.release.value=.16
  limiter.connect(c.destination);this.output=limiter
  this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate)
  const samples=this.noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  this.field=field(c,this.bus,limiter,this.noise,RECORDINGS)
  this.engine=[1,2.04,3.09,4.125,6.1].map((k,i)=>{
   const tone=c.createOscillator(),volume=c.createGain()
   tone.frequency.value=29*k;tone.type=i===0?'triangle':'sine'
   volume.gain.value=0
   tone.connect(volume);volume.connect(this.bus);tone.start()
   return {k,tone,level:volume}
  })
  const air=c.createBufferSource(),f=c.createBiquadFilter()
  air.buffer=this.noise;air.loop=true;air.start();f.type='bandpass';f.frequency.value=670
  this.air=c.createGain();this.air.gain.value=0;air.connect(f);f.connect(this.air);this.air.connect(this.bus)
 }
 spatial(e,p,level,reach){
  const c=this.ctx,bus=c.createGain()
  let out=this.bus
  if(p?.foot){
   const dx=e[1]-p.x,dz=e[3]-p.z,d=Math.max(1,Math.hypot(dx,e[2]-p.y-1.6,dz))
   level*=Math.min(1,reach/d)
   if(c.createStereoPanner){
    out=c.createStereoPanner()
    out.pan.value=.82*(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))/d
    out.connect(this.bus)
   }
  }
  bus.gain.value=level;bus.connect(out)
  return bus
 }
 land(e,p){
  const c=this.ctx,t=c.currentTime,power=e[4]
  if(t-this.lastLand<.075)return
  this.lastLand=t
  const hard=['brick','tile','stone','ceramic','appliance','metal'].includes(e[5])
  const bus=this.spatial(e,p,.14+.6*power,8)
  this.field.impact(e[5],bus,power*.62)
  const tone=c.createOscillator(),body=c.createGain()
  const hz=(hard?163:122)*(1.15-.49*power)*(.92+.16*Math.random())
  tone.frequency.setValueAtTime(hz,t);tone.frequency.exponentialRampToValueAtTime(hz*.44,t+.109)
  body.gain.setValueAtTime(.001,t);body.gain.linearRampToValueAtTime(.63,t+.005)
  body.gain.exponentialRampToValueAtTime(.001,t+.14+.24*power)
  tone.connect(body);body.connect(bus);tone.start(t);tone.stop(t+.4)
  const grit=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain()
  grit.buffer=this.noise;filter.type='lowpass'
  filter.frequency.setValueAtTime(hard?5100:1530,t);filter.frequency.exponentialRampToValueAtTime(210,t+.19)
  amp.gain.setValueAtTime(.83,t);amp.gain.exponentialRampToValueAtTime(.001,t+.13+.22*power)
  grit.connect(filter);filter.connect(amp);amp.connect(bus)
  grit.start(t,Math.random()*.54);grit.stop(t+.38)
 }
 burst(e,p){
  const c=this.ctx,t=c.currentTime
  const bus=this.spatial(e,p,e[4]===2?1:.72,13)
  // A fast pressure thump, a torn noise transient and two dark yard echoes.
  const bass=c.createOscillator(),env=c.createGain()
  bass.frequency.setValueAtTime(123,t);bass.frequency.exponentialRampToValueAtTime(33,t+.24)
  env.gain.setValueAtTime(.001,t);env.gain.linearRampToValueAtTime(.96,t+.009)
  env.gain.exponentialRampToValueAtTime(.001,t+.81)
  bass.connect(env);env.connect(bus);bass.start();bass.stop(t+.82)
  for(const [delay,hz,duration,gain] of [[0,8100,.22,.85],[.018,1100,1.35,2],[.14,580,1.68,1.08],[.34,380,1.86,.66]]){
   const start=t+delay,src=c.createBufferSource(),filter=c.createBiquadFilter(),amp=c.createGain()
   src.buffer=this.noise;src.loop=true
   filter.type='lowpass';filter.frequency.setValueAtTime(hz,start)
   filter.frequency.exponentialRampToValueAtTime(96,start+duration*.71)
   amp.gain.setValueAtTime(.001,start);amp.gain.linearRampToValueAtTime(gain,start+.004+delay*.21)
   amp.gain.exponentialRampToValueAtTime(.001,start+duration)
   src.connect(filter);filter.connect(amp);amp.connect(bus)
   src.start(start,Math.random()*.86);src.stop(start+duration+.01)
  }
 }
 // Short ratchet clicks mark larger collapses. A rising pair of notes
 // and a low clunk close the job when the last piece settles.
 cue(level,finish=false){
  if(!this.enabled||!this.ctx)return
  const c=this.ctx,t=c.currentTime
  if(finish){
   for(const gain of [...this.engine.map(x=>x.level),this.air]){
    gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(0,t,.03)
   }
  }
  const notes=finish?[[0,129,.54,.15,.48],[.064,440,.22,.31,1],[.187,659,.2,.57,1]]:
   [[0,280+level*62,.18,.067,.61],[.037,670+level*118,.09,.09,.9]]
  for(const [delay,hz,volume,length,ratio] of notes){
   const tone=c.createOscillator(),amp=c.createGain(),at=t+delay
   tone.type='triangle'
   tone.frequency.setValueAtTime(hz,at);tone.frequency.exponentialRampToValueAtTime(hz*ratio,at+length)
   amp.gain.setValueAtTime(.001,at);amp.gain.linearRampToValueAtTime(volume,at+.004)
   amp.gain.exponentialRampToValueAtTime(.001,at+length)
   tone.connect(amp);amp.connect(this.bus);tone.start(at);tone.stop(at+length)
  }
 }
 recordTrack(){
  if(!this.enabled||!this.ctx?.createMediaStreamDestination)return
  if(!this.recorder){
   this.recorder=this.ctx.createMediaStreamDestination()
   this.output.connect(this.recorder)
  }
  return this.recorder.stream.getAudioTracks()[0]?.clone()
 }
 stop(){this.ctx?.suspend()}
 strain(e,p,t){
  if(t<(this.nextCreak||0))return
  this.nextCreak=t+.12
  const c=this.ctx,bus=this.spatial(e,p,.24,8)
  for(const partial of [1,1.93,3.15]){
   const source=c.createOscillator(),amp=c.createGain()
   const f=partial*(e[5]==='stone'?66:185)
   source.type='triangle'
   source.frequency.setValueAtTime(f,t)
   source.frequency.exponentialRampToValueAtTime(f*1.31,t+.12)
   source.frequency.exponentialRampToValueAtTime(f*.72,t+.32)
   amp.gain.setValueAtTime(.001,t)
   for(let i=0;i<5;i++){
    amp.gain.linearRampToValueAtTime(.19/partial,t+i*.047+.017)
    amp.gain.linearRampToValueAtTime(.045/partial,t+i*.047+.044)
   }
   amp.gain.exponentialRampToValueAtTime(.001,t+.37)
   source.connect(amp);amp.connect(bus);source.start(t);source.stop(t+.39)
  }
 }
 update(m,fx,p){
  if(!this.enabled||!this.ctx)return
  const c=this.ctx,t=c.currentTime
  const power=p?.motor?.power||0,tool=p?.foot&&power>.015?p.tool:0
  const foot=p?.foot
  this.bus.gain.setTargetAtTime(.34,t,.06)
  const idle=m.vehicle==='dozer'?22:m.vehicle==='crane'?26:29
  this.engine.forEach(({level,k})=>{
   const volume=foot?(tool?.135*power/k:0):.092/k
   level.gain.setTargetAtTime(volume,t,.04)
  })
  const rev=(Math.abs(m.left)+Math.abs(m.right))*.18+m.load*.7
  this.field.update(t,this.environment,m,foot,rev)
  this.engine.forEach(({tone,k})=>tone.frequency.setTargetAtTime(k*(tool===3?34+power*47:tool===2?44+power*106+Math.sin(37*t)*4:tool===1?23+power*55+Math.sin(53*t)*3:idle+rev*12+Math.sin(t*3)*.68),t,.14))
  this.air.gain.setTargetAtTime(foot?(tool?.19*power:.003*p.move):Math.min(.31,(Math.abs(m.ta-m.a)+Math.abs(m.ts-m.swing)+Math.abs(m.tb-m.b))*1.3+rev*.13),t,.087)
  if(m.vehicle==='crane'&&this.vy< -3&&m.vy>=-.6){
   const thump=c.createOscillator(),gain=c.createGain()
   thump.frequency.setValueAtTime(94,t);thump.frequency.exponentialRampToValueAtTime(28,t+.23)
   gain.gain.setValueAtTime(Math.min(.9,-this.vy*.08),t);gain.gain.exponentialRampToValueAtTime(.001,t+.45)
   thump.connect(gain);gain.connect(this.bus);thump.start();thump.stop(t+.46)
  }
  this.vy=m.vy
  if(foot&&p.move>.6&&p.vy===0&&this.lastStep!==Math.floor(p.pace/3.14)){
   this.lastStep=Math.floor(p.pace/3.14)
   const src=c.createBufferSource(),filter=c.createBiquadFilter(),vol=c.createGain()
   src.buffer=this.noise;filter.type='lowpass';filter.frequency.value=p.y>.2?300:780
   src.connect(filter);filter.connect(vol);vol.connect(this.bus)
   vol.gain.value=.25;vol.gain.exponentialRampToValueAtTime(.0001,t+.165)
   src.start(t,.1+Math.random()*.55);src.stop(t+.18)
  }
  if(foot&&p.swing>=10&&p.motor.age<0&&!this.wind){
   const src=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain()
   src.buffer=this.noise;f.type='bandpass';f.Q.value=.78
   f.frequency.setValueAtTime(220,t);f.frequency.exponentialRampToValueAtTime(1200,t+.113)
   g.gain.setValueAtTime(.012,t);g.gain.linearRampToValueAtTime(.23,t+.086);g.gain.linearRampToValueAtTime(0,t+.158)
   src.connect(f);f.connect(g);g.connect(this.bus);src.start(t);src.stop(t+.16)
   this.wind=true
  }
  if(!foot||p.swing<10||p.motor.age>=0)this.wind=false
  // Coincident events share one low end and one set of yard echoes.
  // Starting identical oscillators in phase would clip the mix.
  let group=0,center,landing,first
  for(const e of fx){
   if(e[0]==='strain'){this.strain(e,p,t);continue}
   if(e[0]==='land'){
    if(!landing||landing[4]<e[4])landing=e
    continue
   }
   if(e[0]!=='burst'){first??=e;continue}
   if(!group)center=e.slice()
   else{
    for(let i=1;i<=3;i++)center[i]+=(e[i]-center[i])/(group+1)
    center[4]=Math.max(center[4],e[4])
   }
   group++
  }
  if(group)this.burst(center,p)
  if(landing)this.land(landing,p)
  if(!first||group||t-this.last<.043)return
  this.last=t
  const kind=first[5]==='bruise'||first[5]==='grain'?first[5]:fx.some(e=>e[5]==='chip')?'breaker':fx.some(e=>e[0]==='hardware')?'hardware':first[0]
  const glass=kind==='glass',rock=kind==='brick'||kind==='stone'
  const [fundamental,cutoff,decay]=({
   bruise:[126,790,.19],grain:[174,2600,.21],breaker:[318,3370,.058],chalk:[97,2820,.26],paper:[228,3800,.093],wood:[158,1140,.24],strand:[176,1900,.28],
   glass:[2670,4700,.39],fiber:[63,394,.13],tile:[788,3600,.24],hardware:[764,2150,.34],
   metal:[332,2340,.43],mortar:[128,3800,.15],brick:[159,1560,.18],stone:[204,2100,.21],batt:[61,480,.14]
  })[kind]||[rock?73:139,rock?490:1680,.23]
  const amount=first[5]==='cut'?.14:first[5]==='break'?.97:['hit','grain','bruise'].includes(first[5])?Math.min(.96,.5+.24*first[4]):.72
  const location=this.spatial(first,p,1,6)
  if(first[5]!=='cut')this.field.impact(kind,location,amount)
  // A low, short body impulse under the sharper material sound.
  if(foot&&!tool&&fx.some(e=>['hit','break','bruise','grain'].includes(e[5]))){
   const thud=c.createOscillator(),level=c.createGain()
   thud.frequency.setValueAtTime(134,t);thud.frequency.exponentialRampToValueAtTime(47,t+.088)
   level.gain.setValueAtTime(.001,t);level.gain.linearRampToValueAtTime((kind==='fiber'?.09:.46)*amount,t+.004)
   level.gain.exponentialRampToValueAtTime(.001,t+.158)
   thud.connect(level);level.connect(this.bus);thud.start(t);thud.stop(t+.165)
  }
  for(let i=0;i<3;i++){
   const vol=c.createGain(),start=t+Math.random()*.03,source=i===0?c.createBufferSource():c.createOscillator()
   if(!i){
    source.buffer=this.noise
    const filter=c.createBiquadFilter()
    filter.type=glass?'highpass':'lowpass';filter.frequency.value=cutoff
    source.connect(filter);filter.connect(vol)
   }else{
    const hz=fundamental*(i===1?1:2.34)*(.93+Math.random()*.14)
    source.frequency.value=hz;source.frequency.exponentialRampToValueAtTime(hz*(glass||kind==='metal'?.91:.44),start+.12)
    source.connect(vol)
   }
   vol.gain.setValueAtTime((!i?.96:glass?.07:.24)*amount*Math.min(1,.64+fx.length*.1),start)
   vol.gain.exponentialRampToValueAtTime(.0001,start+decay)
   vol.connect(location);source.start(start);source.stop(start+decay+.03)
  }
 }
}
