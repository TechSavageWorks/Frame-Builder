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
 function scadPanels(o){
  o.panelLayout=o.printedPanel?choosePanelLayout(o):null;o.panelCount=o.panelLayout?o.panelLayout.cells.length:0;
  o.panelConnectors=o.panelCount>1?panelConnectorLayout(o.panelLayout,o):[];
  return o;
 }
 // Section grids in order of part count. A grid is left out when a plain corner
 // section, without its joints, already exceeds the bed. Borderless seams move by
 // up to "shift" from an even grid.
 function scadGrids(o,W,H,most,ringOnly,shift=0){
  // A smaller section fits wherever a larger one does, so the lowest usable row
  // count only falls while the columns grow.
  const list=[],fits=(nx,ny)=>bedRotation(W/nx-(nx>1?shift:0),H/ny-(ny>1?shift:0),o)!==null;
  let rows=most+1;
  for(let nx=1;nx<=most;nx++){
   while(rows>1&&fits(nx,rows-1))rows--;
   for(let ny=rows;ny<=most;ny++)if(!ringOnly||o.sectionMode==='auto'||nx*ny===Number(o.sectionMode))list.push([nx,ny,ringOnly?scadRingCount(nx,ny):nx*ny]);
  }
  return list.sort((a,b)=>a[2]-b[2]);
 }
 function scadCheapest(moves){
  const cost=m=>m.short*1000+Math.abs(m.shift);let best=moves[0];
  for(const m of moves)if(cost(m)<cost(best))best=m;
  return best;
 }
 // Whether any section of a borderless grid is large enough for the easel.
 function scadEaselFits(o,nx,ny){
  const W=o.ow/nx+18.01,H=o.oh/ny+18.01,a=o.standRearReach+o.hangerThickness+o.hookExtension,b=o.standMountHeight+40.8;
  return W>=a&&H>=b||W>=b&&H>=a;
 }
 // Sections in gridCells(): the middle of the grid is open, and a long single
 // row or column has separate side strips.
 function scadRingCount(nx,ny){return nx===1||ny===1?(nx*ny<=2?nx*ny:2*nx*ny-2):nx===2||ny===2?nx*ny:2*nx+2*ny-4;}
 // Stand heights from the preferred one outward, the taller of a pair first.
 // Heights whose unfolded stand fits the bed come before all others. The stand
 // grows with its height, so the last height that fits is found by halving.
 function scadHeights(o,R,maximum,preferred){
  const fits=H=>{const foot=scadFoot(o,H,R);return !foot||bedRotation(9,foot.length+2.4,o)!==null;};
  let low=33,high=Math.floor(maximum)+1;
  while(high-low>1){const middle=Math.floor((low+high)/2);if(fits(middle))low=middle;else high=middle;}
  const list=[];for(let H=Math.floor(maximum);H>=34;H--)list.push([H,H<=low]);
  const score=a=>Math.abs(a[0]-preferred)+(a[1]?0:10000); // rounds like the builder's score
  return list.sort((a,b)=>score(a)-score(b));
 }
 // Length of the unfolded stand and, within a few hundredths, the foot height
 // that puts it on the table. The hinge is taken as a true arc.
 function scadFoot(o,H,R){
  const Z=o.d+2.8,hinge=3.6,start=[3.5,Z],A=[H,Z],C=[8,Z];
  const unit=(a,b)=>{const n=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[0]-a[0])/n,(b[1]-a[1])/n,n];};
  const turn=(a,b)=>{const t=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);return t<=0?t+2*Math.PI:t;};
  let at=0,length=0;
  for(let i=0;i<4;i++){
   const B=rearWorldToFrame(o,R,at),u1=unit(start,A),u2=unit(A,B),u3=unit(B,C),a1=turn(u1,u2),a2=turn(u2,u3),t1=hinge*Math.tan(a1/2),t2=hinge*Math.tan(a2/2);
   if(t1>H-15||t1+t2>u2[2]-9||t2>u3[2]-9)return null;
   const begin=[B[0]-u2[0]*t2,B[1]-u2[1]*t2],end=[B[0]+u3[0]*(t2+1.4),B[1]+u3[1]*(t2+1.4)],height=(p,u,t)=>(p[0]+u[1]*t)*CA-(p[1]-u[0]*t)*SA+o.d*SA;
   // Lowest of the hinge, the leg above it and both ends of the base.
   const lowest=Math.min(height(begin,u2,-hinge)-hinge-o.standHinge,height([begin[0]-u2[0]*2.4,begin[1]-u2[1]*2.4],u2,2.4),height(end,u3,1.4),height(C,u3,1.4));
   length=u1[2]+u2[2]+u3[2]-2*t1-2*t2+(hinge+o.standHinge/2)*(a1+a2);
   at=Math.max(-12,Math.min(12,at-lowest));
  }
  return {at,length};
 }
 // The foot height that puts the lowest point of the folded stand on the table.
 // The builder halves an interval 28 times; the secant rule needs a few steps.
 function scadFoldingPath(o,H,R){
  const foot=scadFoot(o,H,R);
  let at=foot?foot.at:0,path=foldingPath(o,H,R,at),lastAt=0,last=0,slope=1;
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
 // The nearest place for a cover snap from u upward (way 1) or downward (way -1),
 // in steps of 0.5 mm. It jumps over blocked lengths. null when there is none.
 function scadSnapPlace(blocked,u,way,end){
  const half=COVER.pocket+1.5;
  let at=way>0?Math.ceil(2*u)/2:Math.floor(2*u)/2;
  while(way>0?at<=end:at>=end){
   const x=at,hit=blocked.find(([lo,hi])=>x+half>lo&&x-half<hi);
   if(!hit)return x;
   at=way>0?Math.max(x+.5,Math.ceil(2*(hit[1]+half)-1e-9)/2):Math.min(x-.5,Math.floor(2*(hit[0]-half)+1e-9)/2);
  }
  return null;
 }
 // First and last snap of a cover section from a to b, or none.
 function scadSnapEnds(blocked,a,b){
  const half=COVER.pocket+1.5,low=Math.ceil(2*(a+half-.7))/2,top=b-half+.7,first=scadSnapPlace(blocked,low,1,top);
  if(first===null)return [];
  const last=scadSnapPlace(blocked,top,-1,first);
  return last-first>=2*half?[first,last]:[first];
 }
 // Snaps between two others, each as close to the middle as it can be.
 function scadSnapFill(blocked,a,b){
  if(b-a<=COVER.pitch)return [];
  const half=COVER.pocket+1.5,mid=(a+b)/2,down=scadSnapPlace(blocked,Math.min(mid,b-2*half),-1,a+2*half),up=scadSnapPlace(blocked,Math.max(mid,a+2*half),1,b-2*half);
  if(down===null&&up===null)return [];
  const at=up===null||down!==null&&mid-down<=up-mid?down:up;
  return [...scadSnapFill(blocked,a,at),at,...scadSnapFill(blocked,at,b)];
 }
 // Seams of the cover in one direction: the cheapest shift from an even division,
 // or with "all" every usable shift, cheapest first.
 // Shifts that make a section too large for the bed are left out; "other" is the
 // size of a section in the other direction.
 function scadCoverAxis(o,blocked,rails,n,size,other,all){
  const flat=rails[0]==='bottom',joints=o.frameConnectors.filter(j=>(j.axis==='x')===flat).map(j=>j.at[flat?0:1]);
  let best=null;const found=[];
  for(let i=0;i<=(n>1?80:0);i++){
   const k=Math.floor((i+1)/2),shift=i%2===1?2*k:-2*k;
   // No seam and rail can save more than 0.4 mm.
   if(!all&&best&&k*.1-.8*(n-1)>best.cost)break;
   const longest=size/n+Math.abs(shift);
   if(bedRotation(flat?longest:other,flat?other:longest,o)===null)continue;
   const at=Array.from({length:n+1},(_,i)=>i===0?0:i===n?size:clean(i*size/n+shift));
   if(at.some((v,i)=>i>0&&v-at[i-1]<40)||at.some((a,i)=>i>0&&i<n&&joints.some(u=>a>u-6&&a<u+18.5)))continue;
   let cost=0,ok=true;
   for(const r of rails)for(let i=0;i<n;i++)if(ok){
    const s=scadSnapEnds(blocked[r],at[i],at[i+1]);
    if(!s.length)ok=false;
    else cost+=(i?s[0]-at[i]-12:0)+(i<n-1?at[i+1]-s[s.length-1]-12:0);
   }
   if(ok&&all)found.push({at,cost:cost+k*.1});
   if(ok&&(!best||cost+k*.1<best.cost))best={at,cost:cost+k*.1};
  }
  return all?found.sort((a,b)=>a.cost-b.cost):best?[best]:[];
 }
 function scadCoverPair(o,blocked,nx,ny,all){
  const xs=scadCoverAxis(o,blocked,['bottom','top'],nx,o.ow,o.oh/ny,all),ys=xs.length?scadCoverAxis(o,blocked,['left','right'],ny,o.oh,o.ow/nx,all):[];
  let best=null;
  for(const x of xs)for(const y of ys){
   if(best&&x.cost+y.cost>=best.cost)break;
   const cells=coverCells(o,x.at,y.at);
   if(!cells.some(c=>bedRotation(c.w,c.h,o)===null))best={cost:x.cost+y.cost,x,y,cells};
  }
  return best;
 }
 function scadCoverSnaps(blocked,at){
  return at.slice(1).flatMap((b,i)=>{
   const s=scadSnapEnds(blocked,at[i],b);
   return s.length<2?s:[s[0],...scadSnapFill(blocked,s[0],s[1]),s[1]];
  });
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
  // The cheapest move in each direction is usually free, so the 121 pairs of moves
  // are only listed and sorted when it is not.
  [/   const moves=(seamShifts\(nx,o\.ow,tiles\.x\))\.flatMap\(x=>(seamShifts\(ny,o\.oh,tiles\.y\))\.map\(y=>\[x,y\]\)\)\.sort\(\(a,b\)=>cost\(a\)-cost\(b\)\);\n   const \[x,y\]=moves\.find\((.*)\)\|\|(\[\{shift:0\},\{shift:0\}\]);/,
   '   const movesX=$1,movesY=$2,usable=$3,easy=[scadCheapest(movesX),scadCheapest(movesY)];\n   const [x,y]=usable(easy)?easy:movesX.flatMap(x=>movesY.map(y=>[x,y])).sort((a,b)=>cost(a)-cost(b)).find(usable)||$4;'],
  // Borderless grids lose at most their open middle, so the ring count is a lower
  // bound. Look at every grid only when none of the smallest ones is usable.
  [/function borderlessLayout\(o\)\{\n([\s\S]*?)for\(let nx=1;nx<=16;nx\+\+\)for\(let ny=1;ny<=16;ny\+\+\)\{/,
   'function borderlessLayout(o,all=false){\n$1for(const [nx,ny,fewest] of scadGrids(o,o.ow,o.oh,16,true,18.01)){\n   if(all===\'easel\'&&!scadEaselFits(o,nx,ny))continue;\n   if(!all&&candidates.length&&fewest>candidates[0].cells.length)break;'],
  [/   return layout;\n  \}\n  if\(o\.sectionMode!=='auto'\)/,
   "   if(!all&&layout.cells.length>candidates[0].cells.length)return borderlessLayout(o,parkingFailed?'easel':true);\n   return layout;\n  }\n  if(!all&&candidates.length)return borderlessLayout(o,parkingFailed?'easel':true);\n  if(o.sectionMode!=='auto')"],
  [/for\(let H=Math\.floor\(maximum\);H>=34;H--\)\{/,
   'for(const [H,fits] of scadHeights(o,R,maximum,preferred)){\n   if(candidates.some(c=>c.fit||!fits))break;\n   if(!scadMountsFit(o,joints,H))continue;'],
  [/const path=solveFoldingPath\(o,H,R\);/,'const path=scadFoldingPath(o,H,R);'],
  [/let parkingFailed=false;/,"let parkingFailed=all==='easel';"],
  // Look for a place for the easel before the longer check of the joints. A valid
  // division without a place for it is only needed once, for the right message.
  [/   try\{borderlessValidateLayout\(o,layout\);\}catch\(_\)\{continue;\}\n   if\(o\.includeStand\)\{const parking=borderlessParking\(\{\.\.\.o,layout\},false\);if\(!parking\)/,
   '   const parking=o.includeStand?borderlessParking({...o,layout},false):null;\n   if(o.includeStand&&!parking&&parkingFailed)continue;\n   try{borderlessValidateLayout(o,layout);}catch(_){continue;}\n   if(o.includeStand){if(!parking)'],
  [/const legal=\[\];[^\n]*\n\s*let best=null;\n[\s\S]*?\n  \}\n(  if\(!best\)throw Error\('Two-orientation)/,
   'const best=scadHangers(o,blocked);\n$1'],
  // The app lists every seam position and every snap position of the front cover.
  // Here the cheapest position in each direction is found first.
  [/ function coverRunSnaps\(blocked,a,b\)\{[\s\S]*?\n \}\n/,''],
  [/  const options=\(n,size,rails\)=>\{[\s\S]*?\n   if\(best\)return best;\n/,`  const counts=[];for(let nx=1;nx<=12;nx++)for(let ny=1;ny<=12;ny++)if(o.ow/nx>=60&&o.oh/ny>=60&&bedRotation(o.ow/nx,o.oh/ny,o)!==null)counts.push([nx,ny,nx*ny-Math.max(0,nx-2)*Math.max(0,ny-2)+(nx===1&&ny>2?ny-2:0)+(ny===1&&nx>2?nx-2:0)]);
  counts.sort((a,b)=>a[2]-b[2]||Math.abs(a[0]-a[1])-Math.abs(b[0]-b[1]));
  for(const [nx,ny] of counts){
   // The cheapest seams of both directions together, or the cheapest pair that fits.
   const pair=scadCoverPair(o,blocked,nx,ny,false)||scadCoverPair(o,blocked,nx,ny,true);
   if(!pair)continue;
   const {x,y,cells}=pair;
   return {cost:x.cost+y.cost,nx,ny,cells,snaps:[['bottom',x.at],['top',x.at],['left',y.at],['right',y.at]].flatMap(([rail,at])=>scadCoverSnaps(blocked[rail],at).map(u=>({rail,at:u,kind:rail==='top'&&!o.closedFront?'short':'deep'})))};
`],
  // A frame plate does not need the backing panel.
  [/(\.\.\.rearStandParts\(o\)\);\n  )(parts\.push\(\.\.\.panelParts\(o\)\);)/,'$1if(!o.framesOnly)$2'],
  [/(standType:'breakaway'\}\);\n  \}\n  )(parts\.push\(\.\.\.panelParts\(o\)\);)/,'$1if(!o.framesOnly)$2'],
  // A backing panel plate does not need the frame, its joints or its stand.
  [/  o\.rejectedSeamShifts=rejected;o\.layout=seen\.layout=chooseLayout\(o\);|  o\.layout=chooseLayout\(o\);/,"  if(o.panelsOnly)return scadPanels(o);\n$&"],
  [/  o\.layout=borderlessLayout\(o\);/,"  if(o.panelsOnly)return scadPanels(o);\n$&"],
  [/\n function make\(oInput\)\{\n  const o=derive\(oInput\);/,HELPERS+'\n function make(oInput){\n  const o=derive(oInput);if(o.panelsOnly)return {params:o,parts:o.panelNumber===0?panelParts(o):panelParts({...o,panelLayout:{...o.panelLayout,cells:o.panelLayout.cells.filter((c,i)=>i===o.panelNumber-1)}}),panel:null};\n  ']
 ]
};
function patched(name,source){
 for(const [find,replace] of PATCHES[name]||[]){
  const found=source.match(new RegExp(find.source,'g'));
  if(found?.length!==1)throw Error('MakerWorld patch does not match '+name+' exactly once: '+String(find).slice(0,90)+'. Review cad_source/makerworld/patches.cjs.');
  source=source.replace(find,replace);
 }
 // Turn a copy around: the compiler does not change a list in part of an expression.
 return source.replace(/\?p\.reverse\(\):p\b/g,'?[...p].reverse():p');
}
module.exports={patched};
