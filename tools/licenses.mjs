import {readFileSync} from 'node:fs'

// Retain notices in standalone downloads as well as the Pages build.
export function notices(fonts){
 const files=['LICENSE','assets/audio/CREDITS.txt','tools/node_modules/three/LICENSE',
  'tools/node_modules/@dimforge/rapier3d-compat/LICENSE',...fonts.map(dir=>dir+'/LICENSE')]
 const scope='LOWLINE code and documentation only. Artwork, textures, models, renders and videos are excluded from the project MIT license.'
 return '\n<!--\n'+scope+'\n\n'+files.map(file=>readFileSync(file,'utf8')).join('\n')+'\n-->'
}
