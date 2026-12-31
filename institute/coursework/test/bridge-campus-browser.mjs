// Real isolated Chromium; all network intercepted. No production requests or learners.
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {chromium} from 'playwright';
import {buildCampus} from '../build.mjs';
const out=mkdtempSync(join(tmpdir(),'bu-bridge-browser-'));
mkdirSync(join(out,'casino-floor'));copyFileSync(new URL('../../../axiom0-casino/floor/practice.html',import.meta.url),join(out,'casino-floor/practice.html'));buildCampus(out);
const origin='https://bluebackgaming.com',root=origin+'/university-directory.html',bridge='#resources/YTH-310/bridge-evidence',practice='#practice/YTH-310/bridge-check';
const allowed=new Set(['university-directory.html','bu-campus.js','bu-campus.css','bu-study-pass.js','bu-study-view.js','bu-course-list.js']);
let browser;
async function open(width,touch=false){
 const context=await browser.newContext({viewport:{width,height:820},isMobile:touch,hasTouch:touch,reducedMotion:'reduce'}),page=await context.newPage(),errors=[],blocked=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{const u=new URL(r.request().url()),name=basename(u.pathname);if(u.origin!==origin||u.pathname!=='/'+name||!allowed.has(name)||r.request().method()!=='GET'||!existsSync(join(out,name))){blocked.push(u.href);return r.abort();}return r.fulfill({status:200,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html',body:readFileSync(join(out,name))});});
 return {context,page,errors,blocked};
}
const shadow=p=>p.locator('#bridge-replay-host');
const ctrl=(p,id)=>shadow(p).locator('#'+id);
const focusId=p=>p.evaluate(()=>document.querySelector('#bridge-replay-host').shadowRoot.activeElement?.id);
const widthOK=async p=>{
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'page overflow');
 assert(await shadow(p).evaluate(host=>{const w=host.shadowRoot.querySelector('.bridge-inner');return w.scrollWidth<=w.clientWidth+2}),'shadow overflow');
};
async function cleanup(o){assert.deepEqual(o.errors,[]);assert.deepEqual(o.blocked,[]);assert.deepEqual(await o.page.evaluate(()=>[Object.keys(localStorage),Object.keys(sessionStorage)]),[[],[]]);await o.context.close();}
const cases=[['flat',1,4],['flat',2,5],['flat',3,6],['folded',1,8],['folded',2,8],['folded',3,11]];
async function run(p,method='click'){
 const act=async id=>{const el=ctrl(p,id);if(method==='keyboard'){await el.focus();await p.keyboard.press('Enter');}else await el[method]();};
 for(const [shape,trial,expected] of cases){
  await ctrl(p,'shape').selectOption(shape);await ctrl(p,'trial').selectOption(String(trial));await act('selectTrial');assert.equal(await focusId(p),'paper');
  await ctrl(p,'paper').selectOption('same-sheet');await ctrl(p,'gap').selectOption('10');await ctrl(p,'placement').selectOption('center');await act('begin');assert.equal(await focusId(p),'add');
  for(let i=0;i<expected;i++)await act('add');
  assert.equal(await ctrl(p,'tokens').locator('.counter').count(),expected);assert.equal(await focusId(p),'record');assert(await ctrl(p,'add').isDisabled());await act('record');
 }
 assert.match(await ctrl(p,'progress').textContent(),/6 of 6/);
 assert.deepEqual(await ctrl(p,'ledger').locator('tr').allTextContents(),['Flat14','Flat25','Flat36','Folded18','Folded28','Folded311']);
 assert.equal(await focusId(p),'reference');await act('reference');assert.match(await ctrl(p,'results').textContent(),/15 ÷ 3 = 5 counters; range 6 − 4 = 2 counters.*27 ÷ 3 = 9 counters; range 11 − 8 = 3 counters.*Difference in means: 4 counters/);
}
async function practiceCheck(p,keys){for(let i=0;i<keys.length;i++)await p.locator('input[name=bt'+i+'][value="'+keys[i]+'"]').check();await p.getByRole('button',{name:'Check transfer answers'}).click();}
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 const d=await open(1200),p=d.page;
 await p.goto(root+'#course/YTH-310');await p.getByRole('link',{name:'Bridge evidence lesson'}).click();await ctrl(p,'selectTrial').waitFor();assert.equal(await p.locator('input[type=radio]').count(),0);
 await ctrl(p,'selectTrial').click();await ctrl(p,'paper').selectOption('different-sheet');await ctrl(p,'gap').selectOption('10');await ctrl(p,'placement').selectOption('center');await ctrl(p,'begin').click();assert.match(await ctrl(p,'status').textContent(),/no result for a different setup/);assert(await ctrl(p,'add').isDisabled());await ctrl(p,'discard').click();
 assert(await ctrl(p,'reference').isDisabled());await run(p,'keyboard');
 await widthOK(p);await p.getByRole('link',{name:'Open separate formative check and capstone'}).click();
 await p.locator('form[data-kind=bridge-transfer]').waitFor();assert.equal(await p.locator('form[data-kind=bridge-transfer] fieldset').count(),7);assert.equal(await p.locator('#bridge-replay-host').count(),0);
 await practiceCheck(p,[1,3,2,0,1,0,2]);assert.match(await p.locator('#bridge-practice').textContent(),/6 of 7 correct.*target not met/);
 await p.getByRole('button',{name:'Retry transfer practice'}).click();assert.equal(await p.locator('[name^=bt]:checked').count(),0);
 await practiceCheck(p,[1,3,2,0,1,1,2]);assert.match(await p.locator('#bridge-practice').textContent(),/7 of 7 correct.*target met/);
 for(let i=0;i<5;i++)await p.locator('[name=br'+i+']').selectOption(i===3?'1':'2');await p.getByRole('button',{name:'Check capstone self-review'}).click();assert.match(await p.locator('#bridge-rubric-status').textContent(),/9 of 10.*Revise/);
 await p.locator('[name=br3]').selectOption('2');await p.getByRole('button',{name:'Check capstone self-review'}).click();assert.match(await p.locator('#bridge-rubric-status').textContent(),/10 of 10.*target met/);
 await p.getByRole('link',{name:'Return to five starter checks'}).click();await p.locator('form[data-kind=public-practice]').waitFor();assert.equal(await p.locator('form[data-kind=public-practice] fieldset').count(),5);
 await p.getByRole('link',{name:'Open bridge evidence lesson'}).click();assert.match(await ctrl(p,'progress').textContent(),/0 of 6/);await cleanup(d);
 console.log('PASS desktop keyboard: course entry, blocked unmatched setup, all 6 trials/focus/3D counter DOM, reference math, separate 7-item critical gate, retry and rubric, original starter retained, route reset.');
 for(const width of [320,390]){
  const o=await open(width,true),q=o.page;await q.goto(root+bridge);await ctrl(q,'selectTrial').waitFor();await widthOK(q);
  // All data is available without speech or visual interpretation; no auto-play.
  assert.match(await ctrl(q,'transcript').textContent(),/not real bridge tests/);
  await run(q,'tap');await widthOK(q);
  await ctrl(q,'reset').tap();assert.match(await ctrl(q,'progress').textContent(),/0 of 6/);
  assert.match(await ctrl(q,'voiceStatus').textContent(),/voice available|voice.*available.*transcript|transcript/);
  await q.getByRole('link',{name:'Open separate formative check and capstone'}).tap();assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await cleanup(o);
  console.log('PASS '+width+'px touch emulation + reduced motion: complete replay, exact counters, table, reset, separate check and reflow; no physical-device/audio assertion.');
 }
}finally{await browser?.close();rmSync(out,{recursive:true,force:true});}
