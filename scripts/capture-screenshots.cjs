'use strict';
// Development-only. Supply Playwright and optionally PLAYWRIGHT_CHROMIUM_EXECUTABLE.
// Captures the README images from the real desktop page (app/index.html). The Settings shot
// uses a stand-in for the desktop bridge that reports the installed version as up to date.
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'playwright'):'playwright');
const root=path.resolve(__dirname,'..');
const version=require(path.join(root,'package.json')).version;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--enable-unsafe-swiftshader']});
 const errors=[];
 async function open(theme,bridge=false){
  const page=await browser.newPage({viewport:{width:1440,height:960}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(([t,v,b])=>{
   localStorage.setItem('frame-builder.theme',t);
   if(!b)return;
   const status={state:'current',info:{installedVersion:v,latestVersion:v},checkedAt:Date.now()-4*60000};
   window.CanvasFrameDesktop={onExportStatus(){},setTheme:()=>Promise.resolve(true),getUpdateStatus:()=>Promise.resolve(status),
    checkUpdate:()=>Promise.resolve(),downloadUpdate:()=>Promise.resolve(),installUpdate:()=>Promise.resolve(),openReleaseInfo:()=>Promise.resolve(true),onUpdateStatus:()=>()=>{}};
  },[theme,version,bridge]);
  await page.goto(pathToFileURL(path.join(root,'app/index.html')).href);
  await ready(page);
  return page;
 }
 const ready=page=>page.waitForFunction(()=>CanvasFrameViewer.getState().status==='ready',null,{timeout:120000});
 const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
 async function shot(page,name,target=page){await settle(page);await target.screenshot({path:path.join(root,'docs/images',name+'.png'),animations:'disabled'});console.log(name);}
 // Segmented choices drive hidden selects: click the visible button, as a person would.
 async function choose(page,id,value){await page.click(`.segmented[data-for="${id}"] [data-value="${value}"]`);await ready(page);}
 try{
  const page=await open('light');
  await shot(page,'hero');
  await choose(page,'frameStyle','original');await page.click('#loadView');await shot(page,'style-original-snap');
  await page.click('#loadView');await choose(page,'frameStyle','solid');await page.click('#loadView');await shot(page,'style-top-loading');
  await page.click('#loadView');await page.selectOption('#preset','279.4,355.6');await ready(page);await page.click('#tabFrame');
  await page.evaluate(()=>{$('explode').value='25';$('explode').dispatchEvent(new Event('input'));});await shot(page,'front-cover');
  await page.click('#resetAssemblyView');await page.click('#tabPanel');await page.selectOption('#preset','203.2,254');await ready(page);await choose(page,'frameStyle','borderless');await page.click('#detailAssemblyTab');
  for(let i=0;i<6;i++)await page.locator('#detailsResize').press('Shift+ArrowUp');
  await page.click('#detailAssemblyTab');await shot(page,'front-snap-borderless');
  await page.click('#detailsToggle');await choose(page,'frameStyle','light');await page.click('#tabFrame');await shot(page,'frame-settings');
  await page.click('#tabPanel');await page.selectOption('#preset','457.2,609.6');await ready(page);
  await page.evaluate(()=>{$('explode').value='20';$('explode').dispatchEvent(new Event('input'));});await shot(page,'large-panel-sections');
  await page.selectOption('#preset','203.2,254');await ready(page);await page.click('#detailPartsTab');
  await page.evaluate(()=>{$('explode').value='25';$('explode').dispatchEvent(new Event('input'));});await shot(page,'exploded-assembly');
  await page.selectOption('#partSelect','0');await shot(page,'inspect-part');
  await page.selectOption('#partSelect','all');await page.click('#resetAssemblyView');await page.click('#detailsToggle');
  const popupPromise=page.waitForEvent('popup');await page.click('#detachViewer');const popup=await popupPromise;
  await popup.waitForLoadState();await popup.setViewportSize({width:1100,height:800});await shot(popup,'detached-viewer');await popup.close();
  await page.waitForFunction(()=>CanvasFrameWorkspace.getState().mode==='embedded');
  await page.click('#tabPrinter');await shot(page,'printer-settings');
  await page.click('#openPrintPlates');await page.waitForFunction(()=>CanvasFramePrintPlates.getState().layout&&!CanvasFramePrintPlates.getState().working,null,{timeout:120000});await shot(page,'print-plates');
  await page.click('#moreExports');await shot(page,'export-options');
  await page.close();

  const dark=await open('dark',true);
  await choose(dark,'frameStyle','borderless');await shot(dark,'dark-theme');
  await dark.click('#settingsButton');await dark.waitForSelector('#appUpdatesSection');await shot(dark,'settings');
  await dark.keyboard.press('Escape');
  await dark.keyboard.press('F1');await dark.waitForSelector('#appDialog[open]');await shot(dark,'help');
  await dark.close();
  if(errors.length)throw Error(errors.join('\n'));
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
