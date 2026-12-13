"""Sculta modules placed by the career site generator. Local +Z faces out."""
from math import atan, degrees, hypot, radians, cos, sin
def build(m,unit,b,cut):
 m.palette.update(barn='A63628',cedar='BC4730',ivory='F5EACF',blue='437184',zinc='57646B',bronze='C38145',spandrel='194451',sand='D8C9AB',joint='797972',graphite='23333E',cobalt='335D6C',mint='C1D5C9')
 for style,color,span in [('hut','barn',3.6),('bay','blue',6)]:
  unit(style+'Post','stud')
  b('fir',0,1.2,0,.166,2.4,.166)
  for d in [-1,1]:
   b('ivory',0,1.2,d*.084,.18,2.4,.011)
   b('ivory',d*.084,1.2,0,.011,2.4,.18)
   for y in [.13,2.31]:m.cy('steel',(0,d*.09,y),.014,.008,'y',8)
  unit(style+'Panel','siding')
  b('pine',0,.4,-.034,1.197,.795,.04)
  if style=='hut':
   for j in range(8):
    x=(j-3.5)*.15
    b('barn' if j%3 else 'cedar',x,.4,0,.147,.797,.03)
    b('barn',x-.068,.4,.022,.023,.799,.024)
  else:
   for j in range(5):b(color,0,.08+.16*j,0,1.199,.162,.029,0,(6,0,0))
  unit(style+'Cap','plate')
  b('pine',0,.072,0,1.2,.144,.126)
  b('ivory',0,.072,.08,1.2,.145,.035)
  unit(style+'Peak','siding')
  rise=span*.165
  cut(color,0,.088,[(-span/2,0),(span/2,0),(0,rise)])
  for s in [-1,1]:
   m.bar('ivory',-.055,(0,rise),(s*(span/2+.14),-.046),.096,.123)
  for j in range(5):
   b('graphite',0,rise*.24+j*.057,.056,.48,.049,.03)
   b('ivory',0,rise*.24+.017+j*.057,.079,.496,.016,.063)
  unit(style+'Roof','deck','',atan(.33))
  length=span/2+.169
  for j in range(12):
   d=(j+.5)*length/12
   b('shingle' if j%3 else 'tar',0,.041-d*.33,d,1.203,.056,length/12*1.08,0,(degrees(atan(.33)),0,0))
  for x in [-.565,0,.565]:
   b('pine',x,-length*.165-.05,length/2,.064,.112,length*hypot(1,.33),0,(degrees(atan(.33)),0,0))
  b('ivory',0,-length*.33-.027,length,1.2,.166,.047)
 for s in [-1,1]:
  unit('gate'+str(s),'timber')
  for j in range(4):b('barn' if j%2 else 'cedar',-.225+.15*j,1.165,0,.147,2.32,.052)
  for x in [-.263,.263]:b('ivory',x,1.165,.04,.066,2.32,.043)
  for y in [.063,1.15,2.272]:b('ivory',0,y,.04,.59,.092,.046)
  for y in [.11,1.196]:m.bar('ivory',-.042,(s*.237,y),(-s*.237,y+.997),.042,.067)
  for y in [.24,2.1]:b('steel',s*.175,y,.075,.21,.047,.018)
  b('dark',-s*.205,1.135,.098,.042,.22,.065,.009)
 unit('roller','appliance')
 b('ivory',0,.237,0,1.2,.47,.052)
 for x in [-.298,.298]:
  b('sand',x,.237,.037,.538,.355,.032)
  b('ivory',x,.237,.057,.484,.31,.026)
 for name,h in [('bay',.48),('side',.4)]:
  unit(name+'Glass','glass')
  b('pane',0,h/2,0,1.19,h-.028,.022)
  unit(name+'Frame','trim')
  for x in [-.576,0,.576]:b('ivory',x,h/2,.024,.045,h,.086)
  for y in [.024,h-.024]:b('ivory',0,y,.024,1.2,.048,.086)
 unit('upWall','siding')
 for j in range(18):b('lap',0,.067+j*2.4/18,.032,1.2,.138,.024,0,(6,0,0))
 for x in [-.55,0,.55]:b('fir',x,1.2,-.014,.062,2.4,.08)
 unit('upRail','plate')
 b('lip',0,.072,0,1.2,.144,.169)
 unit('upFloor','deck')
 b('oak',0,.063,0,1.199,.125,1.199)
 # Floor assemblies, spandrels, curtain wall and rooftop plant.
 unit('pier','brick')
 b('sand',0,1.42,0,.369,2.84,.369,.01)
 for y in [.117,2.715]:b('joint',0,y,0,.44,.23,.44)
 unit('slabTile','brick')
 b('slab',0,.118,0,2.399,.237,2.399)
 for s in [-1,1]:
  b('joint',s*.936,-.075,0,.128,.152,2.397)
 unit('facadeGlass','glass')
 b('pane',0,1.16,0,1.182,2.32,.028)
 for tower in [False,True]:
  prefix='high' if tower else 'low'
  unit(prefix+'Band','brick')
  b('spandrel' if tower else 'sand',0,.38,0,2.398,.76,.207)
  for y in [.03,.73]:b('bronze' if tower else 'ivory',0,y,.105,2.396,.064,.092)
  if not tower:
   for x in range(12):b('sand',x*.2-1.1,.38,.127,.146,.611,.053)
  unit(prefix+'Frame','appliance')
  for x in [-1.17,0,1.17]:
   b('graphite',x,1.16,0,.058,2.32,.113)
   b('bronze' if tower else 'ivory',x,1.16,.075,.032,2.32,.077)
  for y in [.028,1.83,2.29]:b('graphite',0,y,.044,2.397,.055,.068)
 unit('lobby','appliance')
 for x in [-1.17,0,1.17]:b('graphite',x,1.42,0,.07,2.84,.124)
 for x in [-.108,.108]:b('chrome',x,1.1,.12,.032,.59,.065)
 for y in [.07,2.31,2.8]:b('graphite',0,y,0,2.399,.14,.125)
 unit('canopy','appliance')
 b('graphite',0,0,.77,3.59,.214,1.7)
 b('bronze',0,0,1.64,3.61,.12,.048)
 for x in [-1.53,1.53]:m.path('steel',[(x,0,.84),(x,-1.41,.092)],.027)
 unit('cooler','appliance')
 b('zinc',0,.5,0,1.62,1,1.43,.036)
 for z in [-.726,.726]:
  for i in range(8):b('graphite',0,.16+.09*i,z,1.43,.049,.047)
 m.cy('dark',(0,0,1.02),.568,.062,'z')
 for i in range(11):b('alloy',0,1.06,(i-5)*.097,.99,.024,.025)
 # Office fit-out. The top is 750 mm from the floor. Equipment sits on
 # its own bearing so a desk can tip without carrying the screen with it.
 unit('workDesk','cabinet')
 b('oak',0,.728,0,1.45,.044,.688,.009)
 b('walnut',0,.695,0,1.418,.024,.662)
 for x in [-.65,.65]:
  for d in [-.258,.258]:
   b('graphite',x,.347,d,.046,.673,.046)
   b('rubber',x,.012,d,.058,.023,.061)
  b('graphite',x,.658,0,.048,.044,.612)
 b('cobalt',0,.504,-.261,1.26,.302,.026)
 b('ivory',.425,.401,.03,.36,.55,.506)
 for i in range(3):
  h=.225+.175*i
  b('mint',.425,h,.293,.347,.165,.023)
  b('graphite',.425,h+.041,.315,.12,.013,.027)
 b('dark',-.08,.759,.202,.403,.018,.147)
 for i in range(5):b('steel',-.08,.771,.149+i*.026,.38,.008,.018)
 b('graphite',.225,.771,.195,.066,.041,.104,.014)
 unit('desktopLCD','loose')
 b('dark',0,.013,0,.259,.026,.199)
 b('steel',0,.16,-.045,.049,.276,.056)
 b('rubber',0,.326,0,.622,.363,.045,.006)
 b('pane',0,.333,.024,.599,.334,.005)
 b('mint',.278,.157,.026,.013,.005,.003)
 for i in range(9):b('graphite',(i-4)*.049,.438,-.025,.031,.061,.006)
 unit('taskChair','chair')
 m.cy('chrome',(0,0,.256),.033,.344,'z',12)
 for i in range(5):
  t=i*72
  x,z=.27*cos(radians(t)),.27*sin(radians(t))
  b('steel',x*.5,.098,z*.5,.29,.038,.041,0,(0,0,-t))
  m.cy('rubber',(x,-z,.042),.041,.044,'y',10)
 b('graphite',0,.435,0,.434,.058,.422)
 b('cloth',0,.49,0,.475,.102,.464,.039)
 b('graphite',0,.701,-.225,.062,.486,.055)
 b('cloth',0,.834,-.206,.456,.368,.088,.037)
 for s in [-1,1]:
  b('steel',s*.256,.543,0,.025,.242,.047)
  b('dark',s*.256,.68,0,.067,.038,.23,.012)
 unit('archive','cabinet')
 b('cobalt',0,.65,0,1.19,1.29,.421)
 b('oak',0,1.308,0,1.219,.036,.447)
 for i in range(3):
  y=.145+.382*i
  b('mint',0,y+.18,.207,1.132,.355,.019)
  b('ivory',0,y-.014,.243,1.15,.031,.125)
  for j in range(10):
   x=-.482+.091*j+(.16 if j>5 else 0)
   b(['graphite','cobalt','ivory','bronze','rug'][(j+i*2)%5],x,y+.148,.261,.082,.296,.096)
   b('paper',x,y+.201,.311,.046,.093,.005)
   b('dark',x,y+.057,.311,.023,.025,.005)
 unit('pendant','appliance')
 for x in [-.436,.436]:b('steel',x,-.119,0,.014,.238,.014)
 b('alloy',0,-.242,0,1.16,.064,.243)
 for s in [-1,1]:b('lamp',0,-.285,s*.057,1.117,.027,.081)
 unit('stall','cabinet')
 for x in [-.67,.67]:
  for d in [-.254,.254]:b('walnut',x,.399,d,.067,.798,.067)
  b('steel',x,1.365,-.242,.043,1.19,.043)
 for i in range(6):b('cedar' if i%2 else 'barn',0,.118+i*.113,.261,1.426,.108,.048)
 b('oak',0,.771,0,1.51,.059,.689)
 for i in range(10):
  x=(i-4.5)*.15
  c='ivory' if i%2 else 'rug'
  b(c,x,1.948,0,.149,.037,.692)
  b(c,x,1.883,.33,.149,.114,.036)
 unit('loungeSeat','chair')
 for x in [-.602,.602]:
  for d in [-.237,.237]:b('walnut',x,.086,d,.079,.172,.079)
  b('cloth',x,.398,0,.136,.45,.629,.034)
 b('graphite',0,.2,0,1.179,.117,.607)
 for x in [-.269,.269]:
  b('cloth',x,.343,.064,.53,.177,.526,.041)
  b('cobalt',x,.55,-.242,.53,.605,.163,.043)
 b('oat',.355,.569,-.086,.274,.288,.142,.04,(12,0,0))
 # Two portal-frame buildings occupy the same slab. Coordinates for the
 # roof run from the ridge outwards, with a 1:4 pitch and 180 mm overhang.
 for prefix,wood in [('mill',False),('hay',True)]:
  skin='barn' if wood else 'alloy'
  frame='fir' if wood else 'steel'
  trim='ivory' if wood else 'cobalt'
  unit(prefix+'Column','stud' if wood else 'appliance')
  if wood:b(frame,0,2,0,.22,4,.22)
  else:
   b(frame,0,2,0,.025,4,.21)
   for d in [-.106,.106]:b(frame,0,2,d,.214,4,.024)
  for y in [.12,3.89]:
   b('zinc',0,y,0,.237,.21,.242)
   for x in [-.076,.076]:m.cy('edge',(x,0,y),.022,.265,'y',6)
  unit(prefix+'Sheet','siding' if wood else 'appliance')
  b(skin,0,.499,0,2.397,.997,.046)
  for j in range(10):
   b('cedar' if wood else 'edge',-1.08+j*.24,.499,.031,.036,.994,.027)
  for y in [.088,.904]:b(frame,0,y,-.045,2.393,.064,.052)
  unit(prefix+'Gable','siding' if wood else 'appliance')
  cut(skin,0,.063,[(-4.8,0),(4.8,0),(0,1.2)])
  for s in [-1,1]:
   m.bar(trim,-.066,(0,1.2),(s*4.94,-.035),.092,.138)
   m.bar(trim,-.044,(0,0),(s*2.9,.475),.046,.081)
  b(trim,0,.6,.05,.17,1.18,.094)
  b(trim,0,.042,.06,9.62,.084,.091)
  unit(prefix+'Pitch','deck' if wood else 'appliance','',atan(.25))
  rot=(degrees(atan(.25)),0,0)
  def slope(mat,x,y,z,w,h,d):b(mat,x,y-z*.25,z,w,h,d*hypot(1,.25),0,rot)
  slope('zinc' if wood else 'spandrel',0,.056,2.49,2.396,.069,4.98)
  for j in range(8):slope('edge',-1.05+.3*j,.106,2.49,.026,.04,4.98)
  for x in [-1.105,1.105]:slope(frame,x,-.092,2.41,.084,.213,4.82)
  b(trim,0,-1.22,4.98,2.396,.213,.075)
 unit('barnDoor','timber')
 b('barn',0,1.987,0,2.365,3.968,.064)
 for i in range(12):b('cedar',-1.083+.197*i,1.99,.038,.026,3.95,.02)
 for s in [-1,1]:
  m.bar('ivory',-.075,(-1.09,2+s*1.86),(1.09,2-s*1.86),.062,.124)
  b('ivory',s*1.111,1.99,.069,.134,3.955,.08)
  b('ivory',0,2+s*1.906,.069,2.356,.12,.08)
  for y in [.42,3.54]:b('graphite',s*.963,y,.134,.333,.072,.041)
 unit('millShutter','appliance')
 b('cobalt',0,.493,0,2.391,.985,.071)
 for i in range(7):b('blue',0,.077+i*.14,.045,2.383,.104,.032)
 for s in [-1,1]:b('zinc',s*1.156,.495,.072,.069,.99,.084)
 unit('shippingCrate','cabinet')
 b('oak',0,.607,0,1.127,.951,1.027)
 for x in [-.51,0,.51]:b('fir',x,.066,0,.109,.124,1.083)
 for d in [-1,1]:
  for y in [.17,1.047]:b('pine',0,y,d*.543,1.14,.088,.046)
  for x in [-.309,.309]:
   b('zinc',x,.605,d*.531,.032,.937,.02)
   b('zinc',x,1.088,0,.032,.014,1.073)
  b('ivory',.042,.711,d*.526,.328,.21,.024)
  for j in range(3):b('graphite',.012,.662+j*.042,d*.542,.214,.012,.008)
