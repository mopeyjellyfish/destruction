// Bake eight different volumes. Red = density, green = light transport,
// blue = emissive detail. Each view integrates front to back into one tile.
import {execFileSync} from 'node:child_process'
let seed=26
const hash=Float32Array.from({length:65536},()=>((seed=1664525*seed+1013904223>>>0)/4294967296))
const lerp=(a,b,t)=>a+t*(b-a),s=t=>t*t*(3-2*t),at=i=>hash[i&65535]
function noise(x,y,z){
 const a=Math.floor(x),b=Math.floor(y),c=Math.floor(z)
 const i=a+157*b+2473*c,u=s(x-a),v=s(y-b),w=s(z-c)
 const row=k=>lerp(at(k),at(k+1),u)
 return lerp(lerp(row(i),row(i+157),v),lerp(row(i+2473),row(i+2630),v),w)
}
const N=192,W=4*N,H=2*N
const image=Buffer.alloc(W*H*3)
for(let i=0;i<8;i++){
 const volume=new Float32Array(N*N*72)
 for(let k=0;k<72;k++)for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x-N/2)/N,v=(y-N/2)/N,w=(k-36)/72
  const r=Math.hypot(u,v,w)
  if(r>.493)continue
  let a=u*6+i*43,b=v*6,c=w*6,d=0
  for(let j=0,f=.36;j<6;j++,f*=.52){
   d+=(.39-Math.abs(noise(a,b,c)-.5)*1.75)*f
   const t=a;a=b*2.13+19;b=c*2.11+32;c=t*2.08
  }
  volume[(k*N+y)*N+x]=Math.max(0,Math.min(.65,.32-r+d))*Math.min(1,(.493-r)*21)
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let trans=1,light=0,glow=0
  for(let k=0;k<72&&trans>.003;k++){
   const idx=(k*N+y)*N+x,d=volume[idx]
   if(!d)continue
   let shadow=0
   for(let j=1;j<11&&y>=3*j&&x>=2*j&&k>=j;j++)shadow+=volume[idx-j*(N*N+3*N+2)]
   const amount=trans*(1-Math.exp(-.57*d))
   light+=amount*Math.exp(-1.25*shadow)
   glow+=amount*Math.min(1,3.4*d+.17*noise(.12*x,.12*y,k*.09))
   trans-=amount
  }
  const off=((y+N*(i>>2))*W+x+N*(i%4))*3
  image[off]=255*(1-trans);image[off+1]=255*light;image[off+2]=255*glow
 }
}
execFileSync('magick',['-size',W+'x'+H,'-depth','8','rgb:-','-define','webp:lossless=true','assets/web/plumes.webp'],{input:image})
