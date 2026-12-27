// Local-only browser fixture: actual KC HTML and public-safety modules, with deliberate
// graphics bootstrap failure/single-owner stubs. No live map requests or external audio.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';

const {chromium}=createRequire(new URL('./engine/axiom/package.json',import.meta.url))('playwright');
const root=new URL('./axiom0-casino/floor/',import.meta.url);
const allowed=new Set(['kc-3d.html','kc-3d.css','kc-honk.css','kc-civic.css','homes.css','public-safety-fallback.js','public-safety-manager.js','kc-living-core.js','kc-municipal-justice.js']);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
const owners={
  failed:"throw new Error('FIXTURE_WEBGL_UNAVAILABLE');",
  missingExport:"import {MissingRenderer} from './missing-renderer.js';",
  healthy:"import {connectPublicSafetyPanel} from './public-safety-manager.js'; const d=document.getElementById('public-safety'); connectPublicSafetyPanel(d,document.getElementById('public-safety-btn')); d.dataset.safetyMode='world';"
};
test('actual public safety HTML and independent modules survive graphics boot errors in Chromium',{timeout:60000},async()=>{
  const server=createServer(async(req,res)=>{
    const [,mode,file]=new URL(req.url,'http://localhost').pathname.split('/');
    try{
      if(!Object.hasOwn(owners,mode)){res.writeHead(404).end();return;}
      if(file==='kc-3d.js'){res.writeHead(200,{'Content-Type':mime.js}).end(owners[mode]);return;}
      if(mode==='missingExport'&&file==='missing-renderer.js'){res.writeHead(200,{'Content-Type':mime.js}).end('export const OtherRenderer=1;');return;}
      if(!allowed.has(file)){res.writeHead(404).end();return;}
      const bytes=await readFile(new URL(file,root));
      res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]}).end(bytes);
    }catch{res.writeHead(500).end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true,args:['--disable-webgl']});
    for(const mode of Object.keys(owners)){
      const context=await browser.newContext({viewport:{width:1280,height:800}});
      try{
        // Deny all network requests outside this synthetic local fixture.
        await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
        const page=await context.newPage(),errors=[];
        page.on('pageerror',err=>errors.push(err.message));
        await page.goto(origin+'/'+mode+'/kc-3d.html',{waitUntil:'load'});
        const expected=mode==='healthy'?'world':'manual';
        const panel=page.locator('#public-safety');
        await panel.waitFor({state:'attached'});
        assert.equal(await panel.getAttribute('data-safety-mode'),expected);
        await page.getByRole('button',{name:'Public safety calls',exact:true}).click();
        assert.equal(await panel.isVisible(),true);
        const auto=panel.locator('[data-safety-auto]');
        assert.equal(await auto.isDisabled(),mode!=='healthy');
        const note=panel.locator('[data-safety-map-status]');
        assert.match(await note.innerText(),mode==='healthy'?/Assigned SIM vehicles drive/:/No vehicle animation or automatic SIM calls/);
        // Read the actual locally served module, never follow external links.
        // The module has already been loaded by the fallback or healthy owner.
        const expectedSources=await page.evaluate(async()=>{
          const {PUBLIC_SAFETY_SOURCES}=await import(new URL('public-safety-manager.js',location.href).href);
          return PUBLIC_SAFETY_SOURCES.map(s=>[s.label,s.url]);
        });
        const actualSources=await panel.locator('[data-safety-sources] > li').evaluateAll(rows=>rows.map(row=>{
          const a=row.querySelector('a');return [a?.textContent,a?.getAttribute('href')];
        }));
        assert.deepEqual(actualSources,expectedSources);
        for(const name of ['Police exercise','Fire exercise','EMS exercise'])
          await panel.getByRole('button',{name,exact:true}).click();
        const board=panel.locator('[data-safety-queue] > li');
        assert.equal(await board.count(),3);
        const queued=await board.allTextContents();
        for(const [i,[service,asset]] of [['POLICE','police'],['FIRE','fire'],['EMS','ambulance']].entries()){
          const id='SIM-'+String(i+1).padStart(3,'0');
          assert.ok(queued[i].startsWith(id+' · '+service+' · '),queued[i]);
          assert.match(queued[i],/ · QUEUED · /);assert.ok(queued[i].includes(' · '+asset+' · '),queued[i]);
        }
        for(let i=0;i<6;i++)await panel.getByRole('button',{name:'Advance SIM queue',exact:true}).click();
        assert.equal((await board.allTextContents()).filter(s=>s.includes('COMPLETE_SIM')).length,3);
        await panel.getByRole('button',{name:'Clear',exact:true}).click();
        assert.match(await board.innerText(),/No simulated calls queued/);
        await panel.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await panel.isVisible(),false);
        if(mode==='failed')assert.ok(errors.some(s=>s.includes('FIXTURE_WEBGL_UNAVAILABLE')));
        if(mode==='missingExport')assert.ok(errors.some(s=>s.includes('MissingRenderer')));
        if(mode==='healthy')assert.deepEqual(errors,[]);
      }finally{await context.close();}
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});
