// Paired input/occlusion fixture using the compiled world, never public sessions or media.
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { resolve,extname } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist-casino'),before=process.env.BB_MODAL_BASE;
const out='engine/axiom/visual-output/truth-modal';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const mime={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const results=[];
try {
  for(const [width,height,motion] of [[1280,720,'no-preference'],[390,844,'reduce'],[844,390,'reduce']]){
    for(const variant of ['before','after']){
      const touch=width<1000, label=width+'-'+variant;
      const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:touch,isMobile:touch,reducedMotion:motion,serviceWorkers:'block'});
      page.setDefaultTimeout(20000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url());
        if(url.origin!=='https://blueback.test'||req.method()!=='GET'||url.pathname.startsWith('/api/')||/\.(mp3|wav|ogg|m4a|mp4|webm)$/i.test(url.pathname))return route.abort();
        const file=resolve(root,'.'+url.pathname);
        if(!file.startsWith(root+'/'))return route.abort();
        let body=await readFile(file).catch(()=>null);
        if(variant==='before'&&/\/casino-floor\/(truth-ave\.css|sexchun8\.js)$/.test(url.pathname)){
          body=await readFile(resolve(before,url.pathname.split('/').pop()));
        }
        if(variant==='before'&&url.pathname.endsWith('/truth-ave.html')&&body)body=Buffer.from(body.toString().replaceAll(' data-radio-priority',''));
        return body?route.fulfill({body,contentType:mime[extname(file)]||'application/octet-stream'}):route.fulfill({status:404,body:''});
      });
      try{
        await page.goto('https://blueback.test/casino-floor/truth-ave.html?city=stl&quality=low',{waitUntil:'domcontentloaded'});
        await page.waitForFunction(()=>window.TruthAve?.city==='stl'&&window.BBStation&&!document.querySelector('#btn-start').disabled);
        // Synthetic station state only. Prevent official media/voice from being requested or played.
        await page.evaluate(()=>{const s=BBStation;s.begin=()=>{};s.tick=()=>{};s.set.on=true;s.set.vol=37;});
        const activate=async locator=>touch?locator.tap():locator.click();
        await activate(page.locator('#btn-start'));
        await page.waitForFunction(()=>document.body.dataset.phase==='running');
        await page.keyboard.press('p');
        const panel=page.locator('#pause-modal'),resume=page.locator('#btn-resume');
        await panel.waitFor({state:'visible'});
        await resume.scrollIntoViewIfNeeded();
        const sample=await page.evaluate(()=>{
          const s=BBStation,b=s.box,p=document.querySelector('#pause-modal'),button=document.querySelector('#btn-resume');
          // Deliberately reproduce worst-case stale placement, independent of asynchronous radio metadata.
          s.undock();s.shift(0,0);
          const r=button.getBoundingClientRect(),br=b.getBoundingClientRect();
          s.shift(r.x+r.width/2-br.x-br.width/2,r.y+r.height/2-br.y-br.height/2);
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
          return {visibility:getComputedStyle(b).visibility,pointer:getComputedStyle(b).pointerEvents,hit:button.contains(hit),radioIntercept:b.contains(hit),button:[r.x,r.y,r.width,r.height],viewport:[innerWidth,innerHeight]};
        });
        await page.screenshot({path:out+'/'+label+'-pause.png'});
        const docking=await page.evaluate(()=>{
          const s=BBStation,p=document.querySelector('#pause-modal'),b=s.box;
          s.undock();s.shift(0,0);
          const styles=()=>[p.style.maxHeight,p.style.translate,p.style.overflowY,p.style.alignItems,p.style.justifyContent];
          const saved=styles(),prefs=[s.set.on,s.set.vol,s.live,s.held];
          s.dock([p],'t');
          // Simulate the next normal layout pass.
          s.place();
          return {restored:JSON.stringify(styles())===JSON.stringify(saved),docked:!!s.docked,prefsUnchanged:JSON.stringify(prefs)===JSON.stringify([s.set.on,s.set.vol,s.live,s.held]),radioNodeSame:s.box===b};
        });
        if(variant==='after'){
          assert.equal(sample.visibility,'hidden');assert.equal(sample.pointer,'none');assert.equal(sample.hit,true);
          assert.equal(docking.restored,true);assert.equal(docking.docked,false);assert.equal(docking.prefsUnchanged,true);assert.equal(docking.radioNodeSame,true);
          await activate(page.locator('#btn-settings'));await page.locator('#ta-settings').waitFor({state:'visible'});
          assert.equal(await page.locator('.sx8').evaluate(e=>getComputedStyle(e).visibility),'hidden');
          await activate(page.locator('#ta-settings-close'));await page.locator('#ta-settings').waitFor({state:'hidden'});
          for(let i=0;i<3;i++){
            await activate(resume);await panel.waitFor({state:'hidden'});
            assert.equal(await page.locator('.sx8').evaluate(e=>getComputedStyle(e).visibility),'visible');
            assert.equal(await page.evaluate(()=>BBStation.set.on&&BBStation.set.vol===37),true);
            if(i!==2){await page.keyboard.press('p');await panel.waitFor({state:'visible'});}
          }
        }
        results.push({variant,width,height,motion,sample,docking,resumeCycles:variant==='after'?3:0,pageErrors:errors});
        console.log(JSON.stringify(results.at(-1)));
      }catch(e){await page.screenshot({path:out+'/'+label+'-failed.png'}).catch(()=>{});throw e;}
      finally{await page.close();}
    }
  }
  assert.ok(results.filter(r=>r.variant==='before').every(r=>r.sample.visibility==='visible'));
}finally{await writeFile(out+'/results.json',JSON.stringify(results,null,2));await browser.close();}
