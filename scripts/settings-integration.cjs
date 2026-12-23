'use strict';
const assert=require('node:assert/strict');

// Run against a real browser/Electron renderer. Model settings must survive a reload,
// and settings that no longer produce a valid model must not stop the app from opening.
module.exports=async function settingsIntegration(evaluate,waitFor,reload){
 const checks=[],key="'frame-builder.model-settings.v1'";
 const ready=(style,w)=>waitFor(()=>evaluate(`Boolean(window.CanvasFrameViewer&&!window.beforeReload&&CanvasFrameViewer.getState().status==='ready'&&CanvasFrameViewer.getState().params.frameStyle===${JSON.stringify(style)}&&CanvasFrameViewer.getState().params.w===${w})`).catch(()=>false),'model '+style+' '+w);
 const restart=async()=>{await evaluate('window.beforeReload=true');await reload();};
 const values="JSON.stringify(Object.fromEntries(savedControls.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value])))";
 await evaluate('resetModelSettings()');await ready('light',203.2);
 const defaults=await evaluate(values);
 await evaluate(`$('frameStyle').value='borderless';$('preset').value='279.4,355.6';$('w').value='279.4';$('h').value='355.6';$('t').value='4';$('bedPreset').value='custom';$('bedX').value='300';$('bedY').value='310';$('customMargins').checked=true;$('marginLeft').value='9';$('frameSpringsEnabled').checked=false;update()`);
 await ready('borderless',279.4);
 const edited=await evaluate(values);assert.notEqual(edited,defaults);
 await restart();await ready('borderless',279.4);
 assert.equal(await evaluate(values),edited);
 checks.push({name:'model and printer settings survive a reload',passed:true});
 // An unfinished edit is not saved, so the last valid model comes back.
 await evaluate("$('w').value='0';$('w').dispatchEvent(new Event('input'))");
 await waitFor(()=>evaluate("CanvasFrameViewer.getState().status==='invalid'"),'invalid edit');
 await restart();await ready('borderless',279.4);
 checks.push({name:'an invalid edit is never saved',passed:true});
 for(const bad of ['{"w":"5","h":"5"}','{broken','{"w":null,"frameStyle":"gone","bedX":""}']){
  await evaluate(`localStorage.setItem(${key},${JSON.stringify(bad)})`);
  await restart();await ready('light',203.2);
  assert.equal(await evaluate(values),defaults);
 }
 checks.push({name:'unusable saved settings fall back to the defaults',passed:true});
 return checks;
};
