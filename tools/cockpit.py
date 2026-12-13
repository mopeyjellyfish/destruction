"""Sculta rig with four handheld tools, cab fittings and site furniture."""
import model as m
from model import box as b, cy as c, path as line, part, save
from math import *
m.palette.update(iron='292F32',safety='FFB018',motor='EF521C',obsidian='171E24',grip='292D30',joint='60696C',light='A5B1AE',blade='BDC4C0',copper='B7753E',cloth='324342',leather='B18755',glove='D8AA67',signal='9CDFCA',blue='117F92',tread='393D40',lime='C2CF53')
def g(name):m.group=name
def bolt(x,y,z,t=.007):
 c('obsidian',(x,y,z),t,.006,'y',8)
 c('joint',(x,y,z),t*.63,.007,'y',6)
g('hammer')
m.palette.update(brass='C29255',scuff='B4B7AB',forge='454948',stitch='BC995F',wax='945F35',suede='C99352',knit='243239')
c('grip',(0,0,-.152),.023,.606,'z',16)
for i in range(22):c('obsidian',(0,0,-.425+i*.019),.024,.007,'z',16)
c('safety',(0,0,.305),.022,.454,'z',16)
for h in [.096,.11,.405,.431,.448]:c('grip',(0,0,h),.027,.012,'z')
b('iron',(0,0,.526),(.194,.083,.092),.014)
for s in [-1,1]:
 c('joint',(s*.098,0,.526),.05,.046,'x',8)
 c('light',(s*.119,0,.526),.049,.014,'x',8)
 c('steel',(s*.127,0,.526),.041,.003,'x',12)
 for i in range(3):b('safety',(i*.013-.016,s*.042,.529),(.007,.004,.044),0,(0,17,0))
c('grip',(0,0,.578),.018,.004,'z')
# Textured two-hand sledge. Hands articulate separately along the haft.
m.palette.update(canvas='3D514F',piping='7B8F87',shadow='1F2B30',denim='304247',rib='243239',stitched='EFBF74',tan='B7773C',hide='C78541',seam='85522F',welt='472E23',tape='EE7621',trimsteel='98948C')
for z in [-.451,-.44,-.437,.071]:c('iron',(0,0,z),.027,.006,'z',24)
for i in range(21):
 c('joint',(0,0,-.411+i*.019),.0245,.0018,'z',24)
for s in [-1,1]:
 c('trimsteel',(s*.127,0,.526),.044,.002,'x',32)
 c('alloy',(s*.128,0,.526),.037,.0012,'x',32)
 b('steel',(s*.049,0,.571),(.066,.051,.002),.0009)
 b('obsidian',(s*.048,0,.573),(.057,.039,.003),.001)
 for i in range(4):b('joint',(s*.085,s*.033,.505+i*.014),(.013,.005,.004))
for i in range(4):b('iron',(0,-.021,.321+i*.007),(.027,.003,.004),.001)
c('joint',(0,0,.58),.015,.003,'z',16)
b('safety',(0,0,.582),(.026,.005,.002))
# Worn striking rims, tapered ferrule, wedge and overstrike collar.
for s in [-1,1]:
 for x,r,w,mat in [(.083,.051,.008,'forge'),(.106,.049,.005,'iron'),(.118,.047,.004,'scuff'),(.129,.036,.0012,'forge'),(.13,.032,.001,'scuff')]:
  c(mat,(x*s,0,.526),r,w,'x',32 if x>.12 else 8)
 b('forge',(s*.061,0,.481),(.054,.062,.007),.003)
 b('joint',(s*.061,0,.477),(.047,.053,.003),.001)
 for i in range(2):b('obsidian',(s*.061,.013*(-1)**i,.475),(.03,.006,.002),.001,(0,0,15))
part('cone(.024,.034,.084,segs=32)','grip',(0,0,.439))
for j in range(7):c('iron',(0,0,.402+.010*j),.026+.0012*j,.004,'z',32)
for s in [-1,1]:
 b('grip',(0,s*.021,.192),(.029,.006,.183),.003)
 for j in range(9):b('iron',(0,s*.024,.121+j*.016),(.025,.003,.006),.001,(0,-24,0))
# Machined face and the two bolts clamping the overstrike guard.
for sign in [-1,1]:
 for i,mat in enumerate(['trimsteel','joint','light','scuff','alloy']):
  c(mat,(.1306*sign+.00018*i*sign,0,.526),.029-i*.002,.00032,'x',40)
 for i in range(10):
  a=i*2*pi/10+.16
  b('steel' if i%3 else 'light',(sign*.1285,.041*sin(a),.526+.041*cos(a)),(.002,.004+i%3*.002,.002),0,(-degrees(a),0,0))
 for z,r in [(.417,.028),(.459,.032)]:
  c('rubber',(0,sign*r,z),.008,.004,'y',20)
  c('trimsteel',(0,sign*(r+.002),z),.005,.003,'y',16)
  c('iron',(0,sign*(r+.004),z),.0026,.001,'y',6)
 b('iron',(0,sign*.021,.359),(.022,.004,.052),.002)
 for j in range(3):b('safety',(0,sign*.023,.345+j*.013),(.015,.001,.006),0,(0,-23,0))
for z in [.391,.396,.473]:c('rubber',(0,0,z),.034 if z>.4 else .026,.004,'z',32)
# Model sleeve segments along local Y after export. Width changes follow
# the elbow, forearm and wrist instead of stretching a straight cylinder.
for upper in [False,True]:
 g('bicep' if upper else 'sleeve')
 rings=[(-.025,.069),(.026,.084),(.097,.09),(.18,.079),(.26,.071),(.315,.068),(.339,.048)] if upper else [(-.028,.048),(0,.067),(.044,.074),(.096,.071),(.168,.059),(.222,.055),(.236,.061),(.253,.048),(.299,.043),(.325,.039)]
 # Subdivide the long spans so the fabric shader's diagonal folds have
 # enough silhouette samples. Gather the excess cloth above the wrist.
 for (z,r),(t,w) in zip(rings,rings[1:]):
  # Sew the high-vis band into the sleeve profile. Sharing the exact
  # edge rings keeps the weave and tape together through the folds.
  band=not upper and z==.096
  steps=8 if band else ceil((t-z)/.015)
  def radius(i):
   u=i/steps
   return m.n(r+(w-r)*u+.002*sin(pi*u))
  for i in range(steps):
   fabric='canvas' if upper else 'denim'
   if band and i in [1,2,3]:fabric='alloy' if i==2 else 'tape'
   part(f'cone({radius(i)},{radius(i+1)},{m.n((t-z)/steps)},segs=40)',fabric,(0,0,z+(t-z)*(i+.5)/steps))
 for i,(z,r) in enumerate(rings[1:-2]):
  if not upper and z==.096:continue
  part(f'cone({m.n(r+.003)},{m.n(r-.002)},.014,segs=36)','canvas',(0,0,z+.003),(5*(-1)**i,3,0))
 for a in [-1,1]:
  line('piping',[(a*r,0,z) for z,r in rings[1:-1]],.0014)
 if not upper:
  for z,r,t,mat in [(.242,.058,.018,'rib'),(.276,.049,.061,'shadow'),(.311,.046,.018,'grip')]:
   c(mat,(0,0,z),r,t,'z',40)
  for i in range(12):c('rib',(0,0,.25+.0046*i),.05,.002,'z',24)
  # Piped side seam with two rows of top stitching and a woven cuff tab.
  for a in [-1.2,1.94]:
   for d in [-.06,.06]:
    for k in range(14):
     z=.13+.007*k
     r=.0598+max(0,.168-z)*.164+max(0,z-.208)*.063
     line('piping',[(r*sin(a+d),r*cos(a+d),z+t) for t in [0,.0035]],.00057)
  for s in [-1,1]:
   b('grip',(s*.049,0,.283),(.007,.042,.045),.003)
   b('tape',(s*.053,0,.283),(.002,.032,.026),.001)
   for i in range(3):b('shadow',(s*.054,0,.276+i*.007),(.002,.018,.004),.0007,(20,0,0))
for s in [-1,1]:
 g('lead' if s<0 else 'rear')
 def palm(mat,x,z,h,w,d,t,r):
  b(mat,(x,-z*s,h),(w,d,t),r)
 def cord(mat,points,r,n=16):
  pts=','.join('('+m.xyz((x,-z*s,h))+')' for x,z,h in points)
  part(f'tube([{pts}],r={m.n(r)},segs={n})',mat)
 def pad(mat,x,z,h,r):
  part(f'sphere({m.n(r)},segs=16,rings=8)',mat,(x,-z*s,h))
 palm('welt',-.047,.046,-.012,.112,.081,.107,.031)
 palm('hide',-.034,.046,.002,.096,.084,.111,.031)
 palm('grip',-.039,.083,.001,.074,.022,.089,.01)
 # Each finger wraps from the metacarpal over the grip to a padded tip.
 for i,(h,r,reach) in enumerate([(.038,.013,.038),(.0125,.0134,.041),(-.013,.0125,.038),(-.036,.011,.034)]):
  pts=[(-.038,.061,h),(-.017,.062,h),(.004,.057,h),(.018,.051,h),(.029,.042,h-.001),
       (reach-.002,.03,h-.002),(reach,.015,h-.004),(reach-.001,0,h-.006),
       (reach-.006,-.015,h-.008),(reach-.015,-.026,h-.009),(reach-.026,-.031,h-.009)]
  cord('glove',pts,r,18)
  pad('wax',*pts[-1],r+.0004)
  cord('leather',pts[8:],r+.0005,14)
  # Top-stitch around the rolled edge of the fingertip.
  x,z,y=pts[-1]
  cord('seam',[(x-.002+r*sin(a),z-r*cos(a),y-.003) for a in [-1.9,-1.5,-1.1,-.7,-.3,.1,.5]],.00105,8)
  cord('suede',pts[5:9],r+.0006)
  cord('seam',[(x+r*.87,z+.003,y+r*.51) for x,z,y in pts[5:9]],.0011,8)
  for j in range(4):palm('stitched',reach+r,.004+j*.006,h+.002,.0016,.003,.0016,.0006)
  # Raised knuckle guards separated by leather flex zones.
  cord('welt',pts[1:4],r+.001,12)
  palm('grip',.001,.071,h,.033,.014,1.65*r,.006)
  palm('joint',.001,.078,h,.023,.004,.011,.002)
  for j in [-1,1]:palm('rubber',.001+j*.006,.080,h,.003,.002,.012,.0007)
  palm('safety',-.046,.095,h,.026,.004,.004,.001)
 # Opposed thumb with continuous webbing and a folded outer seam.
 thumb=[(-.067,.045,0),(-.061,.024,.021),(-.053,.008,.039),(-.042,-.009,.048),
        (-.029,-.021,.053),(-.014,-.029,.052),(.001,-.033,.046),(.013,-.034,.036)]
 cord('wax',thumb,.019,22)
 cord('suede',thumb[2:],.0197,22)
 cord('leather',thumb[5:],.0201,20)
 pad('leather',*thumb[-1],.0201)
 # Follow the outside of the thumb instead of offsetting its centreline
 # by a constant amount (the direction changes at the first joint).
 edge=[(-.066,-.006,.044),(-.056,-.023,.049),(-.04,-.038,.052),(-.021,-.048,.051),
       (-.005,-.052,.044),(.01,-.054,.035),(.021,-.051,.028),(.026,-.044,.024)]
 cord('wax',edge,.0027,10)
 cord('seam',[(x,z,h-.001) for x,z,h in edge],.0019,10)
 for a,bp in zip(edge,edge[1:]):
  for offset in [.04,.55]:
   cord('stitched',[(a[0]+t*(bp[0]-a[0]),a[1]+t*(bp[1]-a[1]),a[2]+t*(bp[2]-a[2])+.003) for t in [offset,offset+.27]],.00082,8)
 for i in range(4):
  palm('welt',-.017,.085,.037-.025*i,.025,.011,.019,.005)
  palm('knit',-.017,.092,.037-.025*i,.022,.006,.015,.002)
 palm('seam',-.058,.088,0,.046,.018,.093,.008)
 for i in range(3):palm('grip',-.056,.098,.026-.026*i,.036,.009,.018,.004)
 for i in range(10):palm('stitch',-.079,.097,-.036+i*.008,.002,.002,.004,.0008)
 palm('tan',-.081,.047,-.015,.046,.097,.097,.021)
 palm('grip',-.095,.053,-.011,.028,.1,.104,.013)
 for j in range(8):palm('stitched',-.065+j*.007,.096,-.037,.004,.002,.002,.0008)
 for k in [-1,1]:
  palm('rubber',-.091,.044,k*.039,.035,.098,.012,.005)
  palm('seam',-.087,.049,k*.045,.021,.08,.004,.002)
 palm('leather',-.091,.103,0,.031,.009,.063,.004)
 palm('knit',-.092,.108,0,.024,.006,.052,.003)
 for i in range(3):palm('tape',-.092,.111,-.012+.012*i,.014,.002,.006,.0008)
for rec in [True,False]:
 g('recip' if rec else 'chain')
 paint='safety' if rec else 'motor'
 b('grip',(-.154,0,-.043),(.066,.065,.189),.019,(0,-14,0))
 b('obsidian',(-.055,0,-.107),(.176,.046,.028),.011)
 b('joint',(-.1,0,.002),(.052,.038,.019),.003)
 b('obsidian',(.09,0,.029),(.322,.121,.144),.033)
 b(paint,(.072,0,.051),(.261,.134,.128),.026)
 for s in [-1,1]:
  b('grip',(.049,s*.068,.073),(.158,.014,.05),.005)
  for i in range(9):b('joint',(i*.015-.011,s*.076,.074),(.006,.006,.034),0,(0,-19,0))
  for i in range(3):b('white',(.132+i*.013,s*.068,.061),(.006,.003,.052),0,(0,-18,0))
  for x in [-.032,.146]:bolt(x,s*.07,.013)
 c('obsidian',(.04,0,.119),.029,.026,'z',16)
 c('joint',(.04,0,.134),.021,.006,'z',12)
 # Trigger, split housing, recessed fasteners and vent louvers.
 b('iron',(-.117,0,-.021),(.027,.04,.051),.01,(0,-21,0))
 b(paint,(-.108,0,-.02),(.012,.034,.033),.005,(0,-21,0))
 b('iron',(.066,0,.115),(.243,.005,.005),.002)
 for sign in [-1,1]:
  for x in [-.037,.157]:
   c('iron',(x,sign*.067,.037),.009,.005,'y',20)
   c('scuff',(x,sign*.07,.037),.006,.004,'y',16)
   c('grip',(x,sign*.073,.037),.003,.002,'y',6)
  for i in range(8):
   b('obsidian',(.002+i*.014,sign*.067,.017),(.007,.004,.024),.001,(0,-19,0))
  b('obsidian',(-.156,sign*.033,-.042),(.046,.009,.112),.004,(0,-14,0))
  for i in range(6):b('iron',(-.161+i*.003,sign*.037,-.081+.013*i),(.038,.004,.004),.001)
 if rec:
  b('iron',(-.143,0,-.137),(.136,.099,.058),.012)
  b('safety',(-.143,0,-.12),(.139,.1,.016),.004)
  for s in [-1,1]:
   b('grip',(-.152,s*.049,-.146),(.099,.004,.021),.002)
   for i in range(5):b('lime',(-.185+i*.011,s*.052,-.146),(.006,.002,.009))
   c('steel',(.38,s*.029,.038),.013,.014,'y',20)
   c('alloy',(.38,s*.039,.038),.006,.007,'y',6)
  b('grip',(.267,0,.034),(.215,.073,.077),.027)
  for i in range(7):b('joint',(.253+i*.016,0,.034),(.007,.077,.081),.003)
  b('edge',(.398,0,.04),(.014,.083,.147),.005)
  b('steel',(.374,0,.026),(.06,.058,.069),.008)
  g('recipBlade')
  b('motor',(.507,0,.046),(.235,.005,.034),.002)
  b('blade',(.514,0,.032),(.225,.006,.007))
  for i in range(24):b('steel',(.406+i*.009,0,.026),(.006,.004,.008),0,(0,34,0))
 else:
  for sign in [-1,1]:
   c('iron',(.123,sign*.086,.058),.053,.013,'y',32)
   c('motor',(.123,sign*.093,.058),.046,.009,'y',32)
   c('grip',(.123,sign*.1,.058),.028,.009,'y',24)
   for k in range(9):b('iron',(.123+.036*cos(k*.698),sign*.098,.058+.036*sin(k*.698)),(.012,.003,.005),.001,(0,-40*k,0))
   for x in [.178,.217]:
    c('alloy',(x,sign*.089,.014),.011,.008,'y',6)
    c('steel',(x,sign*.094,.014),.006,.005,'y',12)
   b('obsidian',(.013,sign*.06,-.044),(.151,.029,.045),.01)
   for k in range(6):b('grip',(.019+k*.012,sign*.075,-.045),(.005,.006,.026),.001)
  for i in range(9):b('grip',(.07,-.052+i*.016,.201),(.036,.006,.036),.003)
  b('motor',(.148,0,.067),(.145,.171,.151),.022)
  b('obsidian',(.2,0,.124),(.025,.19,.144),.012,(0,-14,0))
  line('obsidian',[(.088,-.077,.01),(.073,-.095,.164),(.07,-.069,.201),(.07,.113,.201),(.09,.137,.174),(.123,.139,-.011)],.016)
  for i in range(5):b('steel',(.247,0,-.036+i*.023),(.031,.071,.01),0,(0,21,0))
  b('blade',(.44,0,.033),(.48,.013,.107),.006)
  c('blade',(.678,0,.033),.053,.013)
  for s in [-1,1]:
   b('joint',(.48,s*.007,.033),(.229,.002,.028))
   for i in range(4):b('safety',(.405+i*.021,s*.009,.033),(.014,.003,.023),0,(0,24,0))
  g('chainLink')
  b('steel',(0,0,0),(.019,.016,.009),.001)
  b('iron',(.001,0,.006),(.011,.019,.009),.001)
  b('light',(.006,0,.01),(.005,.02,.003))
# Modular interior. The seat origin is directly beneath the driver's eyes.
g('controls')
b('obsidian',(-.08,0,-.84),(.46,.53,.154),.06)
b('grip',(-.305,0,-.338),(.112,.533,.994),.05,(0,-7,0))
b('obsidian',(-.344,0,.164),(.125,.388,.193),.055)
for s in [-1,1]:
 b('obsidian',(.083,s*.33,-.49),(.543,.135,.221),.038)
 b('joint',(.078,s*.33,-.376),(.464,.128,.019),.008)
 b('grip',(-.031,s*.33,-.344),(.236,.133,.056),.022)
 for i in range(6):c('rubber',(.209,s*.331,-.357+i*.013),.059-i*.005,.013,'z',16)
 g('lever'+str(-s))
 line('steel',[(.209,s*.33,-.323),(.263,s*.33,-.182)],.014)
 b('obsidian',(.255,s*.33,-.189),(.079,.074,.126),.029,(0,-21,0))
 for j in range(2):c('safety' if not j else 'red',(.234,s*.33+.014-j*.029,-.124),.011,.012,'z')
 g('controls')
 for j in range(3):b('rubber',(.373,s*(.13+j*.029),-.895),(.147,.021,.049),.004,(0,-24,0))
b('obsidian',(.521,-.322,-.19),(.047,.192,.262),.018,(0,10,22))
for i in range(4):c('dark',(.482+i*.013,-.281-i*.031,-.28),.012,.028,'x')
line('rubber',[(.535,-.324,-.22),(.529,-.321,-.56),(.27,-.33,-.56)],.018)
# Mount the two button banks on the console, independently of the guard.
for side,width in [(1,.202),(-1,.12)]:
 y=side*(.255 if side==1 else .281)
 b('rubber',(.601,y,-.471),(.069,width,.151 if side==1 else .117),.009,(0,16,0))
 line('iron',[(.583,y,-.499),(.498,y,-.57),(.33,y,-.513)],.023)
 for x in [.39,.424,.458]:
  b('joint',(x,y,-.532),(.018,width*.5,.035),.004)
g('cage')
for s in [-1,1]:
 line('dark',[(.42,s*.437,-.72),(.684,s*.437,-.454),(.687,s*.437,.32),(.345,s*.437,.378)],.026)
 for i in range(4):
  b('obsidian',(.515-i*.074,s*.435,.31),(.052,.041,.081),.011)
  b('joint',(.515-i*.074,s*.41,.31),(.031,.01,.051),.004)
 b('dark',(.644,s*.631,.084),(.049,.16,.283),.018,(0,0,-s*23))
 b('glass',(.619,s*.62,.084),(.014,.14,.25),.006,(0,0,-s*23))
 line('dark',[(.66,s*.431,.235),(.659,s*.61,.235),(.659,s*.623,.171)],.015)
# External ROPS rails, roof grating and paired front uprights. Leave a wide
# central sight line and angle corner gussets out of the driver's field.
for s in [-1,1]:
 y=s*.487
 for x in [-.444,.759]:
  b('iron',(x,y,-.312),(.079,.081,1.55),.016)
  for h in [-.86,.211]:
   b('steel',(x,y+s*.042,h),(.116,.018,.173),.009)
   for dx in [-.034,.034]:
    for dh in [-.048,.048]:c('light',(x+dx,y+s*.058,h+dh),.013,.021,'y',6)
 b('iron',(.148,y,.433),(1.38,.093,.09),.015)
 b('iron',(.158,y,-.987),(1.34,.096,.09),.013)
 m.side('steel',y+s*.043,.023,[(.455,.403),(.788,.403),(.788,.119)])
 for i in range(3):bolt(.589+i*.058,y+s*.056,.36,.012)
 line('steel',[(.39,y,-.872),(.394,y+s*.074,-.848),(.394,y+s*.074,-.316),(.394,y,-.293)],.018)
 line('rubber',[(-.387,y,-.91),(-.382,y,.346),(.718,y,.347),(.716,y,-.934)],.015)
 b('safety',(-.26,y+s*.027,-.894),(.192,.024,.117),.005)
 for n in range(5):b('rubber',(-.312+n*.026,y+s*.041,-.89),(.014,.005,.071),0,(0,27,0))
 for x in [-.228,.508]:
  b('obsidian',(x,y,-1.08),(.202,.177,.054),.007)
for x in [-.47,.827]:
 b('iron',(x,0,.434),(.101,1.06,.105),.021)
 b('iron',(x,0,-.978),(.073,1.062,.123),.015)
 for z in [.277,-.841]:
  b('steel',(x,0,z),(.041,.974,.034),.007)
 for y in [-.35,-.217,.217,.35]:
  b('iron',(x,y,-.277),(.035,.019,1.11),.008)
for y in [-.337,-.175,0,.175,.337]:
 b('steel',(.16,y,.462),(1.27,.021,.029),.007)
for z in [-.78,-.661,-.518,.151]:
 b('steel',(.823,0,z),(.029,.95,.019),.006)
for y in [-.378,.378]:
 b('dark',(.876,y,.381),(.101,.208,.122),.014)
 for n in range(4):c('lamp',(.932,y+(n-1.5)*.044,.381),.019,.014,'x',12)
 b('obsidian',(.711,y,.235),(.045,.124,.083),.013)
 c('edge',(.681,y,.235),.019,.023,'x')
# Bottom parked two-link wiper assembly and blade.
line('steel',[(.674,.352,-.392),(.678,-.097,-.346)],.008)
line('iron',[(.674,.316,-.382),(.678,-.119,-.333)],.008)
line('rubber',[(.675,-.337,-.349),(.674,.171,-.315)],.012)
b('dark',(.676,0,-.47),(.113,.861,.114),.025)
for i in range(9):b('joint',(.61,.19-i*.047,-.471),(.012,.032,.043),.004)
for i in range(6):b('steel',(.62-i*.157,0,.388),(.051,.923,.041),.007)
for i in range(3):
 b('safety',(.686,.375-i*.017,.314),(.048,.011,.064),0,(0,0,0))
g('pole')
c('bark',(0,0,4.35),.136,8.7,'z',12)
b('wood',(0,0,7.98),(.122,2.25,.133))
for d in [-.91,0,.91]:
 for i in range(4):c('steel',(0,d,8.12+.036*i),.059,.025,'z')
c('edge',(.24,0,6.77),.22,.68,'z')
for z in [6.44,7.1]:c('steel',(.24,0,z),.24,.05,'z')
g('mail')
b('white',(0,0,.51),(.108,.108,1.02),.007)
b('steel',(0,0,1.15),(.48,.28,.254),.061)
b('iron',(-.238,0,1.132),(.02,.249,.201),.008)
b('red',(-.103,.149,1.25),(.022,.019,.234))
b('red',(-.06,.149,1.34),(.108,.019,.062))
# Cordless demolition hammer. The sliding chisel and rubber bellows are
# separate from the sprung rear D handle. X runs toward the workpiece.
g('breaker')
b('obsidian',(-.096,0,-.018),(.112,.073,.195),.022)
b('grip',(-.167,0,-.035),(.047,.055,.15),.02,(0,-8,0))
for z in [.045,-.11]:b('iron',(-.114,0,z),(.122,.061,.042),.013)
b('safety',(-.137,0,-.015),(.023,.035,.061),.008,(0,-8,0))
for i in range(9):b('grip',(-.085,0,-.084+.016*i),(.069,.081,.008),.003)
b('safety',(.055,0,-.021),(.2,.148,.203),.032)
b('obsidian',(.063,0,-.133),(.197,.15,.057),.012)
for h in [-.167,-.229]:b('grip',(.051,0,h),(.196,.156,.021),.008)
b('iron',(.051,0,-.197),(.187,.15,.052),.011)
b('red',(-.048,0,-.194),(.014,.082,.037),.006)
for s in [-1,1]:
 b('grip',(.062,s*.074,-.055),(.155,.009,.087),.004)
 for i in range(10):b('joint',(.002+i*.013,s*.08,-.062),(.005,.005,.049),.001,(0,-17,0))
 for i in range(4):b('lime',(.084+i*.01,s*.076,-.192),(.006,.003,.01))
 for x in [-.017,.128]:
  for z in [.052,-.104]:bolt(x,s*.075,z,.006)
 b('iron',(.068,s*.075,.018),(.118,.007,.039),.003)
 for i in range(3):b('safety',(.03+.014*i,s*.08,.018),(.007,.003,.029),0,(0,-21,0))
c('obsidian',(.041,0,.087),.034,.021,'z',16)
c('joint',(.041,0,.099),.027,.006,'z',12)
b('grip',(.041,0,.105),(.036,.012,.009),.003)
for mat,x,r,w in [('iron',.184,.069,.108),('joint',.245,.051,.081),('obsidian',.296,.053,.06),('safety',.326,.043,.023),('iron',.356,.036,.055),('grip',.399,.032,.047)]:
 c(mat,(x,0,.034),r,w,'x',24)
for i in range(5):c('forge',(.153+i*.016,0,.034),.072,.006,'x',24)
for i in range(5):c('obsidian',(.375+i*.01,0,.034),.035-i*.001,.006,'x',20)
# Cross handle on the operator's left.
c('iron',(.261,.093,.034),.018,.146,'y',16)
c('grip',(.261,.142,.034),.025,.135,'y',20)
for j in range(11):c('obsidian',(.261,.083+j*.012,.034),.026,.004,'y',20)
for y in [.07,.209]:c('grip',(.261,y,.034),.033,.012,'y',20)
g('chisel')
c('steel',(.515,0,.034),.012,.222,'x',12)
c('scuff',(.607,0,.034),.013,.081,'x',8)
m.side('forge',0,.031,[(.636,.022),(.71,.032),(.71,.036),(.636,.046)])
b('blade',(.708,0,.034),(.006,.031,.004))
# Molded intake and recoil housing on the power head.
g('chain')
b('iron',(.142,0,-.011),(.142,.148,.014),.006)
for i in range(9):
 b('motor',(.086+i*.014,0,-.019),(.007,.122,.005),.002)
for x in [.085,.197]:
 for y in [-.062,.062]:
  c('forge',(x,y,-.022),.007,.006,'z',16)
  c('scuff',(x,y,-.026),.004,.003,'z',6)
line('rubber',[(.072,-.051,-.039),(.131,-.056,-.061),(.186,-.046,-.059),(.201,-.043,-.016)],.006)
b('grip',(.162,-.052,-.06),(.049,.021,.023),.005)
# Battery latch, overmold and a recessed heel plate.
g('recip')
b('iron',(-.145,0,-.166),(.124,.089,.007),.003)
for i in range(6):b('grip',(-.187+i*.016,0,-.171),(.008,.063,.006),.002)
b('red',(-.211,0,-.135),(.01,.054,.024),.003)
for i in range(3):b('motor',(-.217,0,-.143+i*.007),(.003,.04,.003))
# Recessed cooling ducts, selector detents and overmold on the side
# facing the operator during a horizontal cut.
for name,x,z,paint in [('recip',.04,.115,'safety'),('chain',.04,.115,'motor'),('breaker',.041,.079,'safety')]:
 g(name)
 for sign in [-1,1]:
  y=.034*sign
  for a in [-.012,.09] if name=='breaker' else [-.024,.112 if name!='chain' else .059]:
   c('iron',(a,y,z+.001),.008,.004,'z',24)
   c('trimsteel',(a,y,z+.003),.005,.002,'z',16)
   c('rubber',(a,y,z+.004),.0027,.001,'z',6)
  if name!='chain':
   duct=.117 if name=='breaker' else .149
   b('grip',(duct,sign*.024,z),(.052,.033,.005),.002)
   for j in range(5):b('steel',(duct-.019+j*.009,sign*.024,z+.003),(.004,.029,.004),.001)
  for i in range(3):b('rubber',(-.02+i*.011,sign*.016,z+.001),(.005,.025,.003),.001)
 h=.137 if name!='breaker' else .102
 c('grip',(x,0,h),.02,.002,'z',32)
 for i in range(12):
  a=i*pi/6
  b('joint',(x+.021*cos(a),.021*sin(a),h-.002),(.005,.004,.005),.001,(0,0,i*30))
 b(paint,(x+.01,0,h+.002),(.013,.004,.002),.0007)
g('recip')
for sign in [-1,1]:
 for j in range(5):b('edge',(.422+j*.011,sign*.0026,.05),(.003,.001,.012),0,(0,21,0))
 for i in range(2):c('iron',(.397,sign*.028,.015+.061*i),.006,.019,'x',16)
g('chain')
for sign in [-1,1]:
 c('alloy',(.678,sign*.007,.033),.028,.002,'y',32)
 for j in range(5):
  a=j*2*pi/5
  c('steel',(.678+.018*cos(a),sign*.008,.033+.018*sin(a)),.003,.002,'y',12)
 for j in range(7):b('iron',(.101+.013*j,sign*.046,.143),(.006,.046,.006),.002)
g('breaker')
for i in range(12):
 a=i*pi/6
 b('iron',(.294,.052*cos(a),.034+.052*sin(a)),(.041,.007,.009),.003,(i*30,0,0))
for x in [.315,.337,.364,.415]:c('alloy',(x,0,.034),.044 if x<.34 else .036,.003,'x',32)
# World-space workwear. Legs run up +Z from each distal joint, so the
# renderer can pin the sole to the ground while flexing the knee.
m.palette.update(twill='355060',seam='192F3A',hiVis='FA7027',reflect='DEE6D7',weltboot='725031',shoe='513827',lens='19313B')
def cone(material,a,r,s,length):
 part(f'cone({r},{s},{length},segs=20)',material,(0,0,a+length/2))
for key,rings in [('shin',[(0,.067),(.066,.08),(.092,.087),(.115,.078),(.18,.091),(.256,.09),(.315,.086),(.376,.093),(.418,.079)]),
                  ('thigh',[(-.027,.082),(.026,.094),(.097,.088),(.131,.099),(.22,.104),(.32,.112),(.414,.111),(.465,.085)])]:
 g(key)
 for (a,r),(z,s) in zip(rings,rings[1:]):
  cone('reflect' if key=='shin' and a==.092 else 'twill',a,r,s,z-a)
 if key=='thigh':
  for d in [-1,1]:
   b('seam',(-.014,d*.094,.227),(.139,.042,.164),.017)
   b('twill',(-.014,d*.111,.274),(.141,.028,.081),.011)
   c('joint',(-.014,d*.127,.255),.009,.008,'y',8)
  b('grip',(.071,0,.017),(.072,.152,.164),.032)
  for j in range(3):b('iron',(.109,0,-.023+.041*j),(.013,.118,.025),.006)
g('boot')
b('rubber',(.039,0,.038),(.293,.14,.052),.015)
for j in range(9):b('grip',(-.089+j*.032,0,.012),(.019,.124,.022),.003)
b('weltboot',(.036,0,.061),(.291,.141,.025),.009)
b('shoe',(.035,0,.096),(.264,.128,.088),.033)
b('obsidian',(.132,0,.089),(.092,.134,.066),.021)
b('shoe',(-.012,0,.143),(.166,.132,.141),.032)
for i in range(4):line('leather',[(.068,-.05,.143+i*.016),(.078,.05,.151+i*.016)],.004)
g('jacket')
b('twill',(-.017,0,.154),(.286,.406,.408),.087)
b('hiVis',(-.02,0,.365),(.303,.436,.38),.065)
for z in [.211,.284]:b('reflect',(-.02,0,z),(.309,.441,.041),.014)
for d in [-1,1]:
 b('reflect',(-.02,.121*d,.413),(.312,.048,.288),.017)
 b('grip',(-.018,.208*d,.066),(.142,.076,.18),.02)
 b('leather',(-.018,.223*d,.095),(.143,.068,.071),.014)
b('dark',(.132,0,.337),(.014,.018,.376))
b('grip',(-.018,0,.106),(.312,.43,.061),.021)
b('edge',(.146,0,.1),(.02,.094,.046),.008)
b('obsidian',(.147,.11,.396),(.047,.089,.144),.017)
for i in range(4):b('joint',(.174,.11,.383+i*.017),(.011,.066,.008))
c('grip',(0,0,.546),.105,.19,'z')
g('waist')
b('twill',(-.094,0,.043),(.312,.445,.236),.074)
b('grip',(-.091,0,.106),(.317,.456,.064),.019)
b('edge',(.077,0,.114),(.031,.1,.061),.008)
b('hiVis',(-.125,0,.279),(.314,.429,.312),.066,(0,-8,0))
b('reflect',(-.119,0,.255),(.315,.431,.051),.019,(0,-8,0))
for d in [-1,1]:b('leather',(-.053,d*.196,.079),(.159,.092,.142),.03)
g('helmet')
b('denim',(0,0,0),(.202,.199,.274),.066)
b('lens',(.074,0,.014),(.106,.22,.082),.027)
b('edge',(.122,0,.046),(.015,.175,.016),.006)
b('obsidian',(.103,0,-.061),(.12,.126,.118),.041)
for d in [-1,1]:
 c('alloy',(.136,.065*d,-.07),.046,.05,'y',12)
 c('grip',(.136,.087*d,-.07),.035,.016,'y',12)
 b('grip',(0,d*.113,.008),(.084,.055,.137),.024)
 b('safety',(0,d*.137,.008),(.072,.035,.12),.016)
c('safety',(.019,0,.092),.161,.023,'z',24)
cone('safety',.095,.13,.098,.09)
b('safety',(0,0,.18),(.187,.17,.044),.021)
b('reflect',(.002,0,.196),(.17,.039,.014),.004)
save('operator')
