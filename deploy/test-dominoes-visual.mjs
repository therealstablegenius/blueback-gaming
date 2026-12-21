// Optional browser fixture, using local practice points only.
// Run after build:casino with BASELINE_ASSET_DIR containing prior built assets.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const baseline=process.env.BASELINE_ASSET_DIR;
if(!baseline)throw Error('Set BASELINE_ASSET_DIR to prior built room.css, room.js and blueback3d.js');
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-setuid-sandbox']});
const out=resolve(process.env.EVIDENCE_DIR||'dominoes-visual-evidence');
await mkdir(out,{recursive:true});
const assets=['room.css','room.js','blueback3d.js'];
const hand='#game-area .cards .domino',board='#game-area .domino-chain .domino';
async function setup(name,viewport,mobile){
 const ctx=await b.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 try{
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|shader/i.test(m.text()))errors.push(m.text().slice(0,300))});
 for(const asset of assets)await page.route('**/'+asset,r=>r.fulfill({path:resolve(baseline,asset),contentType:asset.endsWith('.css')?'text/css':'text/javascript'}));
 await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.fallback():r.abort());
 const click=l=>mobile?l.tap():l.click();
 const ready=()=>page.waitForFunction(()=>document.body.classList.contains('focused')&&document.body.classList.contains('rendered')&&document.querySelector('#game-area .cards .domino'),null,{timeout:30000});
 await page.goto(origin+'/room?game=dominoes',{waitUntil:'domcontentloaded'});
 await click(page.locator('#solo-table'));await ready();
 const stats=()=>page.evaluate(()=>{
  const area=document.querySelector('#game-area'),ctrl=document.querySelector('#game-controls'),canvas=document.querySelector('.stage canvas'),rect=e=>e.getBoundingClientRect(),bar=rect(ctrl);
  const tiles=selector=>[...area.querySelectorAll(selector)].map(e=>{
   const r=rect(e),overlap=Math.max(0,Math.min(r.bottom,bar.bottom)-Math.max(r.top,bar.top))*Math.max(0,Math.min(r.right,bar.right)-Math.max(r.left,bar.left)),visible=Math.max(0,Math.min(r.bottom,innerHeight)-Math.max(0,r.top))*Math.max(0,Math.min(r.right,innerWidth)-Math.max(0,r.left));
   const name=e.getAttribute('aria-label'),values=name?name.match(/\d+/g).map(Number):[...e.children].map(x=>Number(x.textContent));
   const pips=[...e.querySelectorAll('.domino-half')].map(h=>[...h.querySelectorAll('.domino-pip')].map(p=>[(Number(p.style.gridRowStart)-1)*3+(Number(p.style.gridColumnStart)-1),p.getBoundingClientRect().width,p.getBoundingClientRect().height]));
   return {values,name,pips,pressed:e.getAttribute('aria-pressed'),disabled:e.disabled,width:r.width,height:r.height,visibleFraction:Math.max(0,visible-overlap)/(r.width*r.height)};
  });
  const gl=canvas?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');
  return {viewport:[innerWidth,innerHeight],canvas:[canvas?.width,canvas?.height],stageHeight:rect(document.querySelector('.stage')).height,hand:tiles('.cards .domino'),board:tiles('.domino-chain .domino'),barTop:bar.top,barBottom:bar.bottom,barPosition:getComputedStyle(ctrl).position,bodyWidth:document.documentElement.scrollWidth,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,gpu:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):'unavailable',controls:[...ctrl.querySelectorAll('button')].map(e=>[e.textContent,e.disabled])};
 });
 const before=await stats();
 await page.screenshot({path:out+'/before-'+name+'.jpg',type:'jpeg',quality:86});
 for(const asset of assets)await page.unroute('**/'+asset);
 const t=Date.now();await page.reload({waitUntil:'domcontentloaded'});await ready();
 const bootMs=Date.now()-t,afterInitial=await stats();
 if(viewport.height<650)await page.locator('#game-controls').scrollIntoViewIfNeeded();
 const after=await stats();
 await page.screenshot({path:out+'/after-'+name+'.jpg',type:'jpeg',quality:86});
 const values=s=>s.map(x=>x.values);
 assert.deepEqual(values(before.hand),values(after.hand));assert.deepEqual(values(before.board),values(after.board));
 assert.deepEqual(before.controls,after.controls);assert.equal(after.reduced,true);assert.ok(after.bodyWidth<=viewport.width);
 const layout=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
 const validate=ts=>{for(const tile of ts){assert.ok(tile.name?.startsWith('Domino '));assert.ok(tile.height>=44&&tile.width>=80);assert.deepEqual(tile.pips.map(ps=>ps.map(p=>p[0])),tile.values.map(n=>layout[n]));assert.ok(tile.pips.flat().every(p=>p[1]===7&&p[2]===7));}};
 validate(after.hand);validate(after.board);
 // Select the center visible 3D tile first: raycast must still drive the DOM.
 // Even counts use the left-of-center object; starting hand is seven.
 const stage=page.locator('.stage canvas');await stage.scrollIntoViewIfNeeded();
 const bounds=await stage.boundingBox();
 // The 3D stage draws the played chain in the upper band and the player's tray in the lower band;
 // click the centre of the tray row (tiles in the chain are not pickable).
 await page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height*0.76);
 assert.equal(await page.locator(hand+'[aria-pressed=true]').count(),1,'3D preview selection');
 const playLeft=page.getByRole('button',{name:'Play left',exact:true}),playRight=page.getByRole('button',{name:'Play right',exact:true});
 let picked=-1;
 for(let i=0;i<after.hand.length;i++){
  const tile=page.locator(hand).nth(i);
  if(mobile)await tile.tap();else await tile.press('Enter');
  assert.equal(await page.locator(hand+'[aria-pressed=true]').count(),1);
  assert.equal(await tile.getAttribute('aria-pressed'),'true');
  if(!mobile)assert.equal(await tile.evaluate(e=>e===document.activeElement),true,'keyboard focus restored after render');
  if(await playLeft.isEnabled()||await playRight.isEnabled()){picked=i;break}
 }
 assert.ok(picked>=0,'opening tile playable');
 await page.locator('#game-controls').scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/selected-'+name+'.jpg',type:'jpeg',quality:86});
 await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor();
 assert.equal(await playLeft.isDisabled(),true);assert.equal(await playRight.isDisabled(),true);
 await click(page.locator('#pause-game'));await page.locator('.pause-veil').waitFor({state:'detached'});
 // Existing pause/resume deliberately clears selections.
 const restored=page.locator(hand).nth(picked);
 if(mobile)await restored.tap();else await restored.press('Enter');
 const action=await playLeft.isEnabled()?playLeft:playRight;
 assert.equal(await action.isEnabled(),true);
 if(mobile)await action.tap();else await action.press('Enter');
 await page.waitForFunction(({hand,n})=>document.querySelectorAll(hand).length===n-1,{hand,n:after.hand.length},{timeout:15000});
 const result=await stats();
 assert.ok(result.board.length>=1);validate(result.hand);validate(result.board);assert.ok(result.board.every(t=>t.disabled));
 const played=after.hand[picked].values.slice().sort();assert.ok(result.board.some(x=>JSON.stringify(x.values.slice().sort())===JSON.stringify(played)));
 await page.locator('#game-area').scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/played-'+name+'.jpg',type:'jpeg',quality:86});
 console.log(JSON.stringify({name,before,afterInitial,after,bootMs,picked,result,errors,interaction:'3D raycast, keyboard/touch selection, pause/resume, one local practice placement'}));
 assert.deepEqual(errors,[]);
 }finally{await ctx.close()}
}
try{
 for(const [name,viewport,mobile] of [['desktop',{width:1363,height:936},false],['mobile',{width:390,height:844},true],['short-desktop',{width:960,height:540},false],['short-mobile',{width:320,height:568},true]]){
  if(process.env.VISUAL_CASE&&process.env.VISUAL_CASE!==name)continue;
  try{await setup(name,viewport,mobile)}catch(e){console.error(JSON.stringify({name,error:String(e),stack:e.stack}));process.exitCode=1}
 }
}finally{await b.close();server.close()}
