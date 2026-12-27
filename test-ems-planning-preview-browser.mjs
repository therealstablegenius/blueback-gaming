// Isolated browser integration: actual dialog markup, styles and both modules.
// The world renderer is intentionally stubbed, and outbound requests blocked.
// This does not qualify the actual WebGL world or any external feed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {createRequire} from 'node:module';
const {chromium}=createRequire(new URL('./engine/axiom/package.json',import.meta.url))('playwright');
const root=new URL('./axiom0-casino/floor/',import.meta.url);
const allowed=new Set(['kc-3d.html','kc-3d.css','kc-honk.css','kc-civic.css','homes.css','public-safety-manager.js','kc-living-core.js','kc-municipal-justice.js','ems-planning-preview.js']);
const mime={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8'};
const stub="import {connectPublicSafetyPanel} from './public-safety-manager.js'; connectPublicSafetyPanel(document.getElementById('public-safety'),document.getElementById('public-safety-btn'));";

test('planning remains independent of fictional calls and fails closed when unavailable',{timeout:60000},async()=>{
  const server=createServer(async(req,res)=>{
    const [,mode,file]=new URL(req.url,'http://localhost').pathname.split('/');
    try{
      if(!['normal','missing'].includes(mode)){res.writeHead(404).end();return;}
      if(file==='kc-3d.js'){res.writeHead(200,{'Content-Type':mime.js}).end(stub);return;}
      if(!allowed.has(file)||(mode==='missing'&&file==='ems-planning-preview.js')){res.writeHead(404).end();return;}
      res.writeHead(200,{'Content-Type':mime[file.split('.').pop()]}).end(await readFile(new URL(file,root)));
    }catch{res.writeHead(500).end();}
  });
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const origin='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
    browser=await chromium.launch({headless:true,args:['--disable-webgl']});
    for(const {mode,viewport} of [
      {mode:'normal',viewport:{width:1280,height:800}},
      {mode:'normal',viewport:{width:390,height:844}},
      {mode:'missing',viewport:{width:1280,height:800}},
    ]){
      const context=await browser.newContext({viewport});
      try{
        const denied=[];
        await context.route('**/*',route=>{
          if(route.request().url().startsWith(origin+'/'))return route.continue();
          denied.push(route.request().url());return route.abort();
        });
        const page=await context.newPage(),errors=[];
        page.on('pageerror',err=>errors.push(err.message));
        const url=origin+'/'+mode+'/kc-3d.html';
        await page.goto(url,{waitUntil:'load'});
        const panel=page.locator('#public-safety'),launcher=page.getByRole('button',{name:'Public safety calls',exact:true});
        // Focus the actual button then open using the keyboard, including narrow displays.
        await launcher.focus();await page.keyboard.press('Enter');
        assert.equal(await panel.isVisible(),true);
        await panel.getByRole('button',{name:'EMS exercise',exact:true}).click();
        const queue=panel.locator('[data-safety-queue]');
        assert.match(await queue.innerText(),/SIM-001 · EMS · .*QUEUED/);
        const before=await queue.innerText();
        await panel.locator('[data-ems-planning] > summary').click();
        const planning=panel.locator('[data-ems-planning]');
        const run=planning.getByRole('button',{name:'Run fictional wave',exact:true});
        const status=planning.locator('[data-ems-summary]');
        if(mode==='normal'){
          assert.equal(await run.isEnabled(),true);
          assert.match(await status.innerText(),/26 hypothetical requests; 23 within modeled capacity; 3 above capacity/);
          assert.match(await planning.locator('[data-ems-detail]').innerText(),/Sector C: 3\/6 within capacity, 3 above/);
          assert.match(await planning.locator('[data-ems-detail]').innerText(),/A–C accounting order/);
          const details=planning.locator('[data-ems-detail]');
          assert.match(await details.innerText(),/88.5% of fictional requests within capacity \(not actual service coverage\)/);
          assert.match(await details.innerText(),/10 station slots · 12 hospital slots · 10 effective slots per hour/);
          assert.match(await details.innerText(),/Ceiling limited by stations/);
          assert.match(await details.innerText(),/Peak hourly shortfall: 3 fictional requests/);

          await planning.getByLabel('Three-hour call wave').selectOption('2');
          await run.click();
          assert.match(await status.innerText(),/52 hypothetical requests; 30 within modeled capacity; 22 above capacity/);
          await planning.getByLabel('Three-hour call wave').selectOption('1');
          await planning.getByLabel('Travel-time multiplier').selectOption('2');
          await planning.getByLabel('One invented hospital unavailable').check();
          await run.focus();await page.keyboard.press('Enter');
          assert.match(await status.innerText(),/26 hypothetical requests; 18 within modeled capacity; 8 above capacity/);
          assert.match(await details.innerText(),/69.2% of fictional requests within capacity/);
          assert.match(await details.innerText(),/Ceiling limited by hospitals/);
          assert.match(await details.innerText(),/Peak hourly shortfall: 7 fictional requests/);
          assert.match(await details.innerText(),/Travel-time multiplier affects modeled travel time only/);

          assert.match(await planning.locator('[data-ems-detail]').innerText(),/Sector C: 2\/6 within capacity, 4 above/);
          assert.match(await planning.locator('[data-ems-detail]').innerText(),/Sector C: 16 min/);
          assert.deepEqual(errors,[]);
        }else{
          assert.equal(await run.isDisabled(),true);
          assert.match(await status.innerText(),/unavailable until the local planning module loads/);
          assert.equal(await planning.locator('form').getAttribute('method'),'dialog');
        }
        assert.equal(page.url(),url);
        assert.equal(await queue.innerText(),before,'aggregate exercise cannot modify call queue');
        assert.equal(await panel.isVisible(),true);
        await panel.getByRole('button',{name:'Advance SIM queue',exact:true}).click();
        assert.match(await queue.innerText(),/ASSIGNED_SIM/);
        await panel.getByRole('button',{name:'Advance SIM queue',exact:true}).click();
        assert.match(await queue.innerText(),/COMPLETE_SIM/);
        await panel.getByRole('button',{name:'Close',exact:true}).click();
        assert.equal(await panel.isVisible(),false);
        assert.equal(page.url(),url);
        // No data fetch, radio/audio request or form navigation left the fixture.
        assert.deepEqual(denied,[]);
      }finally{await context.close();}
    }
  }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
});
