// Two actual independent local guest sessions. No wager, ready, roll, payout,
// external wallet, or production request. Both seats use the shipped frontend.
import assert from 'node:assert/strict';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {resolve} from 'node:path';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const errors=[],pages=[];
 for(const mobile of [false,true]){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1363,height:936},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage();pages.push(page);page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(/3D unavailable|WebGLProgram|shader error/i.test(m.text()))errors.push(m.text())});
  await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 }
 const [host,guest]=pages;
 await host.goto(origin+'/room?game=craps',{waitUntil:'domcontentloaded'});
 await host.locator('#create-table').click();
 await host.waitForFunction(()=>document.querySelector('#table-status').textContent==='WAITING FOR SECOND PLAYER'&&document.body.classList.contains('rendered'));
 const localInvite=host.url();
 assert.equal(new URL(localInvite).origin,origin);assert.ok(new URL(localInvite).searchParams.get('id'));
 await guest.goto(localInvite,{waitUntil:'domcontentloaded'});
 await guest.locator('#join-table').tap();
 for(const p of pages)await p.waitForFunction(()=>document.querySelector('#table-status').textContent==='TWO PLAYERS CONNECTED'&&document.body.classList.contains('rendered')&&document.querySelectorAll('.dice-area .die').length===2,null,{timeout:30000});
 const result=[];
 for(const p of pages){
  const state=await p.evaluate(()=>({status:document.querySelector('#table-status').textContent,dice:[...document.querySelectorAll('.dice-area .die')].map(d=>d.textContent),score:[...document.querySelectorAll('.scoreboard b')].map(d=>d.textContent),controls:[...document.querySelectorAll('#game-controls button')].map(d=>[d.textContent,d.disabled]),canvas:[document.querySelector('.stage canvas').width,document.querySelector('.stage canvas').height],overflow:document.documentElement.scrollWidth>innerWidth}));
  assert.deepEqual(state.dice,['⚀','⚀']);assert.equal(state.score[2],'0/30');assert.ok(state.score[0].replaceAll(',','')==='6000'&&state.score[1].replaceAll(',','')==='6000');
  assert.ok(state.controls.some(([label,disabled])=>label==='Roll dice'&&disabled));
  assert.equal(state.overflow,false);result.push(state);
 }
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({test:'Two independent local guest seats connect, render same unrolled values, no wagers or rolls',result,errors}));
}finally{await browser.close();server.close()}
