// Candidate-only test: exact source vertices for one in-bound surface ways.
// Use a disposable in-memory store; all external and API network calls blocked.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'london-v88-evidence');
await mkdir(out,{recursive:true});
const rows=JSON.parse(await readFile(resolve(process.env.LONDON_FIXTURES || 'docs/street-atlas/sources/london-v88-browser-fixtures.json'),'utf8'));
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report=[];
try {
 for (const [name,w,h,mobile] of [['desktop',1100,720,false],['mobile',390,844,true]]) {
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{let u=new URL(r.request().url());return u.origin!==origin||u.pathname.startsWith('/api/')?r.abort():r.continue()});
  await page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.TruthAve&&!document.getElementById('btn-start').disabled,null,{timeout:120000});
  if(mobile)await page.locator('#btn-start').tap();else await page.locator('#btn-start').click();
  await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:60000});
  const samples=[];
  for(const r of rows){
   // Midpoint of the longest edge avoids a coincident junction.
   const edges=r.coordinates.slice(1).map((b,i)=>[r.coordinates[i],b]).sort((a,b)=>Math.hypot(b[1][0]-b[0][0],b[1][1]-b[0][1])-Math.hypot(a[1][0]-a[0][0],a[1][1]-a[0][1]));
   const [a,b]=edges[0],lon=(a[0]+b[0])/2,lat=(a[1]+b[1])/2;
   const expected=r.expected_runtime_name,source=r.source_id;
   const t=await page.evaluate(({lon,lat,source})=>{
    const ta=TruthAve,atlas=ta.atlas,p=atlas.latLonToMeters(lat,lon);
    ta.core.setPosition(p.x,p.z,0);
    const rs=atlas.roadSegments.filter(s=>s.sourceWayId===source);
    const near=rs.some(s=>{const dx=s.x2-s.x1,dz=s.z2-s.z1, f=Math.max(0,Math.min(1,((p.x-s.x1)*dx+(p.z-s.z1)*dz)/(dx*dx+dz*dz)));return Math.hypot(p.x-s.x1-f*dx,p.z-s.z1-f*dz)<1e-7;});
    return {exactCenterline:near,roadSegments:rs.length,localOSM:rs.every(q=>q.localOSM),location:atlas.getPlayerLocationTelemetry(p.x,p.z),center:p,blocked:atlas.colliders?.filter(c=>p.x>=c.minX&&p.x<=c.maxX&&p.z>=c.minZ&&p.z<=c.maxZ&&c.maxY>1&&c.minY<1).map(c=>c.tag)||[]};
   },{lon,lat,source});
   assert.ok(t.roadSegments>0&&t.localOSM&&t.exactCenterline);assert.equal(t.location.street,expected);assert.deepEqual(t.blocked,[]);
   assert.ok(Math.abs(+t.location.lat-lat)<=.000001&&Math.abs(+t.location.lon-lon)<=.000001);
   await page.waitForFunction(e=>document.querySelector('#hud-street').textContent===e,expected,{timeout:15000});
   t.hud=await page.locator('#hud-street').textContent();t.gps=await page.locator('#hud-gps').textContent();
   samples.push({source,expected,...t});
  }
  // Short actual walking input from last fixture; not a complete route/drive.
  const initial=await page.evaluate(()=>[TruthAve.core.x,TruthAve.core.z]);
  if(mobile){
   const b=await page.locator('#stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height*.8;
   const cdp=await ctx.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   try{await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.25,initial,{timeout:15000})}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach()}
  }else{await page.keyboard.down('KeyS');try{await page.waitForFunction(([x,z])=>Math.hypot(TruthAve.core.x-x,TruthAve.core.z-z)>.25,initial,{timeout:15000})}finally{await page.keyboard.up('KeyS')}}
  assert.deepEqual(errors,[]);
  const moved=await page.evaluate(()=>[TruthAve.core.x,TruthAve.core.z]);
  report.push({name,samples,movementM:Math.hypot(moved[0]-initial[0],moved[1]-initial[1]),errors});
  await page.screenshot({path:resolve(out,name+'.png')});await ctx.close();
  console.log(name,'boundary/bridge/approach HUD checks and walking input passed');
  await writeFile(resolve(out,'result.json'),JSON.stringify(report,null,2));
 }
} finally {await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
