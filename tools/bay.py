"""A Sculta wall kit with mechanical groups and a sidecar. Use metres.
Inputs are x across, z height, d toward street. Sculta (x,-d,z) -> GLB (x,z,d).
Dimensions describe a game asset. No construction ratings are implied.
"""
from random import Random
from math import cos,sin,pi
import json
from pathlib import Path
import model as m

rng=Random(241)
rr=rng.uniform
m.palette.update(fir='E4AC69',sap='F5CA8A',knot='A25E34',strand='B07C44',chip='D8A165',wrap='DADED5',printink='638784',batt='EBA699',fuzz='F5C1A5',paint='E9DDC1',core='FAF4E4',lap='6E9994',lapB='789F97',oak='B3743C',walnut='734125',linen='E2D3B8',cup='D4572B',china='ECEFE1',jade='25746E',caulk='4A5C58',tin='9BA6A7',pane='7199AC',nail='525955',tar='3E444B',grit='53555B',felt='242932',ground='B4AA94',lip='FBF4D7')
S=.4064
W=10*S
X=lambda i:round(i*S,5)
parts={}
def rounded(v):
 if isinstance(v,float):return round(v,6)
 if isinstance(v,list) or isinstance(v,tuple):return [rounded(i) for i in v]
 if isinstance(v,dict):return {k:rounded(x) for k,x in v.items()}
 return v

def unit(id,kind,layer,links,label=None):
 global active
 assert id not in parts
 m.group=id
 active=parts[id]=dict(kind=kind,layer=layer,links=links,label=label or kind,boxes=[])
def block(mat,x,z,d,w,h,t,bevel=0,solid=True,angle=0):
 m.box(mat,(x,-d,z),(w,t,h),bevel,(angle,0,0) if angle else None)
 if solid:active['boxes'].append([x,z,d,w,h,t])
def pin(x,z,d,mat='nail',rad=.005):
 m.cy(mat,(x,-d,z),rad,.002,'y',10)
def profile(mat,d,t,pts,bounds):
 m.side(mat,-d,t,pts)
 x,z,w,h=bounds
 active['boxes'].append([x,z,d,w,h,t])
def plank(name,x,z,w,h,links,label,kind='timber'):
 unit(name,kind,'Frame',links,label)
 block('fir',x,z,0,w,h,.089,.001)
 for sign in [-1,1]:
  for j in range(2):pin(x+(-1 if j==0 else 1)*min(.009,w*.2),z,sign*.045,'nail',.0035)
unit('yard','anchor','Base',[],'Ground')
block('ground',W/2,-.208,0,30,.24,26)
unit('footing','anchor','Base',[],'Concrete slab')
block('slab',W/2,-.045,-.73,W+.25,.09,1.83,.006)
plank('sole',W/2,.019,W+.038,.038,['footing'],'Sole plate','plate')
# complementary jagged seams, with elongated tongues parallel to the fibre axis
for i in [0,1,4,5,6,7,8,9,10]:
 x=X(i)
 cuts=[]
 for z in [.038,.84+rr(-.11,.11),1.71+rr(-.12,.12),2.362]:
  edge=[(x-.019,z),(x+.019,z)]
  if z not in [.038,2.362]:
   edge=[(x-.019+.038*j/8,z+rr(-.012,.012)+(rr(.028,.10) if j in (1,4,6) else -rr(.01,.064))) for j in range(9)]
  cuts.append(edge)
 for j,seg in enumerate(['low','mid','high']):
  unit(seg+str(i),'stud','Frame',['sole' if not j else ('low' if j==1 else 'mid')+str(i)],'Stud · '+seg)
  start,end=cuts[j],cuts[j+1]
  lo=sum(a[1] for a in start)/len(start);hi=sum(a[1] for a in end)/len(end)
  profile('sap' if i%3 else 'fir',0,.089,start+end[::-1],[x,(lo+hi)/2,.038,hi-lo])
  # Dark knots and latewood stripes sit on the faces and travel with the member.
  for s in [-1,1]:
   for k in range(3):
    block('fir' if i%3 else 'chip',x+rr(-.015,.015),(lo+hi)*.5+rr(-.048,.048),s*.0446,.001,rr(.22,.44),.00016,0,False)
   if j==1:pin(x,hi-.17,s*.04464,'knot',.0065)
 # metal hold-down and small nail groups
 m.group='sole'
 block('tin',x,.036,.05,.031,.061,.008,.002,False)
 pin(x,.048,.055)
plank('cap',W/2,2.381,W+.038,.038,['high'+str(i) for i in [0,1,4,5,6,7,8,9,10]],'Lower top plate','plate')
plank('top',W/2,2.419,W+.038,.038,['cap'],'Upper top plate','plate')
left=X(1)+.057
right=X(4)-.057
cx=(left+right)/2
width=right-left
for i,sign in [(1,1),(4,-1)]:
 plank('jack'+str(i),X(i)+sign*.038,1.049,.038,2.022,['sole','low'+str(i)],'Jack stud')
plank('lintel',cx,2.152,width+.076,.184,['jack1','jack4'],'Window header','plate')
plank('sill',cx,.881,width,.038,['jack1','jack4','under2','under3'],'Rough sill')
for i in [2,3]:
 plank('under'+str(i),X(i),.45,.038,.824,['sole'],'Cripple · sill')
 plank('over'+str(i),X(i),2.303,.038,.118,['lintel'],'Cripple · head')
def anchors(x0,x1,z):
 if x0>=left-.02 and x1<=right+.02:
  return ['sill'] if z<.90 else ['lintel']
 ids=[]
 for i in (0,1,4,5,6,7,8,9,10):
  if x0-.03<=X(i)<=x1+.03:ids.append(('low' if z<.845 else 'mid' if z<1.72 else 'high')+str(i))
 return ids or [('low' if z<.845 else 'mid' if z<1.72 else 'high')+str(round((x0+x1)/2/S))]
# Interior cavity batts fit the openings above and below the window.
for i in range(10):
 for j,(lo,hi) in enumerate([(.039,.86)] if i in [1,2,3] else [(.039,1.16),(1.16,2.36)]):
  x0=X(i)+(.057 if i==1 else .019);x1=X(i+1)-(.057 if i==3 else .019)
  unit(f'bat{i}_{j}','batt','Insulation',anchors(X(i),X(i+1),(lo+hi)/2),'Fibreglass batt')
  block('batt',(x0+x1)/2,(lo+hi)/2,0,x1-x0-.004,hi-lo-.004,.081,.022)
  for k in range(8):
   block('fuzz',rr(x0+.04,x1-.04),rr(lo+.1,hi-.1),.0403,.0017,rr(.018,.072),.0009,0,False)
# Structural sheathing, weather barrier and gypsum. Separate faces and irregular complementary cuts.
def spans(z):
 if .9<z<2.06:return [(0,left),(right,X(6)),(X(6),X(8)),(X(8),W)]
 return [(0,left),(left,right),(right,X(6)),(X(6),X(8)),(X(8),W)]
for k,(kind,layer,mat,d,t) in enumerate([
 ('osb','Sheathing','strand',.0503,.0111),('wrap','Wrap','wrap',.0569,.0012),('gypsum','Drywall','core',-.051,.0127)]):
 for j,(lo,hi) in enumerate([(0,.9),(.9,2.06),(2.06,2.438)]):
  for i,(x0,x1) in enumerate(spans((lo+hi)/2)):
   w=x1-x0;h=hi-lo;center=(x0+x1)/2
   # Vary the brittle and fibre boundaries. Both halves use the same edge vertices.
   tear=Random(f'{kind}_{j}_{i}')
   boundary=[(x0+w*n/14,lo+h*(.5+tear.uniform(-.116,.116))) for n in range(15)]
   def edge(x,z,other):
    if x in [0,left,right,W]:return []
    er=Random(f'{kind}_{x}_{j}_{other}')
    return [(x+er.uniform(-.061,.061),z+h*(1 if other==0 else -1)*a) for a in [.12,.18,.21,.3,.34]]
   for half in range(2):
    name=f'{j}_{i}_{half}'
    attach=anchors(x0,x1,lo+h*(.25+.5*half))
    unit(kind+name,kind,layer,['osb'+name] if kind=='wrap' else attach,dict(osb='OSB panel',wrap='Weather barrier',gypsum='Paper-faced gypsum')[kind])
    pts=([(x0,lo),(x1,lo)]+edge(x1,lo,0)+boundary[::-1]+edge(x0,lo,0)[::-1]) if half==0 else boundary+edge(x1,hi,1)[::-1]+[(x1,hi),(x0,hi)]+edge(x0,hi,1)
    pts=[pt for idx,pt in enumerate(pts) if pt!=pts[idx-1]]
    z=lo+h*(.25+.5*half)
    profile(mat,d,t,pts,(center,z,w,h/2))
    if kind=='gypsum':
     m.side('paint',-d+t/2+.0003,.0005,pts)
    if kind=='wrap':
     block('printink',center,z,d+.00069,w*.66,.006,.0001,0,False)
    if kind=='osb':
     for n in range(16):
      xx,zz=rr(x0+.09,x1-.09),rr(z-h*.112,z+h*.112)
      m.box(rng.choice(['chip','knot','fir']),(xx,-.05592,zz),(rr(.014,.077),.00015,rr(.002,.009)),0,(0,rr(-90,90),0))
    if kind in ['osb','gypsum']:
     for s in [-1,1]:
      for f in [-.1,.10]:pin(center+s*(w/2-.072),z+f*h,d+(.006 if k==0 else -.007),'nail' if k==0 else 'linen',.0035)
# Rainscreen strips and trim, screw heads parented to the strip they detach with.
for i in [0,1,4,5,6,7,8,9,10]:
 for j,(lo,hi,seg) in enumerate([(0,.84,'low'),(.84,1.72,'mid'),(1.72,2.438,'high')]):
  unit('fur'+str(i)+seg,'strip','Battens',[seg+str(i)],'Furring strip')
  block('fir',X(i),(lo+hi)/2,.067,.037,hi-lo,.018,.001)
for j in range(19):
 lo=j*.13;hi=min(2.438,lo+.13)
 for i,(x0,x1) in enumerate(spans((lo+hi)/2)):
  hi=min(2.438,lo+.13)
  if x0==left and x1==right and j==15:continue
  z=(hi+lo)/2
  links=anchors(x0,x1,z)
  links=['fur'+s[-1]+s[:-1] if s[-1].isdigit() and not s.endswith('10') else 'fur10'+s[:-2] if s.endswith('10') else s for s in links]
  unit(f'lap{j}_{i}','siding','Siding',links,'Painted lap siding')
  def lap_edge(x):
   if x in (0,left,right,W):return [(x,-.5*(hi-lo+.006)),(x,.5*(hi-lo+.006))]
   split=Random(f'{x}_{j}')
   stagger=split.uniform(-.145,.145)
   return [(x+stagger+split.uniform(-.092,.092),(n/10-.5)*(hi-lo+.006)) for n in range(11)]
  loop=lap_edge(x0)[::-1]+lap_edge(x1)
  poly=','.join('('+m.xyz(pt)+')' for pt in loop)
  m.part('extrude2d(['+poly+'],-.0045,.0045)','lapB' if j%5==0 else 'lap',(0,-.085,z),(95,0,0))
  active['boxes'].append([(x0+x1)/2,z,.085,x1-x0-.001,hi-lo+.006,.009])
  for x in [x0+.26*(x1-x0),x1-.26*(x1-x0)]:pin(x,lo+.022,.094,'lapB',.0033)
for x,i in [(0,0),(W,10)]:
 unit(f'corner{i}','trim','Siding',[f'fur{i}mid',f'fur{i}high',f'fur{i}low'],'Corner board')
 block('lip',x,1.219,.103,.092,2.438,.019,.002)
# Sash and 4 pieces of annealed glazing, each divided into radial shards.
unit('window','sash','Window',['jack1','jack4','sill','lintel'],'Window casing')
for x in [left,right]:
 block('lip',x,1.48,.021,.074,1.226,.18,.003)
 block('trim',x,1.48,.113,.101,1.29,.024,.003)
for z in [.9,2.06]:
 block('lip',cx,z,.013,width,.066,.157,.002)
 block('trim',cx,z,.113,width+.152,.087,.024,.002)
block('lip',cx,.867,.113,width+.188,.046,.121,.003)
block('trim',cx,1.48,.033,.041,1.12,.058,.002)
block('lip',cx,1.48,.033,width-.066,.049,.068,.002)
for i,(a,b) in enumerate([(left+.038,cx-.021),(cx+.021,right-.038)]):
 for j,(l,h) in enumerate([(.935,1.455),(1.505,2.025)]):
  px=rr(a+.12,b-.12);pz=rr(l+.12,h-.12)
  ring=[(a,l),(a+.14,l),(b-.08,l),(b,l),(b,l+.24),(b,h),(b-.16,h),(a,h),(a,h-.17),(a,l+.12)]
  for k,v in enumerate(ring):
   q=[v,ring[(k+1)%len(ring)],(px,pz)]
   unit(f'glass{i}{j}_{k}','glass','Window',['window'],'Window glass')
   active['hull']=q
   profile('pane',.032,.005,q,((a+b)/2,(l+h)/2,b-a,h-l))
# Separate eave seats, cantilever tails, deck, underlayment, fascia and shingle courses.
for i in range(10):
 x=X(i)+S/2
 unit('tail'+str(i),'rafter','Roof',['top'],'Rafter tail')
 block('wood',x,2.505,.077,.047,.101,.97,.002,True,14)
 m.group='tail'+str(i)
 for s in [-1,1]:block('tin',x+s*.026,2.47,.028,.003,.095,.115,0,False)
 unit('deck'+str(i),'deck','Roof',['tail'+str(i)],'Deck and felt')
 block('strand',x,2.569,.077,S-.002,.019,.974,0,True,14)
 block('felt',x,2.581,.077,S-.002,.004,.974,0,False,14)
 for j in range(7):
  d=-.323+j*.134
  block('grit' if (j+i)%3==0 else 'tar',x,2.593-(d-.077)*.249,d,S-.001,.014,.148,.001,False,12)
  for sub in [-1,1]:
   block('felt',x+sub*.128,2.601-(d-.077)*.249,d+.025,.003,.003,.078,0,False,12)
 unit('fascia'+str(i),'trim','Roof',['tail'+str(i)],'Fascia and drip edge')
 block('trim',x,2.398,.55,S,.146,.031,.001)
 block('tin',x,2.477,.55,S,.012,.056,.001)
# A cupboard on a rail. Each shelf has its own collider on the cabinet compound.
unit('rail','rail','Cabinet',['high6','high7','high8'],'Mounting rail')
block('tin',X(7),2.131,-.071,1.039,.083,.017)
unit('cabinet','cabinet','Cabinet',['rail'],'Kitchen cupboard')
block('oak',X(7),1.754,-.09,1.02,.866,.019)
for x in [X(7)-.5,X(7)+.5]:
 block('oak',x,1.754,-.251,.021,.87,.34,.002)
for z in [1.33,1.739,2.178]:
 block('wood',X(7),z,-.259,.999,.021,.337,.002)
for i in range(6):
 x=X(7)-.344+(i%3)*.341;z=1.34+(i//3)*.409
 unit('cup'+str(i),'cup','Cabinet',['cabinet'],'Stoneware mug')
 color=['jade','china','cup'][i%3]
 m.part('pipe(.052,.045,.118,segs=24)',color,(x,.297,z+.061))
 m.cy(color,(x,.297,z+.005),.052,.009,'z')
 m.path(color,[(x+.046,.297,z+.02),(x+.086,.297,z+.036),(x+.086,.297,z+.093),(x+.046,.297,z+.103)],.009)
 active['boxes'].append([x,z+.061,-.297,.103,.118,.103])
# Resolve authored links before writing, including references defined later.
for key,u in parts.items():
 assert all(v in parts for v in u['links']),(key,u['links'])
 assert u['boxes'],key
m.save('bay')
data=rounded(dict(width=W,nodes=parts,sourceParts=len(Path('assets/bay.sculta').read_text().splitlines())))
Path('assets/bay.json').write_text(json.dumps(data,indent=1)+'\n')
print(len(parts),'units',sum(len(p['links']) for p in parts.values()),'links')
