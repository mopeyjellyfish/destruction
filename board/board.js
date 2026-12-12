const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const views=[
['art/approach.jpg','01 &nbsp; APPROACH','M-67 283 L101 385 L685 264',101,385],
['art/strike.jpg','02 &nbsp; FIRST BITE','M-67 283 L101 385 L685 264',101,385],
['art/work.jpg','03 &nbsp; SHOULDER','M191 231 L151 333 L872 268',151,333],
['art/clear.jpg','04 &nbsp; CLEARED','M36 280 L197 420 L876 278 L562 223 Z',197,420]]
function shot(i){
 const [src,label,path,x,y]=views[i]
 $('#shot').src=src;$('#badge').innerHTML=label;$('#shot').alt='Concept render of Alder Lane, '+$('#badge').textContent
 $('#plane').setAttribute('d',path)
 for(const [k,v] of [['x',x],['y',y]]){
  $('#stake').setAttribute('c'+k,v);$('#mark').setAttribute(k,v+(k==='x'?11:19))
 }
 all('[data-view]').forEach((e,j)=>{e.classList.toggle('on',i===j);e.setAttribute('aria-pressed',i===j)})
}
all('[data-view]').forEach((e,i)=>e.onclick=()=>shot(i))
$('#lines').onclick=e=>{
 const on=e.target.getAttribute('aria-pressed')!=='true'
 $('.hero .overlay').style.visibility=on?'visible':'hidden'
 e.target.textContent='Line '+(on?'on':'off');e.target.setAttribute('aria-pressed',on)
}
for(const [keys,action,primary] of [
 ['WS','Drive / reverse','W / S'],['AD','Steer left / right','A / D'],
 ['ZX','Swing left / right','Mouse ← / →'],['KI','Raise / lower','Mouse ↑ / ↓'],
 ['EQ','Reach out / in','Wheel ↑ / ↓'],['JL','Curl in / dump out','Left / right click'],
 ['UO','Close / open thumb','Space toggles']]){
 const tr=$('#keys tbody').insertRow()
 tr.insertCell().textContent=action
 tr.insertCell().textContent=primary
 const cell=tr.insertCell()
 for(const k of keys){
  const button=document.createElement('button')
  button.dataset.drive=k.toLowerCase();button.textContent=k;button.disabled=true;button.title='Start the 3D preview to use '+action
  cell.append(button)
 }
}
function grade(){
 const cm=+$('#slider').value,heights=[32,78,52,106,69],n=heights.filter(h=>h>cm).length
 $('#bars').innerHTML=heights.map(h=>'<div class="'+(h>cm?'over':'')+'" style="height:'+h/1.4+'%">'+h+'</div>').join('')
 $('#limit').style.bottom=cm/1.4+'%'
 $('#metres').textContent=(cm/100).toFixed(2)+' m'
 $('#verdict').textContent=n?n+' above · +'+(106-cm)+' cm':'Clear · hold 3 s'
}
$('#slider').oninput=grade;grade()
const trials=BENCH_DATA
for(const n of [128,512,1024]){
 const block=document.createElement('div')
 block.innerHTML='<b>'+n.toLocaleString('en-US')+' planks</b>'+['rapier','jolt'].map((name,i)=>{
 const ms=trials.find(d=>d.n===n&&d.name===name).p95
 return '<div class="bar"><span style="width:'+100*ms/21+'%"></span><em>'+ms.toFixed(2)+'</em></div>'
 }).join('')
 $('#times').append(block)
}
const tasks=TASK_DATA
let done=new Set(),filter='all'
try{done=new Set(JSON.parse(localStorage.lowlineTasks||'[]'))}catch{}
function cards(){
 $('#cards').innerHTML=''
 for(const [id,priority,area,deps,name,pass] of tasks){
 const checked=done.has(id)
 if(filter!=='all'&&checked!==(filter==='done'))continue
 const card=document.createElement('label')
 card.innerHTML='<small>'+id+' &nbsp; '+priority+' &nbsp; / &nbsp; '+area+'</small><input type="checkbox" '+(checked?'checked':'')+'><h3>'+name+'</h3><p>'+pass+'</p><small>After &nbsp; '+deps+'</small>'
 card.querySelector('input').onchange=e=>{
 if(e.target.checked)done.add(id);else done.delete(id)
 try{localStorage.lowlineTasks=JSON.stringify([...done])}catch{}
 cards()
 }
 $('#cards').append(card)
 }
 if(!$('#cards').childElementCount)$('#cards').textContent=filter==='done'?'No completed tasks yet.':'All tasks completed.'
 $('#count').textContent=done.size+' OF '+tasks.length+' DONE'
}
all('[data-state]').forEach(e=>e.onclick=()=>{filter=e.dataset.state;all('[data-state]').forEach(b=>b.classList.toggle('on',b===e));cards()})
cards()
$('#export').onclick=()=>{
 const q=x=>'"'+x.replaceAll('"','""')+'"'
 const data=[['ID','Priority','Discipline','After','Task','Acceptance','Status'],...tasks.map(row=>row.concat(done.has(row[0])?'Done':'Open'))]
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data.map(row=>row.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='LOWLINE-tasks.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
const choices=[['Target platform','Desktop browser','Native desktop'],['Machine','Bucket + thumb','Dedicated grapple'],['Finish height','0.90 m','0.60 m','1.20 m'],['What counts','All substantial pieces','Attached structure only'],['Control preference','Mouse + WASD','Keyboard only'],['Next milestone','Furnished wall bay','Full lot blockout']]
for(const [i,[title,...opts]] of choices.entries()){
 const row=document.createElement('div')
 row.innerHTML='<b>'+title+'</b><div>'+opts.map((o,j)=>'<label><input type="radio" name="q'+i+'" value="'+o+'" '+(!j?'checked':'')+'><span>'+o+'</span></label>').join('')+'</div>'
 $('#choices').append(row)
}
$('#copy').onclick=async()=>{
 const msg=choices.map(([q],i)=>q+' — '+$('input[name=q'+i+']:checked').value).join('\n')
 try{await navigator.clipboard.writeText(msg);$('#feedback').textContent='Review note copied. Paste it in the project conversation.'}
 catch{$('#feedback').textContent=msg}
}
let old
window.onbeforeprint=()=>{old=filter;filter='all';cards()}
window.onafterprint=()=>{filter=old;cards()}
