import {build} from 'esbuild'
import {notices} from '../licenses.mjs'
import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
const bundle=async file=>(await build({entryPoints:['tools/game/'+file+'.mjs'],bundle:true,write:false,minify:true,legalComments:'none'})).outputFiles[0].text
const worker=await bundle('worker')
const models=['site','crawler','kit','interior','dozer','crane','operator','neighbors'].map(n=>base('assets/'+n+'.glb'))
const textures=['suburban_field_02','grass_ground','gravel_road','asphalt_02','brushed_concrete','weathered_plank_siding','canopy','garden','paint','panels','livery','tree_small_02','island_tree_02','grove','daylight','maple_bark','maple_leaves']
const scenery=Object.fromEntries([...textures,...textures.slice(1,5).map(k=>k+'_detail')].map(f=>[f,base('assets/web/'+f+'.webp')]))
const photos=Object.fromEntries(["shed","garage","bungalow","house","office","tower"].map(id=>[id,base("assets/web/job-"+id+".webp")]))
const code=(await bundle('main')).replace('JOB_PHOTOS',()=>JSON.stringify(photos)).replace('WORKER_SRC',()=>JSON.stringify(worker)).replace('LEVEL_DATA',()=>read('assets/level.json')).replace('SCENERY_DATA',()=>JSON.stringify(scenery)).replace('MODEL_DATA',()=>JSON.stringify(models))
const fonts=['barlow-condensed','ibm-plex-mono','dm-sans'].map((n,i)=>'tools/node_modules/@fontsource'+(i===2?'-variable':'')+'/'+n)
const font=(i,n)=>'data:font/woff2;base64,'+base(fonts[i]+'/files/'+n+'.woff2')
let html=read('tools/game/game.html').replace('</style>',read('tools/game/desk.css')+'</style>').replace('FONT_TITLE',font(0,'barlow-condensed-latin-700-normal')).replace('FONT_MONO',font(1,'ibm-plex-mono-latin-400-normal')).replace('FONT_BODY',font(2,'dm-sans-latin-wght-normal'))
html=html.replace('</body>',()=>'<script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></body>')
fs.writeFileSync('play.html',html+notices(fonts))
