"""Author review models as plain Sculta-Pipe programs, then invoke Sculta's strict GLB exporter."""
from math import *
from random import Random
from pathlib import Path
import subprocess,sys
rng=Random(78)
r=rng.uniform
palette=dict(enamel='FFA609',accent='FFBF21',dark='242C32',rubber='13191D',steel='485058',edge='889193',chrome='D6E1E2',glass='213F4F',lamp='FFFADE',red='DD4221',alloy='AEB7AC',siding='87AAA5',trim='F3EDCF',door='C34320',shingle='41454A',roof='34383D',pine='D79954',wood='E8BC82',board='E1D6B6',brick='964D32',slab='A79F89',grass='889045',green='415524',leaf='6A7933',bark='483629',gravel='A48664',earth='886544',asphalt='595853',white='FFFFFF',dust='CEAA7D')
parts=[]
group='tracks'
def n(x):return str(round(x,5))
def xyz(p):return ','.join(map(n,p))
def part(geo,m,at=None,rot=None,b=0,label=None):
 c=palette[m]
 mat=','.join(n((int(c[i:i+2],16)/255)) for i in [0,2,4])
 if b: geo+=f' | bevel(all,{n(b)})'
 if rot:geo+=' | rot('+xyz(rot)+')'
 if at:geo+=' | move('+xyz(at)+')'
 metal=.85 if m in ('edge','chrome','steel','alloy') else .15 if m in ('enamel','dark') else 0
 rough=.15 if m in ('glass','chrome') else .35 if m in ('dark','enamel','edge','accent') else .76
 parts.append(f'{label or m}_{len(parts):04d} = {geo} | mat("{m}",color=({mat}),metallic={metal},roughness={rough}) | group("{group}")')
def box(m,at,size,b=0,rot=None,label=None):part('box('+xyz(size)+')',m,at,rot,b,label)
def cy(m,at,rad,w,axis='y',seg=24):part(f'cyl({n(rad)},{n(w)},axis={axis},segs={seg})',m,at)
def path(m,pts,rad):part('tube(['+','.join('('+xyz(p)+')' for p in pts)+'],r='+n(rad)+',segs=10)',m)
def side(m,y,w,pts):part('extrude2d(['+','.join('('+xyz(p)+')' for p in pts)+'],'+xyz([-w/2,w/2])+')',m,(0,y,0),(90,0,0))
def bar(m,y,a,b,w,h):
 x,z=a;u,v=b
 box(m,((x+u)/2,y,(z+v)/2),(hypot(x-u,z-v),w,h),min(.012,h*.18), (0,degrees(atan2(z-v,u-x)),0))
def pin(x,z,w,rd=.144):
 cy('dark',(x,0,z),rd,w);cy('edge',(x,0,z),rd*.68,w+.03);cy('steel',(x,0,z),rd*.45,w+.05,'y',8)
def ram(y,a,b,rd):
 x,z=a;u,v=b
 def p(t):return (x+(u-x)*t,y,z+(v-z)*t)
 for m,s,t,d in [('chrome',0,1,.65),('enamel',.015,.61,1),('dark',.58,.63,1.09),('accent',.04,.08,1.07)]:
  path(m,[p(s),p(t)],rd*d)
 for i in [0,1]:cy('dark',p(i),rd*1.12,rd*2.15);cy('edge',p(i),rd*.59,rd*2.38)
def save(name):
 src=Path('assets/'+name+'.sculta');src.write_text('\n'.join(parts)+'\n')
 print(name,len(parts),flush=True)
 with open('/tmp/lowline-'+name+'.log','w') as log:
  subprocess.run(['sculta','eval','--scene','--out',str(src.with_suffix('.glb')),str(src)],stdout=log,check=True)
 parts.clear()
if 'rig' in sys.argv:
 box('dark',(0,0,.62),(2.9,2.17,.54),.11)
 for s in [-1,1]:
  y=s*1.10
  box('steel',(0,y,.52),(3.42,.55,.54),.09)
  for i in range(9):
   x=(i-4)*.42
   h,rd=(.5,.415) if abs(x)>1.6 else (.307,.201)
   for m,f,w in [('rubber',1,.6),('steel',.84,.63),('dark',.63,.65),('edge',.41,.67),('steel',.32,.68)]:
    cy(m,(x,y,h),rd*f,w)
   if rd>.4:
    for j in range(10):cy('edge',(x+.225*cos(j*pi/5),y+.333*s,h+.225*sin(j*pi/5)),.023,.033,'y',6)
  for x in [-.86,0,.86]:cy('rubber',(x,y,.81),.1,.58)
  shoes=[(i*.1866667-1.58667,z,a) for i in range(18) for z,a in [(.07,0),(.93,180)]]
  for t in [-1,1]:
   for i in range(8):
    a=(i+.5)*pi/8
    shoes.append(((1.68+.43*sin(a))*t,.5-.43*cos(a),-t*degrees(a)))
  for i,(x,z,a) in enumerate(shoes):
   box('dark',(x,y,z),(.179,.73,.093),.01,(0,a,0))
   for d in [-.055,.055]:
    box('steel',(x-.052*sin(radians(a))+d*cos(radians(a)),y,z-.052*cos(radians(a))-d*sin(radians(a))),(.023,.728,.028),0,(0,a,0))
   cy('steel',(x,y,z),.051,.752,'y',10)
 for i,m in enumerate(['steel','dark','edge','rubber']):cy(m,(0,0,.92+i*.065),.91-i*.013,.068,'z',48)
 group='upper'
 box('dark',(-.59,0,1.255),(4.35,2.87,.34),.105)
 box('enamel',(-2.24,0,1.862),(1.22,2.9,1.283),.2)
 box('dark',(-2.764,0,1.93),(.196,2.6,.6),.07)
 for i in range(3):
  box('accent',(-2.868,.18-.18*i,1.929),(.023,.113,.274),0,(-22,0,0))
 for s in [-1,1]:
  box('red',(-2.866,s*1.063,1.95),(.03,.228,.148),.012)
  box('enamel',(-1.154,s*.97,1.922),(1.388,.94,1.058),.064)
  box('dark',(-1.33,s*1.445,2.06),(1.7,.038,.53),.018)
  for i in range(10):box('steel',(-1.114+.058*i,s*1.47,2.057),(.029,.017,.398),.004,(0,-15,0))
  box('edge',(-2.06,s*1.456,1.51),(.45,.02,.058))
  for j in range(3):box('accent',(-2.1+.124*j,s*1.47,2.05),(.077,.02,.3),0,(0,-22,0))
 box('dark',(-1.376,0,2.11),(1.79,1.11,1.07),.102)
 for i in range(14):box('steel',(-1.87+.077*i,0,2.65),(.042,.84,.016))
 cy('steel',(-1.73,-.66,2.74),.062,.64,'z')
 cy('dark',(-1.73,-.66,2.66),.099,.39,'z')
 box('enamel',(.519,-.98,1.79),(1.87,.874,.75),.053)
 for i in range(8):box('dark',(.86+.068*i,-1.42,1.89),(.032,.02,.27))
 for x in [-1.46,-.82,-.22,.33]:cy('dark',(x,-1.313,2.595),.022,.974,'z')
 path('dark',[(-1.46,-1.313,3.07),(.32,-1.313,3.07),(.68,-1.313,2.23)],.027)
 # glazed cab, front rake, split side lights, handrails, mirrors and work lights
 box('rubber',(.462,.874,1.68),(1.738,1.09,.56),.089)
 side('glass',.874,1.048,[(-.35,1.81),(1.37,1.81),(1.45,2.14),(1.132,3.274),(-.302,3.274)])
 for y in [.353,1.394]:
  for a,b,h in [((-.34,1.69),(-.302,3.31),.136),((1.36,1.72),(1.444,2.144),.085),((1.45,2.14),(1.132,3.274),.09),((.028,1.65),(.028,3.28),.095),((.92,1.64),(.92,3.28),.056),((-.32,1.9),(1.38,1.9),.102),((.014,2.44),(.91,2.44),.034)]:
   bar('dark',y,a,b,.078,h)
 box('dark',(.425,.87,3.294),(1.678,1.171,.155),.064)
 box('steel',(.488,.874,3.37),(.9,.8,.049),.022)
 box('enamel',(.262,1.422,1.678),(1.346,.051,.274),.021)
 box('dark',(.234,1.465,1.741),(.21,.08,.044),.017)
 for i in range(2):
  box('steel',(.57,1.51,1.21+i*.193),(.81,.18,.059),.01)
  box('dark',(1.291,.51+i*.746,3.258),(.191,.232,.146),.022)
  box('lamp',(1.391,.51+i*.746,3.258),(.025,.204,.112),.011)
 path('dark',[(1.05,1.421,3.237),(1.09,1.714,3.245),(1.098,1.762,3.012)],.022)
 box('dark',(1.093,1.76,2.98),(.11,.168,.323),.03)
 path('edge',[(1.05,1.435,1.41),(1.05,1.526,1.65),(1.05,1.526,2.39),(1.05,1.418,2.5)],.018)
 cy('rubber',(-.23,.55,3.413),.09,.125,'z')
 cy('accent',(-.23,.55,3.52),.076,.125,'z')
 group='boom'
 side('enamel',0,.47,[(.268,1.632),(.32,1.42),(.714,1.407),(2.56,4.155),(2.92,4.47),(5.146,5.065),(5.252,5.277),(5.12,5.472),(2.658,5.325),(2.16,5.157),(1.831,4.828)])
 for s in [-1,1]:
  bar('accent',s*.239,(.61,1.82),(2.39,4.79),.022,.065)
  ram(s*.389,(1.252,1.527),(2.158,4.323),.115)
  for i in range(3):
   y=s*(.1+i*.056)
   path('rubber',[(.04,y,1.89),(1.813,y,4.923),(2.128,y,5.244),(2.621,y,5.421),(4.718,y,5.553),(5.109,y,5.833),(5.41,y,5.717),(5.672,y,5.071)],.022)
 pin(.5,1.57,.68);pin(2.158,4.323,.843,.12)
 ram(0,(2.34,5.281),(4.985,5.914),.123)
 group='stick'
 side('enamel',0,.374,[(4.841,5.996),(5.174,6.02),(5.602,5.113),(6.106,2.587),(5.99,2.37),(5.777,2.399),(4.86,5.084)])
 pin(5.041,5.28,.617,.191);pin(4.985,5.914,.434,.121)
 ram(0,(5.572,5.124),(6.49,2.91),.098)
 for s in [-1,1]:bar('dark',s*.24,(5.887,3.11),(6.49,2.91),.093,.125)
 pin(6.49,2.91,.604,.11)
 ram(0,(5.04,4.49),(5.171,2.406),.087)
 # Common bucket pin. At 0.65 rad the four tines line up between the five teeth.
 group='thumb'
 tc,ts=cos(.65),sin(.65)
 tip=(5.929-.762*tc-1.701*ts,2.532+.762*ts-1.701*tc)
 for y in [-.36,-.12,.12,.36]:
  side('enamel',y,.078,[(6.011,2.644),(5.963,2.414),(5.037,2.151),(4.565,1.922),tip,(4.334,1.986),(4.81,2.378),(5.171,2.561)])
 cy('dark',(5.174,0,2.386),.074,.847);pin(5.929,2.532,.847,.112)
 group='bucket'
 bar('steel',0,(6.49,2.91),(6.43,2.29),.245,.176)
 side('dark',0,.593,[(5.71,2.186),(5.791,2.644),(6.55,2.407),(6.629,2.056)])
 pin(5.929,2.532,.71,.138);pin(6.43,2.29,.717,.117)
 profile=[(5.692,2.148),(6.691,2.148),(6.971,1.958),(7.035,1.64),(6.934,1.269),(6.681,1.075),(5.586,.95)]
 for y in [-.569,.569]:side('steel',y,.072,profile)
 for a,b in zip(profile,profile[1:]):bar('steel',0,a,b,1.145,.104)
 for y in [-.48,-.24,0,.24,.48]:
  side('edge',y,.128,[(5.791,1.074),(5.758,.878),(5.167,.831),(5.315,.94)])
  bar('dark',y,(6.056,.96),(6.714,1.033),.111,.075)
 save('crawler')
# House front at X=7.75, ridge X=11.95. Split the central bays for the second storyboard pose.
if 'lot' in sys.argv:
 group='lot'
 box('grass',(5,0,-.113),(280,280,.21))
 box('gravel',(-.18,0,-.065),(17.2,8,.13))
 box('slab',(11.95,-1.8,.096),(8.55,14.55,.216))
 box('asphalt',(-10,0,-.048),(6,195,.1))
 for y in [-5.6,6]:
  for i in range(7):box('slab',(7.03-i*.978,y,.021),(.974,1.177,.065),.015)
 for i in range(146):
  x,y=r(-7,7.5),r(-4.54,4.54)
  box('earth' if i%2 else 'slab',(x,y,.008),(r(.022,.104),r(.03,.152),r(.01,.049)),0,(r(-18,18),0,r(0,180)))
 for y in [1.13,-1.13]:
  for i in range(26):box('earth',(-6.79+i*.19,y,.007),(.048,.711,.012))
 for i in range(57):
  y=-14+i*.485
  box('pine',(21,y,.905),(.12,.456,1.8))
 for y in [11.45,-13.3]:
  for i in range(57):box('pine',(-6+i*.48,y,.857),(.465,.1,1.72))
  for i in range(13):box('wood',(-6+i*2.2,y-copysign(.081,y),.89),(.143,.14,1.804))
  for h in [.31,1.37]:box('wood',(7.48,y-copysign(.07,y),h),(27.42,.087,.105))
 group='trees'
 # repeated branch clusters
 for i in range(47):
  x,y=(r(-15,36),(-1 if i%2 else 1)*r(14,25)) if i<24 else (r(22,34),r(-14,14))
  h=r(5,11)
  part(f'cone({h*.025},{h*.006},{h*.73},segs=9)','bark',(x,y,h*.365))
  for j in range(13):
   dx,dy=r(-.23,.23)*h,r(-.23,.23)*h
   z=h*r(.47,1.04)
   path('bark',[(x,y,.36*h),(x+dx,y+dy,z)],.086)
   part(f'sphere({h*r(.105,.188)},segs=9,rings=6)',rng.choice(['green','leaf']),(x+dx,y+dy,z),(20,j*29,0))
 for i in range(96):
  x,y=r(24,46),r(-41,23)
  if i%2:x,y=r(-4,39),r(-36,-16)
  part(f'sphere({r(2,5)},segs=8,rings=6)',rng.choice(['green','leaf']),(x,y,r(-1,3)))
 for x,y in [(6.92,4.32),(7.1,3.37),(6.98,-8.17),(7.02,-7.18),(9,6.22),(11,6.22),(10,6.2)]:
  for i in range(18):
   part(f'sphere({r(.17,.43)},segs=8,rings=5)',rng.choice(['green','leaf']),(x+r(-.43,.43),y+r(-.46,.46),r(.16,.63)))
 group='markers'
 for x,y in [(6,5.85),(6,-9.8),(17,5.85),(17,-9.8)]:
  box('door',(x,y,.68),(.094,.094,1.36))
  box('white',(x,y,1.104),(.106,.106,.104))
 save('lot')
if 'house' in sys.argv:
 for broken in (False,True):
  group='rear'
  box('siding',(16.12,-1.8,1.48),(.166,14.4,2.56))
  for s,y in [(1,5.4),(-1,-9)]:
   group='gable'+str(s+1)
   side('siding',y,.15,[(7.75,.21),(16.15,.21),(16.15,2.76),(11.95,4.335),(7.75,2.76)])
   for i in range(29):
    w=min(8.38,(4.327-(.276+i*.139))*5.33)
    box('siding',(11.95,y+s*.09,.276+i*.139),(w,.035,.144),0,(s*9,0,0))
   for x in [7.77,16.12]:box('trim',(x,y+s*.08,1.48),(.19,.139,2.56))
   box('trim',(11.95,y+s*.12,3.39),(1.11,.08,.537))
   for i in range(6):box('dark',(11.95,y+s*.165,3.2+.072*i),(.95,.047,.032))
   for x in [9.72,14.13]:
    box('trim',(x,y+s*.135,1.63),(1.55,.097,1.39))
    box('glass',(x,y+s*.18,1.63),(1.41,.048,1.24))
    for h in [1.61,1.976]:box('trim',(x,y+s*.212,h),(1.42,.068,.044))
    for d in [-.44,0,.44]:box('trim',(x+d,y+s*.21,1.63),(.04,.048,1.27))
   for f in [1,-1]:bar('trim',y+s*.458,(11.95,4.385),(11.95+f*4.686,2.63),.169,.194)
  group='inside'
  box('board',(12.04,-1.8,1.44),(.105,14.3,2.48))
  for y in [-5.7,-2.2,2.4]:box('board',(9.94,y,1.49),(4.18,.115,2.56))
  for j in range(8):
   y=-8.1+j*1.8; group=f'bay{j}'
   damaged=broken and j in (4,5)
   # segmented roof surface, behind it a line of open web trusses
   for s in [-1,1]:
    if s<0 and damaged:continue
    w=1.8+(.45 if j in (0,7) else 0)
    yc=y+(-.225 if j==0 else .225 if j==7 else 0)
    bar('roof',yc,(11.95,4.317),(11.95+s*4.67,2.566),w,.127)
    for k in range(26):
     u=4.67*k/26
     box('shingle' if (k+j)%4 else 'roof',(11.95+s*(u+.09),yc,4.399-.375*(u+.09)),(.207,w,.037),0,(0,21.73*s,0))
    box('trim',(11.95+s*4.67,yc,2.589),(.112,w,.216))
    box('alloy',(11.95+s*4.77,yc,2.596),(.12,w,.125),.018)
   box('roof',(11.95,yc,4.413),(.28,w,.08),.026)
   for u in [y-.88,y-.28,y+.32]:
    bar('wood',u,(11.95,4.21),(16.07,2.676),.056,.135)
    if damaged:
     bar('pine',u,(11.95,4.21),(r(7.62,9.3),r(1.22,2.65)),.063,.148)
     bar('wood',u,(11.65,2.73),(r(7.44,9.88),r(.6,2.1)),.063,.108)
     continue
    bar('wood',u,(11.95,4.21),(7.85,2.676),.056,.135)
    bar('pine',u,(7.81,2.673),(16.11,2.673),.056,.094)
    for x in [9.84,14.06]:bar('pine',u,(x,3.425),(11.95,2.67),.055,.083)
   if damaged:continue
   box('board',(9.91,y,2.591),(4.19,1.8,.045))
   door=j==2
   lo=.214 if door else .927
   hi=2.348 if door else 2.17
   opening=1 if door else 1.32
   if j in (1,4,6):opening=0
   for d in [-.848,-opening/2-.033,opening/2+.033,.85]:
    box('wood',(7.803,y+d,1.441),(.107,.046,2.47))
   for z in [.244,2.631,2.699,hi+.062]:box('pine',(7.803,y,z),(.114,1.8,.065))
   for i in range(18):
    z=.285+.14*i
    gap=opening if lo<z<hi else 0
    for s in [-1,1]:
     box('siding',(7.704,y+s*(.45+gap/4),z),(.052,.9-gap/2,.149),0,(0,8,0))
   if not opening:continue
   box('trim',(7.653,y,(lo+hi)/2),(.119,opening+.144,hi-lo+.135))
   box('door' if door else 'glass',(7.582,y,(lo+hi)/2),(.056,opening,hi-lo))
   if door:
    box('glass',(7.546,y,1.892),(.028,.79,.612))
    for d in [-.213,.213]:box('door',(7.541,y+d,.86),(.041,.32,.924),.018)
    cy('chrome',(7.51,y+.391,1.17),.046,.119,'x')
    box('slab',(7.11,y,.097),(1,2.09,.241))
    box('trim',(6.97,y,2.565),(1.73,3.14,.193),.043)
    for d in [-1.38,1.38]:
     box('trim',(6.29,y+d,1.29),(.126,.126,2.42))
     box('brick',(6.29,y+d,.427),(.342,.342,.816))
   else:
    for d in [-.217,.217]:box('trim',(7.539,y+d,1.549),(.063,.039,1.262))
    for z in [1.533,1.886]:box('trim',(7.537,y,z),(.066,1.326,.042))
    box('trim',(7.565,y,lo-.052),(.22,1.54,.114),.01)
    if j in (0,3,6,7):
     for d in [-.799,.799]:box('dark',(7.629,y+d,1.533),(.067,.142,1.355))
  group='details'
  for y in [-8.919,5.32]:
   box('trim',(7.62,y,1.452),(.147,.192,2.488))
   path('trim',[(7.19,y,2.6),(7.19,y,2.34),(7.478,y,2.18),(7.478,y,.24),(7.25,y,.14)],.052)
  box('brick',(10.73,-6,4.121),(.857,1.19,2.01))
  for i in range(12):box('earth',(10.73,-6,3.991+.089*i),(.868,1.201,.016))
  box('slab',(10.73,-6,5.141),(1.01,1.28,.134))
  if broken:
   group='debris'
   for k in range(98):
    x,y=r(4.97,9.12),r(-1.967,1.96)
    box(rng.choice(['wood','pine','trim','siding','board','roof']),(x,y,r(.09,.41)),(r(.254,1.739),r(.04,.246),r(.038,.122)),0,(r(-24,24),r(-21,21),r(-90,90)))
   for k in range(16):
    y=r(-1.8,1.8)
    bar(rng.choice(['wood','pine','trim','siding']),y,(r(6.55,7.92),.26),(r(6.1,8.97),r(.57,2.46)),.094,.109)
   for i in range(11):
    box('shingle',(r(7.3,9.3),r(-1.74,1.74),r(.391,1.42)),(r(.61,2.72),r(.42,1.262),.095),0,(r(-24,24),r(-48,48),r(-80,80)))
   for i in range(50):
    box(rng.choice(['wood','board','pine','glass']),(r(5.73,7.57),r(-1.313,1.63),r(.42,2.99)),(r(.037,.36),.043,.034),0,(22,r(-89,89),r(-90,90)))
  save('breach' if broken else 'ranch')
if 'clear' in sys.argv:
 group='low'
 for k in range(1130):
  x,y=r(7.83,16.05),r(-8.9,5.33)
  layer=k//226
  material=rng.choice(['board','pine','wood','trim','siding','roof','brick','door'] if k%5==0 else ['pine','board','wood','steel','siding','roof','shingle'])
  thick=r(.04,.097)
  box(material,(x,y,.273+layer*.119+r(-.042,.04)),(r(.34,2.383),r(.085,.53),thick),0,(r(-8,8),r(-7,7),r(-90,90)))
 for i in range(130):
  box(rng.choice(['siding','wood','roof','board']),(r(5.24,7.78),r(-9.7,5.9),r(.051,.156)),(r(.16,1.325),r(.044,.304),.071),0,(r(-9,9),r(-11,11),r(-90,90)))
 save('flat')
