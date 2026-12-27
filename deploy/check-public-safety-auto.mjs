// Real browser check against the current KC dialog markup and module, without
// assembling or deploying the games. All network requests are loopback-only.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const pageMarkup=await readFile(resolve(root,'axiom0-casino/floor/kc-3d.html'),'utf8');
const dialog=pageMarkup.match(/<dialog id="public-safety"[\s\S]*?<\/dialog>/)?.[0];
assert.ok(dialog,'KC public safety dialog exists');
const html=`<!doctype html><meta charset="utf-8"><button id="public-safety-btn">Public safety calls</button>${dialog}<script type="module">
import {connectPublicSafetyPanel} from './axiom0-casino/floor/public-safety-manager.js';
window.spoken=[];
window.simMinute=480;
Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}},configurable:true});
Object.defineProperty(window,'speechSynthesis',{value:{speak:line=>spoken.push(line.text)},configurable:true});
window.manager=connectPublicSafetyPanel(document.getElementById('public-safety'),document.getElementById('public-safety-btn'),{clock:()=>window.simMinute});
</script>`;
const server=createServer(async(req,res)=>{
 try{
  const pathname=new URL(req.url,'http://localhost').pathname;
  if(pathname==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);return;}
  if(!/^\/axiom0-casino\/floor\/[a-z0-9-]+\.js$/.test(pathname)){res.writeHead(404).end();return;}
  const contents=await readFile(resolve(root,'.'+pathname));
  res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(contents);
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true});
 for(const viewport of [{width:1280,height:800},{width:390,height:844}]){
  const page=await browser.newPage({viewport});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
  await page.goto(base);await page.waitForFunction(()=>!!window.manager);
  const open=()=>page.getByRole('button',{name:'Public safety calls',exact:true}).click();
  const close=()=>page.getByRole('button',{name:'Close',exact:true}).click();
  const status=page.locator('[data-safety-status]'),queue=page.locator('[data-safety-queue]'),hear=page.getByRole('button',{name:'Hear SIM radio'});
  await open();await page.getByRole('button',{name:'EMS exercise'}).click();
  await page.getByRole('button',{name:'Auto SIM off'}).click();
  await close();await page.evaluate(()=>manager.tick(4));await open();
  assert.match(await status.innerText(),/ASSIGNED_SIM/);assert.match(await queue.innerText(),/ASSIGNED_SIM/);
  assert.equal(await page.evaluate(()=>spoken.length),0);
  await hear.click();assert.match(await page.evaluate(()=>spoken[0]),/ASSIGNED SIM/);
  await close();await page.evaluate(()=>manager.tick(25));await open();
  assert.match(await status.innerText(),/COMPLETE_SIM/);await hear.click();
  assert.match(await page.evaluate(()=>spoken[1]),/COMPLETE SIM/);
  await close();await page.evaluate(()=>manager.tick(9));await open();
  assert.doesNotMatch(await queue.innerText(),/COMPLETE_SIM/);assert.match(await status.innerText(),/QUEUED/);
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  assert.equal(await hear.isDisabled(),true);
  await page.getByRole('button',{name:'Auto SIM on'}).click();
  for(let i=0;i<3;i++)await page.getByRole('button',{name:'EMS exercise'}).click();
  await page.getByRole('button',{name:'Advance SIM queue'}).click();
  const before=await page.evaluate(()=>manager.snapshot());
  await close();await page.evaluate(()=>{window.simMinute=1080;});await open();
  const after=await page.evaluate(()=>manager.snapshot());
  assert.deepEqual(after[0],before[0]);
  assert.equal(after.length,3);assert.equal(new Set(after.map(c=>c.unit)).size,3);
  const rows=await queue.locator('li').allTextContents();
  for(let i=1;i<after.length;i++){
   assert.equal(after[i].status,'QUEUED');assert.equal(after[i].id,before[i].id);
   assert.ok(after[i].unit&&after[i].unit!==before[i].unit);
   assert.equal(after[i].crew.length,2);assert.ok(rows[i].includes(after[i].unit)&&rows[i].includes(after[i].crew.join(', ')));
  }
  assert.equal(await page.evaluate(()=>spoken.length),2);
  await page.getByRole('button',{name:'Clear',exact:true}).click();
  await page.evaluate(()=>{
   window.unitAvailable=false;
   const reserve=manager.reserve.bind(manager);
   manager.reserve=(call,minute)=>{if(window.unitAvailable)return reserve(call,minute);call.unit=null;call.crew=[];return false;};
  });
  await page.getByRole('button',{name:'EMS exercise'}).click();
  assert.match(await status.innerText(),/QUEUED · waiting for on-duty unit/);
  assert.match(await queue.innerText(),/waiting for on-duty unit/);
  await hear.click();assert.match(await page.evaluate(()=>spoken.at(-1)),/waiting for on-duty unit/i);
  await close();await page.evaluate(()=>{window.unitAvailable=true;});await open();
  assert.match(await status.innerText(),/QUEUED/);
  assert.doesNotMatch(await status.innerText(),/waiting for on-duty unit/);
  assert.doesNotMatch(await queue.innerText(),/waiting for on-duty unit/);
  assert.equal(await page.evaluate(()=>spoken.length),3);
  await hear.click();assert.doesNotMatch(await page.evaluate(()=>spoken.at(-1)),/waiting for on-duty unit/i);
  await close();await page.evaluate(()=>{window.unitAvailable=false;});await open();
  assert.match(await status.innerText(),/QUEUED · waiting for on-duty unit/);
  assert.match(await queue.innerText(),/waiting for on-duty unit/);
  assert.equal(await page.evaluate(()=>spoken.length),4);
  await page.evaluate(()=>{window.unitAvailable=true;});
  await page.getByRole('button',{name:'Advance SIM queue'}).click();
  assert.match(await status.innerText(),/ASSIGNED_SIM/);
  assert.equal(await page.evaluate(()=>manager.activeVehicles().length),1);

  assert.equal(errors.length,0,errors.join('; '));
  console.log(viewport.width+'x'+viewport.height+': actual dialog, background SIM tick, speech mock, reset, shift refresh and waiting-unit status passed');
  await page.close();
 }
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
