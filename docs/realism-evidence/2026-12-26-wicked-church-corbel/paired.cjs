const {chromium}=require('playwright'); const fs=require('fs'); const http=require('http');const path=require('path');const assert=require('assert/strict');
const root=path.resolve(__dirname,'..'), result=[];
const mime={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp'};
const server=http.createServer((req,res)=>{const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname), f=path.join(root,pathname);if(!f.startsWith(root+'/')||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);return res.end();}res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');fs.createReadStream(f).pipe(res);});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
let browser;try{browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
for(const tier of ['desktop','touch'])for(const revision of ['baseline','candidate']){
 const context=await browser.newContext({viewport:tier==='desktop'?{width:900,height:650}:{width:390,height:650},isMobile:tier==='touch',hasTouch:tier==='touch',deviceScaleFactor:1,reducedMotion:'reduce'});const page=await context.newPage();const errs=[],missing=new Set();
 await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
 page.on('pageerror',e=>errs.push(e.message));page.on('response',r=>{if(r.status()>=400)missing.add(new URL(r.url()).pathname.split('/').at(-1));});
 await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;});
 try{
 await page.goto('http://127.0.0.1:'+port+'/'+revision+'/axiom0-casino/floor/wicked.html'+(tier==='touch'?'?quality=low':''),{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>!!window.Heavell,{},{timeout:60000,polling:100});
 await page.locator('#warn-soft').check(); await page.locator('#warn-go').click(); await page.locator('#go').click();
 await page.waitForFunction(()=>window.Heavell.game?.play?.stage?.form==='A',{},{timeout:60000,polling:100});
 console.log('started',revision,tier); const start=await page.evaluate(()=>{const H=Heavell;H.auto=false;const p=H.game.play.p;return {x:p.x,z:p.z,world:H.game.play.stage.world,form:H.game.play.stage.form,low:H.zone.low};});
 // Pin the same camera on the visible first spring and its wall. No synthetic replacement geometry.
 const visual=await page.evaluate(()=>{const H=Heavell;H.camera.position.set(-7.4,1.65,6.5);H.camera.lookAt(-10.1,4.05,4);H.camera.fov=62;H.camera.updateProjectionMatrix();H.renderer.render(H.scene,H.camera);const gl=H.renderer.getContext();return {calls:H.renderer.info.render.calls,triangles:H.renderer.info.render.triangles,lost:gl.isContextLost(),renderer:gl.getParameter(gl.RENDERER)}});
 console.log('rendered',revision,tier,JSON.stringify(visual)); await page.locator('#view').screenshot({path:path.join(__dirname,revision+'-'+tier+'.jpg'),type:'jpeg',quality:86,timeout:60000});
 // Use the real inputs with deterministic game steps; hold software rendering between those steps.
 await page.evaluate(()=>{const H=Heavell;H.renderer.__actualRender=H.renderer.render;H.renderer.render=()=>{};});
 if(tier==='desktop'){await page.keyboard.down('KeyW');}
 else {const stick=await page.locator('#stick').boundingBox();assert(stick);const cdp=await context.newCDPSession(page);const x=stick.x+stick.width/2,y=stick.y+stick.height/2;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-42}]});page.__touch=cdp;}
 await page.evaluate(()=>{for(let i=0;i<65;i++)Heavell.frame(1/60);});
 if(tier==='desktop')await page.keyboard.up('KeyW');else await page.__touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 const end=await page.evaluate(()=>{const H=Heavell,p=H.game.play.p;return{x:p.x,z:p.z}});
 const distance=Math.hypot(end.x-start.x,end.z-start.z);assert(distance>0.5);
 console.log('motion',revision,tier,distance); await page.evaluate(()=>{document.exitPointerLock?.();document.getElementById('pause').click();});assert(await page.locator('#stop').isVisible());await page.evaluate(()=>document.getElementById('resume').click());assert(!(await page.locator('#stop').isVisible()));
 await page.evaluate(()=>{document.exitPointerLock?.();document.getElementById('pause').click();document.getElementById('quit').click();});assert(await page.locator('#menu').isVisible());assert.equal(errs.length,0,errs.join('; '));assert.equal(visual.lost,false);
 result.push({revision,tier,start,end,distance,visual,missing:[...missing],errors:errs});
 console.log(JSON.stringify(result.at(-1)));
 }catch(e){console.error(revision,tier,e.message,'errors',errs,'missing',[...missing]);result.push({revision,tier,failed:e.message,errors:errs,missing:[...missing]});}
 await context.close();fs.writeFileSync(path.join(__dirname,'browser-results.json'),JSON.stringify(result,null,2));
}
}finally{await browser?.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
