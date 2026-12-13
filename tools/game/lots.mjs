// A career keeps one world key and the ordinal of each signed lot. Keep
// this sequence stable so the desk, the worker and a returning crew agree.
export function mix(n){
 n=Math.imul(n^(n>>>16),0x7feb352d)
 n=Math.imul(n^(n>>>15),0x846ca68b)
 return (n^(n>>>16))>>>0
}
const streets={
 suburb:['Sycamore','Clover','Woodland','Maple','Alder','Juniper','Aspen','Magnolia'],
 farm:['Meadow','Red Barn','Orchard','Mill Creek','Apple Hill','Cottonwood','Harvest','Cedar'],
 town:['Central','Market','Station','Exchange','Union','Grand','Summit','Civic'],
 estate:['Dock','Foundry','Freight','Ironworks','Quarry','Railway','Kiln','Shipyard']
}
const suffix={suburb:['Lane','Drive','Court'],farm:['Road','Trail','Lane'],town:['Street','Plaza','Square'],estate:['Way','Road','Yard']}

export function lot(state,job,index){
 const {id}=job
 const number=state.runs[id]?state.lots?.[id]:(state.records[id]?.count||0)+1
 // Checkpoints signed before generated lots retain the exact old recipe.
 if(!number)return job
 const key=mix(state.world^Math.imul(index+1,0x9e3779b9))
 const seed=mix(key+number)
 let stream=seed
 const roll=n=>mix(stream+=0x9e3779b9)%n
 // Cycle adjacent lots through different sizes even if the random rolls repeat.
 const cycle=n=>((key%n)+number-1)%n
 const zones=['shed','pergola','twins','glasshouse','bungalow','house'].includes(id)?['suburb','farm']:
  id==='garage'?['suburb','estate']:['town','estate']
 const environment=zones[cycle(2)]
 const address=(10+roll(980))+' '+streets[environment][roll(8)]+' '+suffix[environment][roll(3)]
 const layout={seed},j={...job,layout,number,address,environment}
 const size=n=>(n*1.2).toFixed(1)+' m'
 switch(id){
  case 'shed':
  case 'garage':{
   const garage=id==='garage'
   layout.length=garage?4+cycle(4):number===1?3:[2,4,5,3][(number-2)%4]
   layout.window=roll(layout.length)
   j.spec=size(layout.length)+' deep · '+(garage?'Roller door':'Double doors')
   break
  }
  case 'bungalow':
  case 'house':
   layout.trim=cycle(3)
   layout.windows=roll(3)
   layout.opening=roll(3)
   layout.upper=roll(3)
   j.spec=size(12-layout.trim)+' · '+['Hallway','Wide entry','Open plan'][layout.opening]
   break
  case 'office':
  case 'tower':{
   const tower=id==='tower'
   layout.floors=(tower?6:2)+cycle(tower?4:3)
   layout.profile=roll(4)
   layout.flip=roll(2)
   layout.cut=1+roll(layout.floors-1)
   j.spec=layout.floors+' floors · '+['Terraces','Corner wing','Podium','T plan'][layout.profile]
   j.brief=tower?'Break the lower bays, then push fallen slabs below the line.':'Swing the ball into the concrete piers. Clear the fallen glazing and slabs with the dozer.'
   break
  }
  case 'pergola':
   layout.bays=3+cycle(4)
   j.spec=size(layout.bays)+' · Cedar trellis'
   break
  case 'glasshouse':
   layout.length=2+cycle(4)
   j.panes=8*(layout.length+3)
   j.brief='Strip all the glazing. Keep four posts standing for an extra $400.'
   j.spec=size(layout.length)+' · Nursery'
   break
  case 'stack':
   layout.courses=44+cycle(11)*2
   j.brief='Break through the mortar on this freestanding chimney and bring it below the line.'
   j.spec=layout.courses+' courses · '+layout.courses*10+' bricks'
   break
  case 'screens':
   layout.bays=3+cycle(4)
   j.panes=8*layout.bays
   j.spec='2 runs · '+size(layout.bays)+' each'
   j.brief='Strip both runs of café glazing. Spare all '+(layout.bays+1)*2+' posts for an extra $600.'
   break
  case 'twins':
   layout.length=2+cycle(3)
   layout.second=2+roll(3)
   j.spec=size(layout.length)+' + '+size(layout.second)+' deep'
   break
  case 'parking':
   layout.floors=3+cycle(3)
   layout.cut=1+roll(layout.floors-1)
   j.slabs=layout.cut*15+(layout.floors-layout.cut)*9
   j.spec=layout.floors+' decks · Terrace'
   j.brief='Detach every deck section. Leave the broken concrete for the recycling crew.'
   break
 }
 if(['shed','garage','glasshouse','pergola','screens'].includes(id)&&!(number===1&&id==='shed'))
  layout.offset=(roll(7)-3)*.6
 if(['shed','garage','pergola','glasshouse'].includes(id)&&number>1)
  layout.turn=roll(3)-1
 return j
}

// Height of each 2.4 m bay in the survey and the actual load-bearing grid.
// All columns start on the slab. A setback cannot leave a floating pier.
export function heightAt({floors,cut,profile,flip},x,z){
 const side=flip?-z:z
 switch(profile){
  case 0:return Math.ceil((side+3)*floors/5)
  case 1:return x===1||side<=0?floors:side===1?cut:0
  case 2:return Math.abs(side)>1?cut:x===0?floors:floors-1
  case 3:return x===-1||!side?floors:Math.abs(side)===1?cut:0
  default:return z<0?cut:floors
 }
}
export function sitePoint({turn=0,offset=0},x,z){
 return turn?[11.95+turn*(z-1.8),1.8+offset-turn*(x-11.95)]:[x,z+offset]
}
export const maple=seed=>[9+(seed%725)/100,-8.64-((seed>>>12)%96)/100]
