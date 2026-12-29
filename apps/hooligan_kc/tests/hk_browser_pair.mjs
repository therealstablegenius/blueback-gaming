// Test-only paired local exports with read-only Godot game-state probe.
import { createServer } from 'node:http';
import { statSync, createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const [parent,candidate,out] = process.argv.slice(2).map(x=>resolve(x));
mkdirSync(out,{recursive:true});
const roots={parent,candidate};
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.wasm':'application/wasm','.pck':'application/octet-stream','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon'};
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const [_,version,...parts]=url.pathname.split('/');
 if(!Object.hasOwn(roots,version)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return}
 const file=resolve(roots[version],parts.join('/')||'index.html');
 if(!file.startsWith(roots[version]+sep)){res.writeHead(403);res.end();return}
 try{const st=statSync(file);if(!st.isFile())throw Error('not file');
  res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Content-Length':st.size});
  if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
let browser, results=[];
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const version of ['parent','candidate']) for(const touch of [false,true]){
  const result={version,touch,errors:[],external:[],phase:null,movement:null,limitations:touch?'Source has no touch locomotion controls; test covers touch start only.':null};
  results.push(result);
  const context=await browser.newContext({viewport:touch?{width:390,height:844}:{width:1280,height:720},isMobile:touch,hasTouch:touch});
  try{
   await context.route('**/*',r=>{if(r.request().url().startsWith(base+'/'))return r.continue();result.external.push(r.request().url());return r.abort();});
   const page=await context.newPage();
   page.on('pageerror',e=>result.errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text())});
   await page.goto(base+'/'+version+'/index.html',{waitUntil:'load',timeout:60000});
   await page.waitForFunction(()=>window.__hkTestSnapshot?.phase==='menu',{},{timeout:120000});
   const canvas=page.locator('canvas');await canvas.waitFor({state:'visible'});
   const box=await canvas.boundingBox();assert.ok(box&&box.width>0&&box.height>0);
   const start=await page.evaluate(()=>window.__hkTestSnapshot);
   assert.ok(start.visible);
   await page.screenshot({path:resolve(out,version+'-'+(touch?'touch':'desktop')+'-menu.png')});
   const [x,y,w,h]=start.button,[vw,vh]=start.viewport;
   const cx=box.x+(x+w/2)*box.width/vw,cy=box.y+(y+h/2)*box.height/vh;
   if(touch)await page.touchscreen.tap(cx,cy);else await page.mouse.click(cx,cy);
   await page.waitForFunction(()=>window.__hkTestSnapshot?.phase==='run',{},{timeout:20000});
   const a=await page.evaluate(()=>window.__hkTestSnapshot);
   result.phase=a.phase;
   if(!touch){
    await page.keyboard.down('w');
    try{await page.waitForFunction(p=>Math.hypot(window.__hkTestSnapshot.pos[0]-p[0],window.__hkTestSnapshot.pos[2]-p[2])>.6,a.pos,{timeout:15000});}
    finally{await page.keyboard.up('w')}
    const b=await page.evaluate(()=>window.__hkTestSnapshot);
    result.movement=Math.hypot(b.pos[0]-a.pos[0],b.pos[2]-a.pos[2]);
    assert.ok(result.movement>.6);
   }
   await page.screenshot({path:resolve(out,version+'-'+(touch?'touch':'desktop')+'-run.png')});
   assert.deepEqual(result.errors,[]);
   assert.deepEqual(result.external,[]);
   result.passed=true;
  }catch(e){result.passed=false;result.error=String(e);}
  finally{await context.close();}
 }
 assert.equal(results.length,4);assert.ok(results.every(x=>x.passed),'One or more browser fixtures failed');
}finally{
 writeFileSync(resolve(out,'browser-results.json'),JSON.stringify(results,null,2)+'\n');
 if(browser)await browser.close();
 await new Promise(ok=>server.close(ok));
}
