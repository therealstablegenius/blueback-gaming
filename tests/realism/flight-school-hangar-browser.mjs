// Read-only localhost render of the actual hangar module (not the complete KC3D game).
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from '../../engine/axiom/node_modules/playwright/index.mjs';
const base='316eae2f8dfe12e092b675e06be32b7b5852eeca',root='axiom0-casino/floor/',file='flight-school-hangar.js';
const old=execFileSync('git',['show',base+':'+root+file],{encoding:'utf8'});
const candidate=readFileSync(root+file,'utf8');
const html="<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Isolated fictional hangar geometry fixture</title><style>body{margin:0;overflow:hidden}canvas{display:block}nav{position:fixed;top:8px;left:8px;background:#fff;padding:8px;z-index:1}button{min-height:44px}</style><nav aria-label=\"Fixture locations\"><button data-loc=\"apron\">Apron</button><button data-loc=\"door\">Door</button><button data-loc=\"desk\">Desk</button><span id=\"status\" aria-live=\"polite\">apron</span></nav><script type=\"module\" src=\"./fixture.js\"></script></html>";
const fixture="import * as THREE from './three.module.js';\nimport {buildFlightSchoolHangar} from './flight-school-hangar.js';\nimport {airportByCity} from './howard-rice-aerospace.js';\nconst airport=airportByCity('kcmo');\nconst ground=airport.field.elevationM-225;\nconst scene=new THREE.Scene();scene.background=new THREE.Color(0x9dafbf);\nscene.add(new THREE.HemisphereLight(0xe7efff,0x55534b,2.1));\nconst sun=new THREE.DirectionalLight(0xffeacb,2.6);sun.position.set(60,55,20);scene.add(sun);\nconst floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x676a64,roughness:.96}));\nfloor.rotation.x=-Math.PI/2;floor.position.y=ground-.02;scene.add(floor);\nconst h=buildFlightSchoolHangar(scene,{toMeters:()=>({x:0,z:0})},airport,{base:225,parked:[{tail:'SIM-A'},{tail:'SIM-B',personal:true}],boards:{lessonLines:['SIM lesson'],fleetLines:['SIM-A','SIM-B'],tierLines:['Practice'] }});\nconst renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});\nrenderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;\ndocument.body.append(renderer.domElement);\nconst camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,350);\nconst targets={apron:[0,29],door:[0,15],desk:[-10,10]};let loc=targets.apron;\nfunction choose(key){loc=targets[key];document.querySelector('#status').textContent=key;return status();}\nfunction status(){return {zone:h.zoneAt(...loc),door:h.doorAt(...loc),desk:h.deskAt(...loc),loc:[...loc],contextLost:renderer.getContext().isContextLost()};}\nfor(const button of document.querySelectorAll('[data-loc]'))button.addEventListener('click',()=>choose(button.dataset.loc));\ndocument.addEventListener('keydown',e=>{if(e.key==='1')choose('door');if(e.key==='2')choose('desk');if(e.key==='3')choose('apron');});\nwindow.capture=(pose)=>{camera.position.set(pose.position[0],ground+pose.position[1],pose.position[2]);const target=[pose.target[0],ground+pose.target[1],pose.target[2]];camera.lookAt(...target);renderer.render(scene,camera);return {camera:camera.position.toArray(),target,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,png:renderer.domElement.toDataURL('image/png')};};\nwindow.hangarStatus=status;\nwindow.fuelCycle=()=>{const states=new Set();for(let i=0;i<4800;i++)states.add(h.update(1/60,{fuelRequest:i===0,windKt:i%23,windDirDeg:i%360}).truckState);return [...states];};\nwindow.capture({position:[43,17,55],target:[0,4,0]});\nwindow.ready=true;\n";
const shared=new Map([
 ['three.module.js',readFileSync('engine/axiom/node_modules/three/build/three.module.js')],
 ['howard-rice-aerospace.js',readFileSync(root+'howard-rice-aerospace.js')],
 ['kmkc-airport.js',readFileSync(root+'kmkc-airport.js')],
 ['fixture.js',fixture],['index.html',html]
]);
const server=http.createServer((req,res)=>{
 const m=new URL(req.url,'http://127.0.0.1').pathname.match(/^\/(before|after)\/([^/]+)$/);
 if(!m){res.writeHead(404).end();return;}
 const body=m[2]===file?(m[1]==='before'?old:candidate):shared.get(m[2]);
 if(body===undefined){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':m[2]==='index.html'?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(body);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,out='artifacts/flight-school-hangar';
mkdirSync(out,{recursive:true});
const poses=[{name:'apron',position:[43,17,55],target:[0,4,0]},{name:'threshold',position:[0,2.7,18],target:[0,3,-12]}];
const profiles=[{name:'desktop',viewport:{width:960,height:640},hasTouch:false,isMobile:false},{name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true}];
let browser,reports=[];
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const profile of profiles)for(const variant of ['before','after']){
  const ctx=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:profile.isMobile,deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))bad.push(r.url());});
  try{
   await page.goto(origin+'/'+variant+'/index.html');await page.waitForFunction(()=>window.ready===true);
   const rows=[];
   for(const pose of poses){
    const row=await page.evaluate(p=>window.capture(p),pose);
    assert.ok(row.calls>0&&row.triangles>0);const bytes=Buffer.from(row.png.split(',')[1],'base64');assert.ok(bytes.length>1000);
    delete row.png;row.pose=pose.name;row.sha256=createHash('sha256').update(bytes).digest('hex');
    writeFileSync(out+'/'+profile.name+'-'+variant+'-'+pose.name+'.png',bytes);rows.push(row);
   }
   if(profile.hasTouch)await page.locator('[data-loc=door]').tap();else await page.keyboard.press('1');
   let d=await page.evaluate(()=>window.hangarStatus());assert.equal(d.door,true);assert.equal(d.zone,true);assert.equal(d.contextLost,false);
   if(profile.hasTouch)await page.locator('[data-loc=desk]').tap();else await page.keyboard.press('2');
   d=await page.evaluate(()=>window.hangarStatus());assert.equal(d.desk,true);assert.equal(d.zone,true);assert.equal(d.contextLost,false);
   const fuel=await page.evaluate(()=>window.fuelCycle());assert.deepEqual(fuel,['to-plane','fueling','returning','parked']);
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   reports.push({profile:profile.name,variant,fixtureInteraction:'door and desk predicate, full deterministic fuel update cycle',fuel,rows});
  }finally{await ctx.close();}
 }
 for(const p of profiles){
  const a=reports.find(r=>r.profile===p.name&&r.variant==='after'),b=reports.find(r=>r.profile===p.name&&r.variant==='before');
  for(let j=0;j<poses.length;j++){assert.deepEqual(a.rows[j].camera,b.rows[j].camera);assert.deepEqual(a.rows[j].target,b.rows[j].target);assert.notEqual(a.rows[j].sha256,b.rows[j].sha256);}
 }
 writeFileSync(out+'/paired.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
