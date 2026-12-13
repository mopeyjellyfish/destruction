// One reliable, ordered channel. Keep binary poses intact and split large
// snapshots below the smallest common SCTP message size.
const encoder=new TextEncoder(),decoder=new TextDecoder()
const align=n=>(n+3)&~3
export function publish(channel,message,poses){
 const json=encoder.encode(JSON.stringify(message)),offset=8+align(json.length)
 const packet=new Uint8Array(offset+(poses?.byteLength||0))
 new Uint32Array(packet.buffer,0,2).set([packet.length,json.length])
 packet.set(json,8)
 if(poses)packet.set(new Uint8Array(poses.buffer,poses.byteOffset,poses.byteLength),offset)
 for(let i=0;i<packet.length;i+=16384)channel.send(packet.subarray(i,i+16384))
}
export function receiver(receive){
 let packet,cursor=0
 return block=>{
  if(!packet){
   const [size,json]=new Uint32Array(block,0,2)
   if(size>16*1024*1024||size%4||json>size-8||size<8)throw Error('Invalid crew update')
   packet=block.byteLength===size?new Uint8Array(block):new Uint8Array(size)
  }
  if(!block.byteLength||cursor+block.byteLength>packet.length)throw Error('Incomplete crew update')
  if(packet.buffer!==block)packet.set(new Uint8Array(block),cursor)
  cursor+=block.byteLength
  if(cursor===packet.length){
   const length=new Uint32Array(packet.buffer,0,2)[1]
   const message=JSON.parse(decoder.decode(packet.subarray(8,8+length)))
   message.data=new Float32Array(packet.buffer,8+align(length))
   cursor=0;packet=null
   receive(message)
  }
 }
}
