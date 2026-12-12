"""Street modules in metres. Local x increases away from the curb, z along it."""
import model as m
from math import atan2,degrees,hypot
m.palette.update(clap='E1DCC9',soffit='F4F1E5',shutter='28363B',flashing='58544E',screen='263947',entry='934527',mason='9F6551',foundation='96918B',garage='DDDACE',tiles='45413E')
def box(mat,x,z,y,w,d,h):
 m.box(mat,(x,-z,y),(w,d,h))
def window(z,y,w=1.52,x=0,side=False):
 def panel(mat,b,offset,v,t,l,h):
  if side:box(mat,z+offset,x-b*(1 if x>0 else -1),y+v,l,t,h)
  else:box(mat,x+b,z+offset,y+v,t,l,h)
 panel('soffit',-.042,0,0,.105,w+.15,1.52)
 panel('screen',-.108,0,0,.04,w,1.38)
 panel('soffit',-.14,0,0,.04,w,.055)
 panel('soffit',-.14,0,0,.04,.045,1.38)
 panel('soffit',-.13,0,-.765,.16,w+.23,.085)
 if not side:
  for s in [-1,1]:panel('shutter',-.066,s*(w/2+.25),0,.103,.31,1.49)
def roof(x,z,y,depth,span,rise,cross=False):
 # Sculta prism and two overhanging pitched roof planes with separate fascia.
 w=span/2
 if cross:
  m.part('extrude2d(['+','.join('('+m.xyz(p)+')' for p in [(-w,0),(w,0),(0,rise)])+'],'+m.xyz([-depth/2,depth/2])+')','clap',(x,-z,y),(90,0,90))
 else:m.side('clap',-z,depth,[(x-w,y),(x+w,y),(x,y+rise)])
 for s in (-1,1):
  length=hypot(w,rise)+.47
  tilt=s*degrees(atan2(rise,w))
  for mat,dy,thick,extra in [('soffit',-.058,.14,0),('tiles',.04,.113,.08)]:
   a=s*(w/2+.17)
   if cross:m.box(mat,(x,-z+a,y+rise*.5+dy-.063),(depth+.72+extra,length+extra,thick),0,(-tilt,0,0))
   else:m.box(mat,(x+a,-z,y+rise*.5+dy-.063),(length+extra,depth+.72+extra,thick),0,(0,tilt,0))
def home(i):
 m.group='home'+str(i)
 eave=[3.25,5.96,3.46][i]
 box('foundation',5,0,.19,10.05,16.04,.42)
 box('clap',5,0,eave*.5+.16,10,16,eave-.31)
 roof(5,0,eave,16,10,[2.13,1.84,2.39][i])
 for z in [-7.93,7.93]:box('soffit',-.03,z,eave/2,.12,.145,eave)
 for z in [-5.62,1.02]:window(z,1.74,2.12 if z<0 else 1.32)
 if i==1:
  for z in [-5.62,-1.65,1.25,5.42]:window(z,4.46)
  box('soffit',-.06,0,3.14,.18,16,.19)
 for z in [-8,8]:
  for x in [2,6.9]:
   window(x,1.76,1.26,z,True)
   if i==1:window(x,4.52,1.26,z,True)
 for z in (-5.2,-1.1,4.5):
  box('soffit',10.04,z,1.8,.1,2,1.52)
  box('screen',10.11,z,1.8,.053,1.83,1.35)
 # Porch, doorway and steps
 box('soffit',-.08,-1.65,1.48,.16,1.38,2.44)
 box('entry',-.18,-1.65,1.46,.12,1.12,2.26)
 box('screen',-.25,-1.65,1.95,.04,.8,.78)
 box('foundation',-.99,-1.65,.163,2.02,3.81,.35)
 box('foundation',-2.25,-1.65,.089,.52,1.84,.18)
 if i==2:
  roof(-.32,-1.65,2.94,3.77,3.89,1.33,True)
 else:
  box('soffit',-1.04,-1.65,2.85,2.11,4,.26)
  box('tiles',-1.065,-1.65,3.02,2.18,4.14,.14)
 for z in [-3.28,-.02]:
  box('soffit',-1.77,z,1.58,.175,.175,2.78)
  box('mason',-1.77,z,.622,.39,.39,.85)
 # Front-loaded garage
 box('clap',-1.04,5.4,1.52,2.1,5.14,3.06)
 roof(-.35,5.4,3.04,3.57,5.14,1.14,True)
 box('soffit',-2.14,5.4,1.31,.151,4.57,2.7)
 box('garage',-2.23,5.4,1.25,.08,4.32,2.51)
 for l in range(4):
  box('screen',-2.285,3.86+1.03*l,2.18,.032,.82,.256)
  box('foundation',-2.28,5.4,.52+l*.47,.03,4.31,.022)
 for z in [-7.89,7.89]:box('soffit',-.12,z,1.55,.09,.09,3.1)
 box('mason',6.5,-5.27,eave+1.28,.86,1.17,3.31)
 box('flashing',6.5,-5.27,eave+2.94,.99,1.27,.18)
for i in range(3):home(i)
# Parked crossover. The rear hatch faces the sidewalk.
m.group='wagon'
m.palette.update(bodycoat='446683',windshield='224052',seal='1E2125',tail='A22219',plate='D0CCB0')
def auto(mat,x,z,y,w,d,h,r=0):
 m.box(mat,(x,-z,y),(w,d,h),r)
auto('seal',0,0,.465,4.61,1.86,.26,.072)
auto('bodycoat',0,0,.806,4.66,1.886,.648,.113)
auto('seal',-.1,0,1.112,4.27,1.907,.065,.021)
m.side('windshield',0,1.755,[(-2.197,1.107),(1.454,1.107),(.664,1.71),(-1.812,1.71)])
auto('bodycoat',-.583,0,1.724,2.669,1.794,.108,.047)
auto('seal',-2.33,0,.634,.068,1.77,.14,.024)
auto('plate',-2.345,0,.794,.044,.49,.22,.014)
auto('chrome',-2.344,0,1.006,.04,1.64,.035)
for s in [-1,1]:
 for x in [-1.432,1.466]:
  for mat,z,r,d,k in [('rubber',.936,.372,.19,18),('steel',1.04,.235,.025,16),('dark',1.06,.175,.027,12),('edge',1.079,.089,.025,8)]:
   m.cy(mat,(x,z*s,.392),r,d,'y',k)
  for j in range(5):
   m.box('edge',(x,s*1.078,.392),(.358,.021,.028),0,(j*36,0,0))
 for x in [-1.48,-.36,.624]:
  auto('seal',x,s*.884,1.409,.102,.04,.613)
 for x in [-.91,.088]:
  auto('chrome',x,s*.956,1.024,.216,.029,.033)
 auto('bodycoat',.84,s*1.016,1.227,.19,.277,.118,.03)
 auto('seal',-.52,s*.68,1.803,2.2,.06,.064)
 auto('tail',-2.28,s*.71,.981,.174,.397,.185,.045)
 auto('lamp',2.282,s*.69,.958,.146,.411,.155,.042)
 auto('seal',0,s*.945,.573,2.29,.035,.075)
m.save('neighbors')
# Retain the original slab, fences and survey stakes for the game. The
# concept render's ground blocks and proxy trees remain in the study kit.
for line in m.Path('assets/lot.sculta').read_text().splitlines():
 if line.startswith(('pine_','wood_','slab_0002 ')) or 'group("markers")' in line:
  m.parts.append(line)
m.save('site')
