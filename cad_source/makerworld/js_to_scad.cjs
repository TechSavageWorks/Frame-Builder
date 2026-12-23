'use strict';
/* Compiles the subset of JavaScript used by frame_geometry.js into OpenSCAD.
 *
 * MakerWorld's Customize button only runs OpenSCAD. Translating the builder's
 * own geometry source keeps one definition of every joint, clip and stand: a
 * geometry change reaches MakerWorld by running build.cjs again.
 *
 * OpenSCAD has no assignment, so each function becomes one expression:
 *  - every assignment makes a new name (let), and branches return the values
 *    that they change;
 *  - loops become tail-recursive functions;
 *  - functions that change an argument or an outer variable return the new
 *    values beside their result;
 *  - objects are ["@",[keys],[values]], maps are ["#",[keys],[values]] and sets
 *    are ["$",[members]].
 * Anything outside the supported subset stops the build with its source line.
 */
const acorn=require('acorn');

const RUNTIME=`
function _g(o,k)=is_undef(o)?undef:o[2][search([k],o[1])[0]];
function _i(o,k)=is_string(k)?_g(o,k):o[k];
function _si(a,i,v)=is_string(i)?_p(a,i,v):[for(j=[0:1:max(len(a)-1,i)])j==i?v:a[j]];
function _p(o,k,v)=let(i=search([k],o[1])[0])is_num(i)?[o[0],o[1],[for(j=[0:1:len(o[1])-1])j==i?v:o[2][j]]]:[o[0],concat(o[1],[k]),concat(o[2],[v])];
function _om(o,k)=let(n=[for(i=[0:1:len(o[1])-1])if(len([for(x=k)if(x==o[1][i])x])==0)i])[o[0],[for(i=n)o[1][i]],[for(i=n)o[2][i]]];
function _mg(a,b,i=0)=is_undef(b)||i>=len(b[1])?a:_mg(_p(a,b[1][i],b[2][i]),b,i+1);
function _t(x)=is_list(x)?true:x?true:false;
function _ob(x)=is_list(x)&&(x[0]=="@"||x[0]=="#"||x[0]=="$");
function _fl(a)=[for(x=a)if(is_list(x)&&!_ob(x))each x else x];
function _rv(a)=[for(i=[len(a)-1:-1:0])a[i]];
function _sl(a,s=0,e=undef)=let(n=len(a),b=s<0?max(0,n+s):s,c=is_undef(e)?n:e<0?n+e:min(n,e))is_string(a)?_ss(a,b,c):[for(i=[b:1:c-1])a[i]];
function _mr(a,b,f,i=0,j=0,r=[])=i>=len(a)?concat(r,_sl(b,j)):j>=len(b)?concat(r,_sl(a,i)):f(a[i],b[j])<=0?_mr(a,b,f,i+1,j,concat(r,[a[i]])):_mr(a,b,f,i,j+1,concat(r,[b[j]]));
function _so(a,f)=len(a)<2?a:let(m=floor(len(a)/2))_mr(_so(_sl(a,0,m),f),_so(_sl(a,m),f),f);
function _mh(m,k)=is_num(search([k],m[1])[0]);
function _sa(s,v)=len([for(x=s[1])if(x==v)1])>0?s:["$",concat(s[1],[v])];
function _in(a,v)=len([for(x=a)if(x==v)1])>0;
function _ix(a,v,i=0)=i>=len(a)?-1:a[i]==v?i:_ix(a,v,i+1);
function _jo(a,s=",",i=0,r="")=i>=len(a)?r:_jo(a,s,i+1,str(r,i==0?"":s,a[i]));
function _n(x)=is_bool(x)?(x?1:0):is_string(x)?_int(x):x;
function _int(s,i=0,r=0)=i>=len(s)?r:let(d=ord(s[i])-48)d<0||d>9?0/0:_int(s,i+1,r*10+d);
function _fin(x)=is_num(x)&&abs(x)<1e300;
function _fx(x,d)=let(k=pow(10,d),n=floor(abs(x)*k+.5),w=floor(n/k))str(x<0&&n>0?"-":"",w,d>0?str(".",_pad(str(n-w*k),d,"0")):"");
function _pad(s,n,c)=len(s)<n?_pad(str(c,s),n,c):s;
function _up(s)=chr([for(c=s)let(n=ord(c))n>96&&n<123?n-32:n]);
function _ss(s,a,b)=a>=b?"":chr([for(i=[a:1:b-1])ord(s[i])]);
function _rp(s,a,b,i=0)=i>len(s)-len(a)?s:_ss(s,i,i+len(a))==a?str(_ss(s,0,i),b,_ss(s,i+len(a),len(s))):_rp(s,a,b,i+1);
function _ln(x)=_ob(x)?_g(x,"length"):len(x);
`;

const INPLACE=new Set(['push','pop','shift','unshift','sort','reverse','set','add','splice']);
const CALLBACKS=new Set(['map','filter','some','every','find','findIndex','flatMap','reduce','forEach']);

class Compiler{
 // skip: names of object properties to leave out.
 constructor(skip=[]){this.skip=new Set(skip);this.globals=new Map();this.modules=new Map();this.out=[];this.done=new Set();this.queue=[];this.n=0;this.bindings=0;this.fns=new Map();this.src='';}
 fail(node,msg){const at=node?.loc?` (${node.srcName}:${node.loc.start.line})`:'';throw Error('js_to_scad: '+msg+at+(node?' in: '+this.text(node).slice(0,160):''));}
 text(node){return this.sources.get(node.srcName)?.slice(node.start,node.end)||'';}
 fresh(base){return base.replace(/\W/g,'')+'_'+(++this.n).toString(36);}

 /* ---- loading ---- */
 label(ast,name){const walk=n=>{if(!n)return;if(Array.isArray(n)){n.forEach(walk);return;}if(n.type)n.srcName=name;
  // list.forEach(f) is compiled as list.forEach(item=>f(item)).
  if(n.type==='CallExpression'&&n.callee.property?.name==='forEach'&&n.arguments[0].type==='Identifier'){const id=()=>({type:'Identifier',name:'item',loc:n.loc});n.arguments=[{type:'ArrowFunctionExpression',params:[id()],loc:n.loc,body:{type:'CallExpression',callee:n.arguments[0],arguments:[id()],loc:n.loc}}];}
  for(const k in n)if(k!=='loc'&&n[k]&&typeof n[k]==='object')walk(n[k]);};walk(ast);}
 // Reads `const Name=(()=>{...})()` modules.
 load(name,source,moduleName){
  this.sources??=new Map();this.sources.set(name,source);
  const ast=acorn.parse(source,{ecmaVersion:2022,locations:true,sourceType:'script'});
  this.label(ast,name);
  let body=ast.body;
  if(moduleName){
   const decl=ast.body.find(n=>n.type==='VariableDeclaration'&&n.declarations[0].id.name===moduleName);
   if(!decl)throw Error('Missing module '+moduleName+' in '+name);
   body=decl.declarations[0].init.callee.body.body;
  }
  const scope=new Map();const nodes=[];
  for(let n of body){
   if(n.type==='FunctionDeclaration'){const b=this.bind(n.id.name,{global:true,fn:n});scope.set(n.id.name,b);n.binding=b;nodes.push(n);}
   else if(n.type==='VariableDeclaration'){for(const d of n.declarations){
    const isFn=d.init&&/Function/.test(d.init.type),b=this.bind(d.id.name,{global:true,fn:isFn?d.init:null,init:isFn?null:d.init});scope.set(d.id.name,b);if(isFn)d.init.binding=b;nodes.push(d);}}
  }
  this.modules.set(moduleName||name,scope);
  return {scope,nodes};
 }
 bind(name,props={}){return {name,id:++this.bindings,...props};}

 /* ---- scopes: gives every identifier its binding ---- */
 resolve(module,parents=[]){
  const top=[...parents,module.scope];
  for(const n of module.nodes)n.type==='FunctionDeclaration'?this.resolveFn(n,top):n.init&&(/Function/.test(n.init.type)?this.resolveFn(n.init,top):this.resolveNode(n.init,top,null));
 }
 lookup(scopes,name){for(let i=scopes.length-1;i>=0;i--)if(scopes[i].has(name))return scopes[i].get(name);return null;}
 pattern(p,scope,fn,declare){
  if(!p)return;
  if(p.type==='Identifier'){if(declare){const b=this.bind(p.name,{owner:fn});scope.set(p.name,b);}p.b=scope.get(p.name);}
  else if(p.type==='ObjectPattern')p.properties.forEach(q=>this.pattern(q.value||q.argument,scope,fn,declare));
  else if(p.type==='ArrayPattern')p.elements.forEach(q=>this.pattern(q,scope,fn,declare));
  else if(p.type==='AssignmentPattern')this.pattern(p.left,scope,fn,declare);
  else if(p.type==='RestElement')this.pattern(p.argument,scope,fn,declare);
  else this.fail(p,'pattern '+p.type);
 }
 resolveFn(fn,scopes){
  const scope=new Map(),inner=[...scopes,scope];fn.isFn=true;
  fn.params.forEach(p=>this.pattern(p,scope,fn,true));
  const defaults=p=>{if(!p)return;if(p.type==='AssignmentPattern'){this.resolveNode(p.right,inner,fn);defaults(p.left);}else if(p.type==='ObjectPattern')p.properties.forEach(q=>defaults(q.value||q.argument));else if(p.type==='ArrayPattern')p.elements.forEach(defaults);};
  fn.params.forEach(defaults);
  if(fn.body.type==='BlockStatement')this.resolveBlock(fn.body.body,inner,fn);else this.resolveNode(fn.body,inner,fn);
 }
 resolveBlock(list,scopes,fn){
  const scope=new Map(),inner=[...scopes,scope];
  for(const s of list){
   if(s.type==='FunctionDeclaration'){const b=this.bind(s.id.name,{owner:fn,fn:s});scope.set(s.id.name,b);s.binding=b;}
   if(s.type==='VariableDeclaration')for(const d of s.declarations){this.pattern(d.id,scope,fn,true);if(d.init&&/Function/.test(d.init.type)){d.id.b.fn=d.init;d.init.binding=d.id.b;}}
  }
  list.forEach(s=>this.resolveNode(s,inner,fn));
 }
 resolveNode(n,scopes,fn){
  if(!n)return;
  if(Array.isArray(n)){n.forEach(x=>this.resolveNode(x,scopes,fn));return;}
  switch(n.type){
   case 'Identifier':n.b=this.lookup(scopes,n.name);return;
   case 'FunctionDeclaration':case 'FunctionExpression':case 'ArrowFunctionExpression':this.resolveFn(n,scopes);return;
   case 'BlockStatement':this.resolveBlock(n.body,scopes,fn);return;
   case 'ForStatement':case 'ForOfStatement':{
    const scope=new Map(),inner=[...scopes,scope];const d=n.type==='ForStatement'?n.init:n.left;
    if(d?.type==='VariableDeclaration')for(const v of d.declarations){this.pattern(v.id,scope,fn,true);if(v.init)this.resolveNode(v.init,inner,fn);}else if(d)this.resolveNode(d,inner,fn);
    if(n.type==='ForStatement'){this.resolveNode(n.test,inner,fn);this.resolveNode(n.update,inner,fn);}else this.resolveNode(n.right,scopes,fn);
    this.resolveNode(n.body,inner,fn);return;}
   case 'VariableDeclaration':for(const d of n.declarations){
     // Names were declared by resolveBlock.
     const visit=p=>{if(!p)return;if(p.type==='AssignmentPattern'){this.resolveNode(p.right,scopes,fn);visit(p.left);}else if(p.type==='ObjectPattern')p.properties.forEach(q=>visit(q.value||q.argument));else if(p.type==='ArrayPattern')p.elements.forEach(visit);};visit(d.id);
     this.resolveNode(d.init,scopes,fn);}return;
   case 'MemberExpression':this.resolveNode(n.object,scopes,fn);if(n.computed)this.resolveNode(n.property,scopes,fn);return;
   case 'Property':if(n.computed)this.resolveNode(n.key,scopes,fn);this.resolveNode(n.value,scopes,fn);return;
   case 'TryStatement':this.resolveNode(n.block,scopes,fn);{const s=new Map();if(n.handler.param)this.pattern(n.handler.param,s,fn,true);this.resolveNode(n.handler.body,[...scopes,s],fn);}return;
   default:for(const k in n)if(!['loc','type','srcName','start','end'].includes(k)&&n[k]&&typeof n[k]==='object')this.resolveNode(n[k],scopes,fn);
  }
 }

 /* ---- effects ---- */
 kids(n){const r=[];for(const k in n)if(!['loc','b','binding','info','outer'].includes(k)&&n[k]&&typeof n[k]==='object')(Array.isArray(n[k])?n[k]:[n[k]]).forEach(x=>x&&x.type&&!(n.type==='ObjectExpression'&&!x.computed&&this.skip?.has(x.key?.name))&&r.push(x));return r;}
 // A call of a function known at build time, or null.
 callee(n){
  if(n.type!=='CallExpression')return null;const c=n.callee;
  if(c.type==='Identifier'&&c.b?.fn)return c.b.fn;
  if(c.type==='MemberExpression'&&!c.computed&&c.object.type==='Identifier'&&!c.object.b&&this.modules.has(c.object.name))return this.modules.get(c.object.name).get(c.property.name)?.fn||null;
  return null;
 }
 // {root, path} of an assignable expression, or null for a temporary value.
 lvalue(n){
  if(n.type==='Identifier')return n.b&&!n.b.fn?{root:n.b,path:[]}:null;
  if(n.type==='MemberExpression'){const o=this.lvalue(n.object);return o&&{root:o.root,path:[...o.path,n.computed?{idx:n.property}:{prop:n.property.name}]};}
  if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&n.callee.property.name==='get'){const o=this.lvalue(n.callee.object);return o&&{root:o.root,path:[...o.path,{map:n.arguments[0]}]};}
  return null;
 }
 info(fn){
  if(fn.info)return fn.info;
  const info=fn.info={fn,name:fn.binding?.name||'anon',refs:new Set(),muts:new Set(),calls:new Set(),throws:false,free:new Set(),effects:new Set()};
  const visit=(n,inTry)=>{
   if(n.isFn&&n!==fn&&n.binding){this.info(n);return;} // named local function: analysed on its own
   if(n.type==='Identifier'&&n.b&&!n.b.global&&!n.b.fn)info.refs.add(n.b);
   if(n.type==='ThrowStatement'&&!inTry)info.throws=true;
   for(const m of this.direct(n))info.muts.add(m);
   const c=this.callee(n);if(c){info.calls.add([c,n,inTry]);this.info(c);}
   if(CALLBACKS.has(n.callee?.property?.name)||n.type==='CallExpression')for(const a of n.arguments||[])if(a.type==='Identifier'&&a.b?.fn){info.calls.add([a.b.fn,null,inTry]);this.info(a.b.fn);}
   if(n.type==='TryStatement'){visit(n.block,true);visit(n.handler,inTry);return;}
   for(const k of this.kids(n))visit(k,inTry);
  };
  this.kids(fn).forEach(k=>visit(k,false));this.dirty=true;return info;
 }
 // Bindings that one node changes by itself (not through calls).
 direct(n){
  const r=[];const add=e=>{const l=this.lvalue(e);if(l)this.addRoot(r,l.root,l.path.length>0);};
  if(n.type==='AssignmentExpression'){if(n.left.type==='ArrayPattern')n.left.elements.forEach(add);else add(n.left);}
  if(n.type==='UpdateExpression')add(n.argument);
  if(n.type==='UnaryExpression'&&n.operator==='delete')add(n.argument);
  if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&INPLACE.has(n.callee.property.name)&&!this.callee(n))add(n.callee.object);
  return r;
 }
 addRoot(r,b,inner){r.push(b);if(inner&&b.alias)this.addRoot(r,b.alias.root,true);if(inner&&b.each)this.addRoot(r,b.each.root,true);}
 // Marks variables that name part of another value, so changes reach it.
 aliases(n){
  if(n.type==='VariableDeclaration')for(const d of n.declarations)if(d.id.type==='Identifier'&&d.init&&(d.init.type==='MemberExpression'||d.init.type==='Identifier')&&!d.id.b.fn){const l=this.lvalue(d.init);if(l&&!l.root.global)d.id.b.alias=l;}
  if(n.type==='ForOfStatement'&&n.left.type==='VariableDeclaration'){
   const id=n.left.declarations[0].id,l=this.lvalue(n.right);if(id.type==='Identifier'&&l&&!l.root.global){id.b.each=l;}
  }
  this.kids(n).forEach(k=>this.aliases(k));
 }
 analyse(entries){
  for(const m of this.modules.values())for(const b of m.values())if(b.fn)this.aliases(b.fn);
  entries.forEach(f=>this.info(f));
  const all=()=>{const s=new Set(),go=f=>{if(s.has(f))return;s.add(f);for(const [c] of f.info.calls)go(c);this.nested(f).forEach(go);};entries.forEach(go);return [...s];};
  for(let changed=true;changed;){
   changed=false;
   for(const f of all()){
    const i=f.info,size=[i.free.size,i.effects.size,i.throws].join();
    const outer=b=>!this.within(b.owner,f);
    for(const b of i.refs)if(outer(b))i.free.add(b);
    const mutated=b=>{if(outer(b)){i.free.add(b);i.effects.add(b);}else if(this.paramIndex(f,b)>=0)i.effects.add(b);};
    // Rebinding a parameter is local; changing the object it names is not.
    for(const b of i.muts)if(outer(b)||this.changesInside(f,b))mutated(b);
    for(const [c,node,inTry] of i.calls){
     const j=c.info;if(j.throws&&!inTry)i.throws=true;
     for(const b of j.free)if(outer(b))i.free.add(b);
     for(const b of j.effects){const p=this.paramIndex(c,b);if(p<0)mutated(b);else if(node){const l=this.lvalue(node.arguments[p]);if(l){const r=[];this.addRoot(r,l.root,true);r.forEach(mutated);}}}
    }
    if(size!==[i.free.size,i.effects.size,i.throws].join())changed=true;
   }
  }
 }
 nested(f){const r=[];const go=n=>{if(n.isFn&&n.binding&&n!==f){if(n.info)r.push(n);return;}this.kids(n).forEach(go);};this.kids(f).forEach(go);return r;}
 within(owner,f){for(let o=owner;o;o=o.outer)if(o===f)return true;return false;}
 paramIndex(f,b){return f.params.findIndex(p=>(p.type==='AssignmentPattern'?p.left:p).b===b);}
 changesInside(f,b){if(b.inner!==undefined)return b.inner;let found=false;const go=n=>{
   const test=e=>{const l=this.lvalue(e);if(!l)return;if(l.root===b&&l.path.length)found=true;};
   if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression')test(n.left);
   if(n.type==='UnaryExpression'&&n.operator==='delete')test(n.argument);
   if(n.type==='CallExpression'&&n.callee.type==='MemberExpression'&&INPLACE.has(n.callee.property.name)){const l=this.lvalue(n.callee.object);if(l?.root===b)found=true;}
   this.kids(n).forEach(go);};go(f.body);return b.inner=found;}
 // Bindings changed anywhere in a subtree and declared outside it.
 changed(n){
  if(n.changedSet)return n.changedSet;
  const r=new Set(),declared=new Set();
  const go=x=>{
   if(x.isFn&&x.binding)return;
   if(x.type==='Identifier'&&x.declares)declared.add(x.b);
   this.direct(x).forEach(b=>r.add(b));
   this.callEffects(x).forEach(b=>r.add(b));
   this.kids(x).forEach(go);
  };
  const decl=x=>{if(x.isFn){x.params.forEach(names);}if(x.type==='VariableDeclaration')x.declarations.forEach(d=>names(d.id));this.kids(x).forEach(decl);};
  const names=p=>{if(!p)return;if(p.type==='Identifier')declared.add(p.b);else if(p.type==='ObjectPattern')p.properties.forEach(q=>names(q.value||q.argument));else if(p.type==='ArrayPattern')p.elements.forEach(names);else if(p.type==='AssignmentPattern')names(p.left);};
  decl(n);go(n);for(const b of declared)r.delete(b);
  return n.changedSet=r;
 }
 callEffects(x){
  const c=this.callee(x);if(!c)return [];const r=[];
  for(const b of c.info.effects){const p=this.paramIndex(c,b);if(p<0)r.push(b);else{const l=x.arguments[p]&&this.lvalue(x.arguments[p]);if(l)this.addRoot(r,l.root,true);}}
  return r;
 }
 refs(n){ // every local binding needed to evaluate a subtree
  const r=new Set();const go=x=>{if(x.isFn&&x.binding)return;if(x.type==='Identifier'&&x.b&&!x.b.global&&!x.b.fn)r.add(x.b);
   const c=this.callee(x);if(c)c.info.free.forEach(b=>r.add(b));
   if(x.type==='CallExpression')for(const a of x.arguments)if(a.type==='Identifier'&&a.b?.fn)a.b.fn.info?.free.forEach(b=>r.add(b));
   this.kids(x).forEach(go);};go(n);
  for(const b of [...r]){let a=b;while(a&&(a.alias||a.each)){a=(a.alias||a.each).root;r.add(a);}}
  return r;
 }

 /* ---- code: {L:[[name,value]...], b:body} keeps nested lets flat ---- */
 body(c){return typeof c==='string'?{L:[],b:c}:c;}
 lets(L,c){c=this.body(c);return {L:[...L,...c.L],b:c.b};}
 str(c){c=this.body(c);return c.L.length?`let(${c.L.map(([k,v])=>k+'='+v).join(',')})${c.b}`:c.b;}

 name(fn,err){
  const b=fn.binding;let base;
  if(!b.scad){let n=b.name,k=1;while(this.used?.has(n+(b.global?'':'_f')))n=b.name+(++k);(this.used??=new Set()).add(n+(b.global?'':'_f'));b.scad='f_'+n+(b.global?'':'_f');}
  base=b.scad+(err?'_e':'');
  const key=base;if(!this.done.has(key)){this.done.add(key);this.queue.push([fn,err,base]);}
  return base;
 }
 constant(b){
  if(!b.scadConst){b.scadConst='G__'+b.name+(b.dup=(this.consts??=new Map()).has(b.name)?'_'+b.id:'');this.consts.set(b.name,b);const v=this.ex(b.init,{env:new Map()});this.out.push(`${b.scadConst}=${v};`);}
  return b.scadConst;
 }
 compile(entries){
  this.link();this.analyse(entries);
  entries.forEach(f=>this.name(f,false));
  while(this.queue.length){const [fn,err,name]=this.queue.shift();this.fn(fn,err,name);}
  return RUNTIME.trim()+'\n'+this.out.join('\n')+'\n';
 }
 link(){const go=(n,f)=>{if(n.isFn){n.outer=f;f=n;}
  // Facts about variables that choose a cheaper or type-specific operation.
  if(n.type==='VariableDeclarator'&&n.id.type==='Identifier'&&n.init){if(this.isStr(n.init))n.id.b.isStr=true;if(n.init.type==='NewExpression'){n.id.b.isMap=true;n.id.b.isSet=n.init.callee.name==='Set';}}
  if(n.type==='ForStatement'&&n.init?.type==='VariableDeclaration')n.init.declarations.forEach(d=>{if(d.init&&!this.isStr(d.init))d.id.b.isIndex=true;});
  if(n.type==='CallExpression'&&CALLBACKS.has(n.callee.property?.name)&&n.arguments[0]?.isFn&&n.arguments[0].params[1]?.type==='Identifier')n.arguments[0].params[1].b.isIndex=true;this.kids(n).forEach(k=>go(k,f));};for(const m of this.modules.values())for(const b of m.values()){if(b.fn)go(b.fn,null);}}
 free(fn){return [...fn.info.free].sort((a,b)=>a.id-b.id);}
 effects(fn){return [...fn.info.effects].sort((a,b)=>a.id-b.id);}
 fn(fn,err,name){
  const env=new Map(),params=[];let L=[];
  const ctx={env,err,fn};
  for(const p of fn.params){const s=this.fresh((p.type==='AssignmentPattern'?p.left:p).name||'p');params.push(s);}
  for(const b of this.free(fn)){const s=this.fresh(b.name);params.push(s);env.set(b,s);}
  fn.params.forEach((p,i)=>this.destructure(p.type==='RestElement'?p.argument:p,params[i],ctx,L));
  const eff=this.effects(fn);
  const K={ret:(v,e)=>eff.length?`[${[v,...eff.map(b=>e.get(b))].join(',')}]`:v,throw:(msg,e)=>err?`["!",${[msg,...eff.map(b=>e.get(b))].join(',')}]`:null};
  K.fall=e=>K.ret('undef',e);
  const code=fn.body.type==='BlockStatement'?this.block(fn.body.body,ctx,K):this.block([{type:'ReturnStatement',argument:fn.body,loc:fn.body.loc,srcName:fn.srcName}],ctx,K);
  this.out.push(`function ${name}(${params.join(',')})=${this.str(this.lets(L,code))};`);
 }
 destructure(p,value,c,L){
  if(!p)return;
  if(p.type==='Identifier'){if(/^[A-Za-z]\w*$/.test(value)&&!L.some(x=>x[0]===value&&false)){c.env.set(p.b,value);return;}const s=this.fresh(p.name);L.push([s,value]);c.env.set(p.b,s);return;}
  if(p.type==='AssignmentPattern'){const t=this.fresh('d');let v=value;if(!/^\w+$/.test(v)){L.push([t,v]);v=t;}this.destructure(p.left,`(is_undef(${v})?${this.ex(p.right,c)}:${v})`,c,L);return;}
  let v=value;if(!/^\w+$/.test(v)){v=this.fresh('d');L.push([v,value]);}
  if(p.type==='ObjectPattern')for(const q of p.properties)this.destructure(q.value||q.argument,q.type==='RestElement'?`_om(${v},[${p.properties.filter(x=>x!==q).map(x=>`"${x.key.name}"`).join(',')}])`:`_g(${v},"${q.key.name}")`,c,L);
  else if(p.type==='ArrayPattern')p.elements.forEach((q,i)=>this.destructure(q,`${v}[${i}]`,c,L));
  else this.fail(p,'pattern');
 }

 /* ---- statements ---- */
 terminates(s){
  if(!s)return false;
  if(['ReturnStatement','ThrowStatement','ContinueStatement','BreakStatement'].includes(s.type))return true;
  if(s.type==='BlockStatement')return s.body.some(x=>this.terminates(x));
  if(s.type==='IfStatement')return this.terminates(s.consequent)&&this.terminates(s.alternate);
  return false;
 }
 exits(s,kinds=['ReturnStatement','ContinueStatement','BreakStatement']){ // may leave the surrounding code
  let r=false;const go=(n,k)=>{if(n.isFn)return;if(k.includes(n.type))r=true;const loop=/^(For|While)/.test(n.type);this.kids(n).forEach(x=>go(x,loop?k.filter(t=>t==='ReturnStatement'||t==='ThrowStatement'):k));};if(s)go(s,kinds);return r;
 }
 mayThrow(s){let r=false;const go=n=>{if(n.isFn&&n.binding)return;if(n.type==='TryStatement')return this.kids(n.handler).forEach(go);if(n.type==='ThrowStatement'||this.callee(n)?.info.throws)r=true;this.kids(n).forEach(go);};go(s);return r;}
 fork(c){return {...c,env:new Map(c.env)};}
 block(list,c,K){
  if(!list.length)return K.fall(c.env);
  const [s,...rest]=list,next=c2=>this.block(rest,c2,K);
  switch(s.type){
   case 'EmptyStatement':case 'FunctionDeclaration':return next(c);
   case 'BlockStatement':return this.block(s.body,c,{...K,fall:e=>next({...c,env:e})});
   case 'VariableDeclaration':{
    c=this.fork(c);const ds=s.declarations.filter(d=>!d.id.b?.fn);
    const go=(i,c)=>{if(i>=ds.length)return next(c);const d=ds[i];
     return this.hoist(d.init,c,K,(c,H)=>{const L=[];if(!d.init){const n=this.fresh(d.id.name);L.push([n,'undef']);c.env.set(d.id.b,n);}
      else if(d.id.type==='Identifier'){const n=this.fresh(d.id.name);L.push([n,this.ex(d.init,c)]);c.env.set(d.id.b,n);}
      else this.destructure(d.id,this.ex(d.init,c),c,L);
      return this.lets(L,go(i+1,c));});};
    return go(0,c);}
   case 'ReturnStatement':
    if(s.argument?.type==='ConditionalExpression'&&this.effectful(s.argument)){const ret=argument=>({...s,argument});return this.branch({type:'IfStatement',test:s.argument.test,consequent:ret(s.argument.consequent),alternate:ret(s.argument.alternate)},c,K,next);}
    return s.argument?this.hoist(s.argument,c,K,c=>K.ret(this.ex(s.argument,c),c.env)):K.ret('undef',c.env);
   case 'ThrowStatement':{const a=s.argument,m=a.arguments?this.ex(a.arguments[0],c):`_g(${this.ex(a,c)},"message")`;return this.raise(m,c,K);} // a caught error can be thrown again
   case 'ContinueStatement':return K.cont(c.env);
   case 'BreakStatement':return K.brk(c.env);
   case 'ExpressionStatement':return this.effect(s.expression,c,K,next);
   case 'IfStatement':return this.branch(s,c,K,next);
   case 'ForStatement':case 'WhileStatement':case 'ForOfStatement':return this.loop(s,c,K,next);
   case 'TryStatement':{
    const caught=(m,e)=>{
     const env=new Map(e),param=s.handler.param,used=param&&this.refs(s.handler.body).has(param.b);if(!used)return this.block(s.handler.body.body,{...c,env},{...K,fall:e2=>next({...c,env:new Map(e2)})});
     const t=this.fresh('e');env.set(param.b,t);return this.lets([[t,`["@",["message"],[${m}]]`]],this.block(s.handler.body.body,{...c,env},{...K,fall:e2=>next({...c,env:new Map(e2)})}));};
    return this.block(s.block.body,{...this.fork(c),err:true},{...K,throw:caught,caught:true,fall:e=>next({...c,env:e})});}
   default:this.fail(s,'statement '+s.type);
  }
 }
 raise(m,c,K){return K.caught?K.throw(m,c.env):c.err?K.throw(m,c.env):`assert(false,${m})undef`;}
 // Statement-position expression, evaluated for its effects.
 effect(x,c,K,next){
  if(x.type==='SequenceExpression'){const go=(i,c)=>i>=x.expressions.length?next(c):this.effect(x.expressions[i],c,K,c=>go(i+1,c));return go(0,c);}
  if(x.type==='LogicalExpression'&&this.effectful(x.right)){const t=x.operator==='&&'?x.left:{type:'UnaryExpression',operator:'!',argument:x.left,srcName:x.srcName,loc:x.loc};return this.branch({type:'IfStatement',test:t,consequent:{type:'ExpressionStatement',expression:x.right},alternate:null},c,K,next);}
  if(x.type==='CallExpression'&&x.callee.property?.name==='forEach')return this.loop({type:'ForOfStatement',forEach:x.arguments[0],right:x.callee.object,body:x.arguments[0].body,srcName:x.srcName,loc:x.loc},c,K,next);
  if(!this.effectful(x)&&!(c.err&&this.mayThrow(x))){if(this.mayThrow(x))return this.lets([[this.fresh('x'),this.ex(x,c)]],next(c));return next(c);}
  return this.hoist(x,c,K,next);
 }
 effectful(n){if(!n)return false;let r=false;const go=x=>{if(x.isFn&&x.binding)return;if(this.isEffect(x))r=true;this.kids(x).forEach(go);};go(n);return r;}
 isEffect(x){
  if(['AssignmentExpression','UpdateExpression'].includes(x.type)||x.type==='UnaryExpression'&&x.operator==='delete')return true;
  if(x.type!=='CallExpression')return false;const f=this.callee(x);if(f)return f.info.effects.size>0;
  return x.callee.type==='MemberExpression'&&INPLACE.has(x.callee.property.name)&&!!this.lvalue(x.callee.object);
 }
 throwingCallback(n){
  if(n.type!=='CallExpression'||!CALLBACKS.has(n.callee.property?.name)||n.callee.property.name==='forEach')return false;
  const f=n.arguments[0],named=f?.type==='Identifier'&&f.b?.fn;
  if(named?named.info?.throws:!(f?.isFn&&this.mayThrow(f)))return named?this.fail(n,'name the item of a callback that can throw'):false;
  if(named)return false;
  if(!['map','flatMap'].includes(n.callee.property.name))this.fail(n,'a callback can throw inside a checked call');
  return true;
 }
 // Runs the effects inside an expression first and remembers their values.
 hoist(x,c,K,next){
  if(!x)return next(c);
  const work=[];
  const go=(n,cond)=>{
   if(!n||n.isFn){if(n&&!n.binding&&this.changed(n).size)this.fail(n,'a callback changes an outer variable');if(n&&!n.binding&&c.err&&this.mayThrow(n))this.fail(n,'a callback can throw inside a checked call');return;}
   const mapped=c.err&&this.throwingCallback(n);
   if(mapped){if(cond)this.fail(n,'a callback can throw in a conditional part');go(n.callee.object,cond);work.push({mapped:n});return;}
   const choice=n.type==='ConditionalExpression'?[n.test,n.consequent,n.alternate]:n.type==='LogicalExpression'?[n.left,n.right]:null;
   if(choice&&c.err&&choice.slice(1).some(x=>this.mayThrow(x)&&!this.changed(x).size)){go(choice[0],cond);work.push({choice:n});return;}
   if(n.type==='AssignmentExpression'){go(n.right,cond);if(n.left.type==='MemberExpression'){go(n.left.object,cond);if(n.left.computed)go(n.left.property,cond);}}
   else if(n.type==='LogicalExpression'){go(n.left,cond);go(n.right,true);}
   else if(n.type==='ConditionalExpression'){go(n.test,cond);go(n.consequent,true);go(n.alternate,true);}
   else this.kids(n).forEach((k,i,all)=>{
    go(k,cond);
    // JavaScript evaluates in order: keep the value of a part that a later part changes.
    const part=k.type==='SpreadElement'?k.argument:k;
    if(!cond&&k!==n.callee&&!part.isFn&&part.type!=='Literal'&&all.slice(i+1).some(x=>this.effectful(x)&&[...this.changed(x)].some(b=>this.refs(part).has(b))))work.push({snapshot:part});
   });
   const checked=c.err&&this.callee(n)?.info.throws;
   if(this.isEffect(n)||checked){if(cond)this.fail(n,'an effect runs conditionally inside an expression');work.push(n);}
  };
  go(x,false);
  const step=(i,c)=>{const i0=i;
   if(i>=work.length)return next(c);const n=work[i];c=this.fork(c);c.vals=new Map(c.vals||[]);
   const set=(l,v,L)=>this.store(l,v,c,L);
   if(n.choice){ // only the chosen part may throw
    const q=n.choice,t=this.fresh('r'),value=x=>this.str(this.block([{type:'ReturnStatement',argument:x,loc:x.loc,srcName:x.srcName}],{...this.fork(c),err:true},{ret:v=>v,throw:m=>`["!",${m}]`}));
    let v;if(q.type==='ConditionalExpression')v=`${this.cond(q.test,c)}?${value(q.consequent)}:${value(q.alternate)}`;
    else{const a=this.fresh('q');v=`let(${a}=${this.ex(q.left,c)})${q.operator==='??'?`is_undef(${a})`:`_t(${a})`}?${q.operator==='&&'||q.operator==='??'?value(q.right):a}:${q.operator==='||'?value(q.right):a}`;}
    c.vals.set(q,t);
    return this.lets([[t,v]],{L:[],b:`is_list(${t})&&${t}[0]=="!"?${this.str(this.raise(`${t}[1]`,c,K))}:${this.str(step(i0+1,c))}`});
   }
   if(n.mapped){
    const f=n.mapped.arguments[0],x=this.fresh('x'),i=this.fresh('i'),list=this.fresh('a'),t=this.fresh('r'),bad=this.fresh('bad'),M=[],inner=this.fork(c);
    f.params.forEach((p,k)=>k<2?this.destructure(p,[x,i][k],inner,M):this.fail(f,'third callback parameter'));
    const body=f.body.type==='BlockStatement'?f.body.body:[{type:'ReturnStatement',argument:f.body,loc:f.loc,srcName:f.srcName}];
    const one=this.str(this.lets(M,this.block(body,{...inner,err:true},{ret:v=>v,throw:m=>`["!",${m}]`,fall:()=>'undef'})));
    const L=[[list,this.ex(n.mapped.callee.object,c)],[t,`[for(${i}=[0:1:len(${list})-1])let(${x}=${list}[${i}])${one}]`],[bad,`[for(${x}=${t})if(is_list(${x})&&${x}[0]=="!")${x}[1]]`]];
    c.vals.set(n.mapped,n.mapped.callee.property.name==='flatMap'?`_fl(${t})`:t);
    return this.lets(L,{L:[],b:`len(${bad})>0?${this.str(this.raise(`${bad}[0]`,c,K))}:${this.str(step(i0+1,c))}`});
   }
   if(n.snapshot){const t=this.fresh('v'),v=this.ex(n.snapshot,c);c.vals.set(n.snapshot,t);return this.lets([[t,v]],step(i+1,c));}
   if(n.type==='AssignmentExpression'){
    const L=[];
    if(n.left.type==='ArrayPattern'){const t=this.fresh('t');L.push([t,this.ex(n.right,c)]);n.left.elements.forEach((e,k)=>set(this.lvalue(e),`${t}[${k}]`,L));c.vals.set(n,t);return this.lets(L,step(i+1,c));}
    let v=this.ex(n.right,c);
    if(n.operator==='??=')v=`(is_undef(${this.ex(n.left,c)})?${v}:${this.ex(n.left,c)})`;
    else if(n.operator!=='='){const op=n.operator.slice(0,-1);v=op==='+'&&(this.isStr(n.right)||this.isStr(n.left))?`str(${this.ex(n.left,c)},${v})`:`(${this.ex(n.left,c)}${op}${this.par(n.right,c)})`;}
    const t=this.fresh('v');L.push([t,v]);set(this.lvalue(n.left)||this.fail(n,'assignment target'),t,L);c.vals.set(n,t);return this.lets(L,step(i+1,c));}
   if(n.type==='UpdateExpression'){const L=[],t=this.fresh('v');L.push([t,this.ex(n.argument,c)]);set(this.lvalue(n.argument),`(${t}${n.operator[0]}1)`,L);c.vals.set(n,n.prefix?this.ex(n.argument,c):t);return this.lets(L,step(i+1,c));}
   if(n.type==='UnaryExpression'){const L=[];set(this.lvalue(n.argument),'undef',L);c.vals.set(n,'true');return this.lets(L,step(i+1,c));}
   const f=this.callee(n);
   if(f){
    const L=[],r=this.fresh('r'),eff=this.effects(f),checked=c.err&&f.info.throws;
    L.push([r,this.call(f,n.arguments,c,checked)]);
    const after=()=>{const M=[];eff.forEach((b,k)=>{const p=this.paramIndex(f,b),l=p<0?{root:b,path:[]}:n.arguments[p]&&this.lvalue(n.arguments[p]);if(l)set(l,`${r}[${k+1}]`,M);});c.vals.set(n,eff.length?`${r}[0]`:r);return this.lets(M,step(i+1,c));};
    if(!checked)return this.lets(L,after());
    // A failed call has still changed the objects it was given.
    const f2=this.fork(c),B=[];eff.forEach((b,k)=>{const p=this.paramIndex(f,b),l=p<0?{root:b,path:[]}:n.arguments[p]&&this.lvalue(n.arguments[p]);if(l)this.store(l,`${r}[${k+2}]`,f2,B);});
    const bad=this.str(this.lets(B,this.raise(`${r}[1]`,f2,K)));
    return this.lets(L,{L:[],b:`${r}[0]=="!"?${bad}:${this.str(after())}`});
   }
   // In-place array, map and set methods.
   const l=this.lvalue(n.callee.object),m=n.callee.property.name,L=[],o=this.fresh('a');L.push([o,this.ex(n.callee.object,c)]);
   const args=()=>this.list(n.arguments,c);
   if(m==='push'){set(l,`concat(${o},${args()})`,L);c.vals.set(n,`len(${o})`);}
   else if(m==='unshift'){set(l,`concat(${args()},${o})`,L);}
   else if(m==='pop'){c.vals.set(n,`${o}[len(${o})-1]`);set(l,`_sl(${o},0,-1)`,L);}
   else if(m==='shift'){c.vals.set(n,`${o}[0]`);set(l,`_sl(${o},1)`,L);}
   else if(m==='sort'||m==='reverse'){const t=this.fresh('s');L.push([t,m==='sort'?`_so(${o},${this.lambda(n.arguments[0],c)})`:`_rv(${o})`]);set(l,t,L);c.vals.set(n,t);}
   else if(m==='set'){set(l,`_p(${o},${this.ex(n.arguments[0],c)},${this.ex(n.arguments[1],c)})`,L);c.vals.set(n,o);}
   else if(m==='add'){set(l,`_sa(${o},${this.ex(n.arguments[0],c)})`,L);c.vals.set(n,o);}
   else this.fail(n,'method '+m);
   return this.lets(L,step(i+1,c));
  };
  return step(0,c);
 }
 key(p,c){return p.prop!==undefined?`"${p.prop}"`:p.idx?this.ex(p.idx,c):this.ex(p.map,c);}
 store(l,v,c,L){
  const {root,path}=l;const cur=c.env.get(root);if(cur===undefined)throw Error('js_to_scad: assignment to unknown variable '+root.name);
  const build=(base,k)=>{if(k>=path.length)return v;const p=path[k],q=this.key(p,c);
   const inner=k===path.length-1?v:build(p.idx?(this.numeric(p.idx)?`${base}[${q}]`:`_i(${base},${q})`):`_g(${base},${q})`,k+1);
   return p.idx?`_si(${base},${q},${inner})`:`_p(${base},${q},${inner})`;};
  const n=this.fresh(root.name);L.push([n,build(cur,0)]);c.env.set(root,n);
  if(path.length){
   if(root.alias&&c.env.has(root.alias.root))this.store(root.alias,n,c,L);
   if(root.each&&root.eachIndex)this.store({root:root.each.root,path:[...root.each.path,{idx:{scadName:root.eachIndex}}]},n,c,L);
  }
 }
 branch(s,c,K,next){
  return this.hoist(s.test,c,K,c=>{
   const test=this.cond(s.test,c),A=s.consequent,B=s.alternate;
   if(this.exits(A)||B&&this.exits(B)||this.terminates(A)||c.err&&(this.mayThrow(A)||B&&this.mayThrow(B))){
    const fall=e=>next({...c,env:new Map(e)});
    const a=this.block([A],this.fork(c),{...K,fall});
    const b=B?this.block([B],this.fork(c),{...K,fall}):next(this.fork(c));
    return {L:[],b:`${test}?${this.str(a)}:${this.str(b)}`};
   }
   const vars=[...new Set([...this.changed(A),...(B?this.changed(B):[])])].filter(b=>c.env.has(b));
   const done=e=>vars.length===1?e.get(vars[0]):`[${vars.map(b=>e.get(b)).join(',')}]`;
   const a=this.str(this.block([A],this.fork(c),{...K,fall:done})),b=B?this.str(this.block([B],this.fork(c),{...K,fall:done})):done(c.env);
   if(!vars.length){return this.lets(this.mayThrow(s)?[[this.fresh('x'),`${test}?${a}:${b}`]]:[],next(c));}
   c=this.fork(c);const L=[];
   if(vars.length===1){const n=this.fresh(vars[0].name);L.push([n,`${test}?${a}:${b}`]);c.env.set(vars[0],n);}
   else{const t=this.fresh('t');L.push([t,`${test}?${a}:${b}`]);vars.forEach((v,i)=>{const n=this.fresh(v.name);L.push([n,`${t}[${i}]`]);c.env.set(v,n);});}
   return this.lets(L,next(c));
  });
 }
 loop(s,c,K,next){
  if(s.type==='ForStatement'&&s.init&&!s.started){
   const init=s.init.type==='VariableDeclaration'?s.init:{type:'ExpressionStatement',expression:s.init};
   return this.block([init],c,{...K,fall:e=>this.loop({...s,started:true},{...c,env:new Map(e)},K,next)});
  }
  if(s.type==='ForOfStatement')return this.hoist(s.right,c,K,c=>this.loopBody(s,c,K,next));
  return this.loopBody(s,c,K,next);
 }
 loopBody(s,c,K,next){
  const isOf=s.type==='ForOfStatement',L=[];c=this.fork(c);
  let parts=[s.body];if(s.test)parts.push(s.test);if(s.update)parts.push(s.update);
  const changed=new Set(),refs=new Set();parts.forEach(p=>{this.changed(p).forEach(b=>changed.add(b));this.refs(p).forEach(b=>refs.add(b));});
  let itName,ixName,pattern,withIndex=null,entries=false;
  if(isOf){
   let right=s.right;
   if(s.forEach){pattern=s.forEach.params[0];withIndex=s.forEach.params[1];}
   else pattern=s.left.declarations[0].id;
   if(right.type==='CallExpression'&&right.callee.property?.name==='entries'&&!this.callee(right)){right=right.callee.object;entries=true;[withIndex,pattern]=pattern.elements;}
   itName=this.fresh('it');ixName=this.fresh('i');L.push([itName,this.iterable(right,c)]);
   const l=pattern.type==='Identifier'&&changed.size?this.lvalue(right):null;
   if(l&&pattern.b.each){pattern.b.eachIndex=ixName;}
  }
  const live=b=>c.env.has(b);
  const state=[...changed].filter(live);
  const hasReturn=this.exits(s.body,['ReturnStatement'])&&!s.forEach,hasErr=c.err&&(parts.some(p=>this.mayThrow(p)));
  const tagged=hasReturn||hasErr;
  const need=new Set([...refs].filter(live));if(tagged&&c.fn)this.effects(c.fn).filter(live).forEach(b=>need.add(b));
  if(tagged)for(const b of K.carry||[])if(live(b))need.add(b);
  const caps=[...need].filter(b=>!state.includes(b));
  const fname='l_'+(++this.n).toString(36);
  const capNames=[...new Set(caps.map(b=>c.env.get(b)))].filter(x=>/^[A-Za-z_]\w*$/.test(x)&&!/^G__/.test(x)),stNames=state.map(b=>this.fresh(b.name));
  // Values remembered from hoisted effects are plain names or short expressions; not used inside bodies.
  const inner={...c,env:new Map(c.env),vals:new Map()};state.forEach((b,i)=>inner.env.set(b,stNames[i]));
  const recur=(e,ix)=>`${fname}(${[...capNames,...(isOf?[itName,ix]:[]),...state.map(b=>e.get(b))].join(',')})`;
  const vals=e=>state.length===1&&!tagged?e.get(state[0]):`[${[...(tagged?['0']:[]),...state.map(b=>e.get(b))].join(',')}]`;
  const step=e=>{if(isOf)return recur(e,ixName+'+1');if(!s.update)return recur(e);return this.effect(s.update,{...inner,env:new Map(e)},{...K},c2=>recur(c2.env));};
  const K2={...K,fall:step,cont:step,brk:vals,ret:(v,e)=>s.forEach?step(e):`[1,${K.ret(v,e)}]`,throw:(m,e)=>`[1,${this.str(K.throw(m,e))}]`,carry:[...(K.carry||[]),...need]};
  // A caught throw leaves the loop through its handler, which must be able to name its variables.
  let code;
  if(isOf){const M=[];if(withIndex)inner.env.set(withIndex.b,ixName);
   if(pattern)this.destructure(pattern,`${itName}[${ixName}]`,inner,M);
   const b=this.lets(M,this.block(s.body.type==='BlockStatement'?s.body.body:s.forEach&&s.body.type!=='BlockStatement'?[{type:'ExpressionStatement',expression:s.body}]:[s.body],inner,K2));
   code=`${ixName}>=len(${itName})?${vals(new Map([...c.env,...state.map((b,i)=>[b,stNames[i]])]))}:${this.str(b)}`;
  }else{
   const e0=new Map(inner.env);const test=s.test?this.cond(s.test,inner):'true';if(s.test&&this.effectful(s.test))this.fail(s.test,'loop test with an effect');
   const b=this.block(s.body.type==='BlockStatement'?s.body.body:[s.body],inner,K2);
   code=`${test}?${this.str(b)}:${vals(e0)}`;
  }
  this.out.push(`function ${fname}(${[...capNames,...(isOf?[itName,ixName]:[]),...stNames].join(',')})=${code};`);
  const call=`${fname}(${[...capNames,...(isOf?[itName,'0']:[]),...state.map(b=>c.env.get(b))].join(',')})`;
  if(state.length===1&&!tagged){const n=this.fresh(state[0].name);L.push([n,call]);c.env.set(state[0],n);return this.lets(L,next(c));}
  if(!state.length&&!tagged){if(parts.some(p=>this.mayThrow(p)))L.push([this.fresh('x'),call]);return this.lets(L,next(c));}
  const r=this.fresh('r');L.push([r,call]);const M=[];
  state.forEach((b,i)=>{const n=this.fresh(b.name);M.push([n,`${r}[${i+(tagged?1:0)}]`]);c.env.set(b,n);});
  const rest=this.lets(M,next(c));
  return this.lets(L,tagged?{L:[],b:`${r}[0]==1?${r}[1]:${this.str(rest)}`}:rest);
 }
 iterable(n,c){
  if(n.type==='CallExpression'&&['values','keys'].includes(n.callee.property?.name)&&!this.callee(n))return this.ex(n,c);
  const v=this.ex(n,c);return v;
 }

 /* ---- expressions ---- */
 isStr(n){
  if(!n)return false;
  if(n.type==='Literal')return typeof n.value==='string';if(n.type==='TemplateLiteral')return true;
  if(n.type==='BinaryExpression'&&n.operator==='+')return this.isStr(n.left)||this.isStr(n.right);
  if(n.type==='ConditionalExpression')return this.isStr(n.consequent)||this.isStr(n.alternate);
  if(n.type==='CallExpression')return n.callee.name==='String'||['toFixed','join','toUpperCase','padStart'].includes(n.callee.property?.name);
  if(n.type==='Identifier')return !!n.b?.isStr;
  return false;
 }
 numeric(n){return n.scadName||n.type==='Literal'&&typeof n.value==='number'||n.type==='BinaryExpression'&&!this.isStr(n)||n.type==='UpdateExpression'||n.type==='Identifier'&&!!n.b?.isIndex;}
 bool(n){
  if(n.type==='BinaryExpression')return /^([<>]=?|[!=]==?|in)$/.test(n.operator);
  if(n.type==='UnaryExpression')return n.operator==='!';if(n.type==='Literal')return typeof n.value==='boolean';
  if(n.type==='LogicalExpression')return n.operator!=='??'&&this.bool(n.left)&&this.bool(n.right);
  if(n.type==='CallExpression')return ['some','every','has','includes','isFinite','isArray'].includes(n.callee.property?.name);
  return false;
 }
 cond(n,c){
  if(c.vals?.has(n))return `_t(${c.vals.get(n)})`;
  if(n.type==='LogicalExpression'&&n.operator!=='??')return `(${this.cond(n.left,c)}${n.operator}${this.cond(n.right,c)})`;
  if(n.type==='UnaryExpression'&&n.operator==='!')return `!${this.cond(n.argument,c)}`;
  if(this.bool(n))return `(${this.ex(n,c)})`;
  return `_t(${this.ex(n,c)})`;
 }
 par(n,c){const v=this.ex(n,c);return /^[\w.]+$/.test(v)||/^[\w]+\([^()]*\)$/.test(v)||/^\w+\[\w+\]$/.test(v)?v:`(${v})`;}
 list(args,c){ // array contents, spreads allowed
  if(!args.some(a=>a?.type==='SpreadElement'))return `[${args.map(a=>a?this.ex(a,c):'undef').join(',')}]`;
  if(args.length===1)return this.spread(args[0].argument,c);
  return `[${args.map(a=>a.type==='SpreadElement'?'each '+this.spread(a.argument,c):this.ex(a,c)).join(',')}]`;
 }
 spread(n,c){return this.ex(n,c);}
 call(f,args,c,err){
  const name=this.name(f,err),caps=this.free(f).map(b=>{const v=c.env.get(b);if(v===undefined)throw Error('js_to_scad: '+f.binding.name+' needs '+b.name+' before it is set');return v;});
  const P=f.params,rest=P.findIndex(p=>p.type==='RestElement');let a;
  if(args.some(x=>x.type==='SpreadElement')&&rest!==0){
   const t=this.fresh('s');
   return `let(${t}=${this.list(args,c)})${name}(${[...P.map((p,i)=>p.type==='RestElement'?`_sl(${t},${i})`:`${t}[${i}]`),...caps].join(',')})`;
  }
  a=P.map((p,i)=>p.type==='RestElement'?this.list(args.slice(i),c):args[i]?this.ex(args[i],c):'undef');
  return `${name}(${[...a,...caps].join(',')})`;
 }
 // Applies an inline or named callback to SCAD argument strings.
 apply(f,args,c){
  if(f.type==='Identifier'){
   if(f.b?.fn){if(f.b.fn.info.effects.size)this.fail(f,'callback with effects');const names=args.slice(0,f.b.fn.params.length);while(names.length<f.b.fn.params.length)names.push('undef');return `${this.name(f.b.fn,false)}(${[...names,...this.free(f.b.fn).map(b=>c.env.get(b))].join(',')})`;}
   if(f.name==='Boolean')return `_t(${args[0]})`;if(f.name==='Number')return `_n(${args[0]})`;this.fail(f,'callback');
  }
  if(f.type==='MemberExpression'&&this.text(f)==='Number.isFinite')return `_fin(${args[0]})`;
  const c2={...c,env:new Map(c.env),err:false},L=[];f.params.forEach((p,i)=>this.destructure(p,args[i]||'undef',c2,L));
  if(f.body.type==='BlockStatement'){const K={ret:v=>v,fall:()=>'undef'};return this.str(this.lets(L,this.block(f.body.body,{...c2,fn:null},K)));}
  if(this.effectful(f.body))this.fail(f,'a callback changes a variable');
  return this.str(this.lets(L,this.ex(f.body,c2)));
 }
 lambda(f,c){if(!f)this.fail(f,'sort without comparator');const a=this.fresh('a'),b=this.fresh('b');return `function(${a},${b})${this.apply(f,[a,b],c)}`;}
 ex(n,c){
  if(n.scadName)return n.scadName;
  if(c.vals?.has(n))return c.vals.get(n);
  switch(n.type){
   case 'Literal':if(n.regex)this.fail(n,'regular expression');if(n.value===null)return 'undef';return typeof n.value==='string'?JSON.stringify(n.value):String(n.value);
   case 'Identifier':{
    if(n.name==='undefined')return 'undef';if(n.name==='Infinity')return '(1/0)';if(n.name==='NaN')return '(0/0)';
    if(!n.b)this.fail(n,'unknown name '+n.name);if(n.b.fn)this.fail(n,'function used as a value');
    if(n.b.global)return this.constant(n.b);
    const v=c.env.get(n.b);if(v===undefined)this.fail(n,'variable used before it is set: '+n.name);return v;}
   case 'ArrayExpression':return n.elements.length===1&&n.elements[0].type==='SpreadElement'?this.ex(n.elements[0].argument,c):this.list(n.elements,c);
   case 'ObjectExpression':{
    let base=null,k=[],v=[];const flush=()=>{const lit=`["@",[${k.join(',')}],[${v.join(',')}]]`;if(!base){base=lit;}else if(k.length===1)base=`_p(${base},${k[0]},${v[0]})`;else if(k.length)base=`_mg(${base},${lit})`;k=[];v=[];};
    for(const p of n.properties){
     if(p.type==='SpreadElement'){const s=this.ex(p.argument,c);if(!base&&!k.length)base=`(is_undef(${/^\w+$/.test(s)?s:'0'})?["@",[],[]]:${s})`;else{flush();base=`_mg(${base},${s})`;}}
     else{const key=p.computed?this.ex(p.key,c):JSON.stringify(String(p.key.name??p.key.value));if(!p.computed&&this.skip?.has(p.key.name))continue;const at=k.indexOf(key);const val=this.ex(p.value,c);if(at>=0)v[at]=val;else{k.push(key);v.push(val);}}
    }
    if(k.length||!base)flush();return base;}
   case 'TemplateLiteral':{const r=[];n.quasis.forEach((q,i)=>{if(q.value.cooked)r.push(JSON.stringify(q.value.cooked));if(n.expressions[i])r.push(this.ex(n.expressions[i],c));});return `str(${r.join(',')})`;}
   case 'UnaryExpression':
    if(n.operator==='!')return '!'+this.cond(n.argument,c);
    if(n.operator==='-')return '-'+this.par(n.argument,c);if(n.operator==='+')return `_n(${this.ex(n.argument,c)})`;
    this.fail(n,'operator '+n.operator);break;
   case 'BinaryExpression':return this.binary(n,c);
   case 'LogicalExpression':{
    if(n.operator==='??'){const v=this.ex(n.left,c);if(/^\w+$/.test(v))return `(is_undef(${v})?${this.ex(n.right,c)}:${v})`;const t=this.fresh('q');return `let(${t}=${v})(is_undef(${t})?${this.ex(n.right,c)}:${t})`.replace(/^/,'(')+')';}
    if(this.bool(n))return this.cond(n,c);
    const v=this.ex(n.left,c),t=/^\w+$/.test(v)?v:this.fresh('q'),pre=t===v?'':`let(${t}=${v})`,r=this.ex(n.right,c);
    return `(${pre}${n.operator==='&&'?`_t(${t})?${r}:${t}`:`_t(${t})?${t}:${r}`})`;}
   case 'ConditionalExpression':return `(${this.cond(n.test,c)}?${this.ex(n.consequent,c)}:${this.ex(n.alternate,c)})`;
   case 'ChainExpression':return this.ex(n.expression,c);
   case 'MemberExpression':return this.member(n,c);
   case 'CallExpression':return this.callEx(n,c);
   case 'NewExpression':if(n.callee.name==='Map')return n.arguments.length?this.fail(n,'filled Map'):'["#",[],[]]';if(n.callee.name==='Set')return n.arguments.length?`["$",${this.ex(n.arguments[0],c)}]`:'["$",[]]';break;
   case 'SequenceExpression':return this.ex(n.expressions.at(-1),c);
  }
  this.fail(n,'expression '+n.type);
 }
 binary(n,c){
  const op=n.operator;
  if(/^[!=]==?$/.test(op)){
   const eq=op[0]==='=',t=[n.left,n.right].find(x=>x.type==='UnaryExpression'&&x.operator==='typeof');
   if(t){const lit=(t===n.left?n.right:n.left).value;
    if(t.argument.type==='Identifier'&&!t.argument.b)return String((lit==='undefined')!==(eq?this.modules.has(t.argument.name):!this.modules.has(t.argument.name)));
    const test={undefined:'is_undef',number:'is_num',string:'is_string',boolean:'is_bool'}[lit]||this.fail(n,'typeof');return `${eq?'':'!'}${test}(${this.ex(t.argument,c)})`;}
   const u=x=>x.type==='Identifier'&&x.name==='undefined'||x.type==='Literal'&&x.value===null&&!x.regex;
   if(u(n.right))return `${eq?'':'!'}is_undef(${this.ex(n.left,c)})`;
   return `${this.par(n.left,c)}${eq?'==':'!='}${this.par(n.right,c)}`;
  }
  if(op==='+'&&this.isStr(n)){const flat=[];const go=x=>{if(x.type==='BinaryExpression'&&x.operator==='+'&&this.isStr(x)){go(x.left);go(x.right);}else flat.push(this.ex(x,c));};go(n);return `str(${flat.join(',')})`;}
  if(op==='**')return `pow(${this.ex(n.left,c)},${this.ex(n.right,c)})`;
  if(!['+','-','*','/','%','<','>','<=','>='].includes(op))this.fail(n,'operator '+op);
  return `${this.par(n.left,c)}${op}${this.par(n.right,c)}`;
 }
 member(n,c){
  if(!n.computed&&n.object.type==='Identifier'&&!n.object.b){
   if(n.object.name==='Math')return {PI:'PI',SQRT2:'sqrt(2)',SQRT1_2:'sqrt(0.5)'}[n.property.name]||this.fail(n,'Math constant');
   if(n.object.name==='Number'&&n.property.name==='EPSILON')return '2.220446049250313e-16';
   this.fail(n,'unknown object');
  }
  const o=this.par(n.object,c);
  if(n.computed){const k=this.ex(n.property,c);if(n.property.type==='Literal'&&typeof n.property.value==='string')return `_g(${o},${k})`;return this.numeric(n.property)?`${o}[${k}]`:`_i(${o},${k})`;}
  const p=n.property.name;
  if(p==='length'&&!this.objectLength(n))return `len(${o})`;
  if(p==='length')return `_ln(${o})`;if(p==='size'&&this.mapLike(n.object))return `len(${o}[1])`;
  return `_g(${o},"${p}")`;
 }
 // `length` is also a field of several geometry records.
 objectLength(n){if(n.object.type==='ArrayExpression')return false;this.needLn=true;return true;}
 mapLike(n){return !!n.b?.isMap;}
 callEx(n,c){
  const f=this.callee(n);
  if(f){if(f.info.effects.size)this.fail(n,'effect not hoisted');return this.wrap(this.call(f,n.arguments,c,false));}
  const cal=n.callee,A=n.arguments,a=i=>this.ex(A[i],c);
  if(cal.type==='Identifier'){
   if(cal.name==='Number')return `_n(${a(0)})`;if(cal.name==='String')return `str(${a(0)})`;if(cal.name==='Boolean')return this.cond(A[0],c);
   // The source keeps one unreachable call of a retired function.
   if(!cal.b)return `(assert(false,"${cal.name} does not exist")undef)`;
   this.fail(n,'call of '+cal.name);
  }
  if(cal.isFn){const names=n.arguments.map(()=>this.fresh('x'));return `(let(${names.map((x,i)=>`${x}=${this.ex(n.arguments[i],c)}`).join(',')})${this.apply(cal,names,c)})`;} // a function used where it is written
  if(cal.type!=='MemberExpression')this.fail(n,'call');
  const m=cal.property.name,obj=cal.object;
  if(obj.type==='Identifier'&&!obj.b){
   const key=obj.name+'.'+m;
   if(key==='Math.min'||key==='Math.max'){const plain=!A.some(x=>x.type==='SpreadElement');return plain?`${m}(${A.map(x=>this.ex(x,c)).join(',')})`:`${m}(${this.list(A,c)})`;}
   if(key==='Math.hypot')return A.length===1&&A[0].type==='SpreadElement'?`norm(${this.ex(A[0].argument,c)})`:`norm(${this.list(A,c)})`;
   const deg={sin:1,cos:1,tan:1}[m],inv={asin:1,acos:1,atan:1}[m];
   if(obj.name==='Math'){
    if(deg)return `${m}(${this.par(A[0],c)}*180/PI)`;if(inv)return `(${m}(${a(0)})*PI/180)`;if(m==='atan2')return `(atan2(${a(0)},${a(1)})*PI/180)`;
    if(m==='round')return `floor(${this.par(A[0],c)}+0.5)`;if(['abs','sqrt','floor','ceil','sign','exp'].includes(m))return `${m}(${a(0)})`;if(m==='pow')return `pow(${a(0)},${a(1)})`;
   }
   if(key==='Number.isFinite')return `_fin(${a(0)})`;if(key==='Array.isArray')return `(is_list(${a(0)})&&!_ob(${a(0)}))`;
   if(key==='Array.from'&&A[1]&&A[0].type==='ObjectExpression'){const i=this.fresh('i');return `[for(${i}=[0:1:${this.ex(A[0].properties[0].value,c)}-1])${this.apply(A[1],['undef',i],c)}]`;}
   if(key==='JSON.parse')return this.ex(A[0].arguments[0],c);
   if(key==='Object.fromEntries'){const t=this.fresh('t');return `(let(${t}=${a(0)})["@",[for(x=${t})x[0]],[for(x=${t})x[1]]])`;}
   if(key==='Object.keys')return `${this.par(A[0],c)}[1]`;
   this.fail(n,'call of '+key);
  }
  const o=this.ex(obj,c),x=this.fresh('x'),i=this.fresh('i'),P=()=>/^\w+$/.test(o)?o:`(${o})`;
  const params=f=>f.type==='Identifier'?f.b?.fn?.params.length||1:f.params?.length||1;
  const over=(pred,emit)=>{ // iterate with or without the index
   if(params(A[0])<2)return `[for(${x}=${o})${emit(x,'undef')}]`;
   const t=this.fresh('t');return `let(${t}=${o})[for(${i}=[0:1:len(${t})-1])let(${x}=${t}[${i}])${emit(x,i,t)}]`;};
  switch(m){
   case 'map':return this.wrap(over(0,(x,i,t)=>this.each(this.apply(A[0],[x,i,t],c))));
   case 'flatMap':return `_fl(${over(0,(x,i,t)=>this.each(this.apply(A[0],[x,i,t],c)))})`;
   case 'filter':return this.wrap(over(0,(x,i,t)=>`if(${this.apply(A[0],[x,i,t],c)})${x}`));
   case 'some':return `(len(${over(0,(x,i,t)=>`if(${this.apply(A[0],[x,i,t],c)})1`)})>0)`;
   case 'every':return `(len(${over(0,(x,i,t)=>`if(!(${this.apply(A[0],[x,i,t],c)}))1`)})==0)`;
   case 'find':return `${over(0,(x,i,t)=>`if(${this.apply(A[0],[x,i,t],c)})${x}`).replace(/^let.*/s,s=>`(${s})`)}[0]`;
   case 'findIndex':{const t=this.fresh('t'),r=this.fresh('r');return `(let(${t}=${o},${r}=[for(${i}=[0:1:len(${t})-1])if(${this.apply(A[0],[`${t}[${i}]`,i],c)})${i}])len(${r})>0?${r}[0]:-1)`;}
   case 'slice':return `_sl(${[o,...A.map(z=>this.ex(z,c))].join(',')})`;
   case 'concat':return `concat(${[o,...A.map(z=>this.ex(z,c))].join(',')})`;
   case 'flat':return `_fl(${o})`;case 'includes':return `_in(${o},${a(0)})`;case 'indexOf':return `_ix(${o},${a(0)})`;
   case 'join':return `_jo(${o},${A.length?a(0):'","'})`;case 'reverse':return `_rv(${o})`;case 'sort':return `_so(${o},${this.lambda(A[0],c)})`;
   case 'at':return A[0].type==='UnaryExpression'?`(let(${x}=${o})${x}[len(${x})-${this.ex(A[0].argument,c)}])`:`${P()}[${a(0)}]`;
   case 'get':return `_g(${o},${a(0)})`;case 'has':return this.mapLike(obj)&&this.setLike(obj)?`_in(${P()}[1],${a(0)})`:`_mh(${o},${a(0)})`;
   case 'values':return `${P()}[2]`;case 'keys':return `${P()}[1]`;
   case 'toFixed':return `_fx(${o},${a(0)})`;
   case 'replace':return `_rp(${o},${a(0)},${a(1)})`;case 'padStart':return `_pad(${o},${a(0)},${a(1)})`;case 'toUpperCase':return `_up(${o})`;
   case 'reduce':{const t=this.fresh('t');this.fail(n,'reduce');return t;}
  }
  this.fail(n,'method '+m);
 }
 setLike(o){return !!o.b&&this.setInit(o.b);}
 setInit(b){return !!b.isSet;}
 each(v){return v;}
 wrap(v){return v.startsWith('let(')?`(${v})`:v;}
}
module.exports={Compiler,RUNTIME};
