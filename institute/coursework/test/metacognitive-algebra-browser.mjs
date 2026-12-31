// Isolated Chromium browser checks for the exact generated school campus.
// All requests are intercepted; the public hostname is simulated locally, never contacted.
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {chromium} from 'playwright';
import {buildCampus} from '../build.mjs';
import {publicPractice} from '../public-practice.mjs';
const out=mkdtempSync(join(tmpdir(),'bu-algebra-browser-'));
mkdirSync(join(out,'casino-floor'));copyFileSync(new URL('../../../axiom0-casino/floor/practice.html',import.meta.url),join(out,'casino-floor/practice.html'));
buildCampus(out);
const origin='https://bluebackgaming.com',root=origin+'/university-directory.html';
const allowed=new Set(['university-directory.html','bu-campus.js','bu-campus.css','bu-study-pass.js','bu-study-view.js','bu-course-list.js']);
const keys={A:[2,0,3,1,2,0],B:[1,3,0,2,1,3]};
let browser;
async function getPage(opts={}){
 const context=await browser.newContext(opts),page=await context.newPage(),errors=[],blocked=[];
 page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',async route=>{
  const url=new URL(route.request().url()),name=basename(url.pathname);
  if(url.origin!==origin||url.pathname!=='/'+name||!allowed.has(name)||route.request().method()!=='GET'||!existsSync(join(out,name))){blocked.push(url.href);return route.abort();}
  return route.fulfill({status:200,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html',body:readFileSync(join(out,name))});
 });
 return {context,page,errors,blocked};
}
const choose=async (page,answers)=>{for(const [i,a] of answers.entries())await page.locator('input[name="a'+i+'"][value="'+a+'"]').check();};
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const d=await getPage({viewport:{width:1180,height:820}}),p=d.page;
 await p.goto(root+'#practice');
 await p.waitForFunction(()=>document.querySelector('#practice-count')?.textContent.includes('67 of 67'));
 await p.locator('#practice-search').fill('XCR-201');await p.getByRole('link',{name:'Start practice'}).click();
 await p.getByRole('heading',{name:'Deep practice · diagnose, solve and verify'}).waitFor();
 assert.equal(await p.locator('form[data-kind="public-practice"] fieldset').count(),5);
 await p.getByRole('link',{name:'Start Form A'}).click();
 await p.getByRole('heading',{name:'Metacognitive algebra · Form A'}).waitFor();
 assert.equal(await p.locator('form[data-kind="algebra-practice"] fieldset').count(),6);
 assert.equal(await p.locator('form[data-kind="algebra-practice"] input[type="radio"]').count(),24);
 // Native validity first, then explicitly exercise the JS fail-closed handler.
 await p.getByRole('button',{name:'Check this attempt'}).click();
 assert.equal(await p.locator('form[data-kind="algebra-practice"]').count(),1);
 await p.locator('form[data-kind="algebra-practice"]').evaluate(f=>f.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
 assert.match(await p.locator('#feedback').textContent(),/Complete all six/);
 await p.locator('select[name="prediction"]').selectOption('6');const miss=[0,...keys.A.slice(1)];await choose(p,miss);
 await p.getByRole('button',{name:'Check this attempt'}).click();
 await p.getByRole('heading',{name:'5 of 6 correct'}).waitFor();assert.match(await p.locator('.focus').textContent(),/target not yet met.*critical checks/);
 assert.match(await p.locator('.focus').textContent(),/Predicted 6 of 6; observed 5 of 6/);
 assert.equal(await p.locator('main').evaluate(el=>el===document.activeElement),true);
 for(let i=0;i<5;i++)await p.locator('select[name="r'+i+'"]').selectOption(i===1?'1':'2');
 await p.getByRole('button',{name:'Check my rubric'}).click();assert.match(await p.locator('#algebra-capstone-result').textContent(),/9 of 10.*revise/);
 await p.locator('select[name="r1"]').selectOption('2');await p.getByRole('button',{name:'Check my rubric'}).click();assert.match(await p.locator('#algebra-capstone-result').textContent(),/10 of 10.*target met/);
 await p.getByRole('button',{name:'Retry Form A'}).click();
 assert.equal(await p.locator('input[type=radio]:checked').count(),0);
 assert.equal(await p.locator('select[name="prediction"]').inputValue(),'');
 await choose(p,keys.A);await p.getByRole('button',{name:'Check this attempt'}).click();
 await p.getByRole('heading',{name:'6 of 6 correct'}).waitFor();assert.match(await p.locator('.focus').textContent(),/Practice target met/);
 assert.match(await p.locator('.focus').textContent(),/skipped the optional prediction/);
 await p.getByRole('link',{name:'Try Form B'}).click();await p.getByRole('heading',{name:'Metacognitive algebra · Form B'}).waitFor();
 await p.locator('select[name="prediction"]').selectOption('5');await choose(p,keys.B);
 await p.getByRole('button',{name:'Check this attempt'}).click();await p.getByRole('heading',{name:'6 of 6 correct'}).waitFor();
 assert.match(await p.locator('.focus').textContent(),/Practice target met/);
 await p.getByRole('link',{name:'Return to starter checks'}).click();
 await p.getByRole('heading',{name:'Deep practice · diagnose, solve and verify'}).waitFor();
 const old=publicPractice['XCR-201'];for(const [i,item] of old.entries())await p.locator('input[name="q'+i+'"][value="'+item.a+'"]').check();
 await p.locator('select[name="confidence"]').selectOption('5');
 await p.getByRole('button',{name:'Check practice answers'}).click();await p.getByRole('heading',{name:'100% · 5 of 5'}).waitFor();
 assert.deepEqual(await p.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);
 assert.deepEqual(d.errors,[]);assert.deepEqual(d.blocked,[]);await d.context.close();
 console.log('PASS desktop: 67-course navigation, unchanged XCR-201 starter, deep A/B, incomplete rejection, critical mastery, prediction, rubric, retry reset, no API/storage/network writes.');
 const m=await getPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),q=m.page;
 await q.goto(root+'#practice/XCR-201/deep-a');await q.getByRole('heading',{name:'Metacognitive algebra · Form A'}).waitFor();
 assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 await q.getByRole('button',{name:'Read aloud'}).first().tap();await q.getByRole('button',{name:'Stop narration'}).first().tap();
 assert.match(await q.locator('[data-algebra-audio-status]').first().textContent(),/Narration stopped|Speech is unavailable/);
 for(const [i,a] of keys.A.entries())await q.locator('input[name="a'+i+'"][value="'+a+'"]').tap();
 await q.getByRole('button',{name:'Check this attempt'}).tap();
 await q.getByRole('heading',{name:'6 of 6 correct'}).waitFor();assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
 assert.deepEqual(await q.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);assert.deepEqual(m.errors,[]);assert.deepEqual(m.blocked,[]);await m.context.close();
 console.log('PASS 390px touch-emulated: controls, no overflow, six selections, narration stop/fallback and result; physical-device audio is not asserted.');
 const k=await getPage(),r=k.page;
 await r.goto(root+'#practice/XCR-201/deep-b');await r.getByRole('heading',{name:'Metacognitive algebra · Form B'}).waitFor();
 await r.locator('select[name=prediction]').focus();await r.keyboard.press('ArrowDown');await r.keyboard.press('Enter');
 for(const [i,a] of keys.B.entries()){const input=r.locator('input[name="a'+i+'"][value="'+a+'"]');await input.focus();await r.keyboard.press('Space');assert(await input.isChecked());}
 const submit=r.getByRole('button',{name:'Check this attempt'});await submit.focus();await r.keyboard.press('Enter');await r.getByRole('heading',{name:'6 of 6 correct'}).waitFor();
 assert.equal(await r.locator('main').evaluate(el=>el===document.activeElement),true);assert.deepEqual(k.errors,[]);assert.deepEqual(k.blocked,[]);await k.context.close();
 console.log('PASS keyboard: native select, six radio selections, submit and result focus. Full WCAG/screen-reader audit not asserted.');
 // A restricted root allowlist matching the existing campus route is sufficient.
 assert(!existsSync(join(out,'bu-algebra-practice.js')));
 const direct=await getPage(),v=direct.page;
 await v.goto(root+'#practice/XCR-201/deep-a');
 await v.getByRole('heading',{name:'Metacognitive algebra · Form A'}).waitFor();
 await choose(v,keys.A);await v.getByRole('button',{name:'Check this attempt'}).click();await v.getByRole('heading',{name:'6 of 6 correct'}).waitFor();
 assert.deepEqual(direct.errors,[]);assert.deepEqual(direct.blocked,[]);await direct.context.close();
 console.log('PASS direct deep link using existing root asset allowlist only; no extra module or server route needed.');
}finally{await browser?.close();rmSync(out,{recursive:true,force:true});}
