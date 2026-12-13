import {Notch} from './notch.mjs'
import {attachments,clamp} from './machine.mjs'

// A second set of controls, never a second simulation. Input is the only
// message a guest may submit. Positions, damage and payouts stay on the host.
const allowed=new Set(['shift','left','right',...'wasdzxqeikjluoc'])
const bounded=n=>Number.isFinite(n)?clamp(n,-260,260):0
export function controls(raw){
 if(typeof raw!=='string'||raw.length>360)return
 let d
 try{d=JSON.parse(raw)}catch{return}
 if(!Array.isArray(d?.keys))return
 return {keys:d.keys.filter(k=>allowed.has(k)),dx:bounded(d.dx),dy:bounded(d.dy),wheel:bounded(d.wheel),
  toggle:d.toggle===true,tool:[0,1,2,3].includes(d.tool)?d.tool:null,
  enter:d.enter===true,exit:d.exit===true}
}
const neutral=()=>({keys:new Set(),dx:0,dy:0,wheel:0,clicks:0,toggle:false})
const machineSlots=['m','rig','tools','lift']
export class Partner{
 constructor(host){
  this.host=host
  host.job.useFast()
  // The same site methods read shared doors, supports, cuts, springs and
  // cars through the prototype. Aim, stance and motor state are per player.
  const s=this.actor=Object.create(host)
  s.remote=true
  s.tools=host.tools.filter(id=>id<4)
  const p=s.p={foot:true,yaw:host.p.yaw,pitch:host.p.pitch,vy:0,vx:0,vz:0,move:0,pace:0,used:host.p.used}
  s.notch=new Notch(s)
  Object.defineProperty(s.notch,'plan',{get:()=>host.notch.plan,set:value=>host.notch.plan=value})
  s.choose(s.tools.includes(host.p.tool)?host.p.tool:s.tools[0])
  s.rebuild()
  const start=host.job.contract?.second
  const spots=[...(start?[start]:[]),...[1.25,-1.25,2.5,-2.5].map(d=>[host.p.x,host.p.z+d]),[-1.25,2.3],[-8,1]]
  for(const [x,z] of spots){
   const y=s.footing(x,z)
   if(!s.blocked(x,y,z)){Object.assign(p,{x,y,z});break}
  }
  s.nearest()
  this.m={vehicle:''};this.tools=[];this.lift=null
  this.clear()
 }
 get p(){return this.actor.p}
 get vehicle(){return this.p.foot?null:this.m.vehicle}
 clear(){this.input=neutral()}
 receive(d){
  const a=this.input
  if(d.keys.includes('left')&&!a.keys.has('left'))a.clicks=Math.min(2,a.clicks+1)
  a.keys=new Set(d.keys)
  a.dx=bounded(a.dx+d.dx);a.dy=bounded(a.dy+d.dy);a.wheel=bounded(a.wheel+d.wheel)
  a.toggle||=d.toggle
  if(d.tool!=null)a.tool=d.tool
  a.enter||=d.enter;a.exit||=d.exit
 }
 // Scope the job's active rig to a single contact pass. Both actors
 // use the same fixed step, then gravity and the solver run once.
 swap(){
  const j=this.host.job
  for(const k of machineSlots)[j[k],this[k]]=[this[k],j[k]]
 }
 advance(){
  const s=this.actor,j=s.job,a=this.input
  const hostDriving=!this.host.p.foot,driving=!s.p.foot
  s.otherCar=hostDriving?j.m.vehicle:null
  if(hostDriving&&!driving)s.rebuild()
  if(a.tool!=null&&!driving)s.choose(a.tool)
  if(driving||a.enter){
   this.swap()
   j.secondDriver=true
   try{
    if(hostDriving&&driving)s.rebuild(true)
    if(a.enter&&!driving||a.exit&&driving)s.interact()
    else if(driving)j.operate(a)
   }finally{
    j.secondDriver=false
    this.swap()
   }
   if(this.m===j.m)j.rig=this.rig
   this.host.rebuild(hostDriving)
  }
  if(s.p.foot)s.step(a)
  this.clear()
  this.input.keys=a.keys
 }
 leave(){
  if(this.vehicle){
   const m=this.m
   m.left=m.right=0;m.ta=m.a;m.tb=m.b;m.ts=m.swing;m.td=null;m.drop=false
   if(this.host.job.m===m)this.host.job.rig=attachments(m)
  }
  this.host.team=null
  this.host.rebuild()
  this.host.nearest()
 }
}
