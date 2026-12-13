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
# Distant businesses, a dairy farm and masonry apartments. All three
# frontages face local -X, as do the original neighbourhood modules.
m.palette.update(steelblue='456474',quarry='A49D8F',brickred='8D4932',tin='A9B1B1')
m.group='works'
box('quarry',7,0,3.5,14,19,7)
box('steelblue',7,0,6.63,14.3,19.3,.8)
for z in [-6,0,6]:
 box('screen',-.05,z,2.55,.22,5,5.1)
 box('tin',-.18,z,2.41,.08,4.6,4.79)
 for j in range(8):box('flashing',-.24,z,.28+j*.575,.06,4.6,.048)
 for s in [-1,1]:
  box('accent',-.51,z+2.4*s,.64,.22,.22,1.28)
  box('steelblue',6.85,z+3*s,3.42,14.15,.2,6.84)
 box('roof',-.55,z,5.31,1.78,5.75,.165)
 box('tin',7,z,7.56,3.1,2.15,1.04)
for s in [-1,1]:
 for i in range(5):
  box('screen',1.79+i*2.62,s*9.53,4.86,2.22,.08,1.25)
  box('soffit',1.79+i*2.62,s*9.53,4.86,.08,.1,1.25)
m.group='flats'
box('mason',6,0,6.28,12,18,12.56)
box('foundation',6,0,.66,12.16,18.16,1.32)
box('roof',6,0,12.66,12.47,18.47,.28)
box('quarry',8,-3,13.45,3.1,4.75,1.54)
for i in range(4):
 y=1.86+i*3.04
 for col in range(6):
  z=(col-2.5)*2.9
  box('screen',-.064,z,y,.16,1.99,1.85)
  box('soffit',-.166,z,y,.078,.076,1.85)
  box('quarry',-.17,z,y-.936,.48,2.13,.103)
  if col in (1,4):
   box('quarry',-.67,z,y-1.31,1.45,2.7,.16)
   box('steelblue',-1.36,z,y-.81,.089,2.65,.94)
 for s in [-1,1]:
  for x in [1.9,4.73,7.33,10.05]:box('screen',x,s*9.05,y,1.71,.13,1.84)
m.group='dairy'
box('brickred',7,0,2.58,14,12,5.16)
for s in [-1,1]:
 m.box('tiles',(7,-3.06*s,6.81),(14.84,7.16,.188),0,(29.4*s,0,0))
 for x in [0,14]:
  box('soffit',x,s*5.96,2.58,.2,.22,5.16)
 for x in [2,5,8,11]:box('screen',x,s*6.036,2.7,1.39,.121,1.58)
for x in [0,14]:
 m.part("extrude2d([(0,-6),(3.37,0),(0,6)],-0.08,0.08)","brickred",(x,0,5.14),(0,-90,0))
 box('soffit',x,0,4.98,.24,12.22,.165)
box('soffit',-.09,0,2.14,.24,4.8,4.28)
box('entry',-.268,0,2,.12,4.39,4)
for s in [-1,1]:m.box('soffit',(-.38,0,2),(.085,5.81,.16),0,(42*s,0,0))
m.cy('tin',(8,-9,5.5),2.12,11,'z',20)
for i in range(9):m.cy('flashing',(8,-9,.9+i*1.24),2.16,.086,'z',20)
for i in range(6):m.cy('steelblue',(8,-9,11.12+i*.249),2.23-.32*i,.25,'z',20)
m.group='paddock'
for i in range(8):box('wood',0,i*2.45-8.575,.66,.154,.154,1.32)
for y in [.43,1.03]:box('pine',0,0,y,.1,19.6,.139)
m.save('neighbors')
