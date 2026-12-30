/** Run against two local, complete built floor directories. No network or live account.
 * PLAYWRIGHT_MODULE=/path/to/playwright CHROMIUM_PATH=/path/to/chromium node browser-pair.mjs BEFORE_FLOOR AFTER_FLOOR
 */
import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const req=createRequire(import.meta.url);
const {chromium}=req(process.env.PLAYWRIGHT_MODULE||'../../../engine/axiom/node_modules/playwright');
const dirs={before:resolve(process.argv[2]),after:resolve(process.argv[3])};
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.mp3':'audio/mpeg'};
const server=createServer(async (r,w)=>{
 const path=new URL(r.url,'http://localhost').pathname.split('/').filter(Boolean);
 const root=dirs[path[0]], name=path.slice(1).join('/');
 if(!root||!name||name.includes('..')){w.writeHead(404).end();return;}
 try{const data=await readFile(resolve(root,name));w.writeHead(200,{'Content-Type':types[extname(name)]||'application/octet-stream'});w.end(data);}
 catch{w.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
const results=[];
for(const rev of ['before','after'])for(const touch of [false,true]){
 let browser,stage='launch';
 try{
   browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
   stage='page';
   const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1280,height:720},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
   await page.addInitScript(()=>localStorage.setItem('gulf-fleet-sound','off'));
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(`http://127.0.0.1:${port}/${rev}/fleet.html${touch?'?quality=low':'?quality=high'}`);
   await page.waitForFunction(()=>window.Fleet?.phase==='setup');
   stage='render';
   await page.waitForFunction(()=>document.querySelector('#view').width>300&&!!document.querySelector('#view').getContext('webgl2'));
   await page.locator('#view').screenshot({path:`fleet-${rev}-${touch?'touch':'desktop'}.png`});
   stage='input';
   const act=async(l)=>touch?l.tap():(await l.focus(),l.press('Enter'));
   await act(page.locator('#shuffle'));
   await act(page.locator('#sail'));
   await page.waitForFunction(()=>window.Fleet.phase==='play');
   assert.equal(await page.locator('#foe button:not([disabled])').count(),100);
   await act(page.locator('#two'));
   await act(page.locator('#sail'));await act(page.locator('#ready'));
   await act(page.locator('#sail'));await act(page.locator('#ready'));
   await page.waitForFunction(()=>window.Fleet.phase==='play');
   assert.deepEqual(errors,[]);
   results.push({rev,touch,status:'pass',stage});
 }catch(e){results.push({rev,touch,status:'blocked-or-failed',stage,error:String(e.message).split('\n')[0]+' | '+String(e.message).slice(-800)});}
 finally{await browser?.close();}
}
server.close();
console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.status!=='pass'))process.exitCode=1;
