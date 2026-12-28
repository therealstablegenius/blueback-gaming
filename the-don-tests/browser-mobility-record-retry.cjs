const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=new URL(process.env.LOCAL_TEST_URL||'http://127.0.0.1:8766/');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname),'Local fixture server only');
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
 try{
 for(const [mode,viewport] of [['desktop',{width:1280,height:900}],['touch',{width:390,height:844}]]){
  const context=await browser.newContext({viewport,hasTouch:mode==='touch',isMobile:mode==='touch'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404'))errors.push(m.text())});
  await page.addInitScript(()=>{
   const key='bb-the-don-living-garden-v1',read=Storage.prototype.getItem,write=Storage.prototype.setItem;
   window.__gardenBlocked=false;window.__gardenWrites=0;
   write.call(localStorage,key,JSON.stringify({courses:{zephyr:0},visited:['clinic']}));
   Storage.prototype.getItem=function(k){if(k===key&&window.__gardenBlocked)throw new DOMException('Test read denial','SecurityError');return read.call(this,k)};
   Storage.prototype.setItem=function(k,v){if(k===key){window.__gardenWrites++;if(window.__gardenBlocked)throw new DOMException('Test write denial','QuotaExceededError')}return write.call(this,k,v)};
   window.__setGarden=v=>write.call(localStorage,key,JSON.stringify(v));
  });
  await page.goto(new URL('/public/the-don/mobility.html?vehicle=zephyr&role=don&episode=9',base).href);
  await page.locator('body[data-ready=true]').waitFor();
  assert.equal(await page.locator('#fleet-retry-records').isVisible(),false);
  const click=selector=>mode==='touch'?page.locator(selector).tap():page.locator(selector).click();
  await click('#fleet-pin');
  await page.evaluate(()=>window.__gardenBlocked=true);
  await page.selectOption('#fleet-progress','untried');
  assert.equal(await page.locator('#fleet-retry-records').isVisible(),true);
  assert.equal(await page.locator('[data-craft=zephyr]').count(),0);
  await click('#fleet-retry-records');
  assert.match(await page.locator('#fleet-record-source').innerText(),/Still unable/);
  assert.equal(await page.evaluate(()=>window.__gardenWrites),0);
  await page.evaluate(()=>{window.__gardenBlocked=false;window.__setGarden({courses:{deepwatch:5},visited:['mess'],meals:4})});
  await click('#fleet-retry-records');
  assert.equal(await page.locator('#fleet-retry-records').isVisible(),false);
  assert.match(await page.locator('#fleet-record-source').innerText(),/available and saved/);
  assert.equal(await page.locator('[data-craft=zephyr]').count(),1);
  assert.equal(await page.locator('[data-craft=deepwatch]').count(),0);
  assert.equal(await page.locator('#fleet-progress').inputValue(),'untried');
  assert.equal(await page.locator('#episode').inputValue(),'9');
  assert.equal(await page.locator('#role').inputValue(),'don');
  assert.equal(await page.locator('#comparison-reference').innerText(),'Zephyr Escort Jet (reference)');
  assert.equal(await page.evaluate(()=>document.activeElement.id),'fleet-progress');
  assert.equal(await page.evaluate(()=>window.__gardenWrites),0);
  assert.equal(await page.evaluate(()=>window.TheDonMobility.snapshot()),null);
  assert.equal(await page.locator('canvas').count(),0);
  assert.deepEqual(errors,[]);
  const overflow=await page.locator('#hangar').evaluate(e=>e.scrollWidth>e.clientWidth);
  assert.equal(overflow,false);
  console.log(mode+': retry denial/recovery; selection, role/chapter, comparison, read-only filter, focus, no GL allocation, no horizontal overflow; PASS');
  await context.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
