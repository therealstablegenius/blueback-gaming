// Offline disposable centerline walking diagnostic; one initial placement per viewport. Not a pedestrian-route certification.
// No lane, traffic legality, grade or crossing route certification. One initial placement per case.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {localServer,openStore} from '../local.mjs';
import {MachineCore} from '../src/machine.ts';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=resolve(process.env.EVIDENCE_DIR||'london-v110-return-evidence');
await mkdir(out,{recursive:true});
const allCases=JSON.parse(await readFile('docs/street-atlas/sources/london-v110-return-seams.json','utf8')).cases;
const idx=Number(process.env.BRIDGE_CASE_INDEX);assert.ok(Number.isInteger(idx)&&idx>=0&&idx<allCases.length,'explicit case index required');const cases=[allCases[idx]];
assert.ok(cases.length>0);
const raw=await readFile('axiom0-casino/floor/london-crossings.js','utf8');
const ways=Function(raw.replace(/^export /gm,'')+';return sourceLondonCrossings')();
for (const c of cases) {
 assert.deepEqual(c.from.p,c.to.p);
 for(const e of [c.from,c.to]){
  const [id,n,width,p]=ways.find(w=>w[0]===e.id);
  assert.equal(n,e.n);
  assert.ok(JSON.stringify(p.slice(0,2))===JSON.stringify([e.p,e.q])||JSON.stringify(p.slice(-2).reverse())===JSON.stringify([e.p,e.q]),'must be exact consecutive source endpoints');
 }
}
const server=localServer(new MachineCore(openStore()),{assetsDir:resolve('dist-casino')});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const report=[];
try {
 for(const [name,w,h,mobile] of [['desktop-keyboard-1280x720',1280,720,false],['mobile-touch-390x844',390,844,true]]) {
  const ctx=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  const page=await ctx.newPage(),errors=[];
  await page.addInitScript(()=>{window.bbBridgeFrames=0;const f=()=>{window.bbBridgeFrames++;requestAnimationFrame(f)};requestAnimationFrame(f)});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{let u=new URL(r.request().url());return u.origin!==origin||u.pathname.startsWith('/api/')?r.abort():r.continue()});
  await page.goto(origin+'/casino-floor/truth-ave.html?city=ldn&osm=0&quality=low'+(mobile?'&touch=1':''),{waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.TruthAve&&!document.getElementById('btn-start').disabled,null,{timeout:120000});
  if(mobile) await page.locator('#btn-start').tap(); else await page.locator('#btn-start').click();
  await page.waitForFunction(()=>TruthAve.state.phase==='running'&&TruthAve.core.tick>0,null,{timeout:300000});
  const trace=()=>page.evaluate(()=>{
   const t=TruthAve,d=t.vehicles.driving,c=t.core,p=d||c,a=t.atlas,g=a.metersToLatLon(p.x,p.z);
   return {driving:!!d,x:p.x,z:p.z,yaw:d?.yaw,v:d?.v,position:[c.x,c.z],street:document.querySelector('#hud-street').textContent,gps:document.querySelector('#hud-gps').textContent,calculated:g,telemetry:a.getPlayerLocationTelemetry(p.x,p.z),paused:t.state.paused,phase:t.state.phase,tick:c.tick,stall:t.vehicles.stall,frames:window.bbBridgeFrames,wallMs:performance.now()};
  });
  for(const c of cases){
   const row={viewport:name,from:c.from.n,to:c.to.n,sourceWayIds:[c.from.id,c.to.id],success:false};
   report.push(row);
   try{
    row.setup=await page.evaluate(c=>{
     const t=TruthAve,a=t.atlas,geo=p=>a.latLonToMeters(p[1],p[0]),s=geo(c.from.p),p=geo(c.from.q),q=geo(c.to.q);
     if(t.vehicles.driving) throw new Error('fresh walking fixture unexpectedly driving');
     const len=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
     const sample=(p,m)=>({x:s.x+(p.x-s.x)*m/len(p,s),z:s.z+(p.z-s.z)*m/len(p,s)});
     const first=sample(p,5),last=sample(q,3),ux=(s.x-first.x)/5,uz=(s.z-first.z)/5,yaw=Math.atan2(ux,uz);
     const exact=e=>a.roadSegments.some(r=>r.sourceWayId===e.id&&r.localOSM&&r.streetName===e.n&&[[r.x1,r.z1,r.x2,r.z2],[r.x2,r.z2,r.x1,r.z1]].some(v=>{const p=geo(e.p),q=geo(e.q);return Math.hypot(v[0]-p.x,v[1]-p.z,v[2]-q.x,v[3]-q.z)<1e-7}));
     const collision=(x,z)=>a.colliders?.filter(k=>x>=k.minX&&x<=k.maxX&&z>=k.minZ&&z<=k.maxZ&&k.maxY>0.4).map(k=>k.tag)||[];
     const startStreet=a.getPlayerLocationTelemetry(first.x,first.z),targetStreet=a.getPlayerLocationTelemetry(last.x,last.z);
     t.core.setPosition(first.x,first.z,0);t.look(Math.atan2(-ux,-uz),0);
     return {first,last,seam:s,ux,uz,exact:[exact(c.from),exact(c.to)],startStreet,targetStreet,collision:[collision(first.x,first.z),collision(last.x,last.z)]};
    },c);
    assert.ok(row.setup.exact.every(Boolean),'exact mapped edge missing');
    assert.equal(row.setup.startStreet.street,c.from.n,'source centerline starting label');
    assert.equal(row.setup.targetStreet.street,c.to.n,'source centerline target label');
    assert.equal(await page.evaluate(()=>!!TruthAve.vehicles.driving),false);
    await page.waitForFunction(n=>document.querySelector('#hud-street').textContent===n,c.from.n,{timeout:30000});
    row.initial=await trace();
    row.frameStart=row.initial.frames;
    const cross=async()=>{
      const handle=await page.waitForFunction(({s,ux,uz,n,x,z})=>{
      const T=TruthAve,d=T.core;if(T.vehicles.driving)return false;
      const a=T.atlas,g=a.metersToLatLon(d.x,d.z),t=a.getPlayerLocationTelemetry(d.x,d.z);
      const gps=document.querySelector('#hud-gps').textContent,street=document.querySelector('#hud-street').textContent;
      const expected=Math.abs(+t.lat).toFixed(6)+'°'+(+t.lat>=0?'N':'S')+', '+Math.abs(+t.lon).toFixed(6)+'°'+(+t.lon>=0?'E':'W');
      const hc=document.querySelector('#kc-cross'), crossOK=!t.cross||(!hc.hidden&&hc.textContent==='NEAREST CROSS ST · '+t.cross);
      if(crossOK&&(d.x-s.x)*ux+(d.z-s.z)*uz>1.5&&Math.hypot(d.x-x,d.z-z)>6.5&&street===n&&t.street===n&&gps===expected)
       return {driving:false,x:d.x,z:d.z,position:[T.core.x,T.core.z],street,gps,calculated:g,telemetry:t,tick:T.core.tick,crossHud:document.querySelector('#kc-cross').textContent,crossHidden:document.querySelector('#kc-cross').hidden,marker:[...document.querySelector('#minimap').getContext('2d').getImageData(100,100,1,1).data],expectedCross:(()=>{let nearest=null,dist=180;for(const j of a.localJunctions||a.londonJunctions||[]){if(!j.names.has(t.street))continue;let v=Math.hypot(d.x-j.x,d.z-j.z);if(v<dist){nearest=j;dist=v}}return nearest?[...nearest.names].filter(n=>n!==t.street).sort().join(' / ')+' · '+Math.round(dist)+' m':''})()};
      return false;
    },{s:row.setup.seam,ux:row.setup.ux,uz:row.setup.uz,n:c.to.n,x:row.initial.x,z:row.initial.z},{timeout:240000,polling:500});
    try{return await handle.jsonValue()}finally{await handle.dispose()}
    };
    if(mobile){
      const b=await page.locator('#stick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
      assert.ok(await page.evaluate(({x,y})=>!!document.elementFromPoint(x,y)?.closest('#stick'),{x,y}),'joystick occluded');
      const cd=await ctx.newCDPSession(page);
      await cd.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cd.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-b.height*.35}]});
      try{row.final=await cross()}finally{await cd.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cd.detach()}
    }else{
      await page.keyboard.down('KeyW');try{row.final=await cross()}finally{await page.keyboard.up('KeyW')}
    }
    assert.ok(!row.final.driving&&row.final.street===c.to.n);
    assert.ok(Math.hypot(row.final.position[0]-row.final.x,row.final.position[1]-row.final.z)<1e-6,'walking/player coordinate mismatch');
    const g=row.final.calculated,t=row.final.telemetry;
    assert.ok(Math.abs(+t.lat-g.lat)<=.000001&&Math.abs(+t.lon-g.lon)<=.000001,'coordinate round trip');
    assert.equal(row.final.gps,Math.abs(+t.lat).toFixed(6)+'°'+(+t.lat>=0?'N':'S')+', '+Math.abs(+t.lon).toFixed(6)+'°'+(+t.lon>=0?'E':'W'),'HUD GPS mismatch');
    assert.ok(row.final.telemetry.cross,'no mapped cross-street telemetry at target');
    assert.equal(row.final.telemetry.cross,row.final.expectedCross,'nearest mapped source junction label or distance drift');
    assert.equal(row.final.crossHud,'NEAREST CROSS ST · '+row.final.telemetry.cross);
    assert.equal(row.final.crossHidden,false);
    assert.deepEqual(row.final.marker,[56,232,255,255],'minimap center player marker absent');
    row.movementM=Math.hypot(row.final.x-row.initial.x,row.final.z-row.initial.z);
    row.success=true;row.frameEnd=await page.evaluate(()=>window.bbBridgeFrames);row.elapsedWallMs=(await page.evaluate(()=>performance.now()))-row.initial.wallMs;
   }catch(e){row.error=String(e);row.last=await trace().catch(()=>null);}
   await page.screenshot({path:resolve(out,name+'-'+c.from.id+'.png')}).catch(()=>{});
   console.log('BRIDGE_RESULT '+JSON.stringify(row));
   await writeFile(resolve(out,'result.json'),JSON.stringify(report,null,2));
  }
  assert.deepEqual(errors,[],'unexpected page exception');
  await ctx.close();
 }
} finally {await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
assert.equal(report.length,cases.length*2);
assert.ok(report.every(r=>r.success),'one or more actual walking seams held; inspect result.json, no route certification');
