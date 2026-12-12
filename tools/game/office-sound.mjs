// Small switch, paper shuffle and stamp sounds, unlocked by the first gesture.
export function officeSound(prefs){
 let ctx,noise
 function play(kind){
  if(!prefs.sound||!window.AudioContext)return
  if(!ctx){
   ctx=new AudioContext()
   noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.24),ctx.sampleRate)
   const a=noise.getChannelData(0)
   for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1
  }
  if(ctx.state==='suspended')ctx.resume()
  function tap(delay,hz,amp,duration,pitch){
   const t=ctx.currentTime+delay,f=ctx.createBiquadFilter(),gain=ctx.createGain()
   const src=pitch?ctx.createOscillator():ctx.createBufferSource()
   if(pitch){
    src.frequency.value=hz;src.frequency.exponentialRampToValueAtTime(hz*.52,t+duration)
   }else{
    src.buffer=noise;f.type='bandpass';f.frequency.value=hz
   }
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.exponentialRampToValueAtTime(amp,t+.004)
   gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
   src.connect(f);f.connect(gain);gain.connect(ctx.destination)
   src.start(t);src.stop(t+duration)
  }
  if(kind==='stamp'){
   tap(0,131,.3,.18,true);tap(.005,920,.6,.16);tap(.087,1850,.38,.08)
  }else if(kind==='paper'){
   tap(0,2070,.15,.18);tap(.05,3500,.10,.12);tap(.13,760,.13,.095)
  }else{tap(0,1450,.18,.055);tap(.017,303,.053,.04,true)}
 }
 return {play,close(){if(ctx)ctx.close()}}
}
