"""Repeated structural and room components, in metres. Local +Z in GLB faces outside."""
import model as m
from model import box,cy,side,path,part
from random import Random
from math import *
from pathlib import Path
import json
rnd=Random(795)
m.palette.update(fir='DA985A',sap='F6CA83',chip='B88043',strand='CB9555',batt='F5A293',paper='D4D6BB',plaster='F2E3CC',pane='427186',lip='FAF4E0',tar='34383C',grit='53555B',felt='232932',lap='80ABA4',lapB='88B2A9',oat='DDC699',linen='EFE4C9',oak='C48047',walnut='79482F',tile='528887',ceramic='F1F3E9',cloth='3C6579',rug='AF5338',bush='546F39',straw='AEA445')
spec={}
def unit(name,kind,links='',tilt=0):
 m.group=name
 spec[name]=[kind,links.split(),tilt]
def b(mat,x,h,d,w,y,z,bevel=0,rot=None):
 box(mat,(x,-d,h),(w,z,y),bevel,rot)
def cut(mat,d,t,pts):side(mat,-d,t,pts)
S=.4
for style in ('solid','window','door','inner'):
 prefix=style+'_'
 def w(name,kind,links=''):unit(prefix+name,kind,links)
 opening=style in ['window','door']
 inner=style=='inner'
 w('foot','plate')
 if style=='door':
  for s in [-1,1]:b('fir',s*.56,.019,0,.078,.038,.099)
 else:b('fir',0,.019,0,1.199,.038,.099)
 studs=[]
 # Tongues run along the grain, meeting the next length of the same stud.
 for i,x in enumerate([-.578,-.2,.2,.578]):
  if opening and i in [1,2]:continue
  studs.append(i)
  edges=[]
  for j,y in enumerate([.038,.84,1.67,2.42]):
   edges.append([(x-.019+k*.00475,y+(rnd.uniform(-.083,.085) if j in [1,2] else 0)) for k in range(9)])
  for j in range(3):
   w(f's{i}{j}','stud',f's{i}{j-1}' if j else 'foot')
   cut('sap' if i%2 else 'fir',0,.099,edges[j]+edges[j+1][::-1])
   if opening:b('fir',x-copysign(.039,x),.435+.79*j,0,.038,.79,.097)
 def supports(j):return ' '.join(f's{i}{j}' for i in studs)
 w('cap','plate',supports(2))
 for h in [2.44,2.48]:b('fir',0,h,0,1.2,.039,.1)
 if opening:
  w('header','timber','s02 s32')
  b('fir',0,2.25,0,1.038,.166,.098)
  for x in [-.195,.195]:b('sap',x,2.378,0,.039,.084,.089)
  if style=='window':
   w('sill','timber','s00 s30')
   b('fir',0,.825,0,1.04,.05,.098)
   for x in [-.195,.195]:b('sap',x,.419,0,.039,.76,.089)
 for j,(lo,hi) in enumerate([(0,.84),(.84,1.68),(1.68,2.16),(2.16,2.5)]):
  mid=(lo+hi)/2;h=hi-lo
  if opening and j!=3 and not(j==0 and style=='window'):continue
  anchors=('sill' if j==0 else 'header') if opening else supports(min(j,2))
  if not inner:
   w('ins'+str(j),'batt',anchors)
   b('batt',0,mid,0,.356,h-.051,.086,.016)
  def sheet(kind,mat,d,thick,links):
   # Independent, irregular brittle panel seams across each course.
   boundary=[(-.599+1.198*k/12,mid+rnd.uniform(-.095,.095)) for k in range(13)]
   for k in [0,1]:
    w(kind+str(j)+str(k),kind,links)
    cut(mat,d,thick,[(-.599,lo),(.599,lo)]+boundary[::-1] if not k else boundary+[(.599,hi),(-.599,hi)])
  sheet('gypsum','plaster',-.057,.014,anchors)
  if not inner:
   sheet('osb','strand',.056,.012,anchors)
   w('wrap'+str(j),'wrap',f'osb{j}0 osb{j}1')
   b('paper',0,mid,.064,1.199,h,.002)
   for i in studs:b('fir',[-.578,-.2,.2,.578][i],mid,.074,.037,h,.017)
   rows=[6,6,4,3][j]
   for k in range((rows+1)//2):
    w(f'lap{j}{k}','siding','wrap'+str(j))
    for n in range(2*k,min(2*k+2,rows)):
     b('lapB' if n==3 else 'lap',0,lo+(n+.5)*h/rows,.094,1.2,h/rows+.007,.015,0,(7,0,0))
     for x in [-.551,.551]:cy('siding',(x,-.111,lo+(n+.12)*h/rows),.005,.002,'y',6)
  else:
   w('other'+str(j),'gypsum',anchors)
   b('linen',0,mid,.058,1.199,h,.014)
 if style!='door':
  w('base','trim','foot')
  b('lip',0,.057,-.078,1.2,.114,.028)
 if not opening:continue
 isdoor=style=='door'
 low=.01 if isdoor else .838
 for i,x in enumerate([-.546,.546]):
  w('jamb'+str(i),'sash','s00 s01 s02' if not i else 's30 s31 s32')
  b('trim',x,(low+2.16)/2,.008,.052,2.16-low,.198)
  b('lip',x,(low+2.16)/2,.117,.107,2.24-low,.039,.003)
 w('head','trim','header')
 b('lip',0,2.194,.118,1.199,.09,.041,.003)
 if isdoor:
  # Mortised rails and stiles. The two floated panels have separate fixings.
  w('leaf0','timber','jamb0')
  b('door',0,.118,.027,1.026,.158,.054)
  b('door',0,1.292,.027,1.026,.306,.054)
  b('door',0,.668,.027,.122,.942,.054)
  for sign in [-1,1]:
   b('door',sign*.452,.668,.027,.122,.942,.054)
   for face in [-1,1]:
    for x in [.061,.391]:
     b('door',sign*x,.668,.027+face*.028,.017,.951,.009,.004)
    for y in [.197,1.139]:
     b('door',sign*.226,y,.027+face*.028,.338,.018,.009,.004)
  b('door',0,2.077,.027,1.026,.129,.054)
  for sign in [-1,1]:
   b('door',sign*.465,1.729,.027,.096,.568,.054)
   for face in [-1,1]:
    b('door',sign*.226,1.292,.027+face*.031,.374,.211,.018,.008)
    b('lip',sign*.417,1.729,.027+face*.024,.025,.589,.019)
    b('lip',0,1.729+sign*.283,.027+face*.024,.835,.025,.019)
  for x in [-.211,0,.211]:b('lip',x,1.729,.047,.019,.555,.014)
  b('lip',0,1.729,.047,.83,.021,.014)
  for face in [-1,1]:
   for d,rad,depth,mat in [(.03,.038,.009,'steel'),(.052,.012,.051,'steel'),(.077,.031,.04,'chrome')]:
    cy(mat,(.399,-(.027+face*d),.957),rad,depth,'y')
   cy('steel',(.399,-(.027+face*.034),1.135),.032,.019,'y')
   b('dark',.399,1.135,.027+face*.045,.004,.021,.004)
  for y in [.24,1.08,1.93]:
   b('steel',-.479,y,.001,.066,.092,.006)
   cy('chrome',(-.516,.003,y),.009,.097,'z',12)
   for h in [-.03,0,.03]:cy('dark',(-.466,.003,y+h),.004,.004,'y',8)
  w('leaf1','glass','leaf0')
  b('pane',0,1.729,.026,.833,.566,.007)
  for i,sign in enumerate([-1,1]):
   unit('inset'+str(i),'trim','leaf0')
   b('door',sign*.226,.668,.027,.331,.944,.031,.003)
   for face in [-1,1]:
    b('door',sign*.226,.668,.027+face*.021,.31,.923,.018,.008)
    b('door',sign*.226,.668,.027+face*.032,.286,.899,.008,.004)
    for x in [.079,.373]:
     for y in [.23,.67,1.103]:cy('steel',(sign*x,-(.027+face*.0302),y),.0028,.001,'y',8)
  continue
 w('ledge','trim','sill')
 b('lip',0,.823,.106,1.199,.09,.208,.004)
 w('cross','sash','jamb0 jamb1')
 b('lip',0,1.49,.059,.052,1.32,.069)
 for y in [1.49,1.867]:b('lip',0,y,.067,1.046,.04,.069)
 for j in [0,1]:
  for k in [0,1]:
   x=-.521+.544*k;y=.86+j*.651
   p=(x+rnd.uniform(.12,.38),y+rnd.uniform(.17,.48))
   ring=[(x,y),(x+.498,y),(x+.498,y+.615),(x,y+.615)]
   for n in range(4):
    w(f'pane{j}{k}{n}','glass','cross')
    cut('pane',.033,.008,[ring[n],ring[(n+1)%4],p])
unit('shutter','trim')
b('dark',0,1.49,.131,.186,1.38,.039)
for i in range(15):b('steel',0,.867+i*.088,.154,.156,.041,.021,0,(18,0,0))
unit('edge','trim')
b('lip',0,1.25,.101,.151,2.497,.062)
# Half truss. The eave points to positive Z. Each slope is carried by a bearing line.
for j in range(3):
 lo=-4.15+j*1.55;hi=lo+1.55
 for i in range(2):
  d=lo+.3875+i*.775;h=2.652-.375*d
  unit(f'deck{j}{i}','deck','',atan(.375))
  b('strand',0,h,d,1.2,.029,.827,0,(20.556,0,0))
  b('felt',0,h+.018,d,1.2,.009,.827,0,(20.556,0,0))
  for a in range(5):
   u=d+(a-2)*.155
   offset=.056*(a%3)
   for k,(l,r) in enumerate(zip([-.6,-.37+offset,.044+offset,.444+offset],[-.37+offset,.044+offset,.444+offset,.6])):
    b(rnd.choice(['shingle','shingle','roof','grit','tar']),(l+r)/2,2.686-.375*u,u,r-l-.002,.017,.171,0,(18,0,0))
 unit(f'rafter{j}','rafter','',atan(.375))
 for x in [-.3,.3]:
  b('wood',x,2.576-.375*(lo+.775),lo+.775,.056,.116,1.655,0,(20.556,0,0))
  b('alloy',x+.03,2.576-.375*(lo+.24),lo+.24,.006,.105,.208,0,(20.556,0,0))
 unit(f'joist{j}','timber')
 for x in [-.3,.3]:b('fir',x,2.539,-3.457+j*1.383,.053,.08,1.383)
 unit(f'ceiling{j}','gypsum')
 b('plaster',0,2.475,-3.457+j*1.383,1.199,.025,1.38)
 unit('loft'+str(j),'batt')
 b('batt',0,2.539,-3.457+j*1.383,.532,.099,1.38,.022)
unit('web','timber','',-.35)
for x in [-.3,.3]:b('fir',x,2.951,-3.108,.053,.088,2.207,0,(-20.556,0,0))
unit('gutter','trim')
b('lip',0,2.409,.492,1.201,.221,.069,.004)
b('alloy',0,2.443,.589,1.202,.112,.133,.018)
unit('ridge','deck')
b('roof',0,4.252,-4.15,1.2,.072,.195,.02)
unit('valley','trim')
path('lip',[(0,-.603,2.425),(0,-.603,2.17),(0,-.184,1.927),(0,-.184,.11),(0,-.343,.064)],.043)
for i in range(7):
 unit(f'gable{i}','siding')
 x=-3.6+1.2*i
 for j in range(13):
  h=2.557+.119*j;w=(4.155-h)/.375
  l,r=max(x-.6,-w),min(x+.6,w)
  if r>l:
   b('lap',(l+r)/2,h,.079,r-l,.127,.043,0,(6,0,0))
   b('wood',(l+r)/2,h,.017,r-l,.12,.058)
unit('vent','trim')
b('lip',0,3.146,.115,.953,.492,.054)
for j in range(6):b('dark',0,2.974+j*.067,.149,.818,.034,.025)
for i in [-1,1]:
 for k in range(3):
  unit('barge'+str(i+1)+str(k),'trim')
  t=.777+k*1.55
  b('lip',t*i,4.15-.375*t,.094,1.66,.176,.105,0,(0,20.556*i,0))
unit('porch','deck')
b('lip',0,2.383,.95,1.2,.155,1.725,.018)
b('roof',0,2.469,.95,1.2,.022,1.731)
unit('pillar','stud')
b('lip',0,1.46,1.607,.157,1.726,.157,.008)
unit('plinth','brick')
b('earth',0,.316,1.607,.323,.626,.323)
for i in range(7):b('brick',0,.046+.089*i,1.607,.338,.082,.338)
# Fired faces, recessed bed and head joints. 2 x 1 modular footprint.
m.palette.update(clay0='A35339',clay1='944733',clay2='B86545',clay3='864335',mortar='B7AA99')
for i in range(4):
 for corner in [False,True]:
  unit('course'+str(i)+('end' if corner else ''),'brick')
  for s in [-1,1]:
   b('mortar',0,.038+s*.0355,0,.2032,.005,.086)
   if not corner or s==1:b('mortar',s*.0992,.038,0,.0048,.066,.086)
  b('clay'+str(i),0,.038,0,.1936,.0665,.092,.0022)
unit('chimney','brick')
b('slab',0,.057,0,.72,.114,.72,.014)
part('pipe(.177,.151,.236,segs=20)','brick',(0,0,.166))
# Frame the chimney opening. Side rails and strips get separate colliders.
for sign in [-1,1]:
 tag='A' if sign<0 else 'B'
 x=sign*.402
 unit('rail'+tag,'rafter','',atan(.375))
 b('wood',x,2.576-.375*(-3.375),-3.375,.056,.116,1.655,0,(20.556,0,0))
 unit('brace'+tag,'timber','',-.35)
 b('fir',x,2.951,-3.108,.053,.088,2.207,0,(-20.556,0,0))
 unit('roofSide'+tag,'deck','',atan(.375))
 d=-2.9875
 b('strand',sign*.466,2.652-.375*d,d,.268,.029,.827,0,(20.556,0,0))
 b('felt',sign*.466,2.67-.375*d,d,.268,.009,.827,0,(20.556,0,0))
 for a in range(5):
  at=d+(a-2)*.155
  b('roof' if a%2 else 'grit',sign*.466,2.686-.375*at,at,.267,.017,.171,0,(20.556,0,0))
 b('steel',sign*.325,2.712-.375*d,d,.063,.036,.827,0,(20.556,0,0))
 unit('flashing'+tag,'trim','',atan(.375))
 d=-2.99+sign*.356
 b('steel',0,2.685-.375*d,d,.602,.074,.066,0,(20.556,0,0))
 for j in [0,1]:
  d=-3.457+j*1.383
  unit('tie'+str(j)+tag,'timber')
  b('fir',x,2.539,d,.053,.08,1.383)
  unit('soffit'+str(j)+tag,'gypsum')
  b('plaster',sign*.465,2.475,d,.269,.025,1.38)
for j,(start,end) in enumerate([(-4.147,-3.32),(-2.66,-1.384)]):
 d=(start+end)/2
 unit('infill'+str(j),'gypsum')
 b('plaster',0,2.475,d,.66,.025,end-start)
 unit('padding'+str(j),'batt')
 b('batt',0,2.539,d,.532,.099,end-start,.022)
unit('bed','cabinet')
b('walnut',0,.23,0,1.643,.342,2.135,.036)
unit('mattress','batt')
b('linen',0,.495,0,1.611,.25,2.083,.074)
b('cloth',0,.615,.301,1.643,.128,1.514,.044)
for i in range(4):b('oat',0,.681,.726+.051*i,1.613,.006,.016)
unit('pillow','batt')
b('oat',0,.695,-.719,.719,.195,.476,.08)
unit('dresser','cabinet')
b('walnut',0,.42,0,1.33,.831,.438,.013)
for j in range(3):
 for i in [-1,1]:
  b('oak',i*.324,.176+.249*j,.224,.638,.229,.037,.009)
  b('steel',i*.324,.176+.249*j,.268,.188,.027,.049)
unit('tub','ceramic')
b('ceramic',0,.09,0,.81,.176,1.64,.059)
for s in [-1,1]:
 b('ceramic',s*.374,.326,0,.087,.459,1.646,.029)
 b('ceramic',0,.326,s*.78,.811,.459,.091,.03)
path('chrome',[(0,.721,.533),(0,.721,.709),(0,.567,.709)],.026)
unit('wc','ceramic')
cy('ceramic',(0,-.1,.181),.174,.353,'z')
part('pipe(.222,.151,.12,segs=24)','ceramic',(0,-.1,.39))
b('ceramic',0,.544,-.161,.466,.582,.217,.036)
unit('vanity','cabinet')
b('oak',0,.406,0,.874,.81,.519,.032)
b('ceramic',0,.853,0,.913,.096,.576,.031)
part('pipe(.207,.188,.105,segs=24)','ceramic',(0,-.037,.922))
path('chrome',[(0,.237,.89),(0,.237,1.11),(0,.066,1.11)],.019)
unit('mirror','glass')
b('steel',0,1.603,0,.841,.835,.032)
b('pane',0,1.603,.023,.76,.75,.014)
unit('screen','cabinet')
b('dark',0,.63,0,1.35,.796,.061,.012)
b('glass',0,.634,.033,1.31,.752,.01)
for s in [-1,1]:b('steel',s*.49,.176,0,.043,.142,.309)
unit('console','timber')
b('oak',0,.226,0,1.669,.451,.415,.008)
for i in range(3):
 b('walnut',(i-1)*.542,.236,.216,.524,.39,.021)
 b('alloy',(i-1)*.542,.36,.242,.113,.014,.042)
unit('tiles','ceramic')
for i in range(4):
 for j in range(4):b('tile' if (i+j)%2 else 'ceramic',(i-1.5)*.299,.008,(j-1.5)*.299,.296,.015,.296)
unit('floor','timber')
for i in range(8):b(rnd.choice(['oak','wood','pine']),(i-3.5)*.1499,.008,0,.148,.016,1.2)
unit('tuft','decor')
for i in range(7):
 t=i*pi/3.5
 x=.074*cos(t);d=.074*sin(t)
 b(rnd.choice(['leaf','grass','straw']),x,.06,d,.021,rnd.uniform(.077,.196),.008,0,(-31,0,90-degrees(t)))
unit('chip','decor')
cut('wood',0,.015,[(-.14,0),(.08,-.016),(.12,.022),(-.04,.039)])
# Yard maple. Root flare stays with the stump, forked leaders with the
# upper bole. Record twig tips for the renderer's instanced leaf clusters.
m.palette.update(bole='967B61')
unit('maple','timber')
part('cone(.196,.066,6.84,segs=32)','bole',(0,0,3.42))
def limb(a,b,r,end):
 dx,dy,dz=[y-x for x,y in zip(a,b)]
 length=hypot(dx,dy,dz)
 mid=tuple((x+y)*.5 for x,y in zip(a,b))
 part(f'cone({r:.5f},{end:.5f},{length+.018:.5f},segs={10 if r>.035 else 6})','bole',mid,(0,degrees(acos(dz/length)),degrees(atan2(dy,dx))))
def reach(p,angle,w,h):
 return (p[0]+cos(angle)*w,p[1]+sin(angle)*w,p[2]+h)
unit('rootFlare','decor')
for i in range(9):
 t=i*2*pi/9
 limb((.12*cos(t),.12*sin(t),.42+rnd.random()*.32),(.59*cos(t),.59*sin(t),-.034),.084,.036)
unit('leaders','decor')
twigs=[]
for i in range(21):
 y=2.64+i*.195
 theta=i*2.39996
 length=(1.83+.49*sin(i*2.53))*(1-.72*max(0,(y-5)/1.7))
 p=(0,0,y)
 a=reach(p,theta,.35*length,.35+rnd.random()*.4)
 q=reach(a,theta+.25,.34*length,.33)
 top=reach(q,theta-.07,.32*length,.42+rnd.random()*.43)
 limb(p,a,.084-.0018*i,.059)
 limb(a,q,.061,.041)
 limb(q,top,.044,.017)
 for j in range(5):
  base=[a,q,q,top,top][j]
  t=theta+[-.88,.97,-.61,.51,-.45][j]
  tip=reach(base,t,.37+rnd.random()*.35,.24+rnd.random()*.56)
  limb(base,tip,.024,.009)
  for k in range(3):
   end=reach(tip,t+(k-1)*1.24,.28+rnd.random()*.34,rnd.uniform(-.17,.47))
   limb(tip,end,.009,.003)
   twigs.append([[x,z,-y] for x,y,z in (tip,end)])
Path('assets/twigs.json').write_text(json.dumps(twigs, separators=(',',':')))
import contracts
contracts.build(m,unit,b,cut)
m.save('kit')
Path('assets/kit.json').write_text(json.dumps(spec,indent=1)+'\n')
