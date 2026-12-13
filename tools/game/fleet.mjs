const machines={
 excavator:{
  title:'Excavator',view:'Bucket',description:'22.6 t  /  Curl the bucket and pull framing loose.',
  lesson:'Reach through the siding, curl the bucket and pull back. Close the thumb to hold a piece between the jaws.',
  keys:[['Mouse ↔','Swing cab · Z / X'],['Mouse ↕','Lift / lower · K / I'],['Wheel','Reach in / out · Q / E'],['Left','Curl bucket · J'],['Right','Dump bucket · L'],['Space','Toggle thumb · U / O']],
  short:[['LMB / RMB','Curl / dump'],['Q / E','Reach'],['Space','Thumb']],
  hint:['Hold W to reach the window · Move the mouse to aim','Hold left to curl · Q to pull back · Right to dump']
 },
 loader:{
  title:'Track loader',view:'Coupler',description:'Compact 5 t loader  /  Lift, carry and tip material.',
  lesson:'Mouse up raises the arms. Curl back with left mouse, then tip forward with right. Space returns the edge to grade.',
  keys:[['Mouse ↕','Lift / lower · K / I'],['LMB / RMB','Curl / dump'],['Q / E','Tilt attachment'],['Space','Return to grade']],
  short:[['Mouse ↕','Lift'],['LMB / RMB','Tilt'],['Space','Grade']],
  hint:['Hold W to scoop · LMB curls the bucket','Lift and reverse · RMB tips the bucket']
 },
 dozer:{
  title:'D10 dozer',view:'Blade',description:'70.3 t  /  Push whole wall sections with a 5.2 m blade.',
  lesson:'Lower the cutting edge to push low. Raise the blade to catch the upper wall, then reverse to clear the pile.',
  keys:[['Mouse ↕','Raise / lower · K / I'],['Mouse ↔','Pitch blade'],['Wheel','Adjust pitch · Q / E'],['Left','Lower blade'],['Right','Raise blade'],['Space','Level at ground']],
  short:[['LMB / RMB','Lower / raise'],['Q / E','Pitch'],['Space','Level']],
  hint:['Hold W to push · Right raises the blade','Back out with S · Space levels the blade for cleanup']
 },
 crane:{
  title:'Wrecking ball',view:'Ball',description:'2.18 t ball  /  Wind up a swing or drop onto the roof.',
  lesson:'Hold left to hoist above the roof before driving in. Tap Space for a gravity drop. Swing the cab and brake to send the ball ahead.',
  keys:[['Mouse ↔','Swing cab · Z / X'],['Mouse ↕','Hoist / lower · K / I'],['Wheel','Adjust cable · Q / E'],['Left','Hoist ball'],['Right','Lower ball'],['Space','Free fall / brake']],
  short:[['LMB / RMB','Hoist / lower'],['Z / X','Swing'],['Space','Drop / brake']],
  hint:['Hold left to hoist · W to approach · Space to drop','Swing with Z / X · Release to let the ball carry through']
 }
}
const el=id=>document.getElementById(id)
export function describe(vehicle,paused){
 const m=machines[vehicle]
 for(const b of el('choices').children)b.setAttribute('aria-pressed',String(b.dataset.vehicle===vehicle))
 el('fleetTitle').textContent=paused?'Switch at driveway · Site progress stays':'Choose machine'
 el('fleetNote').textContent=m.description
 el('lesson').textContent=m.lesson
 el('guide').innerHTML=[['W A S D','Drive and steer tracks'],...m.keys,['Shift','Fine movement'],['C + mouse','Orbit · wheel to zoom'],['V','Chase / tool / high view'],['F','Inspect remaining height'],['Esc / P','Pause and save locally']].map(([key,info])=>'<div><kbd>'+key+'</kbd>'+info+'</div>').join('')
 el('bindings').innerHTML=[...m.short,['C','Look'],['V','View'],['F','Survey'],['1–4','Swap']].map(([key,label],i)=>'<span '+(i===3?'class="extras"':'')+'><kbd>'+key+'</kbd>'+label+'</span>').join('')
 return m
}
