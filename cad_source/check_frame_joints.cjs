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
 solid:[{play:.2,pull:6,lift:1.2,rest:-.1}],
 original:[{play:.2,pull:7,lift:7},{play:.2,pull:2,lift:7}],
 borderless:[{play:.2,pull:2.5,lift:7}]};
// The Top-loading top rail: two arms that overlap side by side. The left section
// rests 0.1 mm low, on its flat stops, where nothing may overlap.
function checkRail(o,parts){
 const [male,socket]=parts,d=o.railLap,rest=-d.stopEase,fixed=F.evaluate(socket.spec);A.equal(parts.length,2);
 const hit=(x,y,z,fold=0)=>{const c=Math.cos(fold),s=Math.sin(fold);return volume(F.evaluate({op:'transform',base:male.spec,matrix:[c,0,s,x,0,1,0,y,-s,0,c,z,0,0,0,1]}).intersect(fixed));},at='top rail, bezel '+o.b+': ';
 A(hit(0,0,rest)<1e-3,at+'the sections overlap');
 A(hit(-.12,0,rest)>.05,at+'pulls apart too far');
 A((hit(-.22,0,rest)-hit(-.12,0,rest))/.1>5,at+'too little pull bearing');
 for(const y of [.15,-.15])A(hit(0,y,rest)>.05,at+'shifts sideways');
 A(hit(0,0,rest+.1)>.05,at+'the ridges do not hold it down');
 A(hit(0,0,rest-.03)>.1,at+'no flat stops');
 for(const degrees of [.4,-.4])A(hit(0,0,rest,degrees*Math.PI/180)>.05,at+'folds too far');
 for(const p of parts){const b=F.bounds(F.mesh(p.spec));A(b.min[2]>-1e-6&&b.max[2]<=o.front+1e-6,at+'it stands in the way of the picture');}
}
for(const [frameStyle,limits] of Object.entries(LIMITS)){
 const parts=F.frameJointFitTest({frameStyle,w:406.4,h:508,t:3,standType:'none'}).parts;
 if(frameStyle==='solid')parts.splice(2);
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
for(const b of [10,12,14,18,32])for(const kc of [.08,.16,.32]){
 const {params:o,parts}=F.frameJointFitTest({frameStyle:'solid',w:406.4,h:508,t:3,standType:'none',b,ov:b===10?1:2,kc}),d=o.railLap;
 checkRail(o,parts.slice(2));
 // The thinnest walls: an arm at its root and behind a groove, and the ledge above the snap.
 A(Math.min(d.root,d.head-d.ridge-d.ridgeRoom,d.H-d.ridgeZ-d.ridge-d.ridgeFlat-d.catchRise-.5,d.ridgeZ)>=.8,'top rail: a wall is too thin');
 // Bending an arm over its ridge must not strain the plastic past about 2 percent.
 const reach=(d.ridgeStart+d.ridgeEnd)/2-.8;
 A(1.5*d.root*(d.ridge-d.side)/reach**2<.02,'top rail: an arm bends too sharply');
}
console.log('PASS: every joint wall and slot suits a 0.4 mm nozzle');
console.log('PASS: frame joints hold and every frame seam clears the tile seams');
