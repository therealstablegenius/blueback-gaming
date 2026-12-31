// Isolated, real Chromium QA. Fixtures are exact repository sources and campus build.
// No production requests, real learner data, or registrar calls.
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,copyFileSync,readFileSync,writeFileSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,basename} from 'node:path';
import {chromium} from 'playwright';
import {buildCampus} from '../build.mjs';
import {publicPractice} from '../public-practice.mjs';
import {patchSchoolLanding} from '../../../school-simulators/worker.mjs';
const out=mkdtempSync(join(tmpdir(),'bu-campus-navigation-'));
mkdirSync(join(out,'casino-floor'));
for(const f of ['practice.html','institute.html','institute.js','institute.css','institute-catalog.js','narrator.js','sexchun8.js','sexchun8.css','bb-music.js','sexchun8-lines.js'])
 copyFileSync(new URL('../../../axiom0-casino/floor/'+f,import.meta.url),join(out,'casino-floor',f));
// Model the actual school-only landing overlay, preserving the real optional
// narrator and directory-only radio scripts. Media playback is out of scope.
const landing=join(out,'casino-floor/institute.html');
writeFileSync(landing,patchSchoolLanding(readFileSync(landing,'utf8')));
mkdirSync(join(out,'blueback-university'));
copyFileSync(new URL('../../../school-simulators/medical/college.css',import.meta.url),join(out,'blueback-university/college.css'));
buildCampus(out);
const origin='https://bluebackgaming.com',campus=origin+'/university-directory.html',career='#resources/CORE-140/spreadsheet';
const allowed=new Set(['university-directory.html','bu-campus.js','bu-campus.css','bu-study-pass.js','bu-study-view.js','bu-course-list.js',
 'casino-floor/institute.html','casino-floor/institute.css','casino-floor/institute.js','casino-floor/institute-catalog.js',
 'casino-floor/narrator.js','casino-floor/sexchun8.js','casino-floor/sexchun8.css','casino-floor/bb-music.js','casino-floor/sexchun8-lines.js','blueback-university/college.css']);
let browser;
async function open(opts={}){
 const context=await browser.newContext(opts),page=await context.newPage(),errors=[],blocked=[],requests=[],unverifiedMedia=[];
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('**/*',async r=>{
  const req=r.request(),u=new URL(req.url()),name=u.pathname.slice(1);
  if(u.origin!==origin||req.method()!=='GET'){blocked.push(req.method()+' '+u.href);return r.abort();}
  // Landing media not involved in navigation; deliberately do not fetch/validate it.
  if(['casino-floor/university-share.jpg','casino-floor/university-commercial.mp4'].includes(name)){
   unverifiedMedia.push(name);return r.fulfill({status:204,body:''});
  }
  // Explicitly synthetic narration index: no audio retrieval in navigation QA.
  if(name==='casino-floor/said.json'){unverifiedMedia.push(name);return r.fulfill({status:200,contentType:'application/json',body:'{"said":""}'});}
  if(!allowed.has(name)||!existsSync(join(out,name))){blocked.push(req.method()+' '+u.href);return r.abort();}
  requests.push(name);return r.fulfill({status:200,contentType:name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html',body:readFileSync(join(out,name))});
 });
 return {context,page,errors,blocked,requests,unverifiedMedia};
}
const widthOkay=async p=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'document must reflow');
const navOkay=async p=>assert(await p.locator('nav#nav').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'main nav must reflow, not require horizontal scrolling');
const skip=async p=>{
 const a=p.getByRole('link',{name:'Skip to content'}),hash=await p.evaluate(()=>location.hash);
 await a.focus();
 assert(await a.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&el===document.activeElement;}),'skip link visible when focused');
 await p.keyboard.press('Enter');
 // Allow hashchange task to run; don't mistake immediate focus for stable state.
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 assert.equal(await p.evaluate(()=>location.hash),hash,'skip must not replace current route');
 assert.equal(await p.evaluate(()=>document.activeElement?.id),'content','skip must focus main content');
 await p.keyboard.press('Tab');
 assert(await p.evaluate(()=>document.getElementById('content').contains(document.activeElement)),'next Tab remains in main content');
};
const noPersonalStorage=async(p,expectedSteps=[])=>{
 const data=await p.evaluate(()=>({local:Object.keys(localStorage),session:Object.keys(sessionStorage),pass:JSON.parse(sessionStorage.getItem('bu.self-study.v1'))}));
 assert.deepEqual(data.local,[]);
 if(expectedSteps===null){assert.deepEqual(data.session,[]);return;}
 assert.deepEqual(data.session,['bu.self-study.v1']);assert.deepEqual(Object.keys(data.pass).sort(),['courses','id','version']);
 assert.equal(data.pass.version,1);assert.match(data.pass.id,/^[0-9a-f-]{36}$/);assert.deepEqual(data.pass.courses,{'CORE-140':expectedSteps});
};
const finish=async o=>{assert.deepEqual(o.errors,[]);assert.deepEqual(o.blocked,[]);await o.context.close();};
try{
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const viewport of [{width:1200,height:800},{width:320,height:800},{width:390,height:844}]){
  const o=await open({viewport,isMobile:viewport.width<500,hasTouch:viewport.width<500}),p=o.page;
  await p.goto(campus+career);
  await p.getByRole('heading',{name:'Spreadsheet quality check: a stockroom handoff'}).waitFor();
  await p.getByRole('button',{name:'Create working copy'}).click();
  await p.locator('[name=prediction]').fill('44');await p.getByRole('button',{name:'Record prediction'}).click();
  await p.locator('[name=item]').selectOption('B');await p.locator('[name=count]').fill('11'); // unsaved inputs
  await skip(p);
  assert.equal(await p.locator('#career-workbench tbody tr').count(),4);
  assert.match(await p.locator('#career-workbench').textContent(),/Your prediction: 44/);
  assert.equal(await p.locator('[name=item]').inputValue(),'B');assert.equal(await p.locator('[name=count]').inputValue(),'11');
  await widthOkay(p);await navOkay(p);
  await p.getByRole('button',{name:'Apply correction to copy'}).click();
  await p.getByRole('button',{name:'Sort complete rows: low to high'}).click();
  await p.locator('[name=total]').fill('44');await p.locator('[name=average]').fill('11');
  await p.getByRole('button',{name:'Verify handoff'}).click();
  await p.getByRole('heading',{name:'Verified fictional work sample'}).waitFor();
  await p.goto(campus+'#practice/CORE-140');
  await p.locator('form[data-kind=public-practice]').waitFor();
  await p.locator('input[name=q0][value="1"]').check();await skip(p);
  assert.equal(await p.locator('input[name=q0][value="1"]').isChecked(),true);
  await widthOkay(p);await navOkay(p);
  await noPersonalStorage(p,null);await finish(o);
  console.log('PASS '+viewport.width+'px: keyboard bypass retains actual workbench state and unsaved inputs, normal practice answer, main focus/next Tab; nav and page reflow.');
 }
 // Real public landing enrollment, with synthetic learner and strict route allowlist.
 const s=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true}),p=s.page;
 await p.goto(origin+'/casino-floor/institute.html#enroll/CORE-140');
 await p.locator('#study-class option[value=CORE-140]').waitFor({state:'attached'});
 assert.equal(await p.locator('meta[name=sx8-directory-only]').count(),1);
 assert.equal(await p.evaluate(()=>Boolean(globalThis.BBStation)),false);
 assert.equal(await p.locator('#study-class').inputValue(),'CORE-140');
 assert.equal(await p.locator('#apply-form').count(),0);assert.equal(await p.locator('#remember').isChecked(),false);
 await p.locator('#study-form button').click();assert.equal(await p.locator('#adult').evaluate(e=>e.validity.valueMissing),true);assert.match(p.url(),/enroll\/CORE-140/);
 await noPersonalStorage(p,null);
 await p.locator('#adult').check();await p.locator('#study-form button').click();
 await p.waitForURL(campus+'#study/CORE-140');await p.locator('#step-count').waitFor();
 assert.match(await p.locator('#step-count').textContent(),/0 of 9/);
 await p.locator('[data-step="1"]').check();assert.match(await p.locator('#step-count').textContent(),/1 of 9/);
 await skip(p);assert.match(await p.locator('#step-count').textContent(),/1 of 9/);
 await noPersonalStorage(p,[1]);await widthOkay(p);await navOkay(p);
 await p.getByRole('link',{name:'Take the practice test'}).click();await p.locator('form[data-kind=public-practice]').waitFor();
 const qs=publicPractice['CORE-140'];for(let i=0;i<qs.length;i++)await p.locator('input[name=q'+i+'][value="'+qs[i].a+'"]').check();
 await p.locator('select[name=confidence]').selectOption('5');
 await p.getByRole('button',{name:'Check practice answers'}).click();await p.getByRole('heading',{name:'100% · 5 of 5'}).waitFor();
 await p.getByRole('link',{name:'Review course'}).click();await p.locator('#step-count').waitFor();
 assert.match(await p.locator('#step-count').textContent(),/1 of 9/);await noPersonalStorage(p,[1]);
 // Same-route restoration: focus must return to content, not BODY after form replacement.
 await p.getByRole('link',{name:'My Courses',exact:true}).first().click();await p.locator('#restore-pass').waitFor();
 const pass=await p.evaluate(()=>JSON.parse(sessionStorage.getItem('bu.self-study.v1')));
 await p.locator('input[name=file]').setInputFiles({name:'synthetic-pass.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...pass,courses:{'CORE-140':[2]}}))});
 await p.getByRole('button',{name:'Restore pass'}).click();
 await p.waitForFunction(()=>document.querySelector('#feedback')?.textContent.includes('Enrollment pass restored'));
 assert.equal(await p.evaluate(()=>document.activeElement?.id),'content');
 await noPersonalStorage(p,[1,2]);await p.getByRole('link',{name:'Open class'}).click();await p.locator('#step-count').waitFor();assert.match(await p.locator('#step-count').textContent(),/2 of 9/);
 await finish(s);console.log('PASS public enrollment and local pass at 390px: consent gate, no personal fields, session-only checkmarks, core test, same-route restore/focus and merge; no API/network writes. Landing media excluded.');
}finally{await browser?.close();rmSync(out,{recursive:true,force:true});}
