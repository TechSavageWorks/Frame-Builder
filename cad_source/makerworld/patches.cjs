'use strict';
/* Small source changes used only in the MakerWorld build.
 *
 * MakerWorld has no saved printer project, and OpenSCAD is slow. These patches
 * remove the project settings and visit likely layouts first, instead of scoring
 * every layout. They must not change any result: check.cjs compares the patched
 * source with the original. A patch whose text is no longer in the source stops
 * the build, so a changed function is always reviewed here.
 */
const HELPERS=`
 // Section grids in order of part count. A grid is left out when a plain corner
 // section, without its joints, already exceeds the bed. Borderless seams move by
 // up to "shift" from an even grid.
 function scadGrids(o,W,H,most,ringOnly,shift=0){
  const list=[];
  for(let nx=1;nx<=most;nx++)for(let ny=1;ny<=most;ny++)if((!ringOnly||o.sectionMode==='auto'||nx*ny===Number(o.sectionMode))&&bedRotation(W/nx-(nx>1?shift:0),H/ny-(ny>1?shift:0),o)!==null)list.push([nx,ny,ringOnly?scadRingCount(nx,ny):nx*ny]);
  return list.sort((a,b)=>a[2]-b[2]);
 }
 // Whether any section of a borderless grid is large enough for the easel.
 function scadEaselFits(o,nx,ny){
  const W=o.ow/nx+18.01,H=o.oh/ny+18.01,a=o.standRearReach+o.hangerThickness+o.hookExtension,b=o.standMountHeight+40.8;
  return W>=a&&H>=b||W>=b&&H>=a;
 }
 // Sections in gridCells(): the middle of the grid is open, and a long single
 // row or column has separate side strips.
 function scadRingCount(nx,ny){return nx===1||ny===1?(nx*ny<=2?nx*ny:2*nx*ny-2):nx===2||ny===2?nx*ny:2*nx+2*ny-4;}
 // Stand heights from the preferred one outward; the taller of a pair first.
 function scadHeights(maximum,preferred){
  const list=[];for(let H=Math.floor(maximum);H>=34;H--)list.push(H);
  return list.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
 }
 // The foot height that puts the lowest point of the folded stand on the table.
 // The builder halves an interval 28 times; the secant rule needs about five steps.
 function scadFoldingPath(o,H,R){
  let at=0,path=foldingPath(o,H,R,at),lastAt=0,last=0,slope=1;
  for(let i=0;i<12;i++){
   if(!path||Math.abs(path.minHeight)<1e-6)break;
   if(i>0&&Math.abs(at-lastAt)>1e-9&&Math.abs(path.minHeight-last)>1e-9)slope=(path.minHeight-last)/(at-lastAt);
   lastAt=at;last=path.minHeight;at=Math.max(-12,Math.min(12,at-path.minHeight/slope));path=foldingPath(o,H,R,at);
  }
  return path;
 }
 // Mount positions depend only a little on the stand path, whose first hinge is
 // always below H. Leave out a height that fails even with the hinge at H.
 function scadMountsFit(o,joints,H){
  if(o.dualMounts&&!o.isLight&&joints.some(j=>j.axis==='x'&&j.at[0]<H+o.d-o.front+14))return false;
  const free=y=>!joints.some(j=>j.axis==='y'&&Math.abs(y-j.at[1])<26)&&!(o.dualMounts&&joints.some(j=>j.axis==='x'&&Math.abs(y-j.at[0])<26))&&Math.abs(y-(o.oh-18))>=13;
  let low=13;
  while(low<H-4&&!free(low))low+=.5;
  if(low+27>=H-4)return false;
  return !joints.some(j=>j.axis==='y'&&Math.abs((low+5.8)-j.at[1])<23)&&!(o.dualMounts&&joints.some(j=>j.axis==='x'&&Math.abs((low+5.8)-j.at[0])<23));
 }
 // For one lower hanger position, the best upper one is the free position
 // nearest its mirror image. Search outward from the preferred quarter point.
 function scadHangers(o,blocked){
  const grid=y=>12+.5*Math.floor((y-12)*2),free=y=>!blocked.some(([a,b])=>y>a&&y<b),mid=grid(o.oh*.25);
  let best=null;
  for(let step=0;step<=4000;step++){
   const distance=Math.floor((step+1)/2)*.5,a=step%2===0?mid-distance:mid+distance;
   if(distance>o.oh||best&&distance-1>best.score)break;
   if(a<12||a>=o.oh/2-6||!free(a))continue;
   let low=grid(o.oh-a),high=low+.5;
   while(low>o.oh/2+6&&(low>o.oh-12||!free(low)))low-=.5;
   while(high<=o.oh-12&&(high<=o.oh/2+6||!free(high)))high+=.5;
   for(const b of [low,high])if(b>o.oh/2+6&&b<=o.oh-12){
    const score=5*Math.abs(a+b-o.oh)+Math.abs(a-o.oh*.25)+Math.abs(b-o.oh*.75);
    if(!best||score<best.score||score===best.score&&(a<best.a||a===best.a&&b<best.b))best={a,b,score};
   }
  }
  return best;
 }
`;
const PATCHES={
 'bed_safety.js':[
  // Only the bed size and the profile choice are known on MakerWorld.
  [/const matching=[^\n]*/,'const matching=false;'],
  [/const config=[^\n]*/,'const config={};'],
  [/const identity=[^\n]*\n/,''],
  [/const x1=[^\n]*/,"const x1=mode==='x1c'||mode==='auto'&&Math.abs(width-256)<.01&&Math.abs(depth-256)<.01;"],
  [/const brim=[^\n]*/,'const brim=0;'],
  [/const loops=[^\n]*\n[^\n]*const skirt=[^\n]*/,'const skirt=0;'],
  [/\n  if\(matching\)\{[\s\S]*?\n  \}/,''],
  [/return \{version:[\s\S]*?toolpathSimulation:false\};/,'return {regions,toolpathPadding_mm:clean(clearance+halo)};']
 ],
 'frame_geometry.js':[
  [/(function chooseLayout\(o\)\{[\s\S]*?)for\(let nx=1;nx<=12;nx\+\+\)for\(let ny=1;ny<=12;ny\+\+\)\{/,
   '$1for(const [nx,ny,parts] of scadGrids(o,o.ow,o.oh,12,true)){\n   if(candidates.length&&parts>candidates[0].cells.length)break;'],
  [/(function choosePanelLayout\(o\)\{[\s\S]*?)for\(let nx=1;nx<=16;nx\+\+\)for\(let ny=1;ny<=16;ny\+\+\)\{/,
   '$1for(const [nx,ny,parts] of scadGrids(o,o.w,o.h,16,false)){\n   if(candidates.length&&parts>candidates[0].cells.length)break;'],
  // Borderless grids lose at most their open middle, so the ring count is a lower
  // bound. Look at every grid only when none of the smallest ones is usable.
  [/function borderlessLayout\(o\)\{\n([\s\S]*?)for\(let nx=1;nx<=16;nx\+\+\)for\(let ny=1;ny<=16;ny\+\+\)\{/,
   'function borderlessLayout(o,all=false){\n$1for(const [nx,ny,fewest] of scadGrids(o,o.ow,o.oh,16,true,18.01)){\n   if(all===\'easel\'&&!scadEaselFits(o,nx,ny))continue;\n   if(!all&&candidates.length&&fewest>candidates[0].cells.length)break;'],
  [/   return layout;\n  \}\n  if\(o\.sectionMode!=='auto'\)/,
   "   if(!all&&layout.cells.length>candidates[0].cells.length)return borderlessLayout(o,parkingFailed?'easel':true);\n   return layout;\n  }\n  if(!all&&candidates.length)return borderlessLayout(o,parkingFailed?'easel':true);\n  if(o.sectionMode!=='auto')"],
  [/for\(let H=Math\.floor\(maximum\);H>=34;H--\)\{/,
   'const shortest=scadFoldingPath(o,34,R),neverFits=shortest&&bedRotation(9,shortest.length+2.4,o)===null;\n  for(const H of scadHeights(maximum,preferred)){\n   if(candidates.some(c=>c.fit||neverFits))break;\n   if(!scadMountsFit(o,joints,H))continue;'],
  [/const path=solveFoldingPath\(o,H,R\);/,'const path=scadFoldingPath(o,H,R);'],
  [/let parkingFailed=false;/,"let parkingFailed=all==='easel';"],
  // Look for a place for the easel before the longer check of the joints. A valid
  // division without a place for it is only needed once, for the right message.
  [/   try\{borderlessValidateLayout\(o,layout\);\}catch\(_\)\{continue;\}\n   if\(o\.includeStand\)\{const parking=borderlessParking\(\{\.\.\.o,layout\},false\);if\(!parking\)/,
   '   const parking=o.includeStand?borderlessParking({...o,layout},false):null;\n   if(o.includeStand&&!parking&&parkingFailed)continue;\n   try{borderlessValidateLayout(o,layout);}catch(_){continue;}\n   if(o.includeStand){if(!parking)'],
  [/const legal=\[\];[^\n]*\n\s*let best=null;\n[\s\S]*?\n  \}\n(  if\(!best\)throw Error\('Two-orientation)/,
   'const best=scadHangers(o,blocked);\n$1'],
  [/\n function make\(oInput\)\{/,HELPERS+'\n function make(oInput){']
 ]
};
function patched(name,source){
 for(const [find,replace] of PATCHES[name]||[]){
  const found=source.match(new RegExp(find.source,'g'));
  if(found?.length!==1)throw Error('MakerWorld patch does not match '+name+' exactly once: '+String(find).slice(0,90)+'. Review cad_source/makerworld/patches.cjs.');
  source=source.replace(find,replace);
 }
 return source;
}
module.exports={patched};
