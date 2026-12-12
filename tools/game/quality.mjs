// Cap *total* shaded pixels across aspect ratios and HiDPI displays.
// GPU work changes independently of collision bodies, score and timestep.
export const tiers={
 performance:{pixels:610000,scale:.82,shadow:0,grass:0,dust:10},
 balanced:{pixels:1240000,scale:1,shadow:1024,grass:260,dust:24},
 high:{pixels:2400000,scale:1.5,shadow:2048,grass:1400,dust:72}
}
export function initialQuality(){
 const q=new URLSearchParams(location.search).get('quality')
 if(q==='auto'||Object.hasOwn(tiers,q))return q
 try{
  const last=localStorage.getItem('lowline-quality')
  if(Object.hasOwn(tiers,last))return last
 }catch{}
 return 'auto'
}
export function adaptive(onResize){
 // Warm up before measuring, then downshift rapidly and recover only with headroom.
 let pixels=tiers.balanced.pixels,low=false,start=0,count=0,good=0
 const set=(p,fast)=>{
  if(pixels===p&&low===fast)return
  pixels=p;low=fast;onResize()
 }
 return {
  get pixels(){return pixels},
  get tier(){return low?'performance':'balanced'},
  reset(fresh=false){
   start=0;good=0;count=0
   if(fresh){pixels=tiers.balanced.pixels;low=false}
  },
  sample(t){
   if(!start){start=t;return}
   count++
   const dt=t-start
   if(dt<1000)return
   const fps=1000*count/dt
   count=0;start=t
   good=fps>57?good+1:0
   if(fps<35)set(Math.max(390000,Math.floor(pixels*.60)),true)
   else if(fps<50)set(Math.max(390000,Math.floor(pixels*.77)),low||pixels<950000)
   else if(good>=6&&(pixels<tiers.balanced.pixels||low)){
    good=0
    set(Math.min(tiers.balanced.pixels,Math.ceil(pixels*1.15)),low&&pixels<tiers.balanced.pixels)
   }
  }
 }
}
