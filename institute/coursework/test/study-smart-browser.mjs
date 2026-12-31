// Generated static campus exact build. Public origin simulated; every request intercepted.
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {chromium} from 'playwright';
import {buildCampus} from '../build.mjs';
const out=mkdtempSync(join(tmpdir(),'bu-smart-browser-'));
mkdirSync(join(out,'casino-floor'));copyFileSync(new URL('../../../axiom0-casino/floor/practice.html',import.meta.url),join(out,'casino-floor/practice.html'));buildCampus(out);
const origin='https://bluebackgaming.com',root=origin+'/university-directory.html',route=id=>root+'#practice/YTH-201/calibration-'+id.toLowerCase();
const allowed=new Set(['university-directory.html','bu-campus.js','bu-campus.css','bu-study-pass.js','bu-study-view.js','bu-course-list.js']);
const keys={A:[1,3,0,2,1,3],B:[0,2,1,3,0,2]};
let browser;
async function context(opts={}){
 const ctx=await browser.newContext(opts),p=await ctx.newPage(),errors=[],blocked=[];
 p.on('pageerror',e=>errors.push(e.message));await ctx.route('**/*',async r=>{const u=new URL(r.request().url()),name=basename(u.pathname);if(u.origin!==origin||u.pathname!=='/'+name||!allowed.has(name)||r.request().method()!=='GET'||!existsSync(join(out,name))){blocked.push(u.href);return r.abort();}return r.fulfill({status:200,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html',body:readFileSync(join(out,name))});});
 return {ctx,p,errors,blocked};
}
async function clean(a){assert.deepEqual(a.errors,[]);assert.deepEqual(a.blocked,[]);assert.deepEqual(await a.p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);await a.ctx.close();}
const choose=async(p,a)=>{for(const [i,k] of a.entries())await p.locator('input[name="a'+i+'"][value="'+k+'"]').check();};
async function direct(p,id,pred=''){await p.goto(route(id));await p.locator('#smart-prediction').waitFor();assert.equal(await p.locator('#smart-questions').count(),0);await p.locator('[name=prediction]').selectOption(pred);await p.getByRole('button',{name:'Start six checks'}).click();await p.locator('#smart-questions').waitFor();assert.equal(await p.locator('[name=prediction]').count(),0);}
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const d=await context({viewport:{width:1180,height:820}}),p=d.p;
 await p.goto(root+'#practice');await p.waitForFunction(()=>document.querySelector('#practice-count')?.textContent.includes('67 of 67'));
 await p.locator('#practice-search').fill('YTH-201');await p.getByRole('link',{name:'Start practice'}).click();await p.getByRole('heading',{name:'Study Smart · predict, check and revise'}).waitFor();
 assert.equal(await p.locator('form[data-kind=public-practice] fieldset').count(),5);
 await p.getByRole('link',{name:'Start Study Smart Form A'}).click();await p.locator('#smart-prediction').waitFor();
 assert.equal(await p.locator('input[type=radio]').count(),0);await p.locator('[name=prediction]').selectOption('6');await p.getByRole('button',{name:'Start six checks'}).click();await p.locator('#smart-questions').waitFor();
 assert.match(await p.locator('.study-smart .focus').textContent(),/Predicted 6 of 6.*locked/);assert.equal(await p.locator('[name=prediction]').count(),0);
 assert.equal(await p.locator('#smart-questions fieldset').count(),6);assert.equal(await p.locator('#smart-questions input[type=radio]').count(),24);
 await p.locator('#smart-questions').evaluate(f=>f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));assert.match(await p.locator('#smart-answer-status').textContent(),/Complete all six/);
 await choose(p,[0,...keys.A.slice(1)]);await p.getByRole('button',{name:'Check six answers'}).click();await p.getByRole('heading',{name:'5 of 6 correct'}).waitFor();
 assert.match(await p.locator('.study-smart .focus').textContent(),/not yet met.*Predicted 6 of 6; observed 5 of 6.*Signed gap: \+1.*Absolute gap: 1/);
 assert.equal(await p.locator('main').evaluate(el=>el===document.activeElement),true);
 assert.equal(await p.locator('.study-smart section').filter({hasText:'Correct answer:'}).count(),6);
 for(let i=0;i<5;i++)await p.locator('[name=r'+i+']').selectOption(i===1?'1':'2');await p.getByRole('button',{name:'Check my rubric'}).click();assert.match(await p.locator('#smart-rubric-status').textContent(),/9 of 10.*Revise/);
 await p.locator('[name=r1]').selectOption('2');await p.getByRole('button',{name:'Check my rubric'}).click();assert.match(await p.locator('#smart-rubric-status').textContent(),/10 of 10.*target met/);
 await p.locator('#smart-retry').click();assert.equal(await p.locator('[name=prediction]').inputValue(),'');assert.equal(await p.locator('input[type=radio]').count(),0);
 await p.getByRole('button',{name:'Start six checks'}).click();await choose(p,keys.A);await p.getByRole('button',{name:'Check six answers'}).click();await p.getByRole('heading',{name:'6 of 6 correct'}).waitFor();assert.match(await p.locator('.study-smart .focus').textContent(),/Practice target met.*Prediction skipped/);
 await p.getByRole('link',{name:'Try Form B'}).click();await p.locator('#smart-prediction').waitFor();await p.locator('[name=prediction]').selectOption('4');await p.getByRole('button',{name:'Start six checks'}).click();await choose(p,keys.B);await p.getByRole('button',{name:'Check six answers'}).click();assert.match(await p.locator('.study-smart .focus').textContent(),/Signed gap: -2.*Absolute gap: 2/);
 await clean(d);console.log('PASS desktop: catalog starter preservation, prediction locked before questions, incomplete rejection, critical gate, all rationales, rubric, reset and both forms; no storage/network/page errors.');
 const m=await context({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),q=m.p;await q.goto(route('B'));await q.locator('#smart-prediction').waitFor();assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await q.locator('[name=prediction]').selectOption('5');await q.getByRole('button',{name:'Start six checks'}).tap();
 for(const [i,k] of keys.B.entries())await q.locator('input[name=a'+i+'][value="'+k+'"]').tap();
 await q.getByRole('button',{name:'Check six answers'}).tap();await q.getByRole('heading',{name:'6 of 6 correct'}).waitFor();assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await clean(m);console.log('PASS 390px mobile-emulated touch: direct link, six selections, result and no horizontal overflow.');
 const k=await context({viewport:{width:1000,height:720}}),r=k.p;await r.goto(route('A'));await r.locator('#smart-prediction').waitFor();
 await r.locator('[name=prediction]').focus();await r.keyboard.press('End');assert.equal(await r.locator('[name=prediction]').inputValue(),'6');await r.getByRole('button',{name:'Start six checks'}).focus();await r.keyboard.press('Enter');
 for(const [i,v] of keys.A.entries()){await r.locator('input[name=a'+i+'][value="'+v+'"]').focus();await r.keyboard.press('Space');}
 await r.getByRole('button',{name:'Check six answers'}).focus();await r.keyboard.press('Enter');await r.getByRole('heading',{name:'6 of 6 correct'}).waitFor();assert.match(await r.locator('.focus').textContent(),/Signed gap: 0/);
 await r.locator('#smart-retry').click();await r.getByRole('button',{name:'Start six checks'}).click();await r.locator('input[name=a0][value="1"]').check();await r.locator('#smart-abandon').click();assert.equal(await r.locator('input[type=radio]').count(),0);assert.equal(await r.locator('[name=prediction]').inputValue(),'');
 await clean(k);console.log('PASS keyboard: native prediction, radio and submit, zero gap, abandon resets state and focus.');
 const s=await context(),n=s.p;
 await s.ctx.addInitScript(()=>{
  window.smartVoices=[];window.smartSpoken=[];window.smartCancel=0;
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.smartVoices,speak:u=>{window.smartSpoken.push(u.voice?.name);u.onend?.();},cancel:()=>{window.smartCancel++;}}});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
 });
 await n.goto(route('A'));await n.locator('#smart-prediction').waitFor();
 const play=n.getByRole('button',{name:'Read aloud'}),status=n.locator('[data-smart-audio-status]');
 await play.click();assert.match(await status.textContent(),/No local English/);assert.deepEqual(await n.evaluate(()=>window.smartSpoken),[]);
 await n.evaluate(()=>window.smartVoices.push({name:'remote',localService:false,lang:'en-US'}));await play.click();assert.match(await status.textContent(),/No local English/);
 await n.evaluate(()=>window.smartVoices.push({name:'local',localService:true,lang:'en-US'}));await play.click();assert.deepEqual(await n.evaluate(()=>window.smartSpoken),['local']);await n.getByRole('button',{name:'Stop narration'}).click();assert.match(await status.textContent(),/Narration stopped/);
 await n.getByRole('button',{name:'Start six checks'}).click();await n.locator('#smart-questions').waitFor();
 await n.locator('fieldset').first().getByRole('button',{name:'Read aloud'}).click();assert.deepEqual(await n.evaluate(()=>window.smartSpoken),['local','local']);
 // Simulate a cached-page lifecycle; returned question view must restart, not allow stale scoring.
 await n.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await n.locator('#smart-prediction').waitFor();assert.equal(await n.locator('#smart-questions').count(),0);assert.equal(await n.locator('[name=prediction]').inputValue(),'');
 await n.locator('nav a[href="#practice"]').click();await n.locator('#practice-search').waitFor();assert.equal(await n.locator('#smart-questions').count(),0);
 await clean(s);console.log('PASS mocked speech: no/remote-only voice rejected, local voice used, stop and route cleanup; actual audible output unverified.');
}finally{await browser?.close();rmSync(out,{recursive:true,force:true});}
