import {build} from 'esbuild'
import {notices} from './licenses.mjs'
import fs from 'node:fs'
const read=f=>fs.readFileSync(f,'utf8'),base=f=>fs.readFileSync(f).toString('base64')
const rig=(await build({entryPoints:['tools/rig.js'],bundle:true,write:false,minify:true,legalComments:'none'})).outputFiles[0].text.replace('GLB_DATA',base('assets/crawler.glb'))
const title='tools/node_modules/@fontsource/barlow-condensed',mono='tools/node_modules/@fontsource/ibm-plex-mono',body='tools/node_modules/@fontsource-variable/dm-sans'
const font=file=>'data:font/woff2;base64,'+base(file)
const css=read('board/style.css').replace('FONT_TITLE',font(title+'/files/barlow-condensed-latin-700-normal.woff2')).replace('FONT_BODY',font(body+'/files/dm-sans-latin-wght-normal.woff2')).replace('FONT_MONO',font(mono+'/files/ibm-plex-mono-latin-400-normal.woff2'))
const js=read('board/board.js').replace('BENCH_DATA',JSON.stringify(JSON.parse(read('research/results.json')).summary)).replace('TASK_DATA',read('board/tasks.json'))
const wallMarkup=read('board/wall.html')
const wall=(await build({entryPoints:['tools/wall.js'],bundle:true,write:false,minify:true,legalComments:'none'})).outputFiles[0].text.replace('BAY_BINARY',base('assets/bay.glb'))
const inlineImages=html=>html.replace(/art\/[a-z]+\.(jpg|png)/g,(p,x)=>'data:image/'+(x==='jpg'?'jpeg':x)+';base64,'+base(p))
const credit=notices([title,mono,body])
const template=read('board/index.html').replace('/*STYLE*/',()=>css)
const src=template.replace('<!--WALL-->',()=>wallMarkup).replace('/*BOARD*/',()=>js).replace('/*RIG*/',()=>rig+';\n'+wall)
fs.writeFileSync('LOWLINE.html',inlineImages(src)+credit)
const standalone=template.split('<body>')[0].replace(/<title>.+?<\/title>/,'<title>LOWLINE — Wall test</title>')+
 '<body class="wallpage"><nav><a class="logo" href="LOWLINE.html"><i></i>LOWLINE</a><a href="LOWLINE.html#house">House study ↗</a><a href="fracture.pdf">Research PDF ↗</a></nav><main>'+wallMarkup+'</main><script>'+wall+'</script></body></html>'
fs.writeFileSync('wall.html',inlineImages(standalone)+credit)
