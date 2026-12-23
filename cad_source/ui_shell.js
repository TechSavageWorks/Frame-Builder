// Frame Builder 3.52 interface shell: theme, segmented choices, parameter rows,
// tips and themed dialogs in the same style as Cable Buddy Builder. It only
// changes how the existing controls look and are operated. Every original
// control keeps its id, value, default, limits and events, so model geometry
// and exported files are unchanged.
(()=>{
'use strict';
const doc=document,byId=id=>doc.getElementById(id);
const THEME_KEY='frame-builder.theme',THEMES=['system','light','dark'],THEME_NAMES={system:'System',light:'Light',dark:'Dark'};
const media=window.matchMedia?window.matchMedia('(prefers-color-scheme: dark)'):null;
const settingsSections=[];
let settingsDialogOpen=false;

function el(tag,props,...children){
 const node=doc.createElement(tag);
 for(const [key,value] of Object.entries(props||{})){
  if(value==null||value===false)continue;
  if(key==='class')node.className=value;
  else if(key==='text')node.textContent=value;
  else if(key==='dataset')Object.assign(node.dataset,value);
  else if(key.startsWith('on')&&typeof value==='function')node.addEventListener(key.slice(2),value);
  else if(key in node&&!key.includes('-')&&key!=='role')node[key]=value;
  else node.setAttribute(key,value===true?'':String(value));
 }
 for(const child of children.flat()){if(child==null||child===false)continue;node.append(child.nodeType?child:doc.createTextNode(String(child)));}
 return node;
}

// ---------------------------------------------------------------- theme
function storedTheme(){try{const t=localStorage.getItem(THEME_KEY);return THEMES.includes(t)?t:'system';}catch(_){return 'system';}}
function currentTheme(){const t=doc.documentElement.getAttribute('data-theme');return THEMES.includes(t)?t:'system';}
function isDark(theme=currentTheme()){return theme==='dark'||(theme==='system'&&!!media&&media.matches);}
function applyTheme(theme,save){
 if(!THEMES.includes(theme))theme='system';
 doc.documentElement.setAttribute('data-theme',theme);
 if(save){try{localStorage.setItem(THEME_KEY,theme);}catch(_){}}
 const button=byId('themeButton');
 if(button){const next=THEMES[(THEMES.indexOf(theme)+1)%THEMES.length];button.title='Theme: '+THEME_NAMES[theme]+'. Select for '+THEME_NAMES[next]+'.';button.setAttribute('aria-label',button.title);}
 for(const group of doc.querySelectorAll('[data-theme-choice]'))syncChoiceGroup(group,theme);
 window.dispatchEvent(new CustomEvent('frame-theme-change',{detail:{theme,dark:isDark(theme)}}));
}
function cycleTheme(){applyTheme(THEMES[(THEMES.indexOf(currentTheme())+1)%THEMES.length],true);}
if(media){const onChange=()=>{if(currentTheme()==='system')applyTheme('system',false);};if(media.addEventListener)media.addEventListener('change',onChange);else if(media.addListener)media.addListener(onChange);}
window.addEventListener('storage',e=>{if(e.key===THEME_KEY)applyTheme(storedTheme(),false);});

// A small segmented group that is not tied to a select (theme choice in Settings).
function choiceGroup(options,value,onPick,label){
 const group=el('div',{class:'segmented',role:'radiogroup','aria-label':label});
 for(const [key,text] of options){
  group.append(el('button',{type:'button',role:'radio',dataset:{value:key},text,onclick:()=>{onPick(key);syncChoiceGroup(group,key);}}));
 }
 group.addEventListener('keydown',e=>moveInGroup(e,group,b=>b.click()));
 syncChoiceGroup(group,value);
 return group;
}
function syncChoiceGroup(group,value){for(const b of group.querySelectorAll('[role=radio]')){const on=b.dataset.value===value;b.setAttribute('aria-checked',String(on));b.tabIndex=on?0:-1;}}
function moveInGroup(e,group,activate){
 const keys={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1};
 if(!(e.key in keys)&&e.key!=='Home'&&e.key!=='End')return;
 const items=[...group.querySelectorAll('[role=radio]')].filter(b=>!b.hidden&&!b.disabled);if(!items.length)return;
 const index=Math.max(0,items.indexOf(doc.activeElement));
 const target=e.key==='Home'?items[0]:e.key==='End'?items[items.length-1]:items[(index+keys[e.key]+items.length)%items.length];
 e.preventDefault();target.focus();activate(target);
}

// ---------------------------------------------------------------- segmented selects
const selectValue=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');
const selectIndex=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'selectedIndex');
function fire(node,type){node.dispatchEvent(new Event(type,{bubbles:true}));}
function enhanceSelect(select){
 if(select.dataset.enhanced)return;select.dataset.enhanced='1';
 const short=Object.fromEntries((select.dataset.short||'').split(';').filter(Boolean).map(pair=>{const i=pair.indexOf('=');return [pair.slice(0,i),pair.slice(i+1)];}));
 const group=el('div',{class:'segmented'+(select.dataset.segmented==='grid2'?' grid2':''),role:'radiogroup',dataset:{for:select.id}});
 const label=doc.querySelector('label[for="'+select.id+'"]');
 if(label){if(!label.id)label.id=select.id+'Label';group.setAttribute('aria-labelledby',label.id);label.addEventListener('click',e=>{e.preventDefault();const b=group.querySelector('[aria-checked=true]:not(:disabled)')||group.querySelector('button:not(:disabled):not([hidden])');if(b)b.focus();});}
 const hint=select.parentElement&&[...select.parentElement.children].find(n=>n.matches('p.hint[id]'));
 if(hint)group.setAttribute('aria-describedby',hint.id);
 const buttons=[...select.options].map(option=>{
  const text=short[option.value]||option.textContent;
  const button=el('button',{type:'button',role:'radio',dataset:{value:option.value},text});
  if(text!==option.textContent)button.dataset.tip=option.textContent;
  button.addEventListener('click',()=>choose(option.value));
  return button;
 });
 group.append(...buttons);
 group.addEventListener('keydown',e=>moveInGroup(e,group,b=>choose(b.dataset.value)));
 function choose(value){
  const option=[...select.options].find(o=>o.value===value);if(!option||option.disabled||select.disabled)return;
  if(selectValue.get.call(select)!==value){selectValue.set.call(select,value);sync();fire(select,'input');fire(select,'change');}
  else sync();
 }
 function sync(){
  const value=selectValue.get.call(select);let focusable=null;
  buttons.forEach((button,i)=>{
   const option=select.options[i];if(!option)return;
   const on=option.value===value;
   button.hidden=option.hidden;button.disabled=option.disabled||select.disabled;
   button.setAttribute('aria-checked',String(on));button.tabIndex=-1;
   if(on&&!button.disabled&&!button.hidden)focusable=button;
  });
  if(!focusable)focusable=buttons.find(b=>!b.hidden&&!b.disabled);
  if(focusable)focusable.tabIndex=0;
  group.setAttribute('aria-disabled',String(select.disabled));
 }
 Object.defineProperty(select,'value',{configurable:true,enumerable:true,get(){return selectValue.get.call(this);},set(v){selectValue.set.call(this,v);sync();}});
 Object.defineProperty(select,'selectedIndex',{configurable:true,enumerable:true,get(){return selectIndex.get.call(this);},set(v){selectIndex.set.call(this,v);sync();}});
 select.addEventListener('change',sync);
 new MutationObserver(sync).observe(select,{subtree:true,attributes:true,attributeFilter:['disabled','hidden','selected']});
 select.classList.add('enhanced-select');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 select.after(group);sync();
 select.segmentedSync=sync;
}

// ---------------------------------------------------------------- number fields
const inputValue=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');
function num(v){const n=Number(v);return v===''||!Number.isFinite(n)?String(v):String(n);}
function plainLabel(label){const copy=label.cloneNode(true);for(const n of copy.querySelectorAll('.labelunit,.tip'))n.remove();return copy.textContent.replace(/\s+/g,' ').trim();}
function enhanceNumber(input){
 const field=input.closest('.field'),box=input.closest('.inputunit');
 if(!field||!box||field.dataset.enhanced)return;
 const label=field.querySelector('label[for="'+input.id+'"]');if(!label)return;
 field.dataset.enhanced='1';field.classList.add('param');
 const name=plainLabel(label),unit=(box.querySelector('span')||{}).textContent||'';
 const inRow=!!field.closest('.row'),noReset=inRow||input.hasAttribute('data-no-reset');
 const head=el('div',{class:'paramhead'});label.replaceWith(head);head.append(label);
 const hint=[...field.children].find(n=>n.matches('p.hint:not([id]):not(.keep)'));
 if(hint){
  hint.id=input.id+'Help';hint.classList.add('visually-hidden');
  input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),hint.id].filter(Boolean).join(' '));
  head.append(tipButton(hint.textContent,name));
 }
 let reset=null;
 if(!noReset){
  reset=el('button',{type:'button',class:'reset',text:'Reset','aria-label':'Reset '+name});
  reset.addEventListener('click',()=>{setValue(input.defaultValue);fire(input,'input');fire(input,'change');input.focus();});
  head.append(reset);
 }
 const ctl=el('div',{class:'paramctl'});box.replaceWith(ctl);ctl.append(box);
 const min=Number(input.min),max=Number(input.max),step=Number(input.step)||1;
 let range=null,defaults=null;
 if(!inRow&&Number.isFinite(min)&&Number.isFinite(max)&&max>min&&(max-min)/step<=400){
  range=el('input',{type:'range','aria-label':name,tabIndex:-1});
  range.addEventListener('input',()=>{setValue(range.value);fire(input,'input');});
  range.addEventListener('change',()=>fire(input,'change'));
  ctl.append(range);
  defaults=el('div',{class:'paramdefault'});ctl.after(defaults);
 }
 function setValue(v){inputValue.set.call(input,String(v));sync();}
 function sync(){
  const raw=inputValue.get.call(input),value=Number(raw);
  if(range){range.min=input.min;range.max=input.max;range.step=input.step||'any';if(raw!==''&&Number.isFinite(value))range.value=String(value);range.disabled=input.disabled;}
  if(defaults){const u=unit&&unit!=='deg'?' '+unit:unit==='deg'?' deg':'';defaults.textContent='Default '+num(input.defaultValue)+u+'. Range '+num(input.min)+' to '+num(input.max)+'.';}
  const changed=!noReset&&raw!==''&&Number(raw)!==Number(input.defaultValue);
  field.classList.toggle('changed',changed);
  if(reset){reset.disabled=input.disabled;reset.title='Back to '+num(input.defaultValue)+(unit?' '+unit:'');}
  const bad=raw===''||!Number.isFinite(value)||(input.min!==''&&value<Number(input.min)-1e-9)||(input.max!==''&&value>Number(input.max)+1e-9);
  field.classList.toggle('bad',bad&&!input.disabled);
 }
 Object.defineProperty(input,'value',{configurable:true,enumerable:true,get(){return inputValue.get.call(this);},set(v){inputValue.set.call(this,v);sync();}});
 input.addEventListener('input',sync);input.addEventListener('change',sync);
 new MutationObserver(sync).observe(input,{attributes:true,attributeFilter:['min','max','step','disabled','value']});
 sync();
}

// ---------------------------------------------------------------- tips
function tipButton(text,name){
 const b=el('button',{type:'button',class:'tip',text:'?','aria-label':name?'About '+name:'More information',dataset:{tip:text}});
 return b;
}
function bindTooltips(){
 const tip=byId('tooltip');if(!tip)return;
 const show=node=>{
  tip.textContent=node.dataset.tip;tip.hidden=false;
  const r=node.getBoundingClientRect(),w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(window.innerWidth-w-8,r.left+r.width/2-w/2))+'px';
  tip.style.top=(r.bottom+h+12>window.innerHeight?r.top-h-8:r.bottom+8)+'px';
 };
 const hide=()=>{tip.hidden=true;};
 doc.addEventListener('mouseover',e=>{const n=e.target.closest&&e.target.closest('[data-tip]');if(n)show(n);});
 doc.addEventListener('mouseout',e=>{if(e.target.closest&&e.target.closest('[data-tip]'))hide();});
 doc.addEventListener('focusin',e=>{const n=e.target.closest&&e.target.closest('.tip[data-tip]');if(n)show(n);else hide();});
 doc.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('.tip'))e.preventDefault();});
 doc.addEventListener('keydown',e=>{if(e.key==='Escape')hide();});
 doc.addEventListener('scroll',hide,true);
}

// ---------------------------------------------------------------- dialogs
// One themed dialog for help, settings, confirmations and errors. No system message boxes.
let dialogDone=null;
function dialog({title,subtitle,body,actions,wide,onClose}={}){
 const box=byId('appDialog');if(!box)return Promise.resolve(null);
 if(box.open){finishDialog(null);}
 byId('dlgTitle').textContent=title||'';
 const sub=byId('dlgSubtitle');sub.textContent=subtitle||'';sub.hidden=!subtitle;
 const bodyHost=byId('dlgBody');bodyHost.replaceChildren(...[].concat(body||[]).map(n=>n.nodeType?n:el('p',{text:String(n)})));
 const actionHost=byId('dlgActions');actionHost.replaceChildren();
 box.classList.toggle('wide',!!wide);
 const list=actions&&actions.length?actions:[{label:'Close',kind:'primary',value:'close'}];
 const ctx={dialog:box,body:bodyHost,close:value=>finishDialog(value),setBusy,showError};
 let first=null;
 for(const action of list){
  const button=el('button',{type:'button',class:[action.kind||'',action.lead?'lead':''].join(' ').trim(),text:action.label});
  if(action.id)button.id=action.id;
  if(action.dataset)Object.assign(button.dataset,action.dataset);
  button.addEventListener('click',async()=>{
   if(action.run){
    let keep=false;
    try{setBusy(true,button,action.busyLabel);keep=(await action.run(ctx))===false;}
    catch(error){keep=true;showError(error&&error.message?error.message:String(error));}
    finally{if(box.open)setBusy(false,button);}
    if(keep)return;
   }
   finishDialog(action.value!==undefined?action.value:action.label);
  });
  actionHost.append(button);
  if(action.kind==='primary'&&!first)first=button;
 }
 function setBusy(on,button,label){
  for(const b of actionHost.querySelectorAll('button'))b.disabled=!!on;
  if(button){if(on){button.dataset.label=button.textContent;if(label)button.textContent=label;}else if(button.dataset.label){button.textContent=button.dataset.label;delete button.dataset.label;}}
 }
 function showError(message){
  let alert=bodyHost.querySelector('.dlg-alert');
  if(!message){if(alert)alert.remove();return;}
  if(!alert){alert=el('p',{class:'dlg-alert',role:'alert'});bodyHost.prepend(alert);}
  alert.textContent=message;
 }
 return new Promise(resolve=>{
  dialogDone={resolve,onClose};
  box.showModal();
  bodyHost.scrollTop=0;
  (first||actionHost.querySelector('button')).focus();
 });
}
function finishDialog(value){
 const box=byId('appDialog'),done=dialogDone;dialogDone=null;
 if(box&&box.open)box.close();
 if(done){if(done.onClose)try{done.onClose(value);}catch(_){}done.resolve(value);}
}
function bindDialog(){
 const box=byId('appDialog');if(!box)return;
 box.addEventListener('cancel',e=>{e.preventDefault();const busy=[...byId('dlgActions').querySelectorAll('button')].some(b=>b.disabled&&b.dataset.label);if(!busy)finishDialog(null);});
 box.addEventListener('click',e=>{if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.dispatchEvent(new Event('cancel',{cancelable:true}));}});
}

// Click-to-copy line with a per-item "Copied" indicator; retries a busy clipboard.
function copyLine(text,label){
 const line=el('div',{class:'copy',role:'button',tabIndex:0,title:'Copy',ariaLabel:(label?label+': ':'')+text+'. Select to copy.'},el('span',{text}),el('em',{'aria-live':'polite'}));
 const flag=line.querySelector('em');
 const copy=async()=>{
  for(let attempt=0;attempt<3;attempt++){
   try{await navigator.clipboard.writeText(text);flag.textContent='Copied';setTimeout(()=>{flag.textContent='';},1600);return;}
   catch(_){await new Promise(r=>setTimeout(r,120*(attempt+1)));}
  }
  flag.textContent='Copy failed';
 };
 line.addEventListener('click',copy);
 line.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();copy();}});
 return line;
}

// ---------------------------------------------------------------- help and settings
const KEYS=[
 ['Left drag','Use the selected tool: Rotate or Pan'],
 ['Right, middle or Shift drag','Pan the view'],
 ['Wheel, + or -','Zoom'],
 ['Arrow keys','Pan while the 3D view has focus'],
 ['F or 0','Fit the model to the view'],
 ['R / P','Rotate or Pan tool'],
 ['O','Switch Ortho and Perspective camera'],
 ['Escape','Restore an expanded viewer, or close a dialog'],
 ['F1','Open this help']
];
function keyCell(text){const cell=el('td');text.split(/(, | or | \/ )/).forEach(part=>{if(/^(, | or | \/ )$/.test(part))cell.append(part);else cell.append(el('kbd',{text:part}));});return cell;}
function showHelp(){
 const steps=el('ol',{},
  el('li',{text:'Pick a frame style at the top of the settings.'}),
  el('li',{text:'On Panel, choose the panel size and finished thickness.'}),
  el('li',{text:'On Frame, set the border, display orientation, stand and fit.'}),
  el('li',{text:'On Printer, enter your bed size and margins. Large models split into joined sections that fit.'}),
  el('li',{text:'Choose STEP, STL or 3MF and select Export. Print the fit test files before a complete model.'})
 );
 const keys=el('table',{class:'keys'},el('tbody',{},KEYS.map(([k,v])=>el('tr',{},keyCell(k),el('td',{text:v})))));
 return dialog({title:'How to use Frame Builder',subtitle:'Design a printable frame and UV base, check it in 3D, then export.',wide:true,
  body:[el('h3',{text:'Steps'}),steps,el('h3',{text:'In the 3D view'}),keys,el('p',{class:'muted',text:'Your settings are saved automatically and come back next time. The Assembly tab under the viewer has the full print and assembly guide.'})],
  actions:[{label:'Assembly guide',kind:'ghost',lead:true,value:'assembly',run:()=>{finishDialog('assembly');if(typeof window.showDetail==='function')window.showDetail('Assembly',true);return false;}},{label:'Close',kind:'primary',value:'close'}]});
}
function themeChoice(){const g=choiceGroup(THEMES.map(t=>[t,THEME_NAMES[t]]),currentTheme(),t=>applyTheme(t,true),'Theme');g.setAttribute('data-theme-choice','');return g;}
function settingsGroup(title,headExtra,...content){
 return el('section',{class:'settingsgroup'},el('div',{class:'grouphead'},el('h3',{text:title}),headExtra||null),...content);
}
function renderSettingsBody(){
 const groups=[
  settingsGroup('Appearance',null,el('div',{class:'settingrow'},el('span',{text:'Theme'}),themeChoice()))
 ];
 for(const section of settingsSections){try{const node=section.render();if(node)groups.push(node);}catch(_){}}
 groups.push(settingsGroup('Model',null,el('div',{class:'settingrow'},el('span',{class:'muted',text:'Your model and printer settings are saved automatically..'}),el('button',{type:'button',class:'small',id:'resetModelButton',text:'Reset model',onclick:confirmModelReset}))));
 groups.push(settingsGroup('Layout',null,el('div',{class:'settingrow'},el('span',{class:'muted',text:'Restore the default sidebar and details sizes. The model does not change.'}),el('button',{type:'button',class:'small',text:'Reset layout',onclick:()=>{const b=byId('resetLayout');if(b)b.click();}}))));
 return groups;
}
function confirmModelReset(){
 return dialog({title:'Reset the model?',subtitle:'This cannot be undone',body:['Every panel, frame and printer setting goes back to its default. Your theme, layout and imported printer project are kept.'],
  actions:[{label:'Cancel',value:'cancel'},{label:'Reset model',kind:'primary',id:'confirmModelReset',value:'reset',run:()=>{resetModelSettings();}}]});
}
function showSettings(){
 settingsDialogOpen=true;
 const result=dialog({title:'Settings',subtitle:'Appearance, app updates, model and layout.',wide:true,body:renderSettingsBody(),actions:[{label:'Close',kind:'primary',value:'close'}],onClose:()=>{settingsDialogOpen=false;}});
 for(const group of byId('dlgBody').querySelectorAll('[data-theme-choice]'))syncChoiceGroup(group,currentTheme());
 return result;
}
// Desktop builds add their own sections (App updates). Sections re-render in place
// while Settings is open; open expanders and the focused control are kept.
function registerSettingsSection(section){settingsSections.push(section);return {refresh:()=>refreshSettings()};}
function refreshSettings(){
 if(!settingsDialogOpen)return;
 const body=byId('dlgBody');if(!body)return;
 const openIds=[...body.querySelectorAll('details[id][open]')].map(d=>d.id);
 const focusId=doc.activeElement&&body.contains(doc.activeElement)?doc.activeElement.id:'';
 const scroll=body.scrollTop;
 body.replaceChildren(...renderSettingsBody());
 for(const id of openIds){const d=byId(id);if(d)d.open=true;}
 if(focusId){const f=byId(focusId);if(f&&!f.disabled)f.focus({preventScroll:true});}
 body.scrollTop=scroll;
}

// ---------------------------------------------------------------- start
function start(){
 for(const select of doc.querySelectorAll('select[data-segmented]'))enhanceSelect(select);
 for(const input of doc.querySelectorAll('.settingsscroll input[type=number]'))enhanceNumber(input);
 bindTooltips();bindDialog();
 const help=byId('helpButton');if(help)help.onclick=()=>showHelp();
 const gear=byId('settingsButton');if(gear)gear.onclick=()=>showSettings();
 const theme=byId('themeButton');if(theme)theme.onclick=cycleTheme;
 doc.addEventListener('keydown',e=>{if(e.key==='F1'){e.preventDefault();if(!byId('appDialog').open)showHelp();}});
 applyTheme(storedTheme(),false);
}
window.FrameUI=Object.freeze({el,dialog,closeDialog:finishDialog,copyLine,tipButton,showHelp,showSettings,registerSettingsSection,refreshSettings,settingsGroup,isDark,currentTheme,applyTheme});
start();
})();
