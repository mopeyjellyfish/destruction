"""Download CC0 source maps and optional temporary tree meshes for the offline bake."""
import hashlib,json,subprocess,sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
def fetch(url):
 return subprocess.check_output(['curl','-fsSL','--max-time','150','--retry','2','-A','Lowline scenery build',url])
def transfer(t):
 path,info=t
 if path.exists() and hashlib.md5(path.read_bytes()).hexdigest()==info['md5']:return
 data=fetch(info['url'])
 if hashlib.md5(data).hexdigest()!=info['md5']: raise ValueError(path)
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_bytes(data)
 print(path, len(data),flush=True)
jobs=[]
if '--trees' in sys.argv:
 for n in ['tree_small_02','island_tree_02']:
  root=Path('/tmp/lowline-forest')/n
  meta=json.loads(fetch('https://api.polyhaven.com/files/'+n))
  entry=meta['gltf']['1k']['gltf']
  jobs.append((root/'alpha.jpg',meta['leaves_alpha']['1k']['jpg']))
  jobs.append((root/'source.gltf',entry))
  jobs.extend((root/f,info) for f,info in entry['include'].items())
else:
 for name,asset in [('daylight','kloofendal_48d_partly_cloudy_puresky'),('suburban_field_02','suburban_field_02')]:
  sky=json.loads(fetch('https://api.polyhaven.com/files/'+asset))
  jobs.append((Path('assets/surfaces')/(name+'.jpg'),sky['tonemapped']))
 for n in ['grass_ground','gravel_road','asphalt_02','brushed_concrete','weathered_plank_siding']:
  entry=json.loads(fetch('https://api.polyhaven.com/files/'+n))
  for key,res in [('Diffuse','2k'),('nor_gl','1k'),('Rough','1k')]:
   jobs.append((Path('assets/surfaces')/(n+'_'+key+'.jpg'),entry[key][res]['jpg']))
with ThreadPoolExecutor(5) as pool:
 list(pool.map(transfer,jobs))
