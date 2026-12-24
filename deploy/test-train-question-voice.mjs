// Local full-build UI smoke with a recording speech API double. No production account or transfers.
import { resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { localServer, openStore } from '../local.mjs';
import { MachineCore } from '../src/machine.ts';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const profile=process.env.PROFILE || 'desktop', sizes={desktop:[960,540],mobile:[390,844],small:[320,568],landscape:[844,390]};
const [width,height]=sizes[profile], mobile=profile!=='desktop';
const local=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>local.listen(0,'127.0.0.1',r)); const origin='http://127.0.0.1:'+local.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
try {
 const page=await ctx.newPage(), errors=[], missing=[];
 page.on('pageerror', e=>errors.push(e.message));
 page.on('response', r=>{if(r.url().startsWith(origin)&&r.status()>=400&&/\.(js|css|html|webp|png|jpg|glb)$/.test(new URL(r.url()).pathname))missing.push(r.status()+' '+new URL(r.url()).pathname)});
 await ctx.addInitScript(()=>{
   let active=null;const calls=[], voice={name:'Samantha test double',lang:'en-US',localService:true};
   class U {constructor(text){this.text=text;}}
   const engine={getVoices:()=>[voice],addEventListener(){},speak(u){active=u;calls.push({type:'speak',text:u.text,rate:u.rate,voice:u.voice?.name});u.onstart?.();},cancel(){calls.push({type:'cancel'});const prior=active;active=null;prior?.onerror?.({error:'canceled'});},finish(){const prior=active;active=null;prior?.onend?.();}};
   Object.defineProperty(window,'speechSynthesis',{configurable:true,value:engine});
   Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:U});
   window.__speechCalls=calls;
 });
 await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin!==origin||url.pathname.startsWith('/api/'))return route.abort();
   if(url.pathname.endsWith('/bullet-train.js')){
     let body=await readFile(resolve('dist-casino/casino-floor/bullet-train.js'),'utf8');
     assert.ok(body.includes('function loop(now) {\n  requestAnimationFrame(loop);'));
     body=body.replace('function loop(now) {\n  requestAnimationFrame(loop);','function loop(now) {\n  if(!window.__freezeTrain)requestAnimationFrame(loop);');
     body=body.replace('const slot = quizSlot();','const slot = window.__testQuizSlot ?? quizSlot();');
     body+='\nwindow.__voiceFixture={quiz:(slot)=>{st.quiz=null;window.__testQuizSlot=slot??((window.__testQuizSlot??quizSlot())+1);quizFrame()},expire:()=>{st.quiz.t0=performance.now()-16000;quizFrame()},warn:()=>say("Curve board: slow down now."),globalMute:()=>ez.setMuted(true),voice:()=>({active:quizVoice.active,ducked,status:quizVoice.status,autoVoice}),finish:()=>window.speechSynthesis.finish()};';
     return route.fulfill({contentType:'text/javascript',body});
   }
   return route.continue();
 });
 await page.goto(origin+'/casino-floor/bullet-train.html?noimagery&sky=day&wx=clear',{waitUntil:'domcontentloaded',timeout:120000});
 await page.waitForFunction(()=>window.BulletTrain&&document.querySelectorAll('.bt-rider input').length===1,null,{timeout:120000});
 await page.locator('#bt-online').uncheck();
 await page.locator('[data-dir="1"]').click({timeout:60000});
 await page.waitForFunction(()=>BulletTrain.st.phase==='run',null,{timeout:60000});
 await page.evaluate(()=>{window.__freezeTrain=true});
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
 const trigger=()=>page.evaluate(()=>__voiceFixture.quiz());
 const state=()=>page.evaluate(()=>{
   const Q=BulletTrain.st.quiz, expected=Q?Q.text+' '+Q.choices.map((c,i)=>['One','Two','Three','Four'][i]+'. '+c+'.').join(' '):null;
   const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height]};
   const hit=el=>{const [x,y,w,h]=rect(el),target=document.elementFromPoint(x+w/2,y+h/2);return !!target&&(target===el||el.contains(target))};
   return {expected, id:Q?.id, slot:Q?.slot, t0:Q?.t0,done:Q?.done,correct:Q?.answer,right:Q?.rider.right,last:__speechCalls.filter(c=>c.type==='speak').at(-1),spoken:__speechCalls.filter(c=>c.type==='speak').length,cancels:__speechCalls.filter(c=>c.type==='cancel').length,voice:__voiceFixture.voice(),status:document.querySelector('#bt-q-voice-status').textContent,quizRect:rect(document.querySelector('#bt-quiz')),targets:[...document.querySelectorAll('#bt-q-replay,#bt-q-voice,.bt-touch button')].filter(el=>el.getBoundingClientRect().width>0).map(el=>({name:el.id||el.textContent,hit:hit(el),rect:rect(el)}))};
 });
 await trigger(); const first=await state();assert.equal(first.last.text,first.expected);assert.ok(first.voice.active&&first.voice.ducked);assert.equal(first.voice.status,'reading');assert.equal(first.last.voice,'Samantha test double');
 assert.ok(first.quizRect[0]>=0&&first.quizRect[0]+first.quizRect[2]<=width+1);
 assert.ok(first.targets.find(x=>x.name==='bt-q-replay').hit);
 if(mobile){assert.ok(first.targets.filter(x=>x.name!=='bt-q-replay'&&x.name!=='bt-q-voice').every(x=>x.hit));assert.ok(first.targets.find(x=>x.name==='bt-q-voice').rect[3]>=44);}
 await page.locator('#bt-q-replay').click();const replay=await state();assert.equal(replay.last.text,first.expected);assert.equal(replay.t0,first.t0);assert.equal(replay.spoken,first.spoken+1);
 await page.locator('#bt-q-voice').click();let muted=await state();assert.equal(muted.voice.autoVoice,false);assert.equal(muted.voice.active,false);assert.equal(muted.voice.ducked,false);
 assert.equal(await page.evaluate(()=>localStorage.getItem('bb-bullet-quiz-voice')),'0');
 await page.locator('#bt-q-replay').click();assert.equal((await state()).voice.active,true);assert.equal(await page.evaluate(()=>localStorage.getItem('bb-bullet-quiz-voice')),'1');
 await page.evaluate(()=>__voiceFixture.warn());let warning=await state();assert.equal(warning.last.text,'Curve board: slow down now.');assert.equal(warning.voice.active,false);assert.match(warning.status,/interrupted/i);
 await page.locator('#bt-q-replay').click();await page.evaluate(()=>__voiceFixture.globalMute());assert.equal((await state()).voice.active,false);
 await page.locator('#bt-q-replay').click();assert.equal((await state()).voice.active,true);await page.evaluate(()=>__voiceFixture.finish());assert.equal((await state()).voice.ducked,false);
 await page.locator('#bt-q-replay').click();await page.locator('#bt-q-choices button').nth(first.correct).click();let answered=await state();assert.equal(answered.done,true);assert.equal(answered.right,1);assert.equal(answered.voice.active,false);assert.equal(answered.voice.ducked,false);
 await trigger();assert.equal((await state()).voice.active,true);await page.evaluate(()=>__voiceFixture.expire());const expired=await state();assert.equal(expired.done,true);assert.equal(expired.voice.active,false);assert.equal(expired.voice.ducked,false);
 await trigger();await page.locator('#bt-q-voice').click();const off=await state();await trigger();const next=await state();assert.equal(next.spoken,off.spoken);assert.equal(next.voice.active,false);
 assert.equal(new Set([first.id,expired.id,off.id,next.id]).size,4,'distinct questions across four slots');
 await page.evaluate(slot=>__voiceFixture.quiz(slot+1000),first.slot);
 assert.equal((await state()).id,undefined,'used question is skipped when the clock cycles');
 await page.evaluate(slot=>__voiceFixture.quiz(slot),first.slot);
 assert.equal((await state()).id,undefined,'used question is skipped after clock rollback');
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log(JSON.stringify({profile,viewport:[width,height],first,replayPreservedTimer:replay.t0===first.t0,warningPriority:true,correctAnswer:true,expiryStopsNarration:true,mutePersists:true,errors,missing}));
} finally {await ctx.close();await browser.close();local.close();}
