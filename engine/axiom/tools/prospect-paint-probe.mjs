// Paired local Prospect verification. Never plays the media, joins crews, or contacts live services.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';
const oldHeader = "function paintProspectTV(tv, on) {\n  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;";
const newHeader = "// The fallback title cards are static for a channel and power state. Reuse\n// their canvas pixels until the content changes instead of repainting and\n// flagging a texture upload every 80 ms. Keep the live video path independent.\nconst prospectTVPaint = new WeakMap();\nfunction paintProspectTV(tv, on) {\n  const c = tv.canvas, w = c.width, h = c.height, texture = tv.tex;\n  const previous = prospectTVPaint.get(tv);\n  if (previous?.canvas === c && previous.texture === texture && previous.w === w && previous.h === h && previous.channel === tv.v && previous.on === on) return;\n  const x = c.getContext('2d'), v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;";
const oldEnd = "  tv.tex.needsUpdate = true;\n}\nfunction nextVideo()";
const newEnd = "  texture.needsUpdate = true;\n  prospectTVPaint.set(tv, { canvas: c, texture, w, h, channel: tv.v, on });\n}\nfunction nextVideo()";
function restoreBefore(source) {
  assert.equal(source.split(newHeader).length, 2);
  assert.equal(source.split(newEnd).length, 2);
  const before = source.replace(newHeader, oldHeader).replace(newEnd, oldEnd).replace("x.strokeStyle = '#374151'; x.lineWidth = 4; for (let k", "x.strokeStyle = '#374151'; for (let k");
  const hash = createHash('sha1').update('blob '+Buffer.byteLength(before)+'\0').update(before).digest('hex');
  assert.equal(hash,'06b38ef34cd81e48c90e2d8c62a600f3c7d72d3a','exact baseline blob');
  return before;
}
const hash = s => createHash('sha256').update(s).digest('hex');
const profiles = [{name:'desktop', width:1280, height:720, dpr:1, mobile:false},{name:'portrait',width:390,height:844,dpr:2,mobile:true}];

async function sample(page) {
  const result = await page.evaluate(() => {
    const P=window.Prospect, c=document.querySelector('#stage canvas'), gl=c.getContext('webgl2');
    return { versions:P.TVS.map(t=>t.tex.version), images:P.TVS.map(t=>t.canvas.toDataURL()), uploads:window.__prospectUploads.slice(),
      near:P.TVS.map(t=>Math.hypot(t.x-P.me.x,t.z-P.me.z)<30), 
      buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight], dpr:devicePixelRatio, 
      gpu:gl.getExtension('WEBGL_debug_renderer_info') ? gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
      coarse:matchMedia('(pointer: coarse)').matches, reduced:matchMedia('(prefers-reduced-motion: reduce)').matches, 
      me:[P.me.x,P.me.z,P.me.yaw,P.me.pitch], tvOn:P.st.tvOn, crew:P.crew.code,
      html:document.querySelector('#pr-panel').hidden, ua:navigator.userAgent };
  });
  result.pngs=result.images.map(data=>Buffer.from(data.slice(data.indexOf(',')+1),'base64'));
  result.images=result.pngs.map(hash);
  return result;
}
// Compare against the established (second-and-later paint) baseline.
// The original groove stroke inherited lineWidth=1 on a fresh canvas and 4
// after the tonearm draw. The candidate explicitly sets 4 before the grooves.
// Record exact raw differences and also retain the existing perceptual gate.
async function compareCards(left,right,results,label,except=-1) {
  const marks=[];
  for(let i=0;i<left.pngs.length;i++){
    if(i===except)continue;
    const a=PNG.sync.read(left.pngs[i]),b=PNG.sync.read(right.pngs[i]);
    assert.deepEqual([a.width,a.height],[b.width,b.height]);
    const count=a.width*a.height, diff=new PNG({width:a.width,height:a.height});
    let raw=0,maxDelta=0;
    for(let k=0;k<a.data.length;k+=4){let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(a.data[k+c]-b.data[k+c]));if(d)raw++;maxDelta=Math.max(maxDelta,d)}
    const fraction=pixelmatch(a.data,b.data,diff.data,a.width,a.height,{threshold:0.1})/count;
    marks.push({i,rawFraction:raw/count,perceptualFraction:fraction,maxDelta});
    if(fraction>0.01){
      await writeFile(resolve(results,label+'-'+i+'-before.png'),left.pngs[i]);
      await writeFile(resolve(results,label+'-'+i+'-after.png'),right.pngs[i]);
      await writeFile(resolve(results,label+'-'+i+'-diff.png'),PNG.sync.write(diff));
      console.error('prospect-card-diff',JSON.stringify(marks));
      throw Error(label+' card '+i+' exceeds 1% existing visual gate threshold');
    }
  }
  console.log('prospect-card-diff '+label,JSON.stringify(marks));
  return marks;
}
async function run({browser, origin, determinism, results, until, before, candidate, profile, version}) {
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.dpr,
    isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:'reduce',serviceWorkers:'block',locale:'en-US',timezoneId:'America/Chicago'});
  try {
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-06-15T17:00:00Z'));
    await page.addInitScript(determinism);
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin && u.protocol!=='blob:'&&u.protocol!=='data:')return route.abort();
      if(u.pathname.startsWith('/api/')||route.request().resourceType()==='media'||/\.(mp[34]|ogg|wav|m4a|webm)$/i.test(u.pathname))return route.abort();
      if(u.pathname==='/casino-floor/prospect.js')return route.fulfill({contentType:'text/javascript',body:version==='before'?before:candidate});
      return route.continue();
    });
    const response=await page.goto(origin+'/casino-floor/prospect.html?crew=off',{waitUntil:'load',timeout:120000});
    assert.ok(response?.ok());
    await until(page,()=>!!window.Prospect&&!!document.querySelector('#stage canvas'));
    // Do not select a mission or join the online crew. The actual board control is a harmless UX smoke.
    if(profile.mobile)await page.locator('#pr-t-board').tap({timeout:20000});
    else await page.keyboard.press('m');
    assert.equal(await page.locator('#pr-panel').isVisible(),true,'mission board opens');
    if(profile.mobile)await page.locator('#pr-close').tap({timeout:20000});
    else await page.keyboard.press('Escape');
    assert.equal(await page.locator('#pr-panel').isVisible(),false,'mission board closes');
    await page.waitForLoadState('networkidle',{timeout:10000}).catch(()=>{});
    await page.evaluate(()=>{
      const P=window.Prospect, tv=P.TVS[1];
      // Reproducible fixture viewpoint, not a location read or gameplay action.
      Object.assign(P.me,{x:tv.x,z:tv.z+6,yaw:0,pitch:0}); P.st.paintT=0;
      window.__prospectUploads=P.TVS.map(()=>0);
      P.TVS.forEach((t,i)=>{t.tex.onUpdate=()=>window.__prospectUploads[i]++});
      window.__step(1);
      // Capture the original established appearance after two paint passes.
      // Do not relax the visual threshold or regenerate standard baselines.
      P.st.paintT=0; window.__step(1);
    });
    const initial=await sample(page);
    assert.ok(initial.near.filter(Boolean).length>=6);
    assert.ok(initial.reduced&&!initial.tvOn&&!initial.crew&&initial.html);
    await page.evaluate(()=>window.__step(9));
    const steady=await sample(page);
    const diffs=steady.versions.map((n,i)=>n-initial.versions[i]);
    assert.ok(diffs.every((n,i)=>version==='before'?(initial.near[i]?n>0:n===0):n===0),'unchanged texture invalidations '+diffs);
    if(version==='candidate')assert.deepEqual(steady.images,initial.images,'cached canvas bytes unchanged');
    else await compareCards(initial,steady,results,profile.name+'-baseline-repeat');
    const shot=await page.screenshot({timeout:120000,caret:'hide',scale:'css'});
    const image=PNG.sync.read(shot), colors=new Set();
    for(let i=0;i<image.data.length;i+=4*97)colors.add([image.data[i]>>3,image.data[i+1]>>3,image.data[i+2]>>3].join(','));
    assert.ok(colors.size>8,'blank scene');
    await writeFile(resolve(results,'prospect-'+profile.name+'-'+version+'.png'),shot);
    // Exercise the live paint loop with single-channel change, keeping TV audio/video off.
    await page.evaluate(()=>{window.Prospect.TVS[1].v++;window.Prospect.st.paintT=0;window.__step(1)});
    const changed=await sample(page);
    assert.notEqual(changed.images[1],steady.images[1],'channel card changes');
    if(version==='candidate')for(let i=0;i<changed.images.length;i++){if(i!==1)assert.equal(changed.images[i],steady.images[i]);}
    else await compareCards(steady,changed,results,profile.name+'-baseline-channel',1);
    if(version==='candidate')assert.deepEqual(changed.versions.map((n,i)=>n-steady.versions[i]),[0,1,0,0,0,0,0]);
    assert.deepEqual(errors,[],'uncaught browser errors');
    return {initial,steady,changed, screenshot:{sha256:hash(shot),width:image.width,height:image.height,colors}};
  } finally {await context.close()}
}
// Isolate the baseline defect from the full scene and prove the fix using real
// Canvas2D pixels on both browser profiles (no media, network, or GPU timing).
async function isolatedCanvasProbe(browser,profile,before,candidate,results){
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:profile.dpr,isMobile:profile.mobile,hasTouch:profile.mobile,reducedMotion:'reduce'});
  try{
    const page=await context.newPage();
    const fn=s=>s.slice(s.indexOf('function paintProspectTV'),s.indexOf('function nextVideo()'));
    const result=await page.evaluate(({oldFn,newFn})=>{
      const videos=[{artist:'Other',title:'Fixture B'},{artist:'MF DOOM',title:'Fixture A'}];
      const oldPaint=new Function('TV_VIDEOS',oldFn+'\nreturn paintProspectTV;')(videos);
      const newPaint=new Function('TV_VIDEOS','const prospectTVPaint=new WeakMap();\n'+newFn+'\nreturn paintProspectTV;')(videos);
      const make=()=>{const canvas=document.createElement('canvas');canvas.width=512;canvas.height=289;let count=0;return {canvas,v:0,tex:{set needsUpdate(v){if(v)count++;}},get count(){return count;}};};
      const read=t=>t.canvas.getContext('2d').getImageData(0,0,512,289).data;
      const diff=(a,b)=>{let pixels=0,max=0;for(let i=0;i<a.length;i+=4){let d=0;for(let c=0;c<4;c++)d=Math.max(d,Math.abs(a[i+c]-b[i+c]));pixels+=Number(d!==0);max=Math.max(max,d);}return {pixels,max};};
      const b=make(),a=make(),initialWidth=b.canvas.getContext('2d').lineWidth;
      oldPaint(b,false);const first=read(b),firstPNG=b.canvas.toDataURL();
      oldPaint(b,false);const settled=read(b),settledPNG=b.canvas.toDataURL();
      newPaint(a,false);const fixed=read(a),candidatePNG=a.canvas.toDataURL();
      for(let i=0;i<10;i++)newPaint(a,false);
      const repeat=read(a),counts=[b.count,a.count],transitions=[];
      for(const [v,on] of [[1,false],[1,true],[0,true],[0,false]]){b.v=a.v=v;oldPaint(b,on);oldPaint(b,on);newPaint(a,on);transitions.push(diff(read(b),read(a)));}
      return {initialWidth,finalWidth:b.canvas.getContext('2d').lineWidth,first:diff(first,settled),fixed:diff(settled,fixed),repeat:diff(fixed,repeat),transitions,counts,images:[firstPNG,settledPNG,candidatePNG]};
    },{oldFn:fn(before),newFn:fn(candidate)});
    assert.equal(result.initialWidth,1);
    assert.equal(result.finalWidth,4);
    assert.ok(result.first.pixels>0,'detected baseline state leak');
    assert.equal(result.fixed.pixels,0,'corrected first draw equals established appearance');
    assert.equal(result.repeat.pixels,0,'no subsequent raster change');
    assert.ok(result.transitions.every(d=>d.pixels===0),'all channel/power transitions match settled output');
    assert.deepEqual(result.counts,[2,1]);
    for(const [i,label] of ['first','settled','candidate'].entries())await writeFile(resolve(results,'prospect-'+profile.name+'-canvas-'+label+'.png'),Buffer.from(result.images[i].split(',')[1],'base64'));
    delete result.images;
    console.log('pass prospect-canvas-'+profile.name,JSON.stringify(result));
  }finally{await context.close();}
}

export async function runProspectPaintProbe({browser,origin,determinism,results,repo,until}) {
  const candidate=await readFile(resolve(repo,'axiom0-casino/floor/prospect.js'),'utf8'), before=restoreBefore(candidate);
  console.log('prospect-fixture',JSON.stringify({cpu:cpus()[0]?.model,method:'local SwiftShader, virtual frame clock, no actual FPS or input-latency measure',before:hash(before),candidate:hash(candidate)}));
  for(const profile of profiles){
    await isolatedCanvasProbe(browser,profile,before,candidate,results);
    const b=await run({browser,origin,determinism,results,until,before,candidate,profile,version:'before'});
    const a=await run({browser,origin,determinism,results,until,before,candidate,profile,version:'candidate'});
    for(const k of ['initial','steady','changed']){
      await compareCards(b[k],a[k],results,profile.name+'-paired-'+k);
      assert.deepEqual(a[k].me,b[k].me,'viewpoint');assert.deepEqual(a[k].buffer,b[k].buffer,'same render resolution');
    }
    const sum=(x,y,key)=>y[key].reduce((s,n,i)=>s+n-x[key][i],0);
    const n={invalidations:[sum(b.initial,b.steady,'versions'),sum(a.initial,a.steady,'versions')],uploads:[sum(b.initial,b.steady,'uploads'),sum(a.initial,a.steady,'uploads')]};
    // Keep the hashes/metrics in logs, not large PNG byte arrays.
    for(const v of [a,b])for(const k of ['initial','steady','changed'])delete v[k].pngs;
    console.log('pass prospect-'+profile.name,JSON.stringify({n,before:b,candidate:a}));
  }
}
