// Run after build:casino with local Playwright. Every request goes to a disposable
// loopback server or a fixture. The public service is never contacted.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
import {chromium} from 'playwright';
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,
 headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const solo='/room?game=solitaire&play=solo';
try{
 for(const width of [1280,390,320]){
  const mobile=width<600;
  const context=await browser.newContext({viewport:{width,height:mobile?844:720},isMobile:mobile,hasTouch:mobile,
    timezoneId:'America/Chicago',locale:'en-US',reducedMotion:mobile?'reduce':'no-preference',serviceWorkers:'block'});
  const page=await context.newPage(),errors=[],writes=[],moves=[];
  let mode='html',checks=0;
  page.setDefaultTimeout(15000);
  page.on('pageerror',e=>errors.push(e.stack||e.message));
  await page.route('**/*',async route=>{
   const req=route.request(),u=new URL(req.url());
   if(u.origin!==origin)return route.abort();
   if(u.pathname.startsWith('/casino/')&&req.method()!=='GET')writes.push(u.pathname);
   if(u.pathname.endsWith('/action')&&req.method()==='POST'){
    moves.push(req.postDataJSON());
    if(moves.length===1){
     // The local server takes the action, but the client loses the acknowledgment.
     const response=await route.fetch();
     if(!response.ok())errors.push('Local move rejected: '+response.status());
     return route.fulfill({status:500,contentType:'text/html',body:'<!doctype html>Lost response'});
    }
   }
   if(u.pathname==='/casino/me'){
    checks++;
    if(mode==='limit')return route.fulfill({status:503,headers:{'Retry-After':'8089',Date:'Wed, 23 Dec 2026 21:45:11 GMT'},json:{reason:'daily-limit',detail:'private server text'}});
    if(mode==='html')return route.fulfill({status:500,contentType:'text/html',body:'<!doctype html>Server failure'});
    if(mode==='text')return route.fulfill({status:500,contentType:'text/plain',body:'error code: 1101'});
    if(mode==='bad401')return route.fulfill({status:401,contentType:'text/html',body:'<html>Throttled</html>'});
    if(mode==='empty')return route.fulfill({status:200,json:{}});
    if(mode==='offline')return route.abort();
   }
   return route.continue();
  });
  try{
   await page.goto(origin+solo,{waitUntil:'domcontentloaded'});
   const retry=page.getByRole('button',{name:'Retry connection',exact:true});
   const press=el=>mobile?el.tap():el.click();
   for(const failure of ['html','text','bad401','empty','offline']){
    mode=failure;
    if(checks>0&&failure!=='html')await press(retry);
    await retry.waitFor();
    await page.waitForFunction(()=>document.querySelector('#setup-message').innerText.includes('couldn’t connect'));
    assert.ok(await retry.isEnabled());
    assert.equal(await page.locator('#solo-table').isVisible(),false);
    assert.equal(await page.locator('#create-table').isVisible(),false);
    assert.doesNotMatch(await page.locator('#room-setup').innerText(),/Unexpected token|1101|SyntaxError|<!doctype|failed to fetch/i);
    const rect=await retry.boundingBox();
    assert.ok(rect.x>=0 && rect.x+rect.width<=width+1);
   }
   mode='limit';await press(retry);
   await page.waitForFunction(()=>document.querySelector('#setup-message').textContent.includes('daily server limit'));
   const notice=await page.locator('#setup-message').innerText();
   assert.match(notice,/6:00\s*PM CST/);
   assert.doesNotMatch(notice,/private server text/);
   assert.equal(checks,6);
   assert.deepEqual(writes,[]);
   mode='normal';await press(retry);
   await page.locator('#solo-table').waitFor();
   await page.locator('#available-tables p').first().waitFor();
   assert.deepEqual(writes,[]);
   await page.goto(origin+'/room?id=sample-invite',{waitUntil:'domcontentloaded'});
   await page.locator('#join-table').waitFor();
   assert.deepEqual(writes,[]);
   mode='limit';
   await page.goto(origin+'/#tables',{waitUntil:'domcontentloaded'});
   await page.locator('#lobby-tables [role=status]').waitFor();
   assert.match(await page.locator('#lobby-tables').innerText(),/daily server limit/);
   await page.evaluate(()=>document.querySelector('#opening-skip')?.click());
   mode='normal';await press(page.locator('#refresh-tables'));
   await page.locator('#lobby-tables a[href*="solitaire"]').first().waitFor();
   assert.deepEqual(writes,[]);
   await page.goto(origin+solo,{waitUntil:'domcontentloaded'});
   await page.locator('#room-play').waitFor({timeout:30000});
   assert.equal(writes.filter(p=>p==='/casino/guest').length,1);
   assert.equal(writes.filter(p=>p==='/casino/rooms').length,1);
   const stock=page.getByRole('button',{name:/^Stock [0-9]+$/});
   const before=Number((await stock.innerText()).split(' ').at(-1));
   await press(stock);
   await page.locator('#retry-action').waitFor();
   assert.equal(moves.length,1,'the station must not capture the first stock tap');
   const station=page.locator('body > .sx8');
   assert.ok(await station.isVisible());
   const [panel,play]=await Promise.all([station.boundingBox(),page.locator('#room-play').boundingBox()]);
   assert.ok(panel.y>=play.y+play.height-1,'the expanded radio must stay clear of the table');
   await press(page.locator('#retry-action'));
   await page.getByRole('button',{name:'Stock '+(before-1),exact:true}).waitFor();
   assert.equal(moves.length,2);
   assert.deepEqual(moves[0],moves[1]);
   await press(page.getByRole('button',{name:'Go to radio controls'}));
   assert.ok(await page.locator('.sx8-sw').evaluate(e=>e===document.activeElement));
   assert.equal(moves.length,2);
   await page.reload({waitUntil:'domcontentloaded'});
   await page.locator('#room-play').waitFor({timeout:30000});
   assert.equal(writes.filter(p=>p==='/casino/guest'||p==='/casino/rooms').length,2);
   await page.getByRole('button',{name:'Stock '+(before-1),exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log(width,'passed six failed session responses including quota, manual retry, invitation, lobby, solo, lost move acknowledgment, same-key retry and reload');
  }catch(e){console.error({width,mode,checks,writes,errors,setup:await page.locator('#setup-message').textContent({timeout:500}).catch(()=>null)});throw e}
  finally{await context.close()}
 }
}finally{await browser.close();server.close()}
