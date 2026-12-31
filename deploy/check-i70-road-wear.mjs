// Paired compiled scene and texture fixture. No external resources, media or online accounts.
import {chromium} from '../engine/axiom/node_modules/playwright/index.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist-casino'),out='engine/axiom/visual-output/i70-road-wear';
await mkdir(out,{recursive:true});
const before=await readFile(process.env.BB_I70_BASE);
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const results=[];
try{
 for(const [width,height,night] of [[1280,720,0],[390,844,0],[844,390,1]])for(const variant of ['before','after']){
  const touch=width<1000,label=width+'-'+variant;
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:touch?'reduce':'no-preference',serviceWorkers:'block'});
  page.setDefaultTimeout(30000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.routeWebSocket(/.*/,ws=>ws.close());
  await page.route('**/*',async route=>{
   const req=route.request(),url=new URL(req.url());
   if(url.origin!=='https://blueback.test'||req.method()!=='GET'||url.pathname.startsWith('/api/')||/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname))return route.abort();
   const file=resolve(root,'.'+url.pathname);if(!file.startsWith(root+'/'))return route.abort();
   const body=variant==='before'&&url.pathname.endsWith('/i70.js')?before:await readFile(file).catch(()=>null);
   return body?route.fulfill({body,contentType:mime[extname(file)]||'application/octet-stream'}):route.fulfill({status:404,body:''});
  });
  await page.addInitScript(()=>{
   let seed=218614;Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
   const original=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(type,...args){
    const c=original.call(this,type,...args);
    if(!window.__roadTexture&&type==='2d'&&this.width===256&&this.height===512)window.__roadTexture=this;
    return c;
   };
  });
  try{
   await page.goto('https://blueback.test/casino-floor/i70.html?quality=low&night='+night+'&season=summer',{waitUntil:'domcontentloaded'});
   await page.waitForFunction(()=>window.I70?.start&&window.__roadTexture);
   // Mute test only before user gesture, retain actual controls and driving.
   await page.evaluate(()=>{if(window.BBStation){BBStation.begin=()=>{};BBStation.tick=()=>{};BBStation.set.on=false;}});
   const activate=async loc=>touch?loc.tap():loc.click();
   await activate(page.locator('[data-mode="castle"]'));await activate(page.locator('#i70-go'));await page.waitForFunction(()=>I70.st.phase==='drive');
   await page.waitForTimeout(350);
   const texture=await page.evaluate(()=>{
    const c=__roadTexture,ctx=c.getContext('2d'),data=ctx.getImageData(0,0,c.width,c.height).data;
    const mean=(x,y,w,h)=>{let total=0;for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){const a=(j*c.width+i)*4;total+=(data[a]+data[a+1]+data[a+2])/3;}return total/(w*h);};
    const u=d=>Math.floor((d-6.5)/11*256);
    return {w:c.width,h:c.height,edgeYellow:mean(u(7.5)-1,0,2,512),edgeWhite:mean(u(14.9)-1,0,2,512),dash:mean(u(11.2)-1,0,2,96),gap:mean(u(11.2)-1,110,2,80),track:mean(u(13.05+.76)-1,0,2,512),lane:mean(u(13.05)-1,0,2,512),png:c.toDataURL('image/png')};
   });
   await writeFile(out+'/'+label+'-texture.png',Buffer.from(texture.png.split(',')[1],'base64'));delete texture.png;
   assert.equal(texture.w,256);assert.equal(texture.h,512);assert.ok(texture.edgeYellow>130&&texture.edgeWhite>220&&texture.dash>220&&texture.gap<75);
   await page.screenshot({path:out+'/'+label+'-road.jpg',quality:94});
   const intervals=await page.evaluate(()=>new Promise(resolve=>{const a=[];let last=0;function step(t){if(last)a.push(t-last);last=t;if(a.length===24)resolve(a);else requestAnimationFrame(step);}requestAnimationFrame(step);}));
   const initial=await page.evaluate(()=>({v:I70.st.v,s:I70.st.s,phase:I70.st.phase}));
   assert.equal(initial.phase,'drive');
   if(touch){
    const b=page.locator('#t-gas');await b.scrollIntoViewIfNeeded();const rect=await b.boundingBox();
    const cdp=await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x+rect.width/2,y:rect.y+rect.height/2}]});
    try{await page.waitForFunction(()=>I70.st.v>0.2,{},{timeout:12000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
   }else{await page.keyboard.down('w');try{await page.waitForFunction(()=>I70.st.v>0.2,{},{timeout:12000});}finally{await page.keyboard.up('w');}}
   const after=await page.evaluate(()=>({v:I70.st.v,s:I70.st.s,phase:I70.st.phase,gfx:I70.gfx.state}));
   assert.equal(after.phase,'drive');assert.deepEqual(errors,[]);
   const sorted=intervals.slice().sort((a,b)=>a-b);
   results.push({variant,width,height,night,texture,initial,after,frameMedianMs:sorted[Math.floor(sorted.length/2)],frameP95Ms:sorted[Math.ceil(sorted.length*.95)-1],frameIntervals:intervals});
   console.log(JSON.stringify(results.at(-1)));
  }catch(e){await page.screenshot({path:out+'/'+label+'-failed.png'}).catch(()=>{});throw e;}finally{await page.close();}
 }
 for(let i=0;i<results.length;i+=2){const a=results[i],b=results[i+1];assert.ok(b.texture.track<b.texture.lane-2,'wheel path should have visible subtle wear');assert.ok(b.texture.edgeWhite>=a.texture.edgeWhite*.93&&b.texture.dash>=a.texture.dash*.93,'paint contrast must stay near baseline');}
}finally{await writeFile(out+'/results.json',JSON.stringify(results,null,2));await browser.close();}
