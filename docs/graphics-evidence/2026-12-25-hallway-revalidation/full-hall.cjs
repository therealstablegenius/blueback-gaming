const {chromium}=require('playwright');
const {readFileSync,writeFileSync,existsSync}=require('fs');
const {basename}=require('path');
const {performance}=require('perf_hooks');
const origin='https://bluebackgaming.com', live='live', cand='candidate', output='evidence';
const profiles=[['desktop',1280,800,false,'no-preference'],['mobile',390,844,true,'reduce'],['compact',320,568,true,'reduce']];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 const browser=await chromium.launch({executablePath:'/tmp/chromium',proxy:{server:process.env.HTTPS_PROXY},args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
 const results=[];
 try{
 for(const [profile,w,h,touch,motion] of profiles) for(const variant of ['before','candidate']){
  const context=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:touch,hasTouch:touch,reducedMotion:motion,serviceWorkers:'block',ignoreHTTPSErrors:true});
  const page=await context.newPage();page.setDefaultTimeout(14000);
  const result={profile,w,h,touch,motion,variant,errors:[],blocked:[],races:[],requests:[]};results.push(result);let fail004=true;
  page.on('pageerror',e=>result.errors.push(String(e).slice(0,200)));
  await page.route('**/*',async route=>{
   const req=route.request(), u=new URL(req.url()),p=u.pathname;
   try{
   if(u.origin!==origin||req.method()!=='GET'||['media','websocket'].includes(req.resourceType())||/\.(mp3|mp4|wav|ogg|m4a|webm)$/i.test(p)||/^\/(api|casino|auth|admin|profile|session)(\/|$)/.test(p)||['fetch','xhr','eventsource'].includes(req.resourceType())&&!p.startsWith('/casino-floor/')){
    result.blocked.push(p.slice(0,100));return await route.abort();
   }
   if(p==='/casino-floor/'&&req.resourceType()==='document')return await route.fulfill({contentType:'text/html',body:readFileSync(variant==='candidate'?cand+'/live-index.html':live+'/_casino-floor_')});
   if(p==='/casino-floor/floor.css')return await route.fulfill({contentType:'text/css',body:readFileSync(variant==='candidate'?cand+'/floor.css.merged':live+'/floor.css')});
   if(p==='/casino-floor/hall-v2.js')return await route.fulfill({contentType:'text/javascript',body:readFileSync(variant==='candidate'?cand+'/hall-v2.js':live+'/hall-v2.js')});
   if(p.startsWith('/casino-floor/hall/')&&existsSync(live+'/hall/'+basename(p))){
    const file=basename(p);const delay={'BBH-001.webp':2200,'BBH-002.webp':1200,'BBH-003.webp':50}[file]||0;
    result.requests.push(file);
    if(delay)await sleep(delay);
    if(file==='BBH-004.webp'&&fail004)return await route.fulfill({status:404,body:'controlled failure'});
    return await route.fulfill({contentType:file.endsWith('.json')?'application/json':'image/webp',body:readFileSync(live+'/hall/'+file)});
   }
   return await route.continue();
   }catch(e){result.routeErrors=(result.routeErrors||0)+1}
  });
  const snap=()=>page.evaluate(()=>{const c=document.querySelector('#corridor');return {view:document.body.dataset.view,scene:c?.dataset.scene,name:document.querySelector('#hallSceneName')?.textContent,status:document.querySelector('#hallSceneStatus')?.textContent,saved:localStorage.getItem('bb-hall-scene'),progress:c?.style.getPropertyValue('--hall-progress'),look:c?.style.getPropertyValue('--look-x'),glints:c?.querySelectorAll('.hall-glints i').length,overflow:document.documentElement.scrollWidth>innerWidth,sceneNameVisible:!!document.querySelector('#hallSceneName')?.getClientRects().length,layer:[...c.querySelectorAll('.hall-scene')].map(x=>({on:x.classList.contains('on'),opacity:getComputedStyle(x).opacity,transition:getComputedStyle(x).transitionDuration,img:x.querySelector('img')?.getAttribute('src'),bg:x.style.backgroundImage}))}});
  const click=async sel=>{const l=page.locator(sel);await l.scrollIntoViewIfNeeded();const r=await l.boundingBox();const pt={x:r.x+r.width/2,y:r.y+r.height/2};const hit=await l.evaluate((el,p)=>el.contains(document.elementFromPoint(p.x,p.y)),pt);if(!hit)throw Error('Control blocked '+sel);if(touch)await page.touchscreen.tap(pt.x,pt.y);else await page.mouse.click(pt.x,pt.y)};
  const screen=async(label)=>{try{await page.screenshot({path:output+'/'+profile+'-'+variant+'-'+label+'.jpg',type:'jpeg',quality:85,timeout:10000})}catch(e){result.screenshotError=String(e).slice(0,160)}};
  try{
   const t=performance.now();await page.goto(origin+'/casino-floor/#/hallway',{waitUntil:'domcontentloaded',timeout:60000});
   await page.waitForFunction(()=>document.body.dataset.view==='hallway'&&document.querySelector('#corridor').dataset.scene==='flagship',null,{timeout:30000});result.readyMs=Math.round(performance.now()-t);await sleep(1250);result.initial=await snap();
   console.log(profile,variant,'ready',result.readyMs);
   await page.locator('#corridor').evaluate(x=>x.scrollIntoView({block:'center'}));await screen('initial');
   for(let i=0;i<3;i++)await click('#hallNext');
   await sleep(3300);result.race=await snap();
   console.log(profile,variant,'race',result.race.scene,result.race.saved);
   await click('#hallNext');await sleep(700);result.failed=await snap();await screen('failure');
   fail004=false;if(variant==='candidate'){await click('#hallNext');await page.waitForFunction(()=>document.querySelector('#corridor').dataset.scene==='BBH-004');await sleep(1250);result.retry=await snap()}
   await page.locator('#corridor').evaluate(x=>x.scrollIntoView({block:'center'}));
   result.doors=await page.evaluate(()=>[...document.querySelectorAll('#corridor .fp-door')].map(el=>{const r=el.getBoundingClientRect();return {href:el.getAttribute('href'),w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}));
   await page.locator('.hall-scene-picker').evaluate(x=>x.scrollIntoView({block:'center'}));
   result.picker=await page.evaluate(()=>[...document.querySelectorAll('.hall-scene-picker :is(button,select)')].map(el=>{const r=el.getBoundingClientRect();return {id:el.id,w:r.width,h:r.height,hit:el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}}));
   await page.locator('body').evaluate(x=>x.focus());await page.keyboard.down('KeyW');await sleep(250);await page.keyboard.up('KeyW');await page.keyboard.press('ArrowRight');result.move=await snap();
   // No spins or wagers: only existing room hash navigation.
   await click('#corridor .door-floor');await page.waitForFunction(()=>location.hash==='#/floor'&&document.body.dataset.view==='room',null,{timeout:12000});result.floorRoute=true;
  }catch(e){result.error=String(e).slice(0,600)}
  console.log(profile,variant,JSON.stringify({race:result.race?.scene,saved:result.race?.saved,failed:result.failed?.scene,retry:result.retry?.scene,doors:result.doors?.filter(x=>x.hit).length,picker:result.picker,move:result.move?.progress,floorRoute:result.floorRoute,error:result.error,errors:result.errors}));
  await context.close();writeFileSync(output+'/full-hall-results.json',JSON.stringify(results,null,2));
 }
 }finally{await browser.close()}
})().catch(e=>console.error(e));
