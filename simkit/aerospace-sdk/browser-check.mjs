// Run from repository root: node simkit/aerospace-sdk/browser-check.mjs (Playwright and Chromium needed).
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import assert from 'node:assert/strict';
const here=fileURLToPath(new URL('./',import.meta.url)),out=process.env.EVIDENCE_DIR||join(here,'evidence');
await mkdir(out,{recursive:true});
const allowed=new Set(['fixture.html','fixture.mjs','frame.mjs','vendor/satellite-js-frame.mjs']);
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://127.0.0.1').pathname.slice(1);
 if(!allowed.has(path)){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html':'text/javascript','Cache-Control':'no-store'});
 res.end(await readFile(join(here,path)));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
const results=[];
try{
 for(const [name,viewport,touch] of [['desktop',{width:1280,height:800},false],['touch',{width:390,height:844},true]]){
  const context=await browser.newContext({viewport,isMobile:touch,hasTouch:touch,deviceScaleFactor:1,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[],external=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('request',r=>{if(!r.url().startsWith('http://127.0.0.1:'))external.push(r.url());});
  await page.goto('http://127.0.0.1:'+server.address().port+'/fixture.html');
  const click=async id=>{const l=page.locator(id);if(touch)await l.tap();else {await l.focus();await page.keyboard.press('Enter');}};
  await click('#step');assert.equal(await page.locator('#longitude').textContent(),'Longitude 0.000°');
  await page.screenshot({path:join(out,name+'-before.jpg'),quality:87});
  const before=await page.locator('#marker').evaluate(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]);
  await click('#corrected');assert.equal(await page.locator('#longitude').textContent(),'Longitude -90.246°');
  await page.screenshot({path:join(out,name+'-after.jpg'),quality:87});
  const after=await page.locator('#marker').evaluate(e=>[+e.getAttribute('cx'),+e.getAttribute('cy')]);
  await click('#reset');assert.equal(await page.locator('#longitude').textContent(),'Longitude 0.000°');
  const sizing=await page.evaluate(()=>({noHorizontalOverflow:document.documentElement.scrollWidth<=innerWidth,minButtonHeight:Math.min(...[...document.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height))}));
  assert.equal(sizing.noHorizontalOverflow,true);assert.ok(sizing.minButtonHeight>=48);
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  results.push({name,viewport,touch,keyboard:!touch,errors,external,sizing,before,after});
  await context.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
await writeFile(join(out,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results));
