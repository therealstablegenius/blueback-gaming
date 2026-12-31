import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {missions} from './doctor-academy/doctor-academy-data.js';
let server, browser, origin=process.env.SIMULATOR_ORIGIN;
if(!origin){const root=resolve('dist-school-preview/casino-floor');server=createServer(async(req,res)=>{try{const name=new URL(req.url,'http://localhost').pathname.split('/').pop();assert.match(name,/^(doctor-academy[\w.-]*|read-aloud\.(?:css|js)|three\.module\.js)$/);const body=await readFile(resolve(root,name));res.writeHead(200,{'content-type':name.endsWith('.js')?'text/javascript':name.endsWith('.css')?'text/css':'text/html','content-security-policy':"default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; media-src 'self' blob:"}).end(body);}catch{res.writeHead(404).end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;}
try {
 browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const ctx=await browser.newContext({viewport:{width:1140,height:800}});await ctx.addInitScript(()=>{window.draws=0;for(const n of ['drawArrays','drawElements','drawElementsInstanced','drawArraysInstanced']){const f=WebGL2RenderingContext.prototype[n];WebGL2RenderingContext.prototype[n]=function(...args){window.draws++;return f.apply(this,args);}}});
 const p=await ctx.newPage(),errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(!r.url().startsWith(origin+'/'))external.push(r.url());});
 const url=origin+'/simulation-lab/doctor-academy.html';const response=await p.goto(url);assert.equal(response.status(),200);if(process.env.SIMULATOR_ORIGIN)assert.match(response.headers()['cache-control']||'',/no-transform/);await p.waitForFunction(()=>window.draws>0);assert.equal(await p.locator('#mission option').count(),50);
 for(const [index,m] of missions.entries()){const before=await p.evaluate(()=>window.draws);await p.selectOption('#mission',String(index));if(index>0)await p.waitForFunction(n=>window.draws>n,before);assert((await p.locator('#title').textContent()).includes(m.id));assert.equal(await p.locator('#transcript').textContent(),m.transcript);assert(await p.locator('#part option').count()>=2);assert.equal(await p.locator('#assessment').isVisible(),false);await p.locator('#inspect').click();assert.match(await p.locator('#result').textContent(),/^Inspected:/); }
 await p.locator('[data-view="back"]').click();await p.locator('#model').focus();await p.keyboard.press('ArrowLeft');
 await p.selectOption('#mission','8');await p.locator('#practice').click();assert(await p.locator('#assessment').isVisible());assert(!(await p.locator('#room').isVisible()));await p.getByRole('radio',{name:'Stomach',exact:true}).check();await p.locator('#check').click();assert.match(await p.locator('#feedback').textContent(),/^Not quite/);await p.getByRole('radio',{name:'Heart',exact:true}).check();await p.locator('#check').click();assert.match(await p.locator('#feedback').textContent(),/^Correct/);assert.match(await p.locator('#mastery').textContent(),/^1 of 50/);await p.reload();await p.waitForFunction(()=>document.querySelector('#mastery').textContent.startsWith('1 of 50'));
 await p.locator('#narrate').click();await p.locator('#stop').click();assert.equal(await p.locator('#speech').textContent(),'Narration stopped.');assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS: all 50 desktop missions, WebGL draws, part inspection, keyboard camera, separate practice, remediation, persistence, narration controls, no external requests. Audio playback not asserted.');
 await p.selectOption('#mission','8');await p.locator('#explore').click();
 assert.equal(await p.locator('#circulationLesson').isVisible(),true);
 await p.locator('#circulationLesson summary').click();
 assert.equal(await p.locator('#circulationOutcomes li').count(),5);
 assert.equal(await p.locator('#circulationSources a').count(),4);
 await p.locator('#circulationNarrate').click();await p.locator('#circulationStop').click();assert.equal(await p.locator('#circulationSpeech').textContent(),'Narration stopped.');
 await p.locator('#circulationToggle').click();
 assert.equal(await p.locator('#part option').count(),6);
 const reading=p.locator('#circulationReading'),move=p.locator('#circulationMove'),message=p.locator('#circulationFeedback');
 assert.match(await reading.textContent(),/Right atrium.*poorer.*tokens 1.*cycles 0/);
 await p.selectOption('#part',{label:'Left atrium'});await move.click();assert.match(await message.textContent(),/Movement blocked/);assert.match(await reading.textContent(),/Right atrium/);
 await p.selectOption('#part',{label:'Right ventricle'});
 const beforeFrame=await p.locator('#model').screenshot();await move.focus();await p.keyboard.press('Space');
 assert.match(await reading.textContent(),/Right ventricle.*poorer/);
 const afterFrame=await p.locator('#model').screenshot();assert(!beforeFrame.equals(afterFrame),'moving token must change rendered canvas');
 const route=['Lung capillary exchange','Left atrium','Left ventricle','Body tissue capillary exchange','Right atrium','Right ventricle','Lung capillary exchange','Left atrium','Left ventricle','Body tissue capillary exchange','Right atrium'];
 for(const label of route){await p.selectOption('#part',{label});await move.click();assert((await reading.textContent()).startsWith(label));if(label.startsWith('Lung'))assert.match(await reading.textContent(),/oxygen-richer/);if(label.startsWith('Body'))assert.match(await reading.textContent(),/oxygen-poorer/);}
 assert.match(await reading.textContent(),/tokens 1.*cycles 2 \/ 2.*trace complete/);assert(await move.isDisabled());
 await p.locator('#circulationReset').click();assert.match(await reading.textContent(),/Right atrium.*cycles 0/);assert(!(await move.isDisabled()));
 // Explicit graphics-context recovery on this isolated school model, not any map.
 const contextLoss=await p.evaluate(()=>{const gl=document.querySelector('#model').getContext('webgl2');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;window.restoreSchoolContext=()=>ext.restoreContext();ext.loseContext();return true;});
 assert(contextLoss);await p.waitForFunction(()=>document.querySelector('#renderStatus').textContent.includes('connection lost'));
 await p.selectOption('#part',{label:'Right ventricle'});await move.click();assert.match(await reading.textContent(),/Right ventricle/);
 await p.evaluate(()=>window.restoreSchoolContext());await p.waitForFunction(()=>document.querySelector('#renderStatus').textContent.includes('Interactive schematic'));
 assert.match(await reading.textContent(),/Right ventricle/);await p.locator('#circulationToggle').click();assert(await p.locator('#part option').count()>=2);assert.equal(await p.locator('#circulationActions').isVisible(),false);
 await p.locator('#practice').click();assert.equal(await p.locator('#room').isVisible(),false);assert(await p.locator('#circulationPractice').isVisible());
 await p.locator('#circulationScore').click();assert.match(await p.locator('#circulationScoreStatus').textContent(),/Complete all 7/);
 const keys=[2,0,3,1,2,0,3];for(const [i,k] of keys.entries())await p.locator('input[name="circulation-answer-'+i+'"][value="'+k+'"]').check();
 await p.locator('input[name="circulation-answer-2"][value="0"]').check();await p.locator('#circulationScore').click();assert.match(await p.locator('#circulationScoreStatus').textContent(),/6 of 7.*not yet met/);
 await p.locator('input[name="circulation-answer-2"][value="3"]').check();await p.locator('#circulationScore').click();assert.match(await p.locator('#circulationScoreStatus').textContent(),/7 of 7.*target met/);
 assert.match(await p.locator('#mastery').textContent(),/^1 of 50/);assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),['blueback-doctor-academy-v1']);
 await p.selectOption('#mission','9');assert.equal(await p.locator('#circulationPractice').isVisible(),false);assert.equal(await p.locator('#circulationLesson').isVisible(),false);await p.locator('#explore').click();assert.equal(await p.locator('#circulationControls').isVisible(),false);
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log('PASS: DA-09 expanded lesson, 12 directed moves, blocked wrong route, rendered-token frame change, keyboard action, context loss and recovery, original model restored, separate critical-item mastery, unchanged legacy storage and no external requests.');
 // DA-13: action-only cutaway, marker transfer through both orders, no new persistent score.
 await p.selectOption('#mission','12');await p.locator('#explore').click();
 assert(await p.locator('#gasLesson').isVisible());await p.locator('#gasLesson summary').click();
 assert.equal(await p.locator('#gasOutcomes li').count(),5);assert.equal(await p.locator('#gasSources a').count(),3);
 await p.locator('#gasNarrate').click();await p.locator('#gasStop').click();assert.equal(await p.locator('#gasSpeech').textContent(),'Narration stopped.');
 await p.locator('#gasToggle').click();assert.equal(await p.locator('#part option').count(),5);
 assert.match(await p.locator('#gasReading').textContent(),/Oxygen: alveolar air · Carbon dioxide: capillary blood/);
 const initialFrame=await p.locator('#model').screenshot();
 await p.locator('#gasToAir').click();assert.match(await p.locator('#gasFeedback').textContent(),/stayed/);
 await p.locator('#gasToBlood').focus();await p.keyboard.press('Enter');
 assert.match(await p.locator('#gasReading').textContent(),/Oxygen: capillary blood · Carbon dioxide: capillary blood/);
 const movedFrame=await p.locator('#model').screenshot();assert(!initialFrame.equals(movedFrame));
 await p.locator('#gasToBlood').click();assert.match(await p.locator('#gasFeedback').textContent(),/already crossed/);
 await p.selectOption('#gasMarker','carbonDioxide');await p.locator('#gasToAir').click();
 assert.match(await p.locator('#gasReading').textContent(),/Both net directions demonstrated/);assert(await p.locator('#gasToAir').isDisabled());
 await p.locator('#gasReset').click();await p.selectOption('#gasMarker','carbonDioxide');await p.locator('#gasToAir').click();
 const lost=await p.evaluate(()=>{const gl=document.querySelector('#model').getContext('webgl2');const ext=gl?.getExtension('WEBGL_lose_context');if(!ext)return false;window.restoreGas=()=>ext.restoreContext();ext.loseContext();return true;});assert(lost);
 await p.waitForFunction(()=>document.querySelector('#renderStatus').textContent.includes('connection lost'));
 await p.selectOption('#gasMarker','oxygen');await p.locator('#gasToBlood').click();assert.match(await p.locator('#gasReading').textContent(),/Both net directions demonstrated/);
 await p.evaluate(()=>window.restoreGas());await p.waitForFunction(()=>document.querySelector('#renderStatus').textContent.includes('Interactive schematic'));
 assert.match(await p.locator('#gasReading').textContent(),/Oxygen: capillary blood · Carbon dioxide: alveolar air/);
 await p.locator('#gasToggle').click();assert(await p.locator('#part option').allTextContents().then(a=>a.includes('Trachea')));
 await p.locator('#practice').click();assert(!(await p.locator('#room').isVisible()));assert(await p.locator('#gasPractice').isVisible());
 await p.locator('#gasScore').click();assert.match(await p.locator('#gasScoreStatus').textContent(),/Complete all 6/);
 const gasKeys=[1,3,0,2,1,3];for(const [i,k] of gasKeys.entries())await p.locator('input[name="gas-answer-'+i+'"][value="'+k+'"]').check();
 await p.locator('input[name="gas-answer-2"][value="1"]').check();await p.locator('#gasScore').click();assert.match(await p.locator('#gasScoreStatus').textContent(),/5 of 6.*not yet met/);
 await p.locator('input[name="gas-answer-2"][value="0"]').check();await p.locator('#gasScore').click();assert.match(await p.locator('#gasScoreStatus').textContent(),/6 of 6.*target met/);
 assert.match(await p.locator('#mastery').textContent(),/^1 of 50/);assert.deepEqual(await p.evaluate(()=>Object.keys(localStorage)),['blueback-doctor-academy-v1']);
 await p.selectOption('#mission','13');assert(!(await p.locator('#gasPractice').isVisible()));assert(!(await p.locator('#gasLesson').isVisible()));
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('PASS: DA-13 two action orders, invalid/repeated moves, conserved markers, changed WebGL frame, context recovery with state intact, original lungs restored, separate mastery, no new local keys or external requests.');
 await ctx.close();const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const q=await mobile.newPage();await q.goto(url);await q.waitForFunction(()=>document.querySelector('#part').options.length>1);assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await q.locator('[data-view="side"]').tap();await q.locator('#inspect').tap();assert.match(await q.locator('#result').textContent(),/^Inspected:/);await q.locator('#practice').tap();assert(await q.locator('#assessment').isVisible());await q.selectOption('#mission','8');await q.locator('#explore').tap();await q.locator('#circulationToggle').tap();await q.selectOption('#part',{label:'Right ventricle'});await q.locator('#circulationMove').tap();assert.match(await q.locator('#circulationReading').textContent(),/Right ventricle/);assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await q.locator('#practice').tap();assert(await q.locator('#circulationPractice').isVisible());assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));console.log('PASS: 390px mobile layout, touch camera, inspection, circulation action and separate practice.');
 await q.selectOption('#mission','12');await q.locator('#explore').tap();await q.locator('#gasToggle').tap();await q.locator('#gasToBlood').tap();await q.selectOption('#gasMarker','carbonDioxide');await q.locator('#gasToAir').tap();assert.match(await q.locator('#gasReading').textContent(),/Both net directions demonstrated/);
 assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await q.locator('#practice').tap();assert(await q.locator('#gasPractice').isVisible());assert(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));console.log('PASS: DA-13 390px touch actions and separate practice without horizontal overflow.');await mobile.close();
 const fallback=await browser.newContext();await fallback.addInitScript(()=>{const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){return type.startsWith('webgl')?null:f.call(this,type,...args);};});const f=await fallback.newPage();await f.goto(url);await f.waitForFunction(()=>document.querySelector('#part').options.length>1);assert.match(await f.locator('#renderStatus').textContent(),/3D unavailable/);await f.locator('#inspect').click();assert.match(await f.locator('#result').textContent(),/^Inspected:/);await f.selectOption('#mission','8');await f.locator('#circulationToggle').click();for(const label of ['Right ventricle','Lung capillary exchange','Left atrium','Left ventricle','Body tissue capillary exchange','Right atrium']){await f.selectOption('#part',{label});await f.locator('#circulationMove').click();}assert.match(await f.locator('#circulationReading').textContent(),/cycles 1 \/ 2/);console.log('PASS: text and full one-loop interaction fallback without WebGL.');
 await f.selectOption('#mission','12');await f.locator('#gasToggle').click();await f.selectOption('#gasMarker','carbonDioxide');await f.locator('#gasToAir').click();await f.selectOption('#gasMarker','oxygen');await f.locator('#gasToBlood').click();assert.match(await f.locator('#gasReading').textContent(),/Both net directions demonstrated/);await f.locator('#gasReset').click();assert.match(await f.locator('#gasReading').textContent(),/Oxygen: alveolar air · Carbon dioxide: capillary blood/);console.log('PASS: DA-13 complete two-marker action and reset with WebGL denied.');await fallback.close();
 // Mock engine selection; this does not assert audible output.
 const speech=await browser.newContext();await speech.addInitScript(()=>{
  window.testVoices=[];window.testSpoken=[];
  Object.defineProperty(window,'speechSynthesis',{configurable:true,value:{getVoices:()=>window.testVoices,speak:u=>{window.testSpoken.push(u.voice?.name);u.onstart?.();u.onend?.();},cancel:()=>{}}});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{configurable:true,value:class{constructor(text){this.text=text;}}});
 });
 const n=await speech.newPage();await n.goto(url);await n.selectOption('#mission','12');await n.locator('#gasLesson summary').click();
 await n.locator('#gasNarrate').click();assert.match(await n.locator('#gasSpeech').textContent(),/No local English/);assert.deepEqual(await n.evaluate(()=>window.testSpoken),[]);
 await n.evaluate(()=>window.testVoices.push({name:'Remote test voice',lang:'en-US',localService:false}));await n.locator('#gasNarrate').click();assert.match(await n.locator('#gasSpeech').textContent(),/No local English/);assert.deepEqual(await n.evaluate(()=>window.testSpoken),[]);
 await n.evaluate(()=>window.testVoices.push({name:'Local test voice',lang:'en-US',localService:true}));await n.locator('#gasNarrate').click();assert.deepEqual(await n.evaluate(()=>window.testSpoken),['Local test voice']);await n.locator('#gasStop').click();assert.match(await n.locator('#gasSpeech').textContent(),/Narration stopped/);console.log('PASS: DA-13 mock narration rejects no voice and remote-only voice, selects local voice, stops; audible output untested.');await speech.close();
}finally{await browser?.close();if(server)await new Promise(r=>server.close(r));}
