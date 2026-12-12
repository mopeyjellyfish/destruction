"""Sculta props for LOWLINE's arcade demolition powers."""
import model as m
from math import cos,sin,pi
B,C=m.box,m.cy
m.palette.update(neon='48FBE0',signal='FF5827',crimson='C72D17',grip='242224')
m.group='console'
B('rubber',(0,0,0),(.047,.05,.163),.012)
for i in range(11):
 B('grip',(0,0,i*.011-.066),(.049,.052,.006),.002)
B('steel',(0,0,-.084),(.057,.069,.02),.006)
B('dark',(0,0,.12),(.161,.094,.128),.016)
B('enamel',(0,0,.124),(.155,.099,.116),.012)
B('rubber',(0,-.05,.13),(.129,.017,.085),.006)
B('edge',(0,-.059,.13),(.117,.004,.071),.002)
for s in (-1,1):
 for t in (-1,1):
  B('grip',(s*.071,0,.124+t*.048),(.027,.112,.035),.007)
  C('steel',(s*.071,-.057,.124+t*.048),.005,.004,'y',12)
  C('dark',(s*.071,-.059,.124+t*.048),.0026,.002,'y',6)
 for i in range(6):
  B('steel',(s*.078,.005+i*.006,.124),(.007,.003,.046),.001)
 for i in range(4):
  B('rubber',(s*(.024+.009*i),-.05,.077),(.004,.004,.013),.001)
for i in range(9):
 B('dark',(-.041+i*.01,.018,.182),(.006,.032,.003),.001)
B('signal',(0,-.051,.076),(.028,.009,.011),.003)
for name,color,glow in [('pulse','enamel','neon'),('cube','crimson','signal')]:
 m.group=name
 if name=='pulse':
  for j in range(-4,5):
   C('dark',(0,0,.016*j),.081*cos(j*.265),.017,'z',24)
  for i in range(10):
   a=pi*i/5
   for s in (-1,1):
    B(color,(.068*cos(a),.068*sin(a),.036*s),(.023,.038,.049),.005,(0,18*s,i*36))
    B(glow,(.081*cos(a),.081*sin(a),0),(.009,.043,.011),.003,(0,0,i*36))
  for s in (-1,1):
   C('steel',(0,0,s*.076),.045,.015,'z',12)
   C(glow,(0,0,s*.085),.032,.004,'z',24)
 else:
  B('dark',(0,0,0),(.21,.21,.21),.024)
  for x in (-1,1):
   for y in (-1,1):
    for z in (-1,1):
     B(color,(x*.057,y*.057,z*.057),(.104,.104,.104),.012)
     B('steel',(x*.095,y*.095,z*.095),(.036,.036,.036),.008)
  for a in range(3):
   d=[.216]*3
   d[a]=.008
   B(glow,(0,0,0),d,.003)
  for i in range(4):
   a=i*pi/2
   B('rubber',(.11*sin(a),-.11*cos(a),0),(.146,.006,.066),.002,(0,0,i*90))
m.save('arcade')
