import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {chromium} from 'playwright';
import {handle} from '../worker.mjs';
const prod=process.env.SIMULATOR_ORIGIN;
const origin=prod||'https://bluebackgaming.com';
const base=origin+'/blueback-university/';
const root=resolve('dist-school-preview');
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html','.wasm':'application/wasm','.json':'application/json','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.webp':'image/webp'};
const env={ASSETS:{async fetch(req){
  const path=resolve(root,'.'+new URL(req.url).pathname);
  assert(path.startsWith(root+sep));
  try{return new Response(await readFile(path),{headers:{'content-type':types[extname(path)]||'application/octet-stream'}});}
  catch{return new Response('missing',{status:404});}
}}};
const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const ctx=await browser.newContext({viewport:{width:1250,height:850}});
 if(!prod)await ctx.route('**/*',async route=>{
   const r=route.request();if(new URL(r.url()).origin!==origin)return route.abort();
   const res=await handle(new Request(r.url(),{method:r.method()}),env,async()=>new Response('outside school',{status:404}));
   await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
 });
 await ctx.addInitScript(()=>{
   window.lines=[];
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(s){this.text=s;}}});
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{
     getVoices:()=>[{lang:'en-US',localService:false},{lang:'en-US',localService:true}],
     cancel(){},speak(u){if(!u.voice?.localService)throw Error('Not a local voice');window.lines.push(u.text);u.onstart?.();u.onend?.();}
   }});
 });
 const p=await ctx.newPage(), errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(p.url(),e.message);});
 p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base)){errors.push(r.status()+' '+r.url());console.error(errors.at(-1));}});
 p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))errors.push('unexpected write '+r.url());});
 const go=async path=>{
   const r=await p.goto(base+path,{waitUntil:'domcontentloaded',timeout:45000});
   if(r)assert.equal(r.status(),200,path);else assert.equal(p.url(),base+path);await p.locator('.bu-listen button').first().waitFor({timeout:15000});
   assert.deepEqual(errors,[],path+' '+errors.join());
 };
 const narrate=async()=>p.locator('.bu-listen button').first().click();
 const heard=async id=>p.waitForFunction(id=>{
   const s=document.getElementById(id)?.textContent?.trim().split(/\s+/).slice(0,3).join(' ');
   return !!s&&window.lines.join(' ').includes(s);
 },id,{timeout:10000});
 await p.goto(origin+'/simulation-lab/');
 assert.equal(await p.locator('#medical a').count(),14);
 await p.locator('#medical a[href="/blueback-university/"]').click();
 await p.waitForURL(base);
 assert.equal(await p.locator('main .list section').count(),6);
 await p.setViewportSize({width:390,height:844});
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await p.locator('a[href="./ekg.html#monitor"]').click();await p.locator('#tab-monitor[aria-selected=true]').waitFor();
 assert.equal(await p.locator('#ekg-mode-select option').count(),4);
 await narrate();await heard('ekg-cue');
 assert(await p.evaluate(()=>window.lines.join(' ').includes('Check pulse')));
 await p.evaluate(()=>window.lines=[]);await p.locator('#ekg-start-btn').click();
 await p.locator('[data-action=check_pulse]:enabled').waitFor();await heard('ekg-cue');
 await p.locator('[data-action=check_pulse]').click();
 await p.locator('[data-action=keep_watching]').click();await p.locator('#ekg-debrief').waitFor();await heard('reason');
 await narrate();assert.equal(await p.locator('.bu-listen button').first().getAttribute('aria-pressed'),'false');
 await p.locator('#tab-leads').click();await p.locator('#lgrade').waitFor();
 await go('ekg.html#troponin');await p.locator('#troponinContent').waitFor();
 console.log('PASS medical hub, mobile EKG, intervention and debrief, 12-lead and troponin, local speech events');
 await p.setViewportSize({width:1250,height:850});
 for(const [path,selector] of [
   ['health.html#blood','#bpane button'],['health.html#ems','#epane button'],['health.html#house','#hpane button'],
   ['surgery.html','#results a'],['surgery.html#chart/cabg','#run'],['howard.html?course=MED-140','#start'],
   ['anatomy.html','#interactive:enabled'],['operating-room.html','#instruments button'],
   ['surgery-3d.html?procedure=cabg','#steps li'],['surgery-focus.html','#steps li'],['cranial.html','#steps li']
 ]){
   await go(path);
   await p.locator(selector).first().waitFor({timeout:35000});
   if(path==='surgery.html#chart/cabg'){await p.locator('#run').click();await p.locator('#finish').click();await p.locator('#review[open]').waitFor();}
   if(path.startsWith('howard.')){await p.locator('#start').click();await p.locator('#options button').first().waitFor();await narrate();await heard('question');await narrate();}
   if(path==='anatomy.html')assert.match(await p.locator('#loaded').textContent(),/8 of 8/);
   assert.deepEqual(errors,[]);console.log('PASS',path);
 }
 for(const [n,btn] of [[9,'circulationToggle'],[13,'gasToggle']]){
   await p.goto(origin+'/simulation-lab/doctor-academy.html?mission='+n);
   await p.locator('#'+btn).click();assert.equal(await p.locator('#'+btn).getAttribute('aria-pressed'),'true');
   console.log('PASS Doctor Academy mission',n);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close();}
