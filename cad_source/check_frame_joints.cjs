/* Frame joints must hold, and frame seams must not sit on UV tile seams.
 * Moves one half of each joint coupon until the solids touch, so it measures
 * the generated geometry, not the numbers it was drawn from. Print tolerance,
 * strength and snap feel still need a test print.
 * Run: node check_frame_joints.cjs */
'use strict';
const A=require('node:assert/strict');
const F=require('./export_stl.cjs').load();
const volume=solid=>{let v=0;for(const p of solid.polygons){const a=p.vertices[0].arr();for(let i=1;i<p.vertices.length-1;i++){const b=p.vertices[i].arr(),c=p.vertices[i+1].arr();v+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}}return Math.abs(v);};
// Largest allowed play and smallest allowed bearing area, per joint.
const LIMITS={
 light:[{play:.2,pull:4,lift:1.2,up:.45}],
 // The accepted fit catches 0.08 mm early, so the halves rest just below flush.
 solid:[{play:.2,pull:6,lift:1.2,rest:-.1},{play:.2,pull:4,lift:1.2,up:.45}],
 original:[{play:.2,pull:7,lift:7},{play:.2,pull:2,lift:7}],
 borderless:[{play:.2,pull:2.5,lift:7}]};
for(const [frameStyle,limits] of Object.entries(LIMITS)){
 const parts=F.frameJointFitTest({frameStyle,w:406.4,h:508,t:3,standType:'none'}).parts;
 A.equal(parts.length,limits.length*2);
 limits.forEach((limit,k)=>{
  const [male,socket]=parts.slice(2*k,2*k+2),fixed=F.evaluate(socket.spec);
  const hit=(x,z)=>volume(F.evaluate({op:'transform',base:male.spec,matrix:[1,0,0,x,0,1,0,0,0,0,1,z+(limit.rest||0),0,0,0,1]}).intersect(fixed));
  // Growth of the overlap per mm of travel is the contact area, once touching.
  const area=(x,z,dx,dz)=>(hit(x+dx,z+dz)-hit(x,z))/.02;
  A(hit(0,0)<1e-3,male.name+' overlaps its socket when closed');
  const touch=[.05,.1,.15,.2,.25,.3,.4,.5].find(x=>hit(-x,0)>.01)??Infinity;
  const pull=area(-.3,0,-.02,0),lift=area(-.01,limit.up??.25,0,.02);
  console.log(frameStyle,male.name,'touches by',touch,'mm; bearing',pull.toFixed(1),'mm2 pulling,',lift.toFixed(1),'mm2 lifting');
  A(touch<=limit.play+1e-9,male.name+' pulls apart too far');A(pull>=limit.pull,male.name+' has too little pull bearing');A(lift>=limit.lift,male.name+' has too little catch');
 });
}
const inches=[[8,10],[9,12],[11,14],[12,16],[16,20],[18,24]];
for(const bed of [180,256])for(const frameStyle of Object.keys(LIMITS))for(const [a,b] of inches){
 const o=F.derive({frameStyle,w:a*25.4,h:b*25.4,t:3,bedX:bed,bedY:bed,printedPanel:true,standType:frameStyle==='borderless'?'breakaway':'rigid'}),edge=o.isBorderless?o.q+o.pc:o.b-o.ov;
 for(const [k,size] of [['x',o.w],['y',o.h]]){
  const n=k==='x'?o.panelLayout.nx:o.panelLayout.ny,frame=[...new Set(o.layout.cells.filter(c=>!c.side&&c[k]>0).map(c=>c[k]))];
  for(const f of frame)for(let i=1;i<n;i++)A(Math.abs(f-edge-i*size/n)>=17.9,[frameStyle,a+'x'+b,bed,k,'frame seam',f.toFixed(1),'is on a tile seam'].join(' '));
 }
}
// Nothing in these joints may be finer than a 0.4 mm nozzle prints: a wall needs
// two lines (0.8 mm) and an open slot needs 0.3 mm.
for(const frameStyle of ['light','solid'])for(const b of [12,14,18])for(const kc of [.08,.16,.32]){
 const o=F.derive({frameStyle,w:406.4,h:508,t:3,standType:'none',b,kc});
 for(const [H,width] of [[o.frameJointDepth,o.q]]){
  const d=F.blindFrameDetails({H,width,...F.frameJointFit(o)});
  const walls={spring:d.post,'cheek at the neck':d.neck-d.sideGap-d.half,'cheek at the head':d.head-d.sideGap-d.hookHalf,'socket side':d.femaleSideWall,'socket lip':d.start+kc*d.shoulderRun/d.shoulder-d.seamSlack,'spring width':2*d.half};
  for(const [name,v] of Object.entries(walls))if(v<.8-1e-6)throw Error(`${frameStyle} bezel ${b} clearance ${kc} height ${H}: ${name} is only ${v.toFixed(2)} mm`);
  if(H-d.lockZ-d.shoulderGap<.45-1e-6)throw Error(frameStyle+': the ledge above the snap barb is too thin');
  if(d.stopX+d.stopRun>d.L)throw Error(frameStyle+': no room for the level stops');
  if(Math.min(d.sideGap,d.relief)<.3)throw Error(frameStyle+': spring slot is too narrow to print open');
 }
}
// The owner accepted these joints from prints: later changes must keep the shape
// itself, wherever it sits. The top rail reuses the Lightweight joint, and the
// picture slides past, so nothing in that joint may stand behind the rail.
const same=(o,j,p,k)=>['male','socket'].every(v=>{
 const part=(q,c)=>F.shift(F.frameIntegral(q,c,v),0,0,c.topRail?0:c.height-c.railHeight),a=part(o,j),b=part(p,k);
 // Compare below the rear surface: a deeper rail only makes the socket's opening taller.
 const zone=F.box(-1,0,0,14,14,k.height),solid=x=>F.evaluate({op:'intersect',items:[x,zone]}),[x,y]=[a,b].map(solid);
 return Math.abs(volume(x)-volume(y))<.01&&Math.abs(volume(x.intersect(y))-volume(y))<.01;});
for(const t of [3,6]){
 const size={w:406.4,h:508,standType:'none'},top={at:[0,6],axis:'x'};
 const light=F.derive({...size,frameStyle:'light',t:3}),o=F.derive({...size,frameStyle:'solid',t}),one=F.derive({...size,w:203.2,h:254,frameStyle:'solid',t:3});
 A.equal(one.d,11);A.equal(one.front,4.6);
 A(same(o,{...top,height:8,railHeight:o.front,topRail:true},light,{...top,height:8,railHeight:8}),'the top rail joint is no longer the Lightweight joint');
 A(same(o,{...top,height:o.frameJointDepth,railHeight:o.d},one,{...top,height:11,railHeight:11}),'the main joint changed with the rail depth');
 for(const p of F.make({...size,frameStyle:'solid',t}).parts.filter(p=>p.cell&&p.cell.row===p.cell.ny-1)){
  const behind=F.evaluate({op:'intersect',items:[p.spec,F.box(o.q+.1,o.oh-o.b-1,o.front+.01,o.ow-2*o.q-.2,o.b+2,o.t)]});
  const rails=2*o.rl*o.t*(o.b+2);A(volume(behind)<rails,p.name+' stands in the way of the picture');
 }
}
// Parts share a plate whenever they fit: the 8 x 10 frame halves nest around each
// other with both supports inside, and the automatic brim is then switched off.
const S=require('./bed_safety.js'),P=require('./plate_layout.js'),base=require('./bambu_base_project.js'),info=require('./bambu_template.js').validate(base);
(async()=>{
 for(const frameStyle of ['light','solid','original']){
  const m=F.make({frameStyle,w:203.2,h:254,t:3,standType:'rigid',printedPanel:false}),raw=m.parts.map(p=>({...p,printMesh:F.printMesh(F.mesh(p.spec),m.params,p)}));
  const safety=S.resolve(m.params,info),plan=await P.pack(raw,m.params,{safety});
  A.equal(plan.plates.length,1,frameStyle+' 8 x 10 parts no longer share one plate');A(plan.bed.safety.autoBrimOff);
  const config=text=>new Map(P.projectFiles(text,base)).get('Metadata/model_settings.config');
  A.equal(config(plan).split('key="brim_type" value="no_brim"').length-1,raw.length);
  const roomy=await P.pack(raw.slice(0,1),m.params,{safety});A(!roomy.bed.safety.autoBrimOff&&!config(roomy).includes('brim_type'));
 }
 const fixed=S.resolve({bedX:256,bedY:256},{...info,config:{...info.config,brim_type:'outer_only'}});A.equal(S.withoutAutoBrim(fixed),null,'a brim the user chose must be kept');
 console.log('PASS: 8 x 10 frames and supports share one plate');
})().catch(e=>{console.error(e.stack);process.exitCode=1;});
console.log('PASS: every joint wall and slot suits a 0.4 mm nozzle');
console.log('PASS: frame joints hold and every frame seam clears the tile seams');
