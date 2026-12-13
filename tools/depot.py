"""Sculta shop bay, optional stores, reclaimed materials and bucket fittings."""
import model as m
from model import box as b, cy, save
m.palette.update(roof='345053',trim='E4E0CF',paint='DE692F',stripe='F3BC43',peg='786344',teal='13746D',panel='313A3B')
# In operator coordinates, X runs from the drive to the back wall.
def box(mat,x,y,z,w,h,d,r=0):
 b(mat,(x,-z,y),(w,d,h),r)
m.group='bay'
box('slab',0,.04,0,6,.08,6)
box('roof',2.95,1.78,0,.13,3.54,6)
for side in [-1,1]:
 z=2.94*side
 box('roof',0,1.77,z,6,3.54,.11)
 for i in range(25):
  for s in [-1,1]:box('steel',-2.88+i*.24,1.77,z+s*.065,.034,3.46,.044)
 for i in [-1,0,1]:
  box('panel',i*2.88,1.77,side*2.8,.18,3.54,.18)
  box('stripe',i*2.88,.54,side*2.8,.19,.93,.19)
  for h in [.28,.54,.8]:box('dark',i*2.88,h,side*2.8,.193,.108,.193)
 for y in [.2,1.15,2.1,3.21]:box('steel',0,y,side*2.84,5.8,.09,.1)
for i in range(27):
 box('steel',2.87,1.74,-2.84+i*.219,.057,3.4,.045)
 box('roof',0,3.67,-3.12+i*.24,6.64,.059,.074)
box('steel',0,3.58,0,6.66,.14,6.5)
box('paint',-3.22,3.42,0,.2,.51,6.43)
box('dark',-3.285,3.43,0,.13,.432,4.58)
for x in [-2.3,0,2.3]:
 box('panel',x,3.42,0,.17,.22,5.73)
 for z in [-1.48,1.48]:
  box('dark',x,3.27,z,.24,.125,1.96)
  box('lamp',x,3.2,z,.178,.05,1.88)
# Bench, tool board, drawer pulls and enamel cabinets.
box('peg',2.7,1.86,0,.11,1.72,5.28)
box('pine',2.31,1.03,0,1.04,.117,5.36,.012)
for i in range(5):
 z=i*1.04-2.08
 box('paint',2.35,.547,z,.92,.86,1.02,.022)
 for j in range(4):
  box('door',1.88,.26+j*.2,z,.055,.185,.97,.01)
  box('steel',1.84,.3+j*.2,z,.06,.04,.64)
for y in [1.12,2.68]:box('steel',2.615,y,0,.079,.07,5.32)
for z in [-2.52,2.52]:box('steel',2.615,1.89,z,.078,1.54,.065)
for i in range(13):box('stripe',-3.02,.084,-2.76+i*.46,.16,.012,.29)
m.group='stores'
for side in [-1,1]:
 for i in range(3):
  z=side*2.45
  box('teal',-2.35+i*.56,1.07,z,.54,1.94,.59,.012)
  box('roof',-2.35+i*.56,1.08,z-side*.3,.51,1.877,.036)
  for j in range(5):box('dark',-2.35+i*.56,1.82-j*.044,z-side*.325,.32,.025,.02)
  box('trim',-2.51+i*.56,1.15,z-side*.34,.034,.185,.04)
m.group='stock'
for y in [.04,.19,.34,.49,.64]:
 for z in [-.44,0,.44]:box('pine',0,y,z,2.2,.14,.4,.009)
for x in [-.76,.76]:box('teal',x,.359,0,.085,.726,1.32)
m.group='rake'
box('steel',5.52,.999,0,.45,.18,1.98,.03)
for i in range(9):
 z=-.93+.2325*i
 box('dark',5.39,.92,z,.59,.15,.089,.018)
 box('alloy',5.14,.887,z,.24,.115,.094,.014)
m.group='grab'
for s in [-1,1]:
 for j in range(4):
  box('stripe',5.9,1.14+j*.19,s*.584,.43,.09,.105,.025)
 box('dark',5.51,.99,s*.61,.83,.24,.115,.045)
 box('steel',5.25,.96,s*.61,.225,.29,.128,.013)
save('depot')
