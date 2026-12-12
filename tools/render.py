"""Lighting and camera for original Sculta GLBs. Run with blender -b -t 8 -P tools/render.py -- 960 8"""
import bpy as b, sys, os
from mathutils import Vector
from math import radians
argv=sys.argv[sys.argv.index('--')+1:]
width,spp=map(int,argv[:2])
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene;s.render.engine='CYCLES'
prefs=b.context.preferences.addons['cycles'].preferences
try:
 prefs.compute_device_type='OPTIX';prefs.refresh_devices()
 for d in prefs.devices:d.use=d.type=='OPTIX'
 if any(d.use for d in prefs.devices):s.cycles.device='GPU'
except TypeError:pass
s.cycles.samples=spp;s.cycles.max_bounces=5;s.cycles.use_denoising=True
s.render.resolution_x=width;s.render.resolution_y=int(width*9/16)
s.render.image_settings.file_format='JPEG';s.render.image_settings.quality=96
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
s.world=b.data.worlds.new('Sky');s.world.use_nodes=True
world=s.world.node_tree
bg=world.nodes['Background'];bg.inputs[0].default_value=(.46,.676,.99,1);bg.inputs[1].default_value=.78
sun=b.data.lights.new('Key','SUN');sun.energy=5.4;sun.angle=.064;sun.color=(1,.813,.63)
o=b.data.objects.new('Sun',sun);s.collection.objects.link(o);o.rotation_euler=Vector((.89,-.17,-.63)).to_track_quat('-Z','Y').to_euler()
cam=b.data.cameras.new('Camera');c=b.data.objects.new('Camera',cam);s.collection.objects.link(c);s.camera=c
def load(name):
 b.ops.import_scene.gltf(filepath=os.path.abspath('assets/'+name+'.glb'))
 return list(b.context.selected_objects)
def vis(obs,on):
 for ob in obs:ob.hide_render=not on
room=load("interior");vis(room,False)
onlyRoom=argv[2:]==['interior']
if onlyRoom:machine,lot,home,destroyed=[],[],[],[]
else:machine=load('crawler');lot=load('lot');home=load('ranch');destroyed=load('breach')
for mat in b.data.materials:
 name=mat.name.split('.')[0];nt=mat.node_tree
 shader=nt.nodes.get('Principled BSDF')
 if not shader:continue
 def node(kind):return nt.nodes.new('ShaderNode'+kind)
 def link(src,dst):nt.links.new(src,dst)
 color=shader.inputs['Base Color'];col=list(color.default_value)
 if name in ['glass','chrome']:
  shader.inputs['Metallic'].default_value=.56
  shader.inputs['Roughness'].default_value=.166
  continue
 geo=node('NewGeometry');noise=node('TexNoise');noise.inputs['Scale'].default_value={'leaf':12,'green':13,'grass':3,'gravel':1.4,'wood':3}.get(name,9);noise.inputs['Detail'].default_value=6
 link(geo.outputs['Position'],noise.inputs['Vector'])
 if name in ('leaf','green'):
  test=node('Math');test.operation='GREATER_THAN';test.inputs[1].default_value=.51
  link(noise.outputs['Fac'],test.inputs[0]);link(test.outputs[0],shader.inputs['Alpha'])
 ramp=node('ValToRGB');link(noise.outputs['Fac'],ramp.inputs[0]);a,z=ramp.color_ramp.elements
 a.position=.29;z.position=.71
 if name in ('oak','honey','walnut','maple'):
  vec=node('VectorMath');vec.operation='MULTIPLY'
  vec.inputs[1].default_value=(.38,12,8) if name!='maple' else (7,12,.35)
  link(geo.outputs['Position'],vec.inputs[0]);link(vec.outputs[0],noise.inputs['Vector'])
  a.position=.23;z.position=.82
 weak=name in ('plaster','linen','ceramic','oat','alloy','tile','steel','sofa','cast','seam','rug','board','enamel','dark','accent','trim','siding','door')
 a.color=[v*(.946 if weak else .54) for v in col[:3]]+[1]
 z.color=[v*(1.036 if weak else 1.18) for v in col[:3]]+[1]
 link(ramp.outputs[0],color)
 grain=node('TexNoise');grain.inputs['Scale'].default_value=47;grain.inputs['Detail'].default_value=3
 link(geo.outputs['Position'],grain.inputs['Vector'])
 bump=node('Bump');bump.inputs['Distance'].default_value=.001 if weak else .012;bump.inputs['Strength'].default_value=.16 if weak else .62
 link(grain.outputs[0],bump.inputs['Height']);link(bump.outputs[0],shader.inputs['Normal'])
def shoot(name,eye,aim,lens):
 if argv[2:] and name not in argv[2:]:return
 c.location=eye;c.rotation_euler=(Vector(aim)-Vector(eye)).to_track_quat('-Z','Y').to_euler();cam.lens=lens
 s.render.filepath=os.path.abspath('art/'+name+('.png' if name=='rig' else '.jpg'));b.ops.render.render(write_still=True)
vis(destroyed,False)
eye=(-6.9,10.2,5.1);target=(3.83,.03,2.43)
shoot('approach',eye,target,32)
shoot('work',(-6.21,4.25,4.64),(4.51,.57,2.11),26)
vis(home,False);vis(destroyed,True)
for obj in machine:
 if not obj.parent:obj.location.x+=.97
shoot('strike',eye,target,32)
shoot('bite',(2.44,5.47,2.09),(7.4,0,1.95),40)
vis(destroyed,False);vis(machine,False);vis(home,True)
shoot('site',(-5.25,9.35,5.31),(10.44,-1.85,1.498),34)
vis(home,False);flat=[] if onlyRoom else load('flat')
shoot('clear',(-5.25,9.35,5.31),(10.44,-1.85,1.498),34)
vis(flat,False);vis(machine,True);vis(lot,False)
vis(machine,False);vis(room,True)
o.rotation_euler=Vector((-.39,.41,-.78)).to_track_quat('-Z','Y').to_euler()
bg.inputs[0].default_value=(.77,.826,.875,1)
shoot("interior",(7.46,-6.63,5.39),(3.23,2.06,1.066),40)
o.rotation_euler=Vector((.89,-.17,-.63)).to_track_quat('-Z','Y').to_euler()
bg.inputs[0].default_value=(.46,.676,.99,1)
vis(machine,True);vis(room,False)
s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
cam.type='ORTHO';cam.ortho_scale=11.96
shoot('rig',(-.4,19,5),(3.15,0,2.92),36)
