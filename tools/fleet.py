"""Author tracked demolition equipment in Sculta. Dimensions in metres, Z up."""
import model as m
from model import box,cy,bar,path,part,side,save
from math import sin,cos,pi
m.palette.update(oxide='D74C20',cream='E9E1BF',safety='FF8022',black='10171C',iron='333E47',paint='EE9411')
def group(name):m.group=name
def lamp(x,y,z):
 box('dark',(x,y,z),(.17,.24,.157),.025)
 box('lamp',(x+.089,y,z),(.015,.201,.11),.006)
def grille(x,y,z,w,h):
 box('rubber',(x,y,z),(w,.052,h),.02)
 for j in range(11):box('steel',(x,y+(.033 if y>0 else -.033),z+(j-5)*h/12),(w-.07,.023,.017))
def hub(x,y,z,r,t):
 for mat,scale,width in [('black',1,.49),('steel',.91,.53),('paint',.81,.56),('dark',.64,.58),('steel',.47,.60),('edge',.24,.62)]:
  cy(mat,(x,y,z),r*scale,width,'y',24)
 if r>.4:
  for j in range(10):cy('alloy',(x+.32*cos(j*pi/5),y+t*.299,z+.32*sin(j*pi/5)),.026,.029,'y',6)
def stack(x,y,z):
 cy('iron',(x,y,z+.38),.118,.76,'z')
 cy('black',(x,y,z+.76),.085,.52,'z')
 cy('steel',(x,y,z+.99),.098,.065,'z')
def cab(x,y,z,w,h,d,paint):
 box('dark',(x,y,z+.12),(w+.09,d+.11,.28),.053)
 box('glass',(x,y,z+h*.5),(w,d,h-.19),.057)
 for s in [-1,1]:
  for u in [-1,1]:
   box('dark',(x+s*(w*.5-.034),y+u*(d*.5-.021),z+h*.5),(.124,.143,h),.026)
  for k in [-.24,.17]:box('dark',(x+w*k,y+s*d*.5,z+h*.5),(.052,.048,h))
  box('dark',(x,y+s*d*.5,z+.5),(w,.073,.063))
  box('edge',(x-w*.28,y+s*(d*.5+.039),z+.65),(.057,.047,.195),.01)
  box('dark',(x+s*w*.5,y,z+h*.5),(.058,.058,h))
  lamp(x+w*.5,y+s*d*.38,z+h+.016)
 box(paint,(x,y,z+h),(w+.28,d+.27,.135),.042)
 box('iron',(x-.12,y,z+h+.083),(w*.64,d*.63,.061),.02)
 cy('black',(x-.42,y,z+h+.16),.088,.11,'z')
 cy('safety',(x-.42,y,z+h+.263),.069,.135,'z')
# High drive sprockets and paired bogies. A single shoe is instanced at runtime.
group('shoe')
box('iron',(0,0,0),(.212,.66,.102),.01)
box('edge',(.056,0,-.067),(.047,.652,.05))
cy('steel',(-.092,0,.009),.046,.687,'y',10)
group('chassis')
box('iron',(0,0,1.18),(4.51,2.36,1.24),.12)
box('paint',(-1.43,0,1.98),(2.16,2.54,1.05),.16)
box('enamel',(1,0,2.06),(3.13,2.24,1.43),.113)
box('black',(2.558,0,2.11),(.078,2.01,1.14),.028)
for i in range(19):box('steel',(2.608,(i-9)*.104,2.12),(.041,.031,1.1))
box('dark',(-2.46,0,1.77),(.19,2.48,.76),.066)
for i in range(7):box('accent',(-2.568,(i-3)*.31,1.8),(.023,.13,.56),0,(28,0,0))
cab(-.97,0,2.44,1.62,1.74,1.96,'enamel')
for s in [-1,1]:
 y=s*1.34
 side('paint',y,.38,[(-2,.49),(2,.49),(2,.91),(-1.32,1.99),(-2,1.01)])
 bar('dark',y,(-2,.59),(2,.59),.543,.338)
 for i in range(7):hub((i-3)*.48,y,.357,.242,s)
 for x,z in [(-2,.65),(2,.65),(-1.32,1.99)]:hub(x,y,z,.513,s)
 grille(1.78,s*1.12,2.23,1.18,.78)
 box('dark',(.62,s*1.121,2.236),(.91,.064,.752),.02)
 for i in range(3):box('accent',(.48+i*.154,s*1.163,2.236),(.089,.027,.433),0,(0,23,0))
 lamp(2.53,s*.858,2.8)
 box('steel',(-.735,y,2.49),(3.15,.54,.113))
 for x in [-1.94,-1.21,.56]:
  cy('dark',(x,s*1.56,2.962),.028,.887,'z')
 path('dark',[(-2.23,s*1.56,2.49),(-2.23,s*1.56,3.26),(-2.12,s*1.56,3.41),(.59,s*1.56,3.41),(.74,s*1.56,3.21),(.74,s*1.56,2.49)],.033)
 stack(1.24,s*.765,2.73)
 for i in range(4):box('steel',(-2.634,s*.881,1.04+.34*i),(.28,.49,.061))
 box('red',(-2.52,s*1.078,2.286),(.081,.22,.141))
 # Sliding hydraulic links run from the chassis to pins on the blade.
 for name,r,mat in [('push',.149,'enamel'),('ram',.083,'chrome'),('barrel',.127,'paint')]:
  group(name+str(int(s>0)))
  path(mat,[(0,0,0),(.56 if name=='barrel' else 1,0,0)],r)
  if name=='barrel':cy('dark',(.56,0,0),.139,.045,'x')
 group('chassis')
 cy('dark',(.15,s*1.7,.74),.201,.212,'y')
 cy('edge',(.15,s*1.7,.74),.118,.236,'y')
# Rear single shank and clevis.
box('paint',(-2.87,0,1.087),(.506,1.66,.49),.047)
for s in [-1,1]:
 bar('paint',s*.66,(-1.94,1.59),(-3.22,1.22),.21,.27)
 bar('steel',s*.66,(-2.32,.59),(-3.22,1.04),.19,.203)
side('iron',0,.235,[(-3.6,.44),(-3.23,1.04),(-3.27,2.32),(-3,2.32),(-2.92,.94),(-3.32,.37)])
group('blade')
# Sectioned concave mouldboard with end bits, stiffeners and replaceable edge.
profile=[(.22,.07),(-.064,.35),(-.204,.88),(-.175,1.46),(.036,1.98)]
for a,b in zip(profile,profile[1:]):bar('enamel',0,a,b,5.04,.135)
bar('edge',0,(.275,.045),(.042,.287),5.19,.084)
for i in range(25):cy('iron',(.204,(i-12)*.205,.163),.032,.052,'x',8)
box('paint',(-.326,0,1.1),(.257,4.92,1.28),.051)
for i in range(9):box('enamel',(-.468,(i-4)*.58,1.09),(.118,.102,1.57),.016)
for s in [-1,1]:
 side('paint',s*2.5,.142,[(-.37,.196),(.39,.029),(.28,1.398),(.065,2.062),(-.31,1.79)])
 box('steel',(.164,s*2.505,.163),(.444,.229,.224),.019)
 cy('steel',(-.491,s*1.738,.69),.206,.398,'y')
 cy('edge',(-.491,s*1.738,.69),.111,.41,'y')
# Segmented edge plates, outer skid guards and bolt heads.
bar('steel',0,(.023,1.986),(.085,1.991),5.001,.081)
bar('edge',0,(.244,.055),(.301,.017),5.136,.035)
for i in range(5):
 y=(i-2)*1.013
 bar('steel',y,(.313,.087),(.086,.316),1.007,.041)
 for j in range(-2,3):
  cy('edge',(.222,y+.185*j,.201),.036,.052,'x',12)
  cy('dark',(.249,y+.185*j,.201),.022,.02,'x',6)
for sign in [-1,1]:
 y=sign*2.58
 side('steel',y,.027,[(-.159,.12),(.35,.09),(.293,.737),(.107,.749)])
 bar('edge',y,(.328,.119),(.255,1.377),.039,.059)
 for j in range(4):
  cy('iron',(.19,y,.264+j*.126),.053,.059,'y',12)
  cy('edge',(.19,y,.264+j*.126),.032,.071,'y',6)
 for i in range(7):
  box('iron',(-.522,sign*(.26+i*.308),1.676),(.069,.063,.057),.009)
save('dozer')
# Lattice derrick on the excavator's tracked undercarriage.
group('house')
box('iron',(-.554,0,1.256),(4.37,2.87,.321),.082)
box('oxide',(-1.328,0,1.98),(2.867,2.749,1.37),.123)
box('cream',(-1.371,0,2.55),(2.754,2.776,.182),.043)
box('iron',(-2.683,0,1.69),(.42,2.856,.744),.103)
for j in range(7):box('safety',(-2.903,(j-3)*.345,1.698),(.028,.163,.552),0,(34,0,0))
cab(.783,.921,1.43,1.49,1.984,.984,'cream')
stack(-2.035,-.749,2.671)
for s in [-1,1]:
 grille(-1.59,s*1.384,2,1.46,.757)
 bar('iron',s*.47,(-1.873,2.55),(-.585,4.79),.112,.149)
 bar('iron',s*.47,(.5,1.34),(-.585,4.79),.112,.149)
 cy('edge',(-.585,s*.47,4.79),.185,.096,'y')
 path('dark',[(-.585,s*.47,4.79),(6.45,s*.271,9.15)],.029)
 lamp(1.51,s*1.12,1.442)
cy('dark',(.65,0,1.45),.22,1.19)
cy('iron',(6.45,0,9.15),.305,.737)
for s in [-1,1]:cy('safety',(6.45,s*.376,9.15),.243,.034)
def boom(t,u,v):
 r=.44-.178*t
 return (.65+5.8*t-.799*r*u,r*v,1.45+7.7*t+.602*r*u)
for j in range(12):
 mat='cream' if j//3%2 else 'oxide'
 a=j/12;b=(j+1)/12
 for s in [-1,1]:
  for k in [-1,1]:path(mat,[boom(a,s,k),boom(b,s,k)],.061)
  path(mat,[boom(a,1,s),boom(b,-1,s)],.028)
  path(mat,[boom(a,-1,s),boom(b,1,s)],.028)
  path(mat,[boom(a,s,1),boom(b,s,-1)],.029)
  path(mat,[boom(a,s,1),boom(a,s,-1)],.038)
group('cable')
cy('iron',(0,.0,.5),.027,1,'z',10)
group('ball')
part('sphere(.405,segs=36,rings=24)','iron')
cy('steel',(0,0,0),.409,.043,'z',36)
cy('black',(0,0,.391),.135,.176,'z')
cy('safety',(0,0,.481),.129,.07,'z')
cy('edge',(0,0,.57),.065,.14,'z')
# Raised casting seams, inset bosses and swivel collar.
for sign in (-1,1):
 cy('steel',(0,0,sign*.264),.315,.022,'z',48)
 cy('dark',(0,0,sign*.279),.303,.011,'z',48)
 for i in range(12):
  a=pi*i/6
  cy('iron',(.287*cos(a),.287*sin(a),sign*.283),.02,.019,'z',6)
cy('black',(0,0,.366),.198,.05,'z',24)
cy('edge',(0,0,.407),.151,.022,'z',24)
for i in range(3):
 cy('steel',(0,0,.548+i*.032),.076,.021,'z',16)
for s in (-1,1):
 box('steel',(0,s*.068,.652),(.076,.029,.163),.014)
cy('dark',(0,0,.697),.047,.208,'y')
cy('edge',(0,0,.697),.034,.232,'y',8)
save('crane')
