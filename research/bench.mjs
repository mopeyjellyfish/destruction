// Matched geometry and initial conditions, default solvers. This times stepping only.
import Jolt from "jolt-physics";
import R from "@dimforge/rapier3d-compat";
import os from 'node:os';
const J=await Jolt(); await R.init();
function jolt(){
 const s=new J.JoltSettings(), pairs=new J.ObjectLayerPairFilterTable(2),
 layers=new J.BroadPhaseLayerInterfaceTable(2,2);
 pairs.EnableCollision(0,1); pairs.EnableCollision(1,1);
 for(let i=0;i<2;i++){const l=new J.BroadPhaseLayer(i);layers.MapObjectToBroadPhaseLayer(i,l);J.destroy(l)}
 s.mObjectLayerPairFilter=pairs; s.mBroadPhaseLayerInterface=layers;
 s.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(layers,2,pairs,2);
 const w=new J.JoltInterface(s),sys=w.GetPhysicsSystem(),bi=sys.GetBodyInterface();
 J.destroy(s);
 let last;
 return {
 add(d,x,y,z,a,h){
 const ext=new J.Vec3(...h),shape=new J.BoxShape(ext,0),pos=new J.RVec3(x,y,z),
 q=new J.Quat(0,Math.sin(a/2),0,Math.cos(a/2));
 const cfg=new J.BodyCreationSettings(shape,pos,q,d?J.EMotionType_Dynamic:J.EMotionType_Static,+d);
 cfg.mFriction=.6;cfg.mLinearDamping=0;cfg.mAngularDamping=0;
 last=bi.CreateBody(cfg);bi.AddBody(last.GetID(),d?J.EActivation_Activate:J.EActivation_DontActivate);
 for(const v of [cfg,q,pos,ext])J.destroy(v);
 },step:()=>w.Step(1/60,1),y:()=>last.GetPosition().GetY(),free:()=>J.destroy(w)}
}
function rapier(){
 const w=new R.World({x:0,y:-9.81,z:0});w.timestep=1/60;
 let last;
 return {
 add(d,x,y,z,a,h){
 last=w.createRigidBody((d?R.RigidBodyDesc.dynamic():R.RigidBodyDesc.fixed()).setTranslation(x,y,z).setRotation({x:0,y:Math.sin(a/2),z:0,w:Math.cos(a/2)}));
 w.createCollider(R.ColliderDesc.cuboid(...h).setDensity(1000).setFriction(.6),last)
 },step:()=>w.step(),y:()=>last.translation().y,free:()=>w.free()}
}
function run(make,n){
 const world=make();
 world.add(false,0,-.5,0,0,[100,.5,100]);
 let seed=7201;
 function rnd(){return (seed=seed*16807%2147483647)/2147483647}
 for(let i=0;i<n;i++){
 const layer=i>>6;
 world.add(true,(i%8-3.5)*.89+rnd()*.06,.7+layer*.31+rnd()*.07,((i>>3)%8-3.5)*.89+rnd()*.06,rnd()*Math.PI,[.39,.06,.105])
 }
 const times=[];
 for(let t=0;t<180;t++){
 const before=performance.now();world.step();times.push(performance.now()-before);
 }
 const y=world.y(); if(!(y>0 && y<.7+((n-1)>>6)*.31))throw Error('unexpected height '+y);
 world.free();return {y,times}
}
const data={cpu:os.cpus()[0].model,node:process.version,platform:os.platform(),summary:[],trials:[]};
for(const engine of [rapier,jolt])run(engine,512);
for(const n of [128,512,1024]){
 for(let i=0;i<5;i++)for(const engine of i%2?[jolt,rapier]:[rapier,jolt])data.trials.push({n,engine:engine.name,...run(engine,n)});
 for(const name of ['jolt','rapier']){
 const times=data.trials.filter(r=>r.n===n&&r.engine===name).flatMap(r=>r.times).sort((a,b)=>a-b);
 const row={n,name,p50:times[449],p95:times[854],max:times.at(-1)};
 console.error(row);data.summary.push(row)
 }}
console.log(JSON.stringify(data,null,2))
