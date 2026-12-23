/* Every printable part must be one closed solid, and joined parts must not
 * occupy the same space (UV tiles: representative layouts, since it is slow).
 * Covers every preset panel size in both directions,
 * every frame style, and small beds with many tiles and the longest posts.
 * Run: node check_loose_pieces.cjs */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Worker,isMainThread,parentPort}=require('node:worker_threads');
const STYLES=['original','solid','light','borderless'];

function cases(){
 const html=fs.readFileSync(path.join(__dirname,'interface.html'),'utf8');
 const select=html.match(/<select id="preset">[\s\S]*?<\/select>/)[0];
 const presets=[...select.matchAll(/value="([\d.]+),([\d.]+)"/g)].map(m=>[Number(m[1]),Number(m[2])]);
 if(presets.length<8)throw Error('Preset panel sizes were not found in interface.html');
 const list=[];
 for(const [w,h] of presets){
  // The tile solids do not depend on the frame style, so check them once.
  for(const [a,b] of [[w,h],[h,w]])list.push({scope:'panel',overlap:a===279.4,input:{frameStyle:'light',w:a,h:b}});
  for(const frameStyle of STYLES)list.push({scope:'frame',overlap:true,input:{frameStyle,w,h}});
  // The Original frame's cover is optional; split Top-loading frames get one already.
  list.push({scope:'frame',overlap:true,input:{frameStyle:'original',frontCover:'on',w,h}});
 }
 for(const [w,h,bed,panelPostLength] of [[279.4,355.6,180,56],[355.6,355.6,180,56],[300,300,180,72],[279.4,355.6,256,36],[279.4,355.6,256,72]])
  list.push({scope:'panel',overlap:panelPostLength===72,input:{frameStyle:'original',w,h,bedX:bed,bedY:bed,panelPostLength}});
 for(const extra of [{t:6},{panelJoint:.35,panelGrip:.12,panelCenterClearance:.2}])list.push({scope:'panel',input:{frameStyle:'light',w:279.4,h:355.6,...extra}});
 // The easel used to collapse on tall frames and steep stand angles.
 for(const extra of [{w:508,h:762},{w:609.6,h:914.4},{w:457.2,h:609.6,borderlessStandAngle:15}])list.push({scope:'frame',overlap:true,input:{frameStyle:'borderless',...extra}});
 for(const frameStyle of STYLES)list.push({scope:'frame',overlap:true,input:{frameStyle,frontCover:'on',w:279.4,h:355.6,bedX:180,bedY:180}});
 return list;
}
function volume(solid){
 let v=0;
 for(const p of solid.polygons){
  const a=p.vertices[0].arr();
  for(let i=1;i<p.vertices.length-1;i++){const b=p.vertices[i].arr(),c=p.vertices[i+1].arr();v+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;}
 }
 return Math.abs(v);
}
function check({scope,overlap,input},F,STEP){
 const errors=[],model=F.make({printedPanel:true,t:3,standType:input.frameStyle==='borderless'?'breakaway':'rigid',...input}),o=model.params,cache=new WeakMap();
 if(scope==='panel'&&!o.panelCount)errors.push('no UV tiles: '+o.panelLayout.error);
 const parts=model.parts.filter(p=>(p.type==='panel')===(scope==='panel'));
 for(const p of parts){try{STEP.topology(F.mesh(p.spec,cache));}catch(e){errors.push(p.name+': '+e.message);}}
 if(overlap){
  const near=(a,b)=>(a.type==='cover')!==(b.type==='cover')||Math.abs(a.cell.col-b.cell.col)<=1&&Math.abs(a.cell.row-b.cell.row)<=1;
  // Top-loading snaps press lightly when flush, a fit the owner chose from prints.
  // check_frame_joints.cjs confirms that nothing else in those joints touches.
  // The top rail's prongs are drawn spread, as printed, and cover posts rest on their bars.
  const allowed=(a,b)=>[a,b].some(p=>p.type==='cover')?.6:a.cell.row===b.cell.row&&[a,b].every(p=>p.joints?.some(j=>j.topRail))?3.6*o.front:o.frameStyle==='solid'?.4:.01;
  const solids=parts.map(p=>F.evaluate(p.spec,cache));
  for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++)if(parts[i].cell&&parts[j].cell&&near(parts[i],parts[j])){
   const v=volume(solids[i].intersect(solids[j]));
   if(v>allowed(parts[i],parts[j]))errors.push(parts[i].name+' and '+parts[j].name+' overlap by '+v.toFixed(2)+' mm3');
  }
 }
 return {parts:parts.length,tiles:scope==='panel'?o.panelLayout.nx+'x'+o.panelLayout.ny:'',errors};
}
if(isMainThread){
 const queue=cases(),total=queue.length,started=Date.now();let done=0,failed=0,parts=0;
 // Largest first, so one big model does not run alone at the end.
 queue.sort((a,b)=>b.input.w*b.input.h-a.input.w*a.input.h);
 for(let i=0;i<Math.min(os.availableParallelism(),total);i++){
  const worker=new Worker(__filename),next=()=>{const job=queue.shift();if(job)worker.postMessage(job);else worker.terminate();};
  worker.on('error',e=>{console.error(e);process.exit(1);});
  worker.on('message',({job,result})=>{
   done++;parts+=result.parts;if(result.errors.length)failed++;
   console.log((result.errors.length?'FAIL ':'ok   ')+job.scope+' '+JSON.stringify(job.input)+' '+result.tiles+' '+result.parts+' parts'+result.errors.map(e=>'\n       '+e).join(''));
   if(done===total){
    console.log((failed?'FAILED: '+failed+' of ':'PASS: ')+total+' models, '+parts+' parts, '+Math.round((Date.now()-started)/1000)+' s');
    process.exitCode=failed?1:0;
   }
   next();
  });
  next();
 }
}else{
 const F=require('./export_stl.cjs').load(),STEP=require('./step_export.js');
 parentPort.on('message',job=>{
  let result;try{result=check(job,F,STEP);}catch(e){result={parts:0,tiles:'',errors:[e.message]};}
  parentPort.postMessage({job,result});
 });
}
