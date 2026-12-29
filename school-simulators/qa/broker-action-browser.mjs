// Independent synthetic broker exercise on the isolated school Worker; never a production request.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve,sep} from 'node:path';
import {chromium} from 'playwright';
import {handle} from '../worker.mjs';
const root=resolve('dist-school-preview/casino-floor'), results=[];
const env={ASSETS:{fetch:async request=>{
 try {
  const file=resolve(root,new URL(request.url).pathname.split('/').at(-1));
  assert(file.startsWith(root+sep)); const bytes=await readFile(file);
  return new Response(bytes,{headers:{'content-type':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html'}});
 }catch{return new Response('Missing',{status:404});}
}}};
const server=createServer(async(req,res)=>{
 try{const response=await handle(new Request('http://127.0.0.1:'+server.address().port+req.url,{method:req.method}),env,()=>{throw Error('No upstream permitted');});
  res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){res.writeHead(500);res.end(e.message);}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const initialPaper = {qty: 0, cash: 2500000, trades: []};
const buy = {side: 'BUY', q: 2, fill: 5013, idx: 40, pnl: null};
const sell = {side: 'SELL', q: 2, fill: 5013, idx: 43, pnl: 0};
const settledPaper = {qty: 0, cash: 2500000, trades: [buy, sell]};

async function exercise(browser, mobile) {
  const viewport = mobile ? {width:390,height:844} : {width:1280,height:800};
  const context = await browser.newContext({viewport, isMobile:mobile, hasTouch:mobile, acceptDownloads:true});
  const blocked = [], errors = [];
  try {
    await context.route('**/*', route => {
      const request = route.request();
      if (request.method() === 'GET' && new URL(request.url()).origin === origin) return route.continue();
      blocked.push(request.method() + ' ' + request.url());
      return route.abort();
    });
    await context.addInitScript(() => {
      window.audit = {draws:0, lost:0, restored:0, narration:0};
      const draw = WebGL2RenderingContext.prototype.drawElements;
      WebGL2RenderingContext.prototype.drawElements = function(...args) {
        if (!this.isContextLost()) window.audit.draws++;
        return draw.apply(this,args);
      };
      document.addEventListener('webglcontextlost', () => window.audit.lost++, true);
      document.addEventListener('webglcontextrestored', () => window.audit.restored++, true);
      if (window.speechSynthesis) speechSynthesis.speak = () => window.audit.narration++;
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico')) errors.push(response.status() + ' ' + response.url());
    });
    const response = await page.goto(origin + '/broker-school');
    assert.equal(response.status(), 200);
    assert.match(page.url(), /practice3d.html\?lab=broker$/);
    await page.waitForFunction(() => window.audit.draws > 0 && !document.querySelector('#action').disabled);
    assert.equal(await page.locator('input[type=radio],[data-answer]').count(), 0);
    assert.equal(await page.locator('#object option').count(), 4);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2));
    const activate = selector => mobile ? page.locator(selector).tap() : page.locator(selector).press('Enter');
    const act = async () => {
      if (mobile) await activate('#action');
      else {
        await page.locator('#view').focus();
        await page.keyboard.press('Enter');
      }
    };
    const select = id => page.locator('#object').selectOption(id);
    const waitForProgress = value => page.waitForFunction(n => document.querySelector('#progress').value === n, value);
    const getLog = async () => {
      const [file] = await Promise.all([page.waitForEvent('download'), activate('#export')]);
      assert.equal(file.suggestedFilename(), 'blueback-broker-practice.json');
      const report = JSON.parse(await readFile(await file.path(),'utf8'));
      assert.equal(report.lab, 'broker');
      assert.equal(report.trainingOnly, true);
      assert.deepEqual(Object.keys(report).sort(), ['lab','paper','run','trainingOnly']);
      return report;
    };
    const apply = async (object, progress) => {
      await select(object);
      await act();
      await waitForProgress(progress);
    };
    await context.setOffline(true);
    assert.deepEqual((await getLog()).paper, initialPaper);
    await activate('#narrate');
    await select('exit');
    await act();
    assert.match(await page.locator('#feedback').textContent(), /Select Market display/);
    assert.equal((await getLog()).run.step, 0);
    await apply('monitor', 1);
    await select('order');
    const beforeLoss = await getLog();
    await page.evaluate(() => {
      window.loss = document.querySelector('#view').getContext('webgl2').getExtension('WEBGL_lose_context');
      if (!window.loss) throw Error('WEBGL_lose_context missing');
      window.loss.loseContext();
    });
    await page.waitForFunction(() => window.audit.lost === 1 && document.querySelector('#action').disabled);
    await actWhilePaused(page);
    assert.deepEqual(await getLog(), beforeLoss);
    const drawsBeforeRestore = await page.evaluate(() => window.audit.draws);
    await page.waitForTimeout(1200);
    await page.evaluate(() => window.loss.restoreContext());
    await page.waitForFunction(() => window.audit.restored === 1 && document.querySelector('#graphics').textContent.includes('resume exercise'));
    await actWhilePaused(page);
    assert.deepEqual(await getLog(), beforeLoss);
    await activate('#resume-graphics');
    await page.waitForFunction(draws => window.audit.draws > draws, drawsBeforeRestore);
    await act();
    await waitForProgress(2);
    assert.deepEqual((await getLog()).paper, {qty:2,cash:2489974,trades:[buy]});
    for (const [index, price] of ['$50.11','$49.79','$50.15'].entries()) {
      await select('replay');
      await act();
      await waitForProgress(index === 2 ? 3 : 2);
      assert.ok((await page.locator('#system').textContent()).includes(price));
    }
    await apply('exit',4);
    const final = await getLog();
    assert.deepEqual(final.paper, settledPaper);
    assert.equal(final.run.completed,true);
    assert.deepEqual(final.run.actions.map(action=>action.operation), ['observe','buy','tick','tick','tick','reconcile']);
    await activate('#reset');
    assert.deepEqual((await getLog()).paper, initialPaper);
    await apply('monitor',1);
    await apply('order',2);
    assert.deepEqual((await getLog()).paper, {qty:2,cash:2489974,trades:[buy]});
    assert.deepEqual(await context.cookies(),[]);
    assert.equal(await page.evaluate(() => localStorage.length+sessionStorage.length),0);
    assert.deepEqual(blocked,[]);
    assert.deepEqual(errors,[]);
    const counts = await page.evaluate(() => window.audit);
    assert.equal(counts.narration,1);
    const row = {viewport, keyboard:!mobile, touch:mobile, settled:final.paper, actions:6,
      wrongDeskRejected:true, pausedPreservedState:true, explicitResume:true, localExport:true,
      offlineAfterLoad:true, storageEntries:0, externalRequests:blocked.length, ...counts};
    results.push(row);
    console.log('BROKER_FULL_ACTION_PASS',JSON.stringify(row));
  } finally {
    await context.close();
  }
}
async function actWhilePaused(page) {
  assert.equal(await page.locator('#action').isDisabled(),true);
  await page.locator('#view').focus();
  await page.keyboard.press('Enter');
}
let browser;
try {
  browser = await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  await exercise(browser, false);
  await exercise(browser, true);
} finally {
  await mkdir('simkit-broker-evidence',{recursive:true});
  await writeFile('simkit-broker-evidence/results.json',JSON.stringify(results,null,2));
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
