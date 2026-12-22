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
 light:[{play:.2,pull:4,lift:1.2}],
 solid:[{play:.2,pull:6,lift:1.2},{play:.2,pull:2,lift:.7}],
 original:[{play:.2,pull:7,lift:7},{play:.2,pull:2,lift:7}],
 borderless:[{play:.2,pull:2.5,lift:7}]};
for(const [frameStyle,limits] of Object.entries(LIMITS)){
 const parts=F.frameJointFitTest({frameStyle,w:406.4,h:508,t:3,standType:'none'}).parts;
 A.equal(parts.length,limits.length*2);
 limits.forEach((limit,k)=>{
  const [male,socket]=parts.slice(2*k,2*k+2),fixed=F.evaluate(socket.spec);
  const hit=(x,z)=>volume(F.evaluate({op:'transform',base:male.spec,matrix:[1,0,0,x,0,1,0,0,0,0,1,z,0,0,0,1]}).intersect(fixed));
  // Growth of the overlap per mm of travel is the contact area, once touching.
  const area=(x,z,dx,dz)=>(hit(x+dx,z+dz)-hit(x,z))/.02;
  A(hit(0,0)<1e-3,male.name+' overlaps its socket when closed');
  const touch=[.05,.1,.15,.2,.25,.3,.4,.5].find(x=>hit(-x,0)>.01)??Infinity;
  const pull=area(-.3,0,-.02,0),lift=area(-.01,.25,0,.02);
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
console.log('PASS: frame joints hold and every frame seam clears the tile seams');
