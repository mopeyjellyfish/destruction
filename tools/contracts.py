"""Sculta modules placed by the career site generator. Local +Z faces out."""
from math import atan, degrees, hypot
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
