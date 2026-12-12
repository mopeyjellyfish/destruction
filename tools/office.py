"""Model the trailer around a 940 px lens and a 1344 × 756 reference image.
Coordinates below are reference pixel positions and depth in metres.
Sculta Z is up and positive Y recedes from the camera.
"""
import model as m
from math import atan2, degrees, hypot

def pos(x,y,z):
 return ((x-672)*z/940,z,(378-y)*z/940)

def panel(name,x,y,w,h,z,t=.016,angle=0,bevel=0):
 m.box(name,pos(x,y,z),(w*z/940,t,h*z/940),bevel,(0,angle,0))

def cable(name,pts,r):
 m.path(name,[pos(*p) for p in pts],r)

def button(name,x,y,depth,r,thick):
 m.cy(name,pos(x,y,depth),r*depth/940,thick,'y',14)

m.group='trailer'
panel('siding',672,378,1440,818,2.32)
panel('glass',394,215,490,494,2.274)
for x in (139,651):panel('steel',x,219,35,554,2.23,.08)
for y in (182,478):panel('steel',394,y,514,28,2.23,.08)
m.group='noticeboard'
panel('wood',1005,264,544,439,2.243,.063)
for x in (737,1270):panel('pine',x,264,15,440,2.195,.042)
for y in (50,478):panel('pine',1004,y,542,13,2.195,.042)
for x,y,w,h,a in [(863,364,184,142,-2),(1099,192,150,199,4),(821,150,96,114,-6),(889,217,96,112,4),(1191,151,99,117,7),(1004,262,68,90,-2),(1193,298,73,89,5)]:
 panel('board',x,y,w,h,2.2,.003,a)
 button('accent',x,y-h*.45,2.181,5,.026)
cable('door',[(1114,337,2.168),(1142,231,2.168)],.007)
m.group='workbench'
# Top, fascia and clipboard tilted back against the wall.
m.box('wood',(0,1.57,-.494),(3.6,1.53,.05))
m.box('board',pos(687,474,1.67),(.35,.032,.51),.01,(-18,4,0))
panel('chrome',695,362,113,27,1.708,.04,6)
button('chrome',695,333,1.72,10,.014)
m.group='radio'
panel('rubber',1140,543,308,172,1.55,.19,5,.011)
panel('steel',1150,410,288,16,1.55,.03,4)
for x,y,h in [(1006,425,58),(1284,456,82)]:panel('steel',x,y,11,h,1.555,.02,4)
cable('chrome',[(1061,324,1.635),(1256,458,1.635)],.003)
for x,y,r in [(1226,561,19),(1177,549,12),(1139,545,11),(1133,589,12),(1174,598,12)]:
 button('dark',x,y,1.4,r,.037)
m.group='kit'
m.cy('white',pos(913,580,1.67),.065,.151,'z',24)
cable('white',[(944,562,1.64),(968,566,1.64),(971,590,1.64),(960,606,1.64),(941,608,1.64)],.008)
m.cy('accent',pos(346,585,1.47),.195,.021,'z',32)
m.part('sphere(0.161,segs=24,rings=12)','enamel',pos(341,546,1.46))
for x,y,a in [(338,638,-12),(326,631,-20)]:
 m.box('earth',pos(x,y,1.49),(.43,.20,.05),.02,(0,0,a))
for x in (389,415,445,484):
 cable('steel',[(441,656,1.38),(x,691,1.37)],.008)
panel('accent',1040,649,89,44,1.382,.09,7,.012)
cable('steel',[(849,643,1.38),(1038,695,1.373)],.011)
m.group='lamp'
m.cy('steel',pos(126,596,1.82),.145,.047,'z',20)
for dx in (-9,9):
 cable('steel',[(115+dx,566,1.76),(32+dx,314,1.79),(177+dx,158,1.81),(225+dx,136,1.79)],.009)
m.part('sphere(0.112,segs=20,rings=10)','steel',pos(251,207,1.76))
m.cy('steel',pos(223,133,1.78),.039,.108,'z',16)
m.save('office')
