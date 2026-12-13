// One browser-local response per checkpoint. The synthetic URL only indexes
// Cache Storage. No fetch, account, server or database is involved.
const cacheName='lowline-footage-v1'
const maxSize=128*1024*1024
const align=n=>(n+3)&~3
const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0))
const encode=new TextEncoder(),decode=new TextDecoder()
function header(data){
 const bytes=encode.encode(JSON.stringify(data))
 const chunk=new Uint8Array(4+align(bytes.length))
 new DataView(chunk.buffer).setUint32(0,bytes.length,true)
 chunk.set(bytes,4)
 return chunk
}
// Leave the packed pose changes binary. Keep each string conversion small
// and yield during autosaves, particularly after long, busy clearances.
export async function recording(tape,id){
 const {base,frames,stride,peak,moment,stateTick}=tape
 const intro=header({id,count:frames.length,size:base.length,stride,peak,moment,stateTick})
 const parts=[intro,base]
 let size=intro.byteLength+base.byteLength
 for(let i=0;i<frames.length;i+=64){
  const rows=frames.slice(i,i+64)
  const meta=header(rows.map(row=>({...row,delta:row.delta.length})))
  parts.push(meta)
  size+=meta.byteLength
  for(const row of rows){parts.push(row.delta);size+=row.delta.byteLength}
  if(size>maxSize)throw Error('Footage too large')
  if(i+64<frames.length)await yieldTask()
 }
 const blob=new Blob(parts)
 let stream=blob.stream()
 const gzip=!!globalThis.CompressionStream&&!!globalThis.DecompressionStream
 if(gzip)stream=stream.pipeThrough(new CompressionStream('gzip'))
 return new Response(stream,{headers:{'X-Lowline-Pack':gzip?'gzip':'raw','X-Lowline-Bytes':String(size)}})
}
export async function readRecording(response,id,tick){
 const length=Number(response.headers.get('X-Lowline-Bytes'))
 if(!(length>0&&length<=maxSize))return
 let stream=response.body
 if(response.headers.get('X-Lowline-Pack')==='gzip')stream=stream.pipeThrough(new DecompressionStream('gzip'))
 const buffer=await new Response(stream).arrayBuffer()
 if(buffer.byteLength!==length)return
 const view=new DataView(buffer)
 let offset=0
 function read(){
  const n=view.getUint32(offset,true)
  offset+=4
  const value=JSON.parse(decode.decode(new Uint8Array(buffer,offset,n)))
  offset+=align(n)
  return value
 }
 const {id:key,count,size,stride,peak,moment,stateTick}=read()
 if(key!==id||!Number.isInteger(count)||count<1||count>30000||!Number.isInteger(size)||size%8||size<=0)return
 const base=new Float32Array(buffer,offset,size).slice(),frames=[]
 offset+=base.byteLength
 let last=-1
 while(frames.length<count){
  const batch=read()
  if(!Array.isArray(batch)||batch.length!==Math.min(64,count-frames.length))return
  for(const row of batch){
   if(!Number.isInteger(row.tick)||row.tick<last||row.tick>tick||!row.m)return
   last=row.tick
   if(!Number.isInteger(row.delta)||row.delta<0||row.delta>size||row.delta%8)return
   row.delta=new Int16Array(buffer,offset,row.delta).slice()
   offset+=row.delta.byteLength
   frames.push(row)
  }
  if(frames.length%256===0)await yieldTask()
 }
 if(offset===length)return {base,frames,stride,peak,moment,stateTick}
}
export function localFootage(slot){
 let writes=Promise.resolve(),revision=0
 const key=()=>new URL('/.lowline/footage/'+encodeURIComponent(slot),location.href).href
 async function load(save){
  if(!save?.film)return
  try{
   const response=await caches.match(key(),{cacheName})
   if(response)return await readRecording(response,save.film,save.tick)
  }catch{}
 }
 function write(tape,id){
  const version=++revision
  writes=writes.then(async()=>{
   if(version!==revision)return false
   try{
    const cache=await caches.open(cacheName)
    if(!tape)return await cache.delete(key())
    const data=await recording(tape,id)
    if(version!==revision)return false
    await cache.put(key(),data)
    return true
   }catch{return false}
  })
  return writes
 }
 return {load,write,clear:()=>write(null)}
}
