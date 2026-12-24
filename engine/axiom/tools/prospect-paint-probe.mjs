// Paired local Prospect verification. Never plays the media, joins crews, or contacts live services.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { cpus } from 'node:os';
import { PNG } from 'pngjs';
const oldHeader = "function paintProspectTV(tv, on) {\n  const c = tv.canvas, x = c.getContext('2d'), w = c.width, h = c.height, v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;";
const newHeader = "// The fallback title cards are static for a channel and power state. Reuse\n// their canvas pixels until the content changes instead of repainting and\n// flagging a texture upload every 80 ms. Keep the live video path independent.\nconst prospectTVPaint = new WeakMap();\nfunction paintProspectTV(tv, on) {\n  const c = tv.canvas, w = c.width, h = c.height, texture = tv.tex;\n  const previous = prospectTVPaint.get(tv);\n  if (previous?.canvas === c && previous.texture === texture && previous.w === w && previous.h === h && previous.channel === tv.v && previous.on === on) return;\n  const x = c.getContext('2d'), v = TV_VIDEOS[tv.v % TV_VIDEOS.length], doom = v.artist === 'MF DOOM', cx = w / 2;";
const oldEnd = "  tv.tex.needsUpdate = true;\n}\nfunction nextVideo()";
const newEnd = "  texture.needsUpdate = true;\n  prospectTVPaint.set(tv, { canvas: c, texture, w, h, channel: tv.v, on });\n}\nfunction nextVideo()";
function restoreBefore(source) {
  assert.equal(source.split(newHeader).length, 2);
  assert.equal(source.split(newEnd).length, 2);
  const before = source.replace(newHeader, oldHeader).replace(newEnd, oldEnd);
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
  result.images=result.images.map(hash);
  return result;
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
    });
    const initial=await sample(page);
    assert.ok(initial.near.filter(Boolean).length>=6);
    assert.ok(initial.reduced&&!initial.tvOn&&!initial.crew&&initial.html);
    await page.evaluate(()=>window.__step(9));
    const steady=await sample(page);
    const diffs=steady.versions.map((n,i)=>n-initial.versions[i]);
    assert.ok(diffs.every((n,i)=>version==='before'?(initial.near[i]?n>0:n===0):n===0),'unchanged texture invalidations '+diffs);
    assert.deepEqual(steady.images,initial.images,'unchanged canvas pixels');
    const shot=await page.screenshot({timeout:120000,caret:'hide',scale:'css'});
    const image=PNG.sync.read(shot), colors=new Set();
    for(let i=0;i<image.data.length;i+=4*97)colors.add([image.data[i]>>3,image.data[i+1]>>3,image.data[i+2]>>3].join(','));
    assert.ok(colors.size>8,'blank scene');
    await writeFile(resolve(results,'prospect-'+profile.name+'-'+version+'.png'),shot);
    // Exercise the live paint loop with single-channel change, keeping TV audio/video off.
    await page.evaluate(()=>{window.Prospect.TVS[1].v++;window.Prospect.st.paintT=0;window.__step(1)});
    const changed=await sample(page);
    assert.notEqual(changed.images[1],steady.images[1],'channel card changes');
    for(let i=0;i<changed.images.length;i++)if(i!==1)assert.equal(changed.images[i],steady.images[i]);
    if(version==='candidate')assert.deepEqual(changed.versions.map((n,i)=>n-steady.versions[i]),[0,1,0,0,0,0,0]);
    assert.deepEqual(errors,[],'uncaught browser errors');
    return {initial,steady,changed, screenshot:{sha256:hash(shot),width:image.width,height:image.height,colors}};
  } finally {await context.close()}
}
export async function runProspectPaintProbe({browser,origin,determinism,results,repo,until}) {
  const candidate=await readFile(resolve(repo,'axiom0-casino/floor/prospect.js'),'utf8'), before=restoreBefore(candidate);
  console.log('prospect-fixture',JSON.stringify({cpu:cpus()[0]?.model,method:'local SwiftShader, virtual frame clock, no actual FPS or input-latency measure',before:hash(before),candidate:hash(candidate)}));
  for(const profile of profiles){
    const b=await run({browser,origin,determinism,results,until,before,candidate,profile,version:'before'});
    const a=await run({browser,origin,determinism,results,until,before,candidate,profile,version:'candidate'});
    for(const k of ['initial','steady','changed']){
      assert.deepEqual(a[k].images,b[k].images,'exact matching canvas pixels: '+k);
      assert.deepEqual(a[k].me,b[k].me,'viewpoint');assert.deepEqual(a[k].buffer,b[k].buffer,'same render resolution');
    }
    const sum=(x,y,key)=>y[key].reduce((s,n,i)=>s+n-x[key][i],0);
    const n={invalidations:[sum(b.initial,b.steady,'versions'),sum(a.initial,a.steady,'versions')],uploads:[sum(b.initial,b.steady,'uploads'),sum(a.initial,a.steady,'uploads')]};
    console.log('pass prospect-'+profile.name,JSON.stringify({n,before:b,candidate:a}));
  }
}
