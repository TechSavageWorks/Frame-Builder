/* Turns the MakerWorld choices into arranged print plates.
 * build.cjs compiles this file to OpenSCAD together with the frame geometry.
 */
const MakerWorldFrame=(()=>{
 const IDENTITY=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 function multiply(a,b){
  return [0,1,2,3].flatMap(r=>[0,1,2,3].map(c=>a[r*4]*b[c]+a[r*4+1]*b[4+c]+a[r*4+2]*b[8+c]+a[r*4+3]*b[12+c]));
 }
 function box(points,m){
  const at=points.map(p=>[0,1,2].map(r=>m[r*4]*p[0]+m[r*4+1]*p[1]+m[r*4+2]*p[2]+m[r*4+3]));
  return {min:[0,1,2].map(i=>Math.min(...at.map(p=>p[i]))),max:[0,1,2].map(i=>Math.max(...at.map(p=>p[i])))};
 }
 function overlap(a,b){
  if(!a||!b)return null;
  const min=[0,1,2].map(i=>Math.max(a.min[i],b.min[i])),max=[0,1,2].map(i=>Math.min(a.max[i],b.max[i]));
  return min.some((v,i)=>v>max[i]-1e-6)?null:{min,max};
 }
 // What remains of a size after a box is cut away: smaller only when the box
 // removes one complete end.
 function trim(size,hole){
  const open=[0,1,2].filter(i=>hole.min[i]>size.min[i]+1e-6||hole.max[i]<size.max[i]-1e-6);
  if(open.length!==1)return size;
  const i=open[0],{min,max}=size;
  if(hole.min[i]<=min[i]+1e-6&&hole.max[i]>min[i])return {min:min.map((v,k)=>k===i?hole.max[i]:v),max};
  if(hole.max[i]>=max[i]-1e-6&&hole.min[i]<max[i])return {min,max:max.map((v,k)=>k===i?hole.min[i]:v)};
  return size;
 }
 // Size of a solid inside clip (null: everywhere). Only box-shaped cuts are
 // followed, so a result can be too large but never too small.
 function extent(s,m,clip){
  if(s.op==='transform')return extent(s.base,multiply(m,s.matrix),clip);
  if(s.op==='cut'){
   let size=extent(s.base,m,clip);
   const square=[0,1,2].every(r=>[0,1,2].filter(c=>Math.abs(m[r*4+c])>1e-9).length===1);
   if(size&&square)for(const hole of s.items.filter(i=>i.op==='box'))size=trim(size,leaf(hole,m));
   return size;
  }
  if(s.op==='union'){
   const all=s.items.map(i=>extent(i,m,clip)).filter(Boolean);
   if(!all.length)return null;
   return {min:[0,1,2].map(i=>Math.min(...all.map(b=>b.min[i]))),max:[0,1,2].map(i=>Math.max(...all.map(b=>b.max[i])))};
  }
  if(s.op==='intersect'){
   // Simple solids first: they limit the search in the others.
   let size=clip;
   for(const simple of [true,false])for(const i of s.items)if((i.op==='box')===simple){
    size=extent(i,m,size);
    if(!size)return null;
   }
   return size;
  }
  return clip?overlap(leaf(s,m),clip):leaf(s,m);
 }
 function leaf(s,m){
  if(s.op==='box'){
   const [x,y,z]=s.min,[a,b,c]=s.size;
   return box([[x,y,z],[x+a,y,z],[x,y+b,z],[x+a,y+b,z],[x,y,z+c],[x+a,y,z+c],[x,y+b,z+c],[x+a,y+b,z+c]],m);
  }
  if(s.op==='loft')return box([...s.points0.map(p=>[p[0],p[1],s.z0]),...s.points1.map(p=>[p[0],p[1],s.z1])],m);
  const outline=s.op==='prism'?s.points:FrameV3.curvePoints(s),axis=s.axis||'z';
  const at=(p,z)=>axis==='y'?[p[0],z,p[1]]:axis==='x'?[z,p[0],p[1]]:[p[0],p[1],z];
  return box([...outline.map(p=>at(p,s.start)),...outline.map(p=>at(p,s.start+s.length))],m);
 }
 // The part in its print position, resting on the bed with its corner at 0,0.
 function printPose(part,o){
  const flip=part.printFlip?[1,0,0,0,0,-1,0,0,0,0,-1,0,0,0,0,1]:IDENTITY,b=extent(part.spec,flip,null);
  const w=b.max[0]-b.min[0],h=b.max[1]-b.min[1],angle=FrameV3.bedRotation(w,h,o);
  if(angle===null)throw Error('A part is larger than the usable print area. Choose a larger bed.');
  return {part,w,h,angle,areas:footprint(part,b,o),down:multiply([1,0,0,-b.min[0],0,1,0,-b.min[1],0,0,1,-b.min[2],0,0,0,1],flip)};
 }
 // Rectangles [x0,y0,x1,y1] that cover the part on the bed. A frame or cover section
 // stays on the border of the frame, so other parts fit beside it and inside it.
 function footprint(part,b,o){
  const x0=b.min[0],y0=b.min[1],x1=b.max[0],y1=b.max[1];
  if(!['frame','cover'].includes(part.type)||part.printFlip||o.isBorderless)return [[0,0,x1-x0,y1-y0]];
  return [[0,0,o.b,o.oh],[o.ow-o.b,0,o.ow,o.oh],[0,0,o.ow,o.b],[0,o.oh-o.b,o.ow,o.oh]]
   .map(r=>[Math.max(r[0],x0)-x0,Math.max(r[1],y0)-y0,Math.min(r[2],x1)-x0,Math.min(r[3],y1)-y0]).filter(r=>r[2]-r[0]>1e-6&&r[3]-r[1]>1e-6);
 }
 // The pose turned on the bed by a quarter turn, k times.
 function turned(p,k){
  const {w,h}=p;
  if(k===0)return {w,h,areas:p.areas,matrix:p.down};
  if(k===1)return {w:h,h:w,areas:p.areas.map(r=>[h-r[3],r[0],h-r[1],r[2]]),matrix:multiply([0,-1,0,h,1,0,0,0,0,0,1,0,0,0,0,1],p.down)};
  if(k===2)return {w,h,areas:p.areas.map(r=>[w-r[2],h-r[3],w-r[0],h-r[1]]),matrix:multiply([-1,0,0,w,0,-1,0,h,0,0,1,0,0,0,0,1],p.down)};
  return {w:h,h:w,areas:p.areas.map(r=>[r[1],w-r[2],r[3],w-r[0]]),matrix:multiply([0,1,0,0,-1,0,0,w,0,0,1,0,0,0,0,1],p.down)};
 }
 function printPoses(parts,o){
  const poses=[];
  for(const part of parts)poses.push(printPose(part,o));
  return poses;
 }
 // Different colors stay on different plates.
 function plateGroup(part){
  if(part.type==='panel'||part.testGroup==='uv_joint')return 1;
  return ['faceplate','cover'].includes(part.type)?2:0;
 }
 const ORDER=[1,0,2]; // backing panel, frame, joint covers
 // The leftmost free place at height y, or null. Taken areas already include the gap.
 function freeX(areas,taken,y,most){
  const blocks=taken.flatMap(q=>areas.filter(r=>y+r[1]<q[3]-1e-7&&y+r[3]>q[1]+1e-7).map(r=>[q[0]-r[2],q[2]-r[0]]));
  let x=0;
  for(let i=0;i<=blocks.length;i++){
   const ends=blocks.filter(b=>x>b[0]+1e-7&&x<b[1]-1e-7).map(b=>b[1]);
   if(!ends.length)return x;
   x=Math.max(...ends);
   if(x>most+1e-7)return null;
  }
  return null;
 }
 // The lowest place on a plate for a part in one direction, or null.
 function lowest(t,taken,W,H,below){
  const top=Math.min(H,below)-t.h;
  if(t.w>W+1e-7||top<-1e-7)return null;
  const heights=[0,...taken.flatMap(q=>t.areas.map(r=>q[3]-r[1])).filter(y=>y>0&&y<=top+1e-7).sort((a,b)=>a-b)];
  let last=-1;
  for(const y of heights)if(y>last+1e-7){
   last=y;
   const x=freeX(t.areas,taken,y,W-t.w);
   if(x!==null)return {x,y,w:t.w,h:t.h,areas:t.areas,matrix:t.matrix};
  }
  return null;
 }
 // The best place on a plate over all useful directions: lowest top edge first.
 function place(p,taken,W,H){
  let best=null;
  for(const k of p.areas.length>1&&taken.length?[0,2,1,3]:[0,1]){
   const spot=lowest(turned(p,k),taken,W,H,best?best.y+best.h-1e-6:Infinity);
   if(spot)best=spot;
  }
  return best;
 }
 // Largest parts first, each on the first plate with room for it. Smaller parts
 // go beside and inside the frame sections.
 function arrange(poses,o,gap,groups=ORDER){
  const reserved=o.sectionSafety?FrameBedSafety.inflatedRegions(o.sectionSafety):[];
  const front=Math.max(o.margins.front,...reserved.filter(r=>r.rect.maxY<o.bedY/2).map(r=>r.rect.maxY));
  const side=Math.max(o.margins.left,...reserved.filter(r=>r.rect.maxY>=o.bedY/2).map(r=>r.rect.maxX));
  const W=o.bedX-side-o.margins.right,H=o.bedY-front-o.margins.back;
  let plates=[];
  for(const group of groups){
   const list=poses.filter(p=>plateGroup(p.part)===group).sort((a,b)=>b.w*b.h-a.w*a.h);
   let open=[];
   for(const p of list){
    let spot=null,at=0;
    while(at<open.length&&!spot){spot=place(p,open[at].taken,W,H);if(!spot)at++;}
    // A part that needs the whole bed gets its own plate.
    if(!spot)spot=place(p,[],W,H)||{x:0,y:0,...turned(p,p.angle===90?1:0)};
    const {x,y}=spot,item={part:p.part,x,y,w:spot.w,h:spot.h,matrix:spot.matrix},taken=spot.areas.map(r=>[x+r[0]-gap,y+r[1]-gap,x+r[2]+gap,y+r[3]+gap]);
    const plate=at<open.length?{group,items:[...open[at].items,item],taken:[...open[at].taken,...taken]}:{group,items:[item],taken};
    open=[...open.slice(0,at),plate,...open.slice(at+1)];
   }
   plates=[...plates,...open];
  }
  return plates.map(q=>{
   const w=Math.max(...q.items.map(i=>i.x+i.w)),h=Math.max(...q.items.map(i=>i.y+i.h));
   return {group:q.group,items:q.items.map(i=>({spec:i.part.spec,matrix:multiply([1,0,0,i.x-w/2,0,1,0,i.y-h/2,0,0,1,0,0,0,0,1],i.matrix)}))};
  });
 }
 // The frame as it is displayed, seen from the front, standing on z=0.
 function displayPose(o){
  const at=[[0,0,0],[1,0,0],[0,1,0],[0,0,1]].map(p=>FrameV3.frameShelfPoint(p,o)).map(([x,y,z])=>[-x,z,y]),zero=at[0],axes=at.slice(1);
  return [0,1,2].flatMap(r=>[...axes.map(a=>a[r]-zero[r]),zero[r]]).concat([0,0,0,1]);
 }
 function assembly(model,view){
  const o=model.params,pose=displayPose(o);
  // An easel that prints inside a frame part is shown in its place of use.
  const placed=model.parts.map(p=>{
   const d=p.displayOffset||[0,0,0],[x,y,z]=FrameV3.previewOffset(p,o,view);
   return {group:plateGroup(p),spec:p.displaySpec||p.spec,matrix:multiply(pose,[1,0,0,d[0]+x,0,1,0,d[1]+y,0,0,1,d[2]+z-(p.type==='cover'?1.6*view:p.type==='faceplate'?.8*view:0),0,0,0,1])};
  });
  return o.panelCount?placed:[...placed,{group:3,spec:model.panel,matrix:pose}];
 }
 // what: 'all', 'frame', 'base' or 'tests'.
 // Whether no two backing panel sections fit on one plate. Plate n is then
 // section n, and the others need not be looked at.
 function panelsAlone(o){
  const bed=Math.max(o.bedX-o.margins.left-o.margins.right,o.bedY-o.margins.front-o.margins.back);
  return o.panelLayout.cells.every(c=>2*Math.min(c.w,c.h)>bed);
 }
 function panelPlates(panels,o,gap){
  return panelsAlone(o)?panels.flatMap(p=>arrange([printPose(p,o)],o,gap,[1])):arrange(printPoses(panels,o),o,gap,[1]);
 }
 function testPlates(settings,gap){
  const test=FrameV3.selectedFitTests(settings);
  return arrange(printPoses(test.parts,test.params),test.params,gap);
 }
 function wantedParts(model,what){
  return model.parts.filter(p=>!p.bundledIn&&(what==='all'||(p.type==='panel')===(what==='base')));
 }
 function prepare(settings,what,gap,explode,most){
  if(what==='tests')return {message:'',view:[],plates:testPlates(settings,gap)};
  const model=FrameV3.make(settings),o=model.params;
  if(o.panelLayout&&o.panelLayout.error&&what!=='frame')throw Error(o.panelLayout.error);
  const wanted=wantedParts(model,what);
  if(!wanted.length)throw Error('These choices have no parts to print.');
  const panels=wanted.filter(p=>p.type==='panel'),others=wanted.filter(p=>p.type!=='panel');
  const base=panels.length?panelPlates(panels,o,gap):[],frame=arrange(printPoses(others,o),o,gap,[0,2]);
  // MakerWorld's picture of the file in the Customize list is its first plate, so
  // that is a frame plate. The backing panel follows, then the other plates.
  const plates=[...frame.slice(0,1),...base,...frame.slice(1)];
  // Plates past the limit would be left empty without a word.
  if(others.length&&plates.filter(q=>q.group!==1).length>frameLimit(settings))throw Error('This frame needs too many print plates. Choose a larger bed or a smaller picture.');
  if(plates.length>most)throw Error('This frame needs '+plates.length+' print plates. '+(what==='all'?'Make the frame and the backing panel one at a time, or choose a larger bed.':'Choose a larger bed or a smaller picture.'));
  return {message:'',view:assembly(model,explode),plates};
 }
 // A choice that cannot be made shows its reason in the preview.
 function build(settings,what,gap,explode,most){
  try{return prepare(settings,what,gap,explode,most);}catch(e){return {message:e.message,view:[],plates:[]};}
 }
 // MakerWorld runs the whole file once for every plate, so one plate does only
 // the work it needs. Plate 1 is a frame plate; the backing panel plates come
 // next and leave the frame out. Here they count from 1, and the frame after them.
 function onePlate(settings,what,gap,most,plate){
  if(what==='tests')return testPlates(settings,gap)[plate-1];
  const n=what==='all'&&settings.printedPanel?plate-1:plate;
  let before=0,at=n;
  if(settings.printedPanel&&what!=='frame'){
   // panelNumber: the section to make, 0 for all of them, or past the last for none.
   const base=FrameV3.make({...settings,panelsOnly:true,panelNumber:n>0?n:most+1}),o=base.params;
   if(o.panelLayout.error)return null;
   before=o.panelCount;
   if(panelsAlone(o)){
    if(n>=1&&n<=before){
     const c=o.panelLayout.cells[n-1];
     return arrange([printPose(base.parts.find(p=>p.type==='panel'&&p.cell.row===c.row&&p.cell.col===c.col),o)],o,gap,[1])[0];
    }
   }else{
    const all=FrameV3.make({...settings,panelsOnly:true,panelNumber:0}).parts.filter(p=>p.type==='panel'),plates=arrange(printPoses(all,o),o,gap,[1]);
    before=plates.length;
    if(n>=1&&n<=before)return plates[n-1];
   }
  }
  if(what==='base')return null;
  if(what==='all'&&settings.printedPanel)at=plate===1?before+1:plate;
  if(at>before+frameLimit(settings))return null;
  const model=FrameV3.make({...settings,framesOnly:true}),plates=arrange(printPoses(wantedParts(model,'frame'),model.params),model.params,gap,[0,2]);
  return before+plates.length>most?null:plates[at-before-1];
 }
 // Plate n, or an empty plate.
 function plate(settings,what,gap,most,n){
  let one=null;
  try{one=onePlate(settings,what,gap,most,n);}catch(e){one=null;}
  return one||{group:0,items:[]};
 }
 // Quick counts that are never below the real number of plates, so the plates
 // after them are known to be empty without working out the frame. check.cjs
 // compares them with the real numbers.
 function grids(settings,w,h,spare){
  const x=Math.max(30,settings.bedX-2*settings.margin-spare),y=Math.max(30,settings.bedY-2*settings.margin-spare);
  return [[Math.ceil(w/x),Math.ceil(h/y)],[Math.ceil(w/y),Math.ceil(h/x)]];
 }
 function frameLimit(settings){
  const style=settings.frameStyle,edge=style==='borderless'?6:2*settings.b,cover=style==='solid'?settings.frontCover!=='off':style==='original'&&settings.frontCover==='on';
  const sections=Math.max(...grids(settings,settings.w+edge,settings.h+edge,50).map(([x,y])=>x===1||y===1?2*x*y:2*x+2*y-4));
  return Math.ceil(style==='borderless'?4+1.5*sections:cover?6+sections/2:5+sections/4);
 }
 function plateLimit(settings,what,most){
  if(what==='tests')return Math.min(most,4);
  const panels=settings.printedPanel&&what!=='frame'?3+Math.ceil(1.3*Math.max(...grids(settings,settings.w,settings.h,60).map(([x,y])=>x*y))):0;
  return Math.min(most,panels+(what==='base'?0:frameLimit(settings)));
 }
 return {build,plate,plateLimit,frameLimit,extent,printPose,arrange,displayPose,prepare};
})();
if(typeof module!=='undefined')module.exports=MakerWorldFrame;
