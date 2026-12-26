import {createRequire} from 'node:module'; const {chromium,devices}=createRequire(import.meta.url)('playwright');
import {writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const records=[];
for (const revision of ['baseline','candidate']) {
 for(const [device,context] of [['desktop',{viewport:{width:1200,height:800}}],['touch',{...devices['iPhone 13']}]]) {
 let browser;
 try {
  browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
  const ctx=await browser.newContext(context),page=await ctx.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto((process.env.BASE_URL||'http://127.0.0.1:8765')+'/'+revision+'/cave-kit.html?quality='+(device==='touch'?'low':'high'));
  await page.locator('canvas').waitFor({timeout:20000});
  await page.screenshot({path:(process.env.EVIDENCE_DIR||'.')+'/'+revision+'-'+device+'.png'});
  // Move onto the existing attach radius without modifying game state.
  if(device==='touch'){
   const cdp=await ctx.newCDPSession(page),r=await page.locator('[data-code="KeyW"]').boundingBox();
   const point={x:r.x+r.width/2,y:r.y+r.height/2};
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
   await page.waitForTimeout(260);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
   await page.locator('[data-code="KeyE"]').tap();
  }else{
   await page.keyboard.down('w');await page.waitForTimeout(260);await page.keyboard.up('w');
   await page.keyboard.press('e');
  }
  await page.waitForTimeout(150);
  assert.match(await page.locator('#mode-badge').textContent(),/RAPPELLING/);
  assert.deepEqual(errors,[]);
  records.push({revision,device,launched:true,canvas:true,mode:await page.locator('#mode-badge').textContent(),errors});
 }catch(e){records.push({revision,device,launched:!!browser,error:String(e)});}
 finally{await browser?.close();}
 }
}
writeFileSync((process.env.EVIDENCE_DIR||'.')+'/browser-attempts.json',JSON.stringify(records,null,2));
console.log(records.map(x=>({revision:x.revision,device:x.device,launched:x.launched,error:x.error?.split('\n')[0]})));
