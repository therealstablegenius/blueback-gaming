// Local, practice-only visual capture of the 3D table stage for every table game.
// Usage: ASSET_DIR=dist-casino OUT=docs/graphics-evidence/... TAG=after node tools/graphics-evidence/casino-tables.mjs
// Requires Playwright + Chromium. Uses the in-memory local server; no wallet or payment calls.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
import {localServer,openStore} from '../../local.mjs';
import {MachineCore} from '../../src/machine.ts';
import {resolve} from 'node:path';
import {mkdir,writeFile} from 'node:fs/promises';
const dir=resolve(process.env.ASSET_DIR||'dist-casino'),out=resolve(process.env.OUT||'casino-evidence'),tag=process.env.TAG||'after';
const server=localServer(new MachineCore(openStore()),{assetsDir:dir});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const b=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
await mkdir(out,{recursive:true});
const games=(process.env.GAMES||'blackjack,dominoes,solitaire,baccarat,craps,roulette,poker').split(',');
const views=[['desktop',{width:1280,height:720},false],['mobile',{width:390,height:844},true]];
const report=[];
async function act(page,game,mobile){
 const tap=async l=>{if(await l.count()&&await l.first().isEnabled())mobile?await l.first().tap():await l.first().click()};
 const btn=n=>page.getByRole('button',{name:n,exact:true});
 if(game==='baccarat')await tap(btn('Banker'));
 if(game==='roulette')await tap(btn('Red'));
 if(game==='dominoes'){for(let i=0;i<2;i++){await page.waitForTimeout(400);const t=page.locator('#game-area .cards .domino:not(:disabled)');if(await t.count()){await tap(t);await page.waitForTimeout(200);const l=page.getByRole('button',{name:/left|right|play/i});await tap(l)}}}
 if(game==='craps'){await tap(page.getByRole('button',{name:/practice bet/i}));await page.waitForTimeout(400);await tap(page.getByRole('button',{name:/ready to roll/i}));await page.waitForTimeout(800);await tap(page.getByRole('button',{name:/roll dice/i}))}
 if(game==='solitaire'){for(let i=0;i<3;i++){await tap(page.getByRole('button',{name:/stock|draw|turn/i}));await page.waitForTimeout(250)}}
 await page.waitForTimeout(1500);
}
try{
 for(const game of games)for(const [name,viewport,mobile] of views){
  const ctx=await b.newContext({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.push(m.text().slice(0,200))});
  await page.route('**/*',r=>new URL(r.request().url()).origin!==origin?r.abort():r.fallback());
  try{
   await page.goto(origin+'/room?game='+game,{waitUntil:'domcontentloaded'});
   await page.locator('#solo-table').waitFor();
   mobile?await page.locator('#solo-table').tap():await page.locator('#solo-table').click();
   await page.waitForFunction(()=>document.body.classList.contains('rendered'),null,{timeout:30000});
   await page.waitForTimeout(1200);
   await act(page,game,mobile);
   const stage=page.locator('.stage');await stage.scrollIntoViewIfNeeded();
   await page.screenshot({path:`${out}/${tag}-${game}-${name}.jpg`,type:'jpeg',quality:86});
   await stage.screenshot({path:`${out}/${tag}-${game}-${name}-stage.jpg`,type:'jpeg',quality:90});
   const m=await page.evaluate(async()=>{const c=document.querySelector('.stage canvas'),r=c.getBoundingClientRect();const t=[];for(let i=0;i<30;i++){const a=performance.now();await new Promise(r=>requestAnimationFrame(r));t.push(performance.now()-a)}t.sort((a,b)=>a-b);return {stage:[Math.round(r.width),Math.round(r.height)],rafMedianMs:+t[15].toFixed(1),overflow:document.documentElement.scrollWidth>innerWidth}});
   report.push({game,view:name,...m,errors});
  }catch(e){report.push({game,view:name,error:String(e).slice(0,300),errors})}
  await ctx.close();
 }
}finally{await b.close();server.close()}
await writeFile(`${out}/${tag}-report.json`,JSON.stringify(report,null,1));
console.log(JSON.stringify(report));
