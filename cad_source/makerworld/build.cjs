'use strict';
/* Writes the OpenSCAD files for MakerWorld's Customize button.
 *
 *   node cad_source/makerworld/build.cjs          write cad_source/makerworld/files
 *   node cad_source/makerworld/build.cjs --check  fail when those files are out of date
 *
 * The geometry comes from ../frame_geometry.js. Ranges, defaults and choices come
 * from ../interface.html, so a changed control in the app changes here as well.
 */
const fs=require('node:fs');
const path=require('node:path');
const {Compiler}=require('./js_to_scad.cjs');
const {patched}=require('./patches.cjs');
const PLATES=24; // MakerWorld runs the file once for each of these, about 0.2 s even when it is empty
const HERE=__dirname,SOURCE=path.resolve(HERE,'..'),OUT=path.join(HERE,'files');
const STYLES=[
 ['01 - Lightweight frame.scad','light','Lightweight frame'],
 ['02 - Front Snap Borderless frame.scad','borderless','Front Snap Borderless frame'],
 ['03 - Original snap frame.scad','original','Original snap frame'],
 ['04 - Top-loading frame.scad','solid','Top-loading frame']
];

/* ---- controls ---- */
function appControls(html){
 const found={};
 for(const [,attrs] of html.matchAll(/<input\b([^>]*)>/g)){
  const a=Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]]));
  if(a.type==='number')found[a.id]={value:Number(a.value),min:Number(a.min),max:Number(a.max),step:Number(a.step)};
  if(a.type==='checkbox')found[a.id]={value:/\bchecked\b/.test(attrs)};
 }
 for(const [,id,body] of html.matchAll(/<select\b[^>]*\bid="(\w+)"[^>]*>([\s\S]*?)<\/select>/g)){
  const options=[...body.matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)</g)].map(m=>({value:m[1],selected:/\bselected\b/.test(m[2]),label:m[3].trim()}));
  found[id]={options,value:(options.find(o=>o.selected)||options[0])?.value};
 }
 return found;
}
// A label cannot hold the characters that separate customizer choices.
const label=text=>text.replace(/ - /g,', ').replace(/[,:\]]/g,m=>m===','?' -':'').replace(/\s+/g,' ');
function sections(app,style){
 const borderless=style==='borderless',field=id=>app[id]||(()=>{throw Error('interface.html has no control named '+id);})();
 const number=(name,id,note)=>{const f=field(id);return {name,id,note,value:f.value,hint:`[${f.min}:${f.step}:${f.max}]`};};
 const choice=(name,id,note,options,value)=>{options=options||field(id).options.map(o=>[o.value,o.label]);return {name,id,note,value:JSON.stringify(value??field(id).value),hint:`[${options.map(([v,l])=>v+':'+label(l)).join(',')}]`};};
 const flag=(name,id,note)=>({name,id,note,value:field(id).value});
 const plain=(name,note,value,hint)=>({name,note,value,hint});
 const text=(name,note,value,options)=>plain(name,note,JSON.stringify(value),`[${options.map(([v,l])=>v+':'+label(l)).join(',')}]`);
 const sizes=field('preset').options.filter(o=>o.value!=='custom').map(o=>[o.value.replace(',','x'),o.label]);
 const stand=field('standType').options.filter(o=>borderless?['none','breakaway'].includes(o.value):o.value!=='breakaway').map(o=>[o.value,o.label]);
 return [
  ['Picture',[
   text('Picture_size','Size of the photo, poster or panel. Choose Custom size for your own measurements.',field('preset').value.replace(',','x'),[...sizes,['custom','Custom size']]),
   {...number('Custom_width','w','Used with Custom size, in millimeters.'),id:null},
   {...number('Custom_height','h','Used with Custom size, in millimeters.'),id:null},
   text('Panel','Print the flat backing that carries your picture, or make the frame for a panel you already have.','printed',[['printed','Print the backing panel'],['existing','I have my own panel']]),
   number('Panel_thickness','t','Thickness of the backing panel together with the picture on it.')
  ]],
  ['What to make',[
   text('Make','Print the fit tests first. They use the same settings as the full frame.','all',[['all','Everything'],['frame','Frame and stand only'],['base','Backing panel only'],['tests','Small fit tests']]),
   choice('Stand','standType','Stand for a shelf or table. Every frame can also hang on a wall.',stand,borderless?'breakaway':undefined),
   choice('Orientation','displayOrientation','How the frame stands or hangs.')
  ]],
  ['Frame',borderless?[
   number('Rim_width','borderlessRim','Width of the thin rim around the picture.'),
   number('Lip_overlap','borderlessOverlap','How far the front lip covers the edge of the picture.'),
   flag('Frame_springs','frameSpringsEnabled','Springs in the back let the rim flex while the panel snaps in.')
  ]:[
   number('Border_width','b','Width of the front border.'),
   number('Picture_overlap','ov','How far the border covers the edge of the picture.'),
   ...(style==='light'?[]:[choice('Front_cover','frontCover','A thin ring that snaps on the front and hides the joints. '+(style==='solid'?'Automatic adds it when the top rail is split.':'Automatic leaves it off for this frame.'))]),
   ...(style==='original'?[choice('Joint_covers','faceplateStyle','Small covers for the joints. Not used with a front cover.')]:[])
  ]],
  ['Printer',[
   text('Printer_bed','Frames larger than the bed are split into parts that lock together.','256x256',[
    ['180x180','180 x 180 mm - A1 mini'],['220x220','220 x 220 mm'],['256x256','256 x 256 mm - X1 - P1 - P2S and A1'],['300x300','300 x 300 mm'],
    ['325x320','325 x 320 mm - H2D with one nozzle'],['340x320','340 x 320 mm - H2S'],['350x350','350 x 350 mm'],['360x360','360 x 360 mm'],['custom','Custom bed']]),
   {...number('Custom_bed_width','bedX','Used with Custom bed, in millimeters.'),id:null},
   {...number('Custom_bed_depth','bedY','Used with Custom bed, in millimeters.'),id:null},
   {...number('Bed_margin','margin','Space to keep free along each edge of the bed.'),hint:'[0:0.5:30]'},
   choice('Bed_protection','bedSafetyProfile','Keeps parts away from the cutter and the priming line on 256 mm beds.',[['auto','Keep the X1 and P1 areas clear'],['custom','Use the whole bed']]),
   choice('Frame_sections','sectionMode','Number of frame parts. Automatic uses as few as fit the bed.'),
   choice('Two_part_split','twoPartDirection','Direction of the seam when the frame has two parts.'),
   choice('Backing_sections','panelSplit','Automatic splits a large backing panel into tiles that lock together.'),
   plain('Part_spacing','Space between parts on a plate.',field('partSpacing').value,'[1:0.5:20]')
  ]],
  ['Colors',[
   plain('Frame_color','Frame and stand.','"#5B6579"','color'),
   plain('Base_color','Backing panel.','"#FFFFFF"','color'),
   ...(style==='original'?[plain('Cover_color','Front cover or joint covers.','"#00B1B7"','color')]:style==='solid'?[plain('Cover_color','Front cover.','"#5B6579"','color')]:[])
  ]],
  ['Preview',[plain('Separate_parts','Moves the parts apart in the preview only.',0,'[0:1:45]')]],
  ['Fit',[
   number('Panel_clearance','pc','Space around the panel on each side.'),
   number('Joint_clearance','kc','Space in the frame joints. Raise it when parts are too tight.'),
   number(borderless?'Lip_clearance':'Clip_clearance','retainerClearance',borderless?'Space between the picture and the front lip.':'Space at the clips that hold the panel.'),
   ...(borderless?[]:[
    number('Joint_underside_clearance','frameRampClearance','Space below the joint hooks.'),
    number('Joint_base_relief','frameBaseRelief','Relief at the bottom of the joint for the first layers.'),
    number('Joint_grip','jointGrip','Extra grip in the frame joints. Raise it when joints are loose.'),
    number('Space_behind_panel','rg','Space between the panel and the back of the frame.'),
    ...(style==='original'?[number('Cover_grip','faceplateFit','Grip of the joint cover pegs.')]:[]),
    number('Fold_thickness','standHinge','Thickness of the bending lines of the fold-flat stand.')])
  ]],
  ['Backing panel joints',[
   number('Panel_joint_clearance','panelJoint','Space in the joints between the tiles. Raise it when tiles are too tight.'),
   number('Panel_tongue_clearance','panelCenterClearance','Space above and below the tongue between the tiles.'),
   number('Panel_lock_length','panelPostLength','Length of the locks at the ends of each seam.'),
   number('Panel_lock_grip','panelGrip','How firmly the locks hold.')
  ]],
  ...(borderless?[['Borderless details',[
   number('Connector_thickness','borderlessBack','Thickness of the back at the joints.'),
   number('Rear_wall','borderlessWall','Thickness of the rear walls.'),
   number('Rear_base','borderlessBase','Thickness of the rear cross.'),
   number('Corner_relief','borderlessCorner','Length without a lip at each corner.'),
   number('Hanger_thickness','hangerThickness','Thickness of the wall hanger.')
  ]],['Easel details',[
   number('Easel_tilt','borderlessStandAngle','Backward tilt in degrees.'),
   flag('Easel_matches_base','matchEaselBase','Gives the easel the thickness of the rear cross.'),
   number('Easel_thickness','easelThickness','Used when the easel does not match the rear cross.'),
   number('Tab_thickness','sacrificialTabThickness','Thickness of the snap-off tabs that hold the easel while it prints.'),
   number('Tab_width','sacrificialTabWidth','Width of the snap-off tabs.'),
   number('Latch_arm','latchArm','Thickness of the easel latch.'),
   number('Latch_depth','latchEngagement','How deep the latch engages.'),
   number('Latch_preload','latchSpringBias','Spring tension of the latch.')
  ]]]:[])
 ];
}
function settings(list,style){
 const values=[['frameStyle',JSON.stringify(style)],['w','PICTURE[0]'],['h','PICTURE[1]'],['printedPanel','Panel=="printed"||Make=="base"'],['bedX','Bed_width'],['bedY','Bed_depth'],
  ...list.flatMap(([,controls])=>controls.filter(c=>c.id).map(c=>[c.id,c.name]))];
 return `["@",[${values.map(v=>JSON.stringify(v[0])).join(',')}],[${values.map(v=>v[1]).join(',')}]]`;
}
function header([,style,title],app,library,version){
 const list=sections(app,style),out=[`// Frame Builder | ${title}`,'// Print at 100% scale without supports. Dimensions are in millimeters.'];
 for(const [name,controls] of list){
  out.push('',`/* [${name}] */`);
  for(const c of controls)out.push('// '+c.note,`${c.name} = ${c.value};${c.hint?' // '+c.hint:''}`);
 }
 out.push('','/* [Hidden] */',`// Made from Frame Builder ${version} by cad_source/makerworld/build.cjs. Do not edit.`,
  ...(['original','solid'].includes(style)?[]:['Cover_color = Frame_color;']),
  'function _pair(s,i=0)=s[i]=="x"?[_dec(_ss(s,0,i)),_dec(_ss(s,i+1,len(s)))]:_pair(s,i+1);',
  'function _dec(s,i=0)=i>=len(s)?_int(s):s[i]=="."?_int(_ss(s,0,i))+_int(_ss(s,i+1,len(s)))/pow(10,len(s)-i-1):_dec(s,i+1);',
  'PICTURE=Picture_size=="custom"?[Custom_width,Custom_height]:_pair(Picture_size);',
  'BED=Printer_bed=="custom"?[Custom_bed_width,Custom_bed_depth]:_pair(Printer_bed);',
  `PLATE_COUNT=${PLATES};`,'Bed_width=BED[0];','Bed_depth=BED[1];',`SETTINGS=${settings(list,style)};`,'',library,
  Array.from({length:PLATES},(_,i)=>`module mw_plate_${i+1}() { plate(${i+1}); }`).join('\n'),
  '');
 return out.join('\n');
}
function compile(geometry=path.join(SOURCE,'frame_geometry.js')){
 const compiler=new Compiler(['pressFitSpec']);
 const read=(name,file,module)=>compiler.load(name,patched(name,fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')),module);
 const modules=[read('bed_safety.js',path.join(SOURCE,'bed_safety.js'),'FrameBedSafety'),read('frame_geometry.js',geometry,'FrameV3'),read('customizer.js',path.join(HERE,'customizer.js'),'MakerWorldFrame')];
 modules.forEach(m=>compiler.resolve(m));
 return compiler.compile([...['build','plate','plateLimit','frameLimit'].map(n=>modules[2].scope.get(n).fn),modules[1].scope.get('curvePoints').fn]);
}
function files(geometry){
 const app=appControls(fs.readFileSync(path.join(SOURCE,'interface.html'),'utf8'));
 const library=compile(geometry)+fs.readFileSync(path.join(HERE,'render.scad'),'utf8').replace(/\r\n/g,'\n');
 const {version}=JSON.parse(fs.readFileSync(path.join(SOURCE,'..','package.json'),'utf8'));
 return STYLES.map(style=>[style[0],header(style,app,library,version)]);
}
module.exports={compile,files,STYLES,OUT};
if(require.main===module){
 const check=process.argv.includes('--check'),stale=[];
 fs.mkdirSync(OUT,{recursive:true});
 for(const [name,text] of files()){
  const file=path.join(OUT,name);
  if(check){if(!fs.existsSync(file)||fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n')!==text)stale.push(name);}
  else{fs.writeFileSync(file,text);console.log(name+' '+Math.round(text.length/1024)+' KB');}
 }
 if(stale.length)throw Error('MakerWorld files are out of date: '+stale.join(', ')+'. Run node cad_source/makerworld/build.cjs.');
 if(check)console.log('MakerWorld files match the app geometry.');
}
