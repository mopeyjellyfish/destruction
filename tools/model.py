"""Author game models as plain Sculta-Pipe programs, then invoke Sculta's strict GLB exporter."""
from math import *
from pathlib import Path
import subprocess,sys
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
 # Replaceable side cutters, reinforcing ribs, polished edges and heel plates.
 for s in [-1,1]:
  y=.608*s
  side('dark',y,.036,[(5.601,.907),(5.951,.958),(6.026,1.438),(5.757,1.873)])
  bar('edge',y,(5.584,.935),(5.731,2.137),.063,.044)
  for x,z in [(5.775,1.074),(5.832,1.286),(5.851,1.482)]:
   cy('steel',(x,s*.636,z),.054,.022)
   cy('edge',(x,s*.652,z),.037,.022,'y',6)
  for a,b in zip(profile[1:-1],profile[2:]):
   bar('dark',y,a,b,.041,.076)
  bar('edge',s*.54,(5.67,1.017),(6.645,1.13),.033,.02)
  bar('steel',s*.552,(5.718,1.98),(6.54,1.29),.037,.072)
  for j in range(4):
   cy('dark',(6.178+j*.13,s*.633,1.199+j*.013),.041,.026,'y',12)
   cy('alloy',(6.178+j*.13,s*.648,1.199+j*.013),.022,.018,'y',6)
 for y in [-.48,-.24,0,.24,.48]:
  bar('dark',y,(5.417,.957),(5.8,1.031),.167,.075)
  bar('alloy',y,(5.188,.844),(5.359,.948),.133,.024)
  cy('steel',(5.659,y,1.058),.05,.035,'z',12)
  cy('edge',(5.659,y,1.082),.034,.02,'z',6)
  bar('steel',y,(6.58,1.1),(6.892,1.336),.065,.079)
  bar('steel',y,(6.892,1.336),(6.969,1.635),.065,.078)
 group='thumb'
 for y in [-.36,-.12,.12,.36]:
  side('steel',y,.084,[tip,(4.334,1.986),(4.473,2.1),(4.61,1.943)])
  bar('edge',y,tip,(4.334,1.986),.093,.025)
  bar('accent',y,(4.463,2.085),(4.819,2.373),.092,.041)
  bar('accent',y,(4.819,2.373),(5.151,2.544),.092,.04)
  for x,z in [(4.571,2.035),(4.825,2.202),(5.43,2.4)]:
   cy('steel',(x,y,z),.043,.089)
   cy('edge',(x,y,z),.025,.099,'y',6)
 for z,x in [(2.23,4.898),(2.425,5.513)]:
  cy('dark',(x,0,z),.053,.756)
  cy('steel',(x,0,z),.042,.836)
 save('crawler')
# Only the slab, fences and survey stakes belong to the fixed site mesh.
# The landscape renderer supplies the roads, lawn and vegetation.
if 'site' in sys.argv:
 group='lot'
 box('slab',(11.95,-1.8,.096),(8.55,14.55,.216))
 for i in range(57):
  y=-14+i*.485
  box('pine',(21,y,.905),(.12,.456,1.8))
 for y in [11.45,-13.3]:
  for i in range(57):box('pine',(-6+i*.48,y,.857),(.465,.1,1.72))
  for i in range(13):box('wood',(-6+i*2.2,y-copysign(.081,y),.89),(.143,.14,1.804))
  for h in [.31,1.37]:box('wood',(7.48,y-copysign(.07,y),h),(27.42,.087,.105))
 group='markers'
 for x,y in [(6,5.85),(6,-9.8),(17,5.85),(17,-9.8)]:
  box('door',(x,y,.68),(.094,.094,1.36))
  box('white',(x,y,1.104),(.106,.106,.104))
 save('site')
