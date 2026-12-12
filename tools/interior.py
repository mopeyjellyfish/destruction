"""Sculta room study. Separate from the intact and breach storyboard poses."""
import model as m
from model import box,cy,path,part,save,palette
from random import Random
rnd=Random(83)
palette.update(linen='DDCBA8',walnut='753C23',batt='F89B83',osb='BB874F',ceramic='FAF6E7',tile='8FB3A8',sofa='2B6460',seam='184541',rug='B15432',book='BB5337',plaster='F5E6C9',cast='34393B',olive='34513B',oat='E7D5A3',honey='BE8053',maple='D39964',oak='CF905F',grain='84502F')
def plate(mat,x,y,z,r,h):cy(mat,(x,y,z),r,h,'z',32)
def rect(mat,x,y,z,w,d,h,b=0):box(mat,(x,y,z),(w,d,h),b)
def cup(x,y,z,col):
 plate(col,x,y,z+.054,.045,.108);plate('walnut',x,y,z+.108,.038,.002)
 path(col,[(x+.036,y,z+.02),(x+.076,y,z+.03),(x+.076,y,z+.08),(x+.036,y,z+.09)],.007)
m.group='slab'
rect('slab',3.35,2.05,-.107,6.94,4.31,.176,.007)
rect('rubber',3.35,2.05,-.016,6.92,4.31,.006)
m.group='floor'
for i in range(31):
 x=0
 while x<6.7:
  w=min(rnd.uniform(.72,1.82),6.7-x)
  if w>.005:rect(rnd.choice(['honey','maple','oak']),x+w/2,i*.134+.067,-.006,w-.001,.133,.014)
  x+=w
# Front edge of the return wall peels back in layers, revealing the stud pack.
m.group='return'
for i in range(18):box('siding',(-.151,2.03,.071+i*.137),(.014,4.18,.149),0,(0,9,0))
rect('white',-.135,2.1,1.231,.003,4.02,2.462)
rect('osb',-.124,2.21,1.231,.014,3.78,2.462)
for z in [.019,2.407,2.445]:rect('pine',-.064,2.09,z,.105,4.144,.038)
for i in range(11):
 y=.04+.4064*i
 rect('wood',-.064,y,1.212,.105,.038,2.348)
 if i in (1,3,4,5,6,7,8,9):
  rect('batt',-.066,y+.203,1.21,.088,.364,2.34,.032)
 if i in (0,2):rect('pine',-.061,y+.202,1.135,.098,.37,.04)
rect('plaster',-.005,2.926,1.205,.013,2.452,2.41)
rect('trim',.013,2.91,.069,.034,2.461,.129)
m.group='rear'
for x,w,z,h in [(.42,.84,1.215,2.43),(4.8,3.8,1.215,2.43),(1.87,2.06,.392,.784),(1.87,2.06,2.31,.24)]:
 rect('plaster',x,4.136,z,w,.117,h)
rect('wood',3.35,4.136,2.451,6.7,.12,.043)
rect('trim',3.35,4.06,.065,6.7,.042,.127)
for x in [.848,1.872,2.89]:rect('trim',x,4.036,1.49,.086,.128,1.49,.007)
for h in [.766,1.49,2.188]:rect('trim',1.87,4.031,h,2.148,.123,.074,.007)
for x in [1.356,2.38]:rect('trim',x,4.036,1.49,.028,.045,1.425)
rect('trim',1.87,3.996,.751,2.216,.235,.038,.004)
for i in range(6):rect('linen',1.87,3.954,2.163-i*.062,2.09,.051,.041)
m.group='sofa'
for x in [.49,1.18]:
 for y in [.866,2.768]:rect('walnut',x,y,.081,.095,.095,.162,.01)
rect('seam',.814,1.82,.225,.941,2.192,.219,.051)
for y in [.795,2.845]:rect('sofa',.829,y,.409,.983,.19,.534,.056)
for i in range(3):
 y=1.195+.626*i
 box('sofa',(.501,y,.63),(.29,.621,.75),.08,(0,-9,0))
 rect('sofa',.961,y,.419,.75,.616,.209,.067)
 rect('seam',.961,y,.41,.758,.62,.013,.004)
for y,a,c in [(1.146,13,'oat'),(2.511,-7,'rug')]:
 box(c,(.769,y,.709),(.209,.462,.449),.074,(a,-18,7))
m.group='lamp'
plate('walnut',.529,3.396,.047,.32,.094)
plate('walnut',.529,3.396,.518,.043,.986)
plate('walnut',.529,3.396,.608,.387,.064)
plate('chrome',.529,3.396,.941,.031,.71)
part('cone(.272,.168,.372,segs=32)','oat',(.529,3.396,1.313))
m.group='rug'
rect('rug',2.178,1.74,.009,2.015,2.374,.016)
for d in [0,.056,.093]:
 for x in [1.23+d,3.13-d]:rect('oat',x,1.74,.019,.015,2.257-2*d,.003)
 for y in [.61+d,2.87-d]:rect('oat',2.18,y,.019,1.91-2*d,.017,.003)
for j in range(7):
 for i in range(6):
  box('walnut',(1.505+i*.27,.918+j*.27,.019),(.19,.19,.002),0,(0,0,45))
  box('linen',(1.505+i*.27,.918+j*.27,.021),(.112,.112,.002),0,(0,0,45))
m.group='coffeeTable'
for x in [1.936,2.446]:
 for y in [1.19,2.272]:rect('walnut',x,y,.224,.062,.062,.403,.008)
rect('walnut',2.196,1.73,.42,.729,1.293,.063,.019)
rect('oak',2.196,1.73,.17,.634,1.164,.043,.009)
for i,col in enumerate(['book','ceramic','olive']):box(col,(2.18,1.471,.47+.035*i),(.237,.302,.034),.006,(0,0,i*11))
cup(2.221,2.061,.454,'oat')
rect('cast',2.416,1.856,.467,.043,.164,.026,.009)
# Kitchen run with individual tile, appliance, hinge, door and dish groups
m.group='kitchen'
for j in range(7):
 for i in range(19):rect('tile',3.15+i*.169,4.061,.949+j*.085,.166,.033,.082,.003)
rect('walnut',4.536,3.805,.055,2.925,.489,.109)
for i in range(5):
 x=3.366+.585*i
 if i==3:continue
 rect('honey',x,3.78,.475,.582,.573,.77,.007)
 for h,d in [(.403,.584),(.779,.146)]:
  rect('oak',x,3.474,h,.574,.042,d,.008)
  rect('maple',x,3.448,h,.482,.019,d-.073,.005)
  path('steel',[(x-.083,3.432,h),(x-.083,3.396,h),(x+.083,3.396,h),(x+.083,3.432,h)],.009)
rect('ceramic',3.939,3.755,.889,1.762,.661,.062,.008)
rect('ceramic',5.706,3.755,.889,.584,.661,.062,.008)
rect('steel',3.867,3.735,.923,.789,.446,.018,.009)
rect('dark',3.867,3.735,.935,.689,.346,.01)
path('chrome',[(3.869,3.995,.93),(3.869,3.995,1.196),(3.869,3.865,1.242),(3.869,3.764,1.214),(3.869,3.764,1.15)],.019)
for i in [0,1,2,4]:
 x=3.366+.585*i
 rect('honey',x,3.917,1.901,.582,.321,.759)
 rect('oak',x,3.744,1.901,.578,.04,.745,.009)
 rect('maple',x,3.716,1.901,.467,.026,.629,.006)
 rect('steel',x+.195,3.689,1.693,.016,.041,.135)
m.group='range'
rect('cast',5.121,3.746,.475,.584,.623,.898,.017)
rect('steel',5.121,3.412,.432,.574,.055,.666,.013)
rect('glass',5.121,3.381,.432,.476,.021,.446,.01)
rect('chrome',5.121,3.336,.728,.553,.071,.037,.013)
for i in range(4):cy('edge',(4.938+i*.121,3.403,.84),.035,.084)
for x in [4.991,5.259]:
 for y in [3.634,3.912]:plate('steel',x,y,.929,.111,.023);plate('dark',x,y,.948,.089,.019)
rect('alloy',5.12,3.821,1.743,.59,.48,.114,.018)
rect('alloy',5.12,3.941,2.063,.355,.261,.542,.01)
m.group='fridge'
rect('alloy',6.414,3.735,.932,.799,.675,1.847,.032)
for z,h in [(.665,1.28),(1.583,.528)]:
 rect('chrome',6.414,3.348,z,.797,.134,h,.021)
 rect('steel',6.117,3.24,z,.033,.085,h*.64,.011)
for i,col in enumerate(['book','olive','ceramic']):box(col,(6.432+.082*i,3.275,1.03+.197*i),(.146,.014,.162),.002,(0,i*12-14,0))
m.group='dining'
for x in [4.213,5.369]:
 for y in [.936,1.637]:rect('walnut',x,y,.353,.073,.073,.699,.008)
rect('walnut',4.79,1.287,.732,1.366,.926,.08,.025)
for x in [4.47,5.116]:
 for y,d in [(.635,-1),(1.942,1)]:
  for u in [-.181,.181]:
   for v in [-.166,.166]:rect('walnut',x+u,y+v,.23,.043,.043,.46)
   rect('walnut',x+u,y+.166*d,.704,.046,.045,.546,.008)
  for z in [.701,.853,.938]:rect('oak',x,y+.166*d,z,.381,.044,.074,.007)
  rect('honey',x,y,.466,.461,.426,.045,.012)
m.group='loose'
for x,y in [(4.43,1.127),(5.123,1.422)]:
 plate('ceramic',x,y,.784,.142,.024);plate('oat',x,y,.798,.104,.005)
 cup(x+.181,y+.088,.774,'ceramic')
for i in range(5):plate('ceramic',4.542,3.731,.934+i*.022,.127,.02)
for x in [3.225,3.36]:
 plate('olive',x,3.825,1.021,.064,.202);plate('walnut',x,3.825,1.133,.065,.025)
save('interior')
