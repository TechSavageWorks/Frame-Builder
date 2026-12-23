'use strict';
/* Checks that the MakerWorld files make the same parts as the app.
 *
 *   node cad_source/makerworld/check.cjs [--seconds 20] [--seed 1] [--openscad openscad]
 *
 * Random settings go through the app's geometry and the patched geometry. With
 * --openscad, the compiled file runs as well and every number of every part,
 * plate and preview position is compared.
 */
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const {spawnSync}=require('node:child_process');
const {patched}=require('./patches.cjs');
const option=(name,fallback)=>{const i=process.argv.indexOf('--'+name);return i<0?fallback:process.argv[i+1];};
const SOURCE=path.resolve(__dirname,'..'),seconds=Number(option('seconds',20)),openscad=option('openscad',''),MOST=24;
let seed=Number(option('seed',1));

function load(change){
 const context={TextEncoder};vm.createContext(context);
 const read=(name,file)=>{const text=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');return change?patched(name,text):text;};
 vm.runInContext(['bed_safety.js','frame_geometry.js'].map(n=>read(n,path.join(SOURCE,n))).join('\n')+'\n'+read('customizer.js',path.join(__dirname,'customizer.js'))+';globalThis.answer=(...a)=>{const M=MakerWorldFrame,[input,what,gap,explode,most,n]=a;return {all:M.build(input,what,gap,explode,most),plate:M.plate(input,what,gap,most,n),limit:M.plateLimit(input,what,most),frames:M.frameLimit(input)};};',context);
 return context.answer;
}
const random=()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648,pick=list=>list[Math.floor(random()*list.length)];
const SIZES=[[101.6,152.4],[127,177.8],[203.2,254],[228.6,304.8],[279.4,355.6],[304.8,406.4],[406.4,508],[457.2,609.6],[609.6,914.4]];
function settings(){
 const style=pick(['light','original','solid','borderless']),bed=pick([[180,180],[220,220],[256,256],[256,256],[300,300],[325,320],[340,320],[350,350],[250,210]]);
 let [w,h]=random()<.6?pick(SIZES):[80+Math.round(random()*9200)/10,80+Math.round(random()*9200)/10];
 if(random()<.3)[w,h]=[h,w];
 return {frameStyle:style,w,h,t:pick([3,3,2,4,5,1,3.5]),b:pick([12,12,14,16,20,10]),ov:pick([2,2,1,3]),bedX:bed[0],bedY:bed[1],margin:pick([3,3,0,5]),
  printedPanel:random()<.6,panelSplit:pick(['auto','auto','single']),standType:style==='borderless'?pick(['breakaway','none']):pick(['rigid','fold','none']),
  displayOrientation:pick(['portrait','landscape']),sectionMode:pick(['auto','auto','auto','1','2','4']),twoPartDirection:pick(['auto','horizontal','vertical']),
  faceplateStyle:pick(['none','none','plain','chamfered','stepped']),borderlessRim:pick([1.2,1.6,2]),frameSpringsEnabled:random()<.8,bedSafetyProfile:pick(['auto','auto','custom']),jointGrip:pick([0,0,.04])};
}
// Distances may differ by less than 0.0001 mm.
function difference(a,b,at=''){
 if(a===null||a===undefined)return b===null||b===undefined?null:at;
 if(typeof a==='number')return typeof b==='number'&&Math.abs(a-b)<1e-4?null:at;
 if(typeof a==='object'){
  if(!b||typeof b!=='object'||Array.isArray(a)&&a.length!==b.length)return at;
  for(const k in a){const d=difference(a[k],b[k],at+'.'+k);if(d!==null)return d;}
  return null;
 }
 if(a===b)return null;
 return typeof a==='string'&&typeof b==='string'&&a.replace(/\d+\.\d+/g,'')===b.replace(/\d+\.\d+/g,'')?null:at;
}

// A backing panel plate leaves the frame out, so it does not know how deep the
// panel sits in the frame. Compare the panel where it prints: at bed height.
function raised(s,z){
 const list=items=>items.map(i=>raised(i,z));
 if(s.op==='box')return {...s,min:[s.min[0],s.min[1],s.min[2]+z]};
 if(s.op==='loft')return {...s,z0:s.z0+z,z1:s.z1+z};
 if(s.op==='prism')return s.axis==='x'||s.axis==='y'?{...s,points:s.points.map(p=>[p[0],p[1]+z])}:{...s,start:s.start+z};
 if(s.op==='transform')return {...s,matrix:s.matrix.map((v,i)=>i===11?v+z:v)};
 if(s.op==='union'||s.op==='intersect')return {...s,items:list(s.items)};
 if(s.op==='cut')return {...s,base:raised(s.base,z),items:list(s.items)};
 throw Error('Unexpected solid in a backing panel: '+s.op);
}
const onBed=plate=>plate.group!==1?plate:{...plate,items:plate.items.map(i=>({spec:raised(i.spec,i.matrix[11]),matrix:i.matrix.map((v,k)=>k===11?0:v)}))};

/* ---- OpenSCAD ---- */
const DUMP=`
function _dn(x)=x!=x?"null":let(a=abs(x),w0=floor(a),f0=round((a-w0)*1000000),w=f0>=1000000?w0+1:w0,f=f0>=1000000?0:f0,wh=floor(w/1000),fh=floor(f/1000))str("[\\"n\\",",x<0?-1:1,",",wh,",",w-wh*1000,",",fh,",",f-fh*1000,"]");
function _dj(v)=len(v)==0?"":len(v)==1?v[0]:let(m=floor(len(v)/2))str(_dj([for(i=[0:1:m-1])v[i]]),",",_dj([for(i=[m:1:len(v)-1])v[i]]));
function _dump(v)=is_undef(v)?"null":is_num(v)?_dn(v):is_string(v)?str("\\"",v,"\\""):is_bool(v)?(v?"true":"false"):v[0]=="@"?str("{",_dj([for(i=[0:1:len(v[1])-1])str("\\"",v[1][i],"\\":",_dump(v[2][i]))]),"}"):str("[",_dj([for(x=v)_dump(x)]),"]");
`;
const literal=v=>v&&typeof v==='object'?`["@",[${Object.keys(v).map(k=>JSON.stringify(k)).join(',')}],[${Object.values(v).map(literal).join(',')}]]`:JSON.stringify(v);
const plain=v=>Array.isArray(v)?v[0]==='n'?v[1]*(v[2]*1000+v[3]+(v[4]*1000+v[5])/1e6):v.map(plain):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,plain(x)])):v;
function runScad(library,folder,input,what,n){
 const file=path.join(folder,'part.scad'),out=path.join(folder,'part.echo');
 fs.writeFileSync(file,library+DUMP+`S=${literal(input)};echo(str(_dump(["@",["all","plate","limit","frames"],[f_build(S,"${what}",3,0,${MOST}),f_plate(S,"${what}",3,${MOST},${n}),f_plateLimit(S,"${what}",${MOST}),f_frameLimit(S)]])));`);fs.rmSync(out,{force:true});
 const run=spawnSync(openscad,['-o',out,file],{encoding:'utf8',timeout:120000}),text=(fs.existsSync(out)?fs.readFileSync(out,'utf8'):'')+(run.stderr||'');
 const line=text.match(/^ECHO: "(.*)"$/m);
 if(!line)throw Error('OpenSCAD gave no result: '+(run.error?.message||text.split('\n').filter(l=>/ERROR|WARNING/.test(l)).slice(0,3).join(' ')));
 return plain(JSON.parse(line[1].replace(/\\"/g,'"')));
}

const app=load(false),short=load(true),json=v=>JSON.parse(JSON.stringify(v));
const library=openscad?require('./build.cjs').compile():'',folder=openscad?fs.mkdtempSync(path.join(os.tmpdir(),'makerworld-')):'';
const start=Date.now();let count=0,made=0;
while(Date.now()-start<seconds*1000||count<20){
 const input=settings(),what=pick(['all','frame','base','tests']),n=1+Math.floor(random()*12),expected=json(app(input,what,3,0,MOST,n)),plates=expected.all.plates;
 if(plates.length>expected.limit)throw Error(`plateLimit is ${expected.limit}, but there are ${plates.length} plates (${what}): ${JSON.stringify(input)}`);
 const frames=what==='tests'?0:plates.filter(p=>p.group!==1).length;
 if(frames>expected.frames)throw Error(`frameLimit is ${expected.frames}, but there are ${frames} frame plates (${what}): ${JSON.stringify(input)}`);
 // Without a preview message, plate n is the same plate as in the complete list.
 if(!expected.all.message&&difference(plates[n-1]||{group:0,items:[]},expected.plate)!==null)throw Error(`Plate ${n} differs from the complete list (${what}): ${JSON.stringify(input)}`);
 for(const [name,result] of [['patched source',json(short(input,what,3,0,MOST,n))],...(openscad?[['OpenSCAD',runScad(library,folder,input,what,n)]]:[])]){
  if(expected.all.message)result.plate=expected.plate; // the preview shows the message instead
  const at=difference({...expected,plate:onBed(expected.plate)},{...result,plate:onBed(result.plate)});
  if(at!==null)throw Error(`${name} differs from the app at ${at||'the start'} (${what}): ${JSON.stringify(input)}`);
 }
 count++;if(!expected.all.message)made++;
}
if(folder)fs.rmSync(folder,{recursive:true,force:true});
if(made<5)throw Error('Too few of the random settings gave a frame.');
console.log(`MakerWorld parts match the app: ${count} settings, ${made} with parts${openscad?', compared in OpenSCAD':''}.`);
