import { createServer } from 'node:http';
import { statSync, createReadStream } from 'node:fs';
import { resolve, sep, extname } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { siteRedirect, sitePagePolicy, siteAssetPath } from '../../src/site-assets.ts';
const root=resolve('dist-casino');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.wasm':'application/wasm','.gz':'application/gzip','.pck':'application/octet-stream','.png':'image/png','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml'};
const server=createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const moved=siteRedirect(url.pathname,url.search);
 if(moved){res.writeHead(308,{location:moved});res.end();return}
 const path=siteAssetPath(url.pathname), f=resolve(root,'.'+path);
 if(!f.startsWith(root+sep)){res.writeHead(403);res.end();return}
 try {
   const st=statSync(f);if(!st.isFile())throw Error('not a file');
   const headers={'Content-Type':types[extname(f)]||'application/octet-stream','Content-Length':st.size};
   const csp=sitePagePolicy(path);if(csp)headers['Content-Security-Policy']=csp;
   res.writeHead(200,headers);createReadStream(f).pipe(res);
 } catch {res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const base='http://127.0.0.1:'+server.address().port;
let browser;
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const p=await browser.newPage({viewport:{width:1280,height:800}});
 await p.goto(base+'/#misfits-theatre',{waitUntil:'domcontentloaded'});
 for(const id of ['hooligan-kc','what-the-mind-cannot'])assert.equal(await p.locator('#misfits-theatre a[href="/'+id+'"]').count(),1);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&/content security policy|violates.*directive|refused to execute/i.test(m.text()))errors.push(m.text())});
 let r=await p.goto(base+'/what-the-mind-cannot',{waitUntil:'load'});
 assert.equal(r.status(),200);
 await p.locator('#enter').click();await p.locator('#overlay').waitFor({state:'hidden'});
 assert.equal(await p.locator('#missionTitle').textContent(),'The Sweeper');
 await p.keyboard.down('w');await p.waitForTimeout(200);await p.keyboard.up('w');
 await p.locator('#pause').click();await p.locator('#overlay').waitFor({state:'visible'});
 await p.locator('#enter').click();await p.locator('#overlay').waitFor({state:'hidden'});
 await p.locator('#reset').click();await p.locator('#overlay').waitFor({state:'visible'});
 assert.deepEqual(errors,[]);
 await p.screenshot({path:'mind-integrated-startup.png'});
 r=await p.goto(base+'/hooligan-kc',{waitUntil:'load',timeout:60000});
 assert.equal(r.status(),200);
 await p.locator('#status').waitFor({state:'hidden',timeout:120000});
 await p.locator('canvas').waitFor({state:'visible',timeout:120000});
 const canvasBox=await p.locator('canvas').boundingBox();assert.ok(canvasBox&&canvasBox.width>0&&canvasBox.height>0,'Godot canvas must be visible');
 await p.waitForTimeout(1500);assert.deepEqual(errors,[]);
 await p.screenshot({path:'hooligan-integrated-startup.png'});
 console.log('Both existing-lobby doors, redirects, page-scoped CSP, Mind input/reset and Hooligan WebGL startup passed.');
}finally{
 if(browser)await browser.close();
 await new Promise(ok=>server.close(ok));
}
