import {jobs} from './career.mjs'
import {bakeOffice} from './bake-office.mjs'
import {build} from 'esbuild'
import {notices} from '../licenses.mjs'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
const pages=process.argv.includes('--pages')
if(pages)fs.mkdirSync('_site/assets',{recursive:true})
function asset(file){
 if(!pages)return base(file)
 const hash=createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0,12)
 const name='./assets/'+hash+'-'+file.split('/').pop()
 fs.copyFileSync(file,'_site/'+name)
 return name
}
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
const bundle=async file=>(await build({entryPoints:['tools/game/'+file+'.mjs'],bundle:true,write:false,minify:true,legalComments:'none'})).outputFiles[0].text
const worker=await bundle('worker')
const models=['site','crawler','kit','interior','dozer','crane','operator','neighbors','arcade'].map(n=>asset('assets/'+n+'.glb'))
const textures=['suburban_field_02','grass_ground','gravel_road','asphalt_02','brushed_concrete','weathered_plank_siding','canopy','garden','paint','panels','livery','tree_small_02','island_tree_02','grove','daylight','maple_bark','maple_leaves','plumes']
const scenery=Object.fromEntries([...textures,...textures.slice(1,5).map(k=>k+'_detail')].map(f=>[f,asset('assets/web/'+f+'.webp')]))
const fonts=['barlow-condensed','ibm-plex-mono','dm-sans'].map((n,i)=>'tools/node_modules/@fontsource'+(i===2?'-variable':'')+'/'+n)
const font=(i,n)=>'data:font/woff2;base64,'+base(fonts[i]+'/files/'+n+'.woff2')
let html=read('tools/game/game.html').replace('</style>',read('tools/game/desk.css')+'</style>').replace('FONT_TITLE',font(0,'barlow-condensed-latin-700-normal')).replace('FONT_MONO',font(1,'ibm-plex-mono-latin-400-normal')).replace('FONT_BODY',font(2,'dm-sans-latin-wght-normal'))
// Let esbuild split the runtime at the dynamic import. Keep the same
// module identities in both chunks (in particular the job catalogue).
const officeArt=asset('assets/office/trailer.webp')
const cards=[...jobs.map(j=>j.id),'barn','warehouse','kitchen','appliances','vanity','bedroom','screen','desktopLCD','archive','stall','pendant','loungeSeat',...Array.from({length:6},(_,i)=>'district'+i)]
const photos=Object.fromEntries(cards.map(id=>[id,asset('assets/office/'+id+'.webp')]))
const recordings=Object.fromEntries(['glass','timber','backhoe','crawler','diesel'].map(k=>[k,asset('assets/audio/'+k+'.mp3')]))
const define={LOADER:JSON.stringify(asset('assets/loader.glb')),RECORDINGS:JSON.stringify(recordings),DEPOT:JSON.stringify(asset('assets/depot.glb')),OFFICE_ART:JSON.stringify(officeArt),OFFICE_PHOTOS:JSON.stringify(photos),OFFICE_MESH:JSON.stringify(await bakeOffice()),WORKER_SRC:JSON.stringify(worker),SCENERY_DATA:JSON.stringify(scenery),MODEL_DATA:JSON.stringify(models)}
const result=await build({entryPoints:['tools/game/entry.mjs'],define,bundle:true,minify:true,legalComments:'none',
 ...(pages?{format:'esm',splitting:true,outdir:'_site',entryNames:'[name]-[hash]',metafile:true}:{write:false})})
if(pages){
 const outputs=Object.entries(result.metafile.outputs)
 const script=outputs.find(([,data])=>data.entryPoint==='tools/game/entry.mjs')[0].slice(6)
 html=html.replace('</body>','<script type="module" src="./'+script+'"></script></body>')
}else{
 const code=result.outputFiles[0].text
 html=html.replace('</body>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></body>')
}
const extras=['alfa-slab-one','permanent-marker']
for(const name of extras)html=html.replace('FONT_'+name,'data:font/woff2;base64,'+base('assets/office/'+name+'.woff2'))
html=html.replace('TRAILER_IMAGE',pages?officeArt:'data:image/webp;base64,'+officeArt)
const credit=extras.map(name=>read('assets/office/'+name+'-LICENSE.txt')).join('\n')
fs.writeFileSync(pages?'_site/index.html':'play.html',html+notices(fonts)+'\n<!--\n'+credit+'\n-->')
