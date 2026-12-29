// Exact-parent vs candidate, loopback only. Fixture uses the actual original actor factory.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,extname,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from '../../engine/axiom/node_modules/playwright/index.mjs';
const BASE='a5f7d533f463c7d5369b0a731778f9340c81fb5c';
const root='public/no-one-can-hear-you-scream',out='artifacts/scream-actor-stride';
const old=execFileSync('git',['show',BASE+':'+root+'/src/world.js'],{encoding:'utf8'});
assert.equal(execFileSync('git',['hash-object','--stdin'],{input:old,encoding:'utf8'}).trim(),'5a252d1835245de1e043e5eaee934cf7782cbdf8');
const next=readFileSync(root+'/src/world.js','utf8');
mkdirSync(out,{recursive:true});
const fixtureHTML='<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#1a252c;overflow:hidden}canvas{display:block}</style></head><body><script type="module" src="./stride-fixture.js"></script></body></html>';
const fixtureJS=`
import * as THREE from './vendor/three.module.js';
import {makeActor,animateActor} from './src/world.js';
const scene=new THREE.Scene();scene.background=new THREE.Color(0x1a252c);
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,30);
camera.position.set(3,1.4,2.75);camera.lookAt(0,.9,0);
scene.add(new THREE.HemisphereLight(0xc5d5eb,0x594332,2.1));
const light=new THREE.DirectionalLight(0xe6bda1,2);light.position.set(2,5,3);scene.add(light);
const ground=new THREE.Mesh(new THREE.BoxGeometry(5,.1,5),new THREE.MeshStandardMaterial({color:0x515456,roughness:.86}));ground.position.y=-.05;scene.add(ground);
const grid=new THREE.GridHelper(5,10,0x65676b,0x65676b);grid.position.y=.002;scene.add(grid);
let actor;
window.capture=(pose)=>{
 if(actor)scene.remove(actor.group);
 actor=makeActor(pose.kind==='shadow'?{enemy:true}:pose.kind==='rescue'?{rescue:true}:{});
 scene.add(actor.group);animateActor(actor,pose.phase/9,pose.speed,pose.pose);
 actor.group.updateMatrixWorld(true);
 const boots=actor.ankles?actor.ankles.map(a=>a.children[0]):actor.legs.map(l=>l.children[2]);
 const p=new THREE.Vector3();
 const lows=boots.map(o=>{const attr=o.geometry.getAttribute('position');let low=Infinity;for(let i=0;i<attr.count;i++){p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld);low=Math.min(low,p.y);}return low;});
 renderer.render(scene,camera);
 return {camera:camera.position.toArray(),matrix:camera.projectionMatrix.toArray(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,lows,png:renderer.domElement.toDataURL('image/png'),contextLost:renderer.getContext().isContextLost()};
};
`;
const dir=resolve(root);
const server=http.createServer((req,res)=>{
 try{
  const m=new URL(req.url,'http://127.0.0.1').pathname.match(/^\/(before|after)\/(.+)$/);if(!m)throw Error('route');
  const f=resolve(dir,m[2]);if(!f.startsWith(dir+sep))throw Error('path');
  const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg','.wav':'audio/wav','.ogg':'audio/ogg','.svg':'image/svg+xml'};
  const data=m[2]==='src/world.js'?(m[1]==='before'?old:next):m[2]==='stride-fixture.html'?fixtureHTML:m[2]==='stride-fixture.js'?fixtureJS:readFileSync(f);
  res.writeHead(200,{'Content-Type':types[extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(data);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
const poses=[
 {name:'player-walk',kind:'player',phase:.68,speed:4.8,pose:'stand'},
 {name:'shadow-stride',kind:'shadow',phase:2.25,speed:3.3,pose:'strike'},
 {name:'rescue-crouch',kind:'rescue',phase:3.95,speed:1.3,pose:'crouch'},
];
const profiles=[{name:'desktop',viewport:{width:960,height:640},hasTouch:false,isMobile:false},{name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true}];
const reports=[];
try{
 for(const profile of profiles)for(const variant of ['before','after']){
  const ctx=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:profile.isMobile,deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))bad.push(r.url());});
  const activate=async(sel)=>profile.hasTouch?page.locator(sel).tap():page.locator(sel).click();
  const press=async(sel,key)=>profile.hasTouch?activate(sel):page.keyboard.press(key);
  const hold=async(sel,key,cond,arg)=>{
    if(profile.hasTouch){
      const b=await page.locator(sel).boundingBox();assert.ok(b,'visible touch control '+sel);
      const cdp=await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]});
      try{await page.waitForFunction(cond,arg,{timeout:30000});}
      finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
    }else{
      await page.keyboard.down(key);try{await page.waitForFunction(cond,arg,{timeout:30000});}finally{await page.keyboard.up(key);}
    }
  };
  try{
   await page.goto(origin+'/'+variant+'/stride-fixture.html');await page.waitForFunction(()=>typeof window.capture==='function');
   const rows=[];
   for(const pose of poses){
    const row=await page.evaluate(p=>window.capture(p),pose);
    assert.equal(row.contextLost,false);const bytes=Buffer.from(row.png.split(',')[1],'base64');assert.ok(bytes.length>1000);
    delete row.png;row.pose=pose.name;row.sha256=createHash('sha256').update(bytes).digest('hex');
    if(variant==='after'){assert.ok(Math.abs(Math.min(...row.lows))<1e-6);assert.ok(Math.max(...row.lows)>0.01);}
    writeFileSync(out+'/'+profile.name+'-'+variant+'-'+pose.name+'.png',bytes);rows.push(row);
   }
   await page.goto(origin+'/'+variant+'/city.html');await page.waitForFunction(()=>window.cityDiagnostics?.().calls>0);
   await activate('#begin');await press('#enter','e');await page.waitForFunction(()=>cityDiagnostics().driving);
   await hold('[data-hold="w"]','w',()=>cityDiagnostics().car.speed>3);
   await hold('[data-hold=" "]','Space',()=>Math.abs(cityDiagnostics().car.speed)<1);
   await press('#enter','e');await page.waitForFunction(()=>!cityDiagnostics().driving);
   const cityStart=await page.evaluate(()=>cityDiagnostics().body);
   await hold('[data-hold="w"]','w',p=>cityDiagnostics().body.z<p.z-.15,cityStart);
   await press('#pause','Escape');await page.waitForFunction(()=>cityDiagnostics().paused);
   await press('#pause','Escape');await page.waitForFunction(()=>!cityDiagnostics().paused);
   const city=await page.evaluate(()=>cityDiagnostics());assert.equal(city.unlocked,0);assert.equal(city.contextLost,false);
   await page.goto(origin+'/'+variant+'/index.html?action=1&chapter=0');await page.waitForFunction(()=>window.bluebackDiagnostics?.().frameCalls>0);
   await page.selectOption('#quality','low');await page.locator('#narration').uncheck();await activate('#primary');
   await page.waitForFunction(()=>bluebackDiagnostics().chapter===1&&!bluebackDiagnostics().paused,{},{timeout:30000});
   const chStart=await page.evaluate(()=>bluebackDiagnostics().player);
   await hold('[data-hold="w"]','w',p=>bluebackDiagnostics().player.z<p.z-.15,chStart);
   await press('[data-action=" "]','Space');
   await page.waitForFunction(()=>bluebackDiagnostics().player.y>.08,undefined,{timeout:20000});
   await page.waitForFunction(()=>bluebackDiagnostics().player.y<.01,undefined,{timeout:20000});
   await activate('#pause');await page.waitForFunction(()=>bluebackDiagnostics().paused);
   await activate('#primary');await page.waitForFunction(()=>!bluebackDiagnostics().paused);
   const chapter=await page.evaluate(()=>bluebackDiagnostics());assert.equal(chapter.chapter,1);assert.equal(chapter.contextLost,false);
   assert.deepEqual(chapter.objectives,[false,false]);assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   reports.push({profile:profile.name,variant,smoke:{cityEnterDriveBrakeExitWalkPauseResume:true,chapterWalkJumpPauseResume:true,chapter:chapter.chapter},rows});
  }finally{await ctx.close();}
 }
 for(const profile of profiles){
  const a=reports.find(r=>r.profile===profile.name&&r.variant==='after'),b=reports.find(r=>r.profile===profile.name&&r.variant==='before');
  for(let j=0;j<poses.length;j++){
    assert.deepEqual(a.rows[j].camera,b.rows[j].camera);assert.deepEqual(a.rows[j].matrix,b.rows[j].matrix);
    assert.equal(a.rows[j].calls,b.rows[j].calls);assert.equal(a.rows[j].triangles,b.rows[j].triangles);
    assert.notEqual(a.rows[j].sha256,b.rows[j].sha256);
  }
 }
 writeFileSync(out+'/paired.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
