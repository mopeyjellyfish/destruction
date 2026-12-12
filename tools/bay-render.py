"""Offline material study. Meshes and all cut faces are authored in bay.sculta."""
import bpy as b, os, json, sys, math
from mathutils import Vector,Quaternion,Matrix
argv=sys.argv[sys.argv.index('--')+1:]
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
try:
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX'
 if any(d.use for d in prefs.devices):s.cycles.device='GPU'
except TypeError:pass
s.cycles.samples=int(argv[1]);s.cycles.max_bounces=5;s.cycles.use_denoising=True
s.render.resolution_x=int(argv[0]);s.render.resolution_y=int(argv[0])*9//16
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=96
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True
s.world.node_tree.nodes['Background'].inputs[0].default_value=(.67,.79,.9,1)
key=b.data.lights.new('Key','SUN');key.energy=4.2;key.angle=.15;key.color=(1,.864,.72)
o=b.data.objects.new('Sun',key);s.collection.objects.link(o);o.rotation_euler=Vector((-.54,.58,-.88)).to_track_quat('-Z','Y').to_euler()
cam=b.data.cameras.new('Camera');c=b.data.objects.new('Camera',cam);s.collection.objects.link(c);s.camera=c
cam.type='ORTHO';cam.ortho_scale=7.7
kit=json.load(open('assets/bay.json'))['nodes']
b.ops.import_scene.gltf(filepath=os.path.abspath('assets/bay.glb'))
obs={ob.name:ob for ob in b.context.selected_objects if ob.name in kit}
assert len(obs)==len(kit)
for mat in b.data.materials:
 name=mat.name.split('.')[0];nt=mat.node_tree;bs=nt.nodes.get('Principled BSDF')
 if not bs:continue
 if name=='pane':
  bs.inputs['Transmission Weight'].default_value=.62;bs.inputs['Roughness'].default_value=.08
  continue
 def node(t):return nt.nodes.new('ShaderNode'+t)
 def link(a,z):nt.links.new(a,z)
 base=bs.inputs['Base Color'];col=base.default_value[:3]
 coord=node('TexCoord')
 noise=node('TexNoise');noise.inputs['Detail'].default_value=5
 val={'fir':(62,52,2.4),'sap':(70,55,3.1),'wood':(3,70,50),'oak':(53,62,3),'lap':(4,23,57),'lapB':(3,18,44),'batt':(42,37,13),'strand':(54,48,27),'ground':(1.6,1.6,1.6)}
 vec=node('VectorMath');vec.operation='MULTIPLY';vec.inputs[1].default_value=val.get(name,(32,32,32))
 link(coord.outputs['Object'],vec.inputs[0]);link(vec.outputs[0],noise.inputs[0]);noise.inputs['Scale'].default_value=1
 noise.inputs['Distortion'].default_value=.38
 scale=.45 if name in ['sap','fir','wood','strand','oak'] else .18 if name in ['batt','slab'] else .053
 ramp=node('ValToRGB')
 for el,pos,t in zip(ramp.color_ramp.elements,[.3,.72],[1-scale,1+scale*.69]):
  el.position=pos;el.color=[v*t for v in col]+[1]
 link(noise.outputs[0],ramp.inputs[0]);link(ramp.outputs[0],base)
 bump=node('Bump');bump.inputs['Distance'].default_value=.0012 if name!='batt' else .007;bump.inputs['Strength'].default_value=.42
 link(noise.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
 if name=='ground':base.default_value=(.68,.69,.631,1)
rest={name:ob.matrix_world.copy() for name,ob in obs.items()}
if len(argv)>2:
 poses=json.load(open('research/poses.json'))
 for shot in argv[2:]:
  for name,ob in obs.items():
   ob.matrix_world=rest[name]
   if name in poses[shot]:
    center,t,q=poses[shot][name]
    source=Vector((center[0],-center[2],center[1]))
    target=Vector((t[0],-t[2],t[1]))
    rot=Quaternion((q[3],q[0],-q[2],q[1]))
    ob.matrix_world=Matrix.Translation(target)@rot.to_matrix().to_4x4()@Matrix.Translation(-source)@rest[name]
  rear=shot in ['spill','punch','shatter']
  cam.ortho_scale={'peel':3.23,'punch':3.72,'spill':3.93,'shatter':2.63}[shot]
  point=Vector((1.09 if shot=='shatter' else 2.862,.264 if rear else -.23,1.412 if shot!='spill' else 1.35))
  c.location=point+Vector((-4,8,1.98) if rear else (3,-8,1.95))
  c.rotation_euler=(point-c.location).to_track_quat('-Z','Y').to_euler()
  o.rotation_euler=Vector((-.54,-.72 if rear else .58,-.83)).to_track_quat('-Z','Y').to_euler()
  s.render.filepath=os.path.abspath('art/'+shot+'.jpg');b.ops.render.render(write_still=True)
else:
 # Explode layers without modifying any mesh.
 sep={'Siding':1.55,'Battens':1.19,'Wrap':.96,'Sheathing':.63,'Window':.25,'Frame':0,'Insulation':-.38,'Drywall':-.81,'Cabinet':-1.12}
 for name,ob in obs.items():
  layer=kit[name]['layer']
  ob.location.y-=sep.get(layer,0)
  if layer=='Roof':ob.location.z+=.28
  if name=='yard':ob.location.z-=.2
  if layer in ['Siding','Wrap','Sheathing','Battens'] and kit[name]['boxes'][0][0]>1.86:
   for child in ob.children_recursive: child.hide_render=True
  if layer=='Window':ob.location.y-=1.36
 c.location=(8.45,-7.23,4.28)
 c.rotation_euler=(Vector((1.99,-.21,1.27))-c.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=os.path.abspath('art/layers.jpg');b.ops.render.render(write_still=True)
