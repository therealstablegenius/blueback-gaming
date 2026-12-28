// Paired real Three.js browser fixture and optional built Sky Run smoke.
// Local only; no live services or remote tile/media requests.
import assert from 'node:assert/strict';
import http from 'node:http';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from '../../engine/axiom/node_modules/playwright/index.mjs';
const base='ac2fed8d8470034103553cfbd600a474370cacad';
const asset='axiom0-casino/floor/paraglider-asset.js';
const before=execFileSync('git',['show',base+':'+asset],{encoding:'utf8'});
const after=readFileSync(asset,'utf8');
const out='artifacts/sky-run-canopy';
mkdirSync(out,{recursive:true});
const html=String.raw`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{margin:0;background:#182a36;color:#fff;font:16px system-ui}canvas{display:block}button{position:absolute;bottom:12px;left:12px;min-height:48px;padding:0 20px}</style>
<button type="button" id="brakes">Asymmetric brakes</button>
<script type="module">
import * as THREE from './three.module.js';
import {ProceduralParagliderAsset} from './paraglider-asset.js';
const low=location.pathname.includes('/low/');
const r=new THREE.WebGLRenderer({antialias:!low,preserveDrawingBuffer:true});
r.setSize(innerWidth,innerHeight);r.setPixelRatio(1);r.outputColorSpace=THREE.SRGBColorSpace;document.body.append(r.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x334f62);
scene.add(new THREE.HemisphereLight(0xf2fbff,0x534d42,2.0));
const sun=new THREE.DirectionalLight(0xfff2d5,2.4);sun.position.set(-5,3,-4);scene.add(sun);
const camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,0.1,100);
camera.position.set(0,2,-(low?15:10));camera.lookAt(0,5.1,0);
const wing=new ProceduralParagliderAsset({span:11.8,chord:2.65,cells:38,lineLength:6.7,archRadius:6.8,pod:false,detail:low?'low':'high'});
scene.add(wing.root);
let pressed=false;
function render(){r.render(scene,camera);}
function measure(){const g=wing.wingGeometry,p=g.attributes.position.array,idx=g.index.array,n=g.attributes.normal.array;
 let zeros=0,min=Infinity;for(let k=0;k<idx.length;k+=3){const i=idx[k]*3,j=idx[k+1]*3,l=idx[k+2]*3;const ax=p[j]-p[i],ay=p[j+1]-p[i+1],az=p[j+2]-p[i+2],bx=p[l]-p[i],by=p[l+1]-p[i+1],bz=p[l+2]-p[i+2];const area=Math.hypot(ay*bz-az*by,az*bx-ax*bz,ax*by-ay*bx)/2;if(area<1e-10)zeros++;else min=Math.min(min,area);}
 return {vertices:p.length/3,triangles:idx.length/3,zeros,min,finiteNormals:n.every(Number.isFinite),drawCalls:r.info.render.calls,pressed,camera:camera.position.toArray(),revision:THREE.REVISION};}
document.querySelector('button').onclick=()=>{pressed=!pressed;wing.updateAeroelasticDeformation(pressed?.95:0,pressed?.2:0,pressed?.8:0,150,1/60,true);render();};
render();window.fixture={measure};
</script>`;
const contentType={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.gz':'application/gzip','.wasm':'application/wasm'};
const server=http.createServer((req,res)=>{try{
 const u=new URL(req.url,'http://127.0.0.1'), p=u.pathname;let body,ext=extname(p);
 const f=p.match(/^\/fixture\/(before|after)\/(high|low)\/(index\.html|paraglider-asset\.js|three\.module\.js|three\.core\.js)$/);
 if(f){body=f[3]==='index.html'?html:f[3]==='paraglider-asset.js'?(f[1]==='before'?before:after):readFileSync('node_modules/three/build/'+f[3]);}
 else if(process.argv.includes('--game')){
   const m=p.match(/^\/(before|after)(\/casino-floor\/.+)$/);
   if(!m)throw Error('not a local game asset');
   const root=resolve('dist-casino'),name=resolve(root,'.'+decodeURIComponent(m[2]));
   if(!name.startsWith(root+sep))throw Error('outside built game');
   body=m[2]==='/casino-floor/paraglider-asset.js'?(m[1]==='before'?before:after):readFileSync(name);
 }else throw Error('not a fixture asset');
 res.writeHead(200,{'Content-Type':contentType[ext]||'application/octet-stream','Cache-Control':'no-store'});res.end(body);
 }catch{res.writeHead(404);res.end('Local fixture resource not present');}});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const profiles=[{tier:'high',viewport:{width:1280,height:720},hasTouch:false,isMobile:false},{tier:'low',viewport:{width:390,height:844},hasTouch:true,isMobile:true}];
const rows=[];
try{
 for(const p of profiles)for(const variant of ['before','after']){
  const context=await browser.newContext({viewport:p.viewport,hasTouch:p.hasTouch,isMobile:p.isMobile,reducedMotion:'reduce',serviceWorkers:'block',deviceScaleFactor:1});
  await context.route('**/*',r=>{const url=r.request().url();if(!url.startsWith(origin+'/'))return r.abort();const u=new URL(url);if(process.argv.includes('--game')&&u.pathname.startsWith('/casino-floor/'))return r.continue({url:origin+'/'+variant+u.pathname+u.search});return r.continue();});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   if(!process.argv.includes('--game')){
    await page.goto(origin+'/fixture/'+variant+'/'+p.tier+'/index.html');
    await page.waitForFunction(()=>!!window.fixture);
    const neutral=await page.evaluate(()=>window.fixture.measure());
    await page.screenshot({path:out+'/'+p.tier+'-'+variant+'-neutral.png'});
    const b=page.getByRole('button',{name:'Asymmetric brakes'});
    if(p.hasTouch)await b.tap();else{await b.focus();await page.keyboard.press('Enter');}
    const brake=await page.evaluate(()=>window.fixture.measure());
    await page.screenshot({path:out+'/'+p.tier+'-'+variant+'-brake.png'});
    const expected=variant==='before'?(p.tier==='high'?608:152):0;
    assert.equal(neutral.zeros,expected);assert.equal(brake.zeros,expected);assert.equal(brake.pressed,true);
    assert.equal(brake.vertices,neutral.vertices);assert.equal(brake.triangles,neutral.triangles);
    assert.ok(neutral.finiteNormals&&brake.finiteNormals);assert.equal(neutral.revision,'170');
    assert.deepEqual(errors,[]);rows.push({variant,tier:p.tier,neutral,brake});
   }else{
    await page.goto(origin+'/'+variant+'/casino-floor/paramotor.html?quality='+p.tier,{waitUntil:'domcontentloaded',timeout:90000});
    await page.waitForFunction(()=>!!window.SkyRun,undefined,{timeout:90000});
    const start=page.getByRole('button',{name:/FREE FLIGHT/i}).first();
    if(p.hasTouch)await start.tap();else await start.click();
    await page.waitForFunction(()=>window.SkyRun.st.phase==='fly');
    if(p.hasTouch){
      const run=await page.locator('[data-hold="KeyW"]').boundingBox(),thr=await page.locator('[data-hold="ShiftLeft"]').boundingBox();
      assert.ok(run&&thr,'touch flight controls visible');
      const cdp=await context.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,x:run.x+run.width/2,y:run.y+run.height/2},{id:2,x:thr.x+thr.width/2,y:thr.y+thr.height/2}]});
      await page.evaluate(()=>window.SkyRun.simulate(2));
      const input=await page.evaluate(()=>({throttle:window.SkyRun.pm.throttle,run:window.SkyRun.st.inp.run}));
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.ok(input.throttle>0&&input.run,'touch run and throttle accepted');
      await page.locator('[data-k="KeyP"]').tap();
    }else{
      await page.keyboard.down('KeyW');await page.keyboard.down('ShiftLeft');
      await page.evaluate(()=>window.SkyRun.simulate(2));
      const input=await page.evaluate(()=>({throttle:window.SkyRun.pm.throttle,run:window.SkyRun.st.inp.run}));
      await page.keyboard.up('ShiftLeft');await page.keyboard.up('KeyW');assert.ok(input.throttle>0&&input.run,'keyboard run and throttle accepted');
      await page.keyboard.press('KeyP');
    }
    await page.waitForFunction(()=>window.SkyRun.st.phase==='paused');
    await page.screenshot({path:out+'/'+p.tier+'-'+variant+'-playable.png'});
    if(p.hasTouch)await page.locator('[data-k="KeyP"]').tap();else await page.keyboard.press('KeyP');
    await page.waitForFunction(()=>window.SkyRun.st.phase==='fly');
    assert.deepEqual(errors,[]);rows.push({variant,tier:p.tier,playable:true,input:'run, throttle, pause/resume'});
   }
  } finally {await context.close();}
 }
 if(!process.argv.includes('--game'))for(const p of profiles){const a=rows.find(r=>r.variant==='before'&&r.tier===p.tier),b=rows.find(r=>r.variant==='after'&&r.tier===p.tier);for(const mode of ['neutral','brake']){assert.equal(a[mode].drawCalls,b[mode].drawCalls);assert.deepEqual(a[mode].camera,b[mode].camera);}}
 console.log(JSON.stringify(rows,null,2));
} finally {writeFileSync(out+(process.argv.includes('--game')?'/playable.json':'/fixture.json'),JSON.stringify(rows,null,2));await browser.close();await new Promise(ok=>server.close(ok));}
