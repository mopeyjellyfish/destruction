// Separate source material from the standalone delivery textures.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
fs.mkdirSync('assets/web',{recursive:true})
const encode=(name,quality,...args)=>execFileSync('magick',[...args,'-quality',String(quality),'assets/web/'+name+'.webp'])
for(const id of ['grass_ground','gravel_road','asphalt_02','brushed_concrete','weathered_plank_siding']){
 const src='assets/surfaces/'+id+'_'
 encode(id,87,src+'Diffuse.jpg')
 // Pack tangent-space X,Y and roughness in RGB, reconstruct Z in the shader.
 encode(id+'_detail',90,'(',src+'nor_gl.jpg','-channel','RG','-separate','+channel',')','(',src+'Rough.jpg','-colorspace','Gray',')','-set','colorspace','sRGB','-combine')
}
// Authored textures ship as WebP. Only re-encode from new originals when provided.
for(const id of ['canopy','garden','paint','panels','livery']){
 const original='assets/'+id+'.png'
 if(fs.existsSync(original))encode(id,94,original)
}
encode('suburban_field_02',89,'assets/surfaces/suburban_field_02.jpg','-resize','512x256')
encode('daylight',90,'assets/surfaces/daylight.jpg','-resize','4096x2048')
