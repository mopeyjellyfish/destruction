// Offline only. Feed the original CC0 glTFs to Three in Chromium, never to the player's GPU.
const {chromium}=require('playwright-core')
const {execFileSync}=require('node:child_process')
const {createReadStream,writeFileSync}=require('node:fs')
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
async function bake(name){
 const {THREE:T,GLTFLoader}=window
 let tree=(await new GLTFLoader().loadAsync('source.gltf')).scene
 // A mature, multi-stem street tree built around the same scanned trunk.
 if(name==='grove'){
  const trunk=tree;tree=new T.Group()
  for(const [yaw,scale] of [[0,1],[2.17,.86],[4.3,.94]]){
   const limb=trunk.clone()
   limb.rotation.y=yaw;limb.scale.set(scale*.87,scale,scale*.87);tree.add(limb)
  }
 }
 console.log('loaded',name)
 const alpha=await new T.TextureLoader().loadAsync('alpha.jpg')
 alpha.flipY=false
 tree.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(m.name.includes('leaves')){
   m.alphaMap=alpha;m.alphaTest=.39;m.transparent=false;m.side=T.DoubleSide
   m.color.setRGB(1.18,1.28,1.03)
  }
  o.castShadow=o.receiveShadow=true
 })
 const scene=new T.Scene()
 const bounds=new T.Box3().setFromObject(tree,true)
 const center=bounds.getCenter(new T.Vector3()),h=bounds.max.y-bounds.min.y
 center.x=center.z=0 // Anchor each projection at the trunk, not the crown.
 tree.position.sub(center);scene.add(tree);tree.updateMatrixWorld()
 let r2=0
 const v=new T.Vector3()
 tree.traverse(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++)r2=Math.max(r2,v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).lengthSq())
 })
 const radius=Math.sqrt(r2)*1.035
 const sun=new T.DirectionalLight(0xffefd9,3.4)
 sun.position.set(-1,2,-1).multiplyScalar(radius*2)
 sun.castShadow=true
 Object.assign(sun.shadow.camera,{near:radius,far:radius*7,left:-radius,right:radius,top:radius,bottom:-radius})
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=radius*.0015
 scene.add(sun,new T.HemisphereLight(0xf0f7ff,0xbbaf8d,1.95))
 const cam=new T.OrthographicCamera(-radius,radius,radius,-radius,.01,radius*5)
 const steps=8,tile=256,size=tile*(steps+1)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 renderer.setSize(tile*2,tile*2)
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 renderer.shadowMap.type=T.PCFShadowMap
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size
 const c=canvas.getContext('2d');c.imageSmoothingQuality='high'
 for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
  const x=(i-j)/steps,z=(i+j)/steps-1
  cam.position.set(x,1-Math.abs(x)-Math.abs(z),z).setLength(radius*3)
  cam.up.set(0,1,0)
  if(!x&&!z)cam.up.set(0,0,-1)
  cam.lookAt(0,0,0)
  renderer.render(scene,cam)
  if(!i)console.log('row',j)
  c.drawImage(renderer.domElement,i*tile,(steps-j)*tile,tile,tile)
 }
 console.log(name,h,center.toArray(),radius,renderer.info.render.triangles)
 return {image:canvas.toDataURL('image/png').split(',')[1],width:radius*2/h}
}
;(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-gpu','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=gl','--disable-dev-shm-usage']})
 const code=buildSync({stdin:{contents:"import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';Object.assign(window,{THREE:T,GLTFLoader})",resolveDir:__dirname},write:false,bundle:true}).outputFiles[0].text
 const widths=[]
 const root='/tmp/lowline-forest'
 const server=require('node:http').createServer((req,res)=>{
  const path=resolve(root,req.url.slice(1))
  if(!path.startsWith(root+'/'))return res.writeHead(404).end()
  if(req.url.endsWith('/'))return res.end('<body></body>')
  createReadStream(path).on('error',()=>res.writeHead(404).end()).pipe(res)
 })
 await new Promise(done=>server.listen(0,'127.0.0.1',done))
 try{
  for(const name of ['tree_small_02','island_tree_02','grove']){
   const page=await b.newPage()
   page.on('console',m=>console.log(m.text().slice(0,350)))
   await page.goto('http://127.0.0.1:'+server.address().port+'/'+(name==='grove'?'tree_small_02':name)+'/')
   await page.addScriptTag({content:code})
   const result=await page.evaluate(bake,name)
   widths.push(result.width)
   execFileSync('convert',['png:-','-quality','90','assets/web/'+name+'.webp'],{input:Buffer.from(result.image,'base64')})
   await page.close()
  }
  writeFileSync('assets/web/trees.json',JSON.stringify(widths))
 }finally{server.close();await b.close()}
})()
