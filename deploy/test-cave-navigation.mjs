import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, basename, extname } from 'node:path';
import { chromium } from '../engine/axiom/node_modules/playwright/index.mjs';

const dist = resolve(process.env.CAVE_ASSET_DIR || 'dist-casino');
const evidence = resolve(process.env.EVIDENCE_DIR || 'cave-navigation-evidence');
await mkdir(evidence,{recursive:true});
const baseline = new Map(await Promise.all(['cave-world.html','cave-world.css'].map(async f=>[f,await readFile(resolve(evidence,'baseline-'+f))])));
const server=createServer(async(req,res)=>{
  try{
    const u=new URL(req.url,'http://localhost'), before=u.pathname.startsWith('/before/');
    const path=u.pathname.replace(/^\/(?:before|after)\//,'/'), file=resolve(dist,'.'+path);
    if(!file.startsWith(dist+'/')){res.writeHead(403).end();return;}
    const bytes=before&&path.startsWith('/casino-floor/')&&baseline.has(basename(path))?baseline.get(basename(path)):await readFile(file);
    const type={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json'}[extname(file)]||'application/octet-stream';
    res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);
  }catch{res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const profiles=[
  ['desktop',1024,640,false,false],['mobile',390,844,true,false],['tiny',320,568,true,true],
  ['landscape',640,360,true,true],['short-desktop',640,360,false,true],['wide-touch',844,390,true,false]
];
const report=[];
const hit=e=>{const a=e.getBoundingClientRect(),t=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return !!t&&(e===t||e.contains(t));};
try{
  for(const variant of ['before','after']) for(const [profile,width,height,touch,reduce] of profiles){
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:reduce?'reduce':'no-preference'});
    const page=await context.newPage(), errors=[], checks={};
    page.on('pageerror',e=>errors.push(String(e)));
    // Software renderer input diagnostic only: cap callbacks to avoid GPU
    // queue saturation. Never use these times as frame-rate/latency claims.
    await page.addInitScript(()=>{const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=fn=>setTimeout(()=>raf(fn),120);});
    await page.route('**/*',r=>r.request().url().startsWith(origin+'/')&&r.request().resourceType()!=='media'?r.continue():r.abort());
    async function press(sel){
      const l=page.locator(sel);
      try{await l.scrollIntoViewIfNeeded({timeout:3000});if(!(await l.evaluate(hit)))return false;
        await (touch?l.tap({timeout:4000}):l.click({timeout:4000}));return true;
      }catch{return false;}
    }
    try{
      await page.goto(origin+'/'+variant+'/casino-floor/cave-world.html?quality=low',{waitUntil:'domcontentloaded'});
      await page.waitForFunction(()=>window.CAVE&&document.querySelector('.sx8-dock'),{},{timeout:30000});
      checks.entry=await press('#click');
      checks.walk=await press('#walk-toggle')&&await page.locator('#walk-toggle').getAttribute('aria-pressed')==='true';
      checks.fly=await press('#walk-toggle')&&await page.locator('#walk-toggle').getAttribute('aria-pressed')==='false';
      // Establish the same closed native details state on both variants.
      await page.locator('#tele').evaluate(e=>e.open=false);
      checks.open_chambers=await press('#tele summary')&&(await page.locator('#tele').getAttribute('open'))!==null;
      if(['desktop','landscape','tiny','wide-touch'].includes(profile))await page.screenshot({path:resolve(evidence,variant+'-'+profile+'-menu.png')});
      for(let i=1;i<=6;i++){
        if((await page.locator('#tele').getAttribute('open'))===null) await press('#tele summary');
        const t=[.02,.20,.38,.55,.75,.86][i-1];
        checks['chamber_'+i]=await press('#stops button:nth-child('+i+')')&&await page.evaluate(t=>CAVE.camera.position.distanceTo(CAVE.cave.teleport(t))<3,t);
      }
      if((await page.locator('#tele').getAttribute('open'))!==null) await press('#tele summary');
      checks.music_open=await press('.sx8-anchor')&&await page.locator('#sx8-boombox').isVisible();
      checks.music_close=await press('.sx8-close')&&!(await page.locator('#sx8-boombox').isVisible());
      if(touch){for(const key of ['KeyW','KeyA','KeyS','KeyD','Space','KeyC','ShiftLeft'])checks['hit_'+key]=await page.locator('[data-key='+key+']').evaluate(hit);}
      else{await page.keyboard.press('Digit2');checks.keyboard_chamber=await page.evaluate(()=>CAVE.camera.position.distanceTo(CAVE.cave.teleport(.20))<3);}
      const render=await page.evaluate(()=>{const c=document.querySelector('canvas'),g=c.getContext('webgl2'),d=g.getExtension('WEBGL_debug_renderer_info');return {renderer:d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'unknown',buffer:[c.width,c.height],coarse:matchMedia('(pointer:coarse)').matches,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};});
      if(['desktop','landscape'].includes(profile))await page.screenshot({path:resolve(evidence,variant+'-'+profile+'-final.png')});
      report.push({variant,profile,width,height,checks,errors,render});
    }catch(e){report.push({variant,profile,width,height,checks,errors,failure:String(e)});}finally{await context.close();}
  }
}finally{await browser.close();await new Promise(r=>server.close(r));await writeFile(resolve(evidence,'report.json'),JSON.stringify(report,null,2));}
assert.equal(report.length,12);
for(const row of report.filter(x=>x.variant==='after')){
  assert.equal(row.failure,undefined,JSON.stringify(row));
  assert.equal(row.errors.length,0,JSON.stringify(row));
  assert.equal(Object.values(row.checks).every(Boolean),true,JSON.stringify(row));
}
const baselineRows=report.filter(x=>x.variant==='before');
assert.equal(baselineRows.every(row=>!row.failure&&row.errors.length===0),true,JSON.stringify(baselineRows));
assert.equal(baselineRows.find(row=>row.profile==='desktop').checks.open_chambers,false,'Reproduce desktop obstruction with real unmodified baseline');
console.log(JSON.stringify(report.map(x=>({variant:x.variant,profile:x.profile,passed:Object.values(x.checks).filter(Boolean).length,total:Object.keys(x.checks).length}))));
