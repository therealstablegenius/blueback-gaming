// Local-only actual-act visual/interaction fixture; does not navigate a live game or player shell.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {chromium} from '../../engine/axiom/node_modules/playwright/index.mjs';
const main='aa9c7e71be082f25d4fd9b4d5ada5dd909249f4c',root='public/slaughterhouse9/',file='cave-kit.js';
const old=execFileSync('git',['show',main+':'+root+file],{encoding:'utf8'}),candidate=readFileSync(root+file,'utf8');
const fixture="import * as T from '/casino-floor/three.module.js';\nimport * as kit from './cave-kit.js';\nimport a2 from './act-2.js';\nimport a3 from './act-3.js';\nimport a5 from './act-5.js';\nconst table={2:a2,3:a3,5:a5};\nconst renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});\nrenderer.setPixelRatio(1);renderer.setSize(innerWidth,innerHeight);\nrenderer.outputColorSpace=T.SRGBColorSpace;document.body.append(renderer.domElement);\nlet game,frame={};\nconst held={left:false,action:false,right:false},pending={};\nfunction button(k,on){if(on&&!held[k])pending['press'+k[0].toUpperCase()+k.slice(1)]=true;held[k]=on;}\nfor(const b of document.querySelectorAll('button')){\n b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);button(b.dataset.k,true);});\n for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,()=>button(b.dataset.k,false));\n}\nconst keys={ArrowLeft:'left',Space:'action',ArrowRight:'right'};\nfor(const type of ['keydown','keyup'])document.addEventListener(type,e=>{if(keys[e.code]){e.preventDefault();button(keys[e.code],type==='keydown');}});\nfunction render(scene,camera){renderer.render(scene,camera);frame={position:camera.position.toArray(),matrix:camera.projectionMatrix.toArray()};}\nfunction draw(){game.draw(innerWidth/innerHeight,.2);document.querySelector('#status').textContent=game.status().metric;}\nwindow.init=id=>{if(game)game.dispose();game=table[id].create({render});draw();};\nwindow.advance=n=>{for(let i=0;i<n;i++){game.step(1/60,{...held,...pending});for(const k of Object.keys(pending))delete pending[k];}draw();return game.status()};\nfunction capture(){return {frame,status:game.status(),calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,contextLost:renderer.getContext().isContextLost(),png:renderer.domElement.toDataURL('image/png')};}\nwindow.capture=capture;\nwindow.closeup=id=>{\n const cave=kit.cavern(id,kit.gold),creature=kit.animal(cave,id!==2);\n creature.root.scale.setScalar({2:1.3,3:1.27,5:1.19}[id]);creature.pose(.8);\n const camera=new T.PerspectiveCamera(42,innerWidth/innerHeight,.1,50);\n camera.position.set(2.85,1.55,4.8);camera.lookAt(0,1,0);camera.updateProjectionMatrix();\n render(cave.scene,camera);const result=capture();cave.dispose();draw();return result;\n};\nwindow.ready=true;\n";
const html="<!doctype html><html lang=\"en\"><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Slaughterhouse 9 scoped realism pair</title><style>body{margin:0;overflow:hidden}canvas{display:block}nav{position:fixed;left:8px;right:8px;bottom:8px;display:flex;gap:8px;z-index:2}button{min-width:64px;min-height:48px;touch-action:none}#status{background:#fff;color:#111;padding:8px}</style><nav aria-label=\"Fixture inputs\"><button data-k=\"left\">Left</button><button data-k=\"action\">Action</button><button data-k=\"right\">Right</button><span id=\"status\" role=\"status\"></span></nav><script type=\"module\" src=\"./fixture.js\"></script>";
const shared=new Map([['three.module.js',readFileSync('engine/axiom/node_modules/three/build/three.module.js')],['fixture.js',fixture],['index.html',html],...[2,3,5].map(id=>['act-'+id+'.js',readFileSync(root+'act-'+id+'.js','utf8')])]);
const server=http.createServer((req,res)=>{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  const m=path.match(/^\/(before|after)\/([^/]+)$/);
  let body=path==='/casino-floor/three.module.js'?shared.get('three.module.js'):m?(m[2]===file?(m[1]==='before'?old:candidate):shared.get(m[2])):undefined;
  if(path==='/favicon.ico'){res.writeHead(204).end();return;}
  if(body===undefined){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':path.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-store'});res.end(body);
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,out='artifacts/sh9-quadruped';
mkdirSync(out,{recursive:true});
const profiles=[{name:'desktop',viewport:{width:960,height:640},hasTouch:false,isMobile:false},{name:'touch',viewport:{width:390,height:844},hasTouch:true,isMobile:true}];
let browser,reports=[];
try{
 browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 for(const profile of profiles)for(const variant of ['before','after']){
  const ctx=await browser.newContext({viewport:profile.viewport,hasTouch:profile.hasTouch,isMobile:profile.isMobile,deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
  const page=await ctx.newPage(),errors=[],bad=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)bad.push(r.url())});
  const key={left:'ArrowLeft',action:'Space',right:'ArrowRight'};
  const cdp=profile.hasTouch?await ctx.newCDPSession(page):null;
  async function down(k){
   if(!cdp){await page.keyboard.down(key[k]);return;}
   const b=await page.locator('[data-k='+k+']').boundingBox();assert.ok(b);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
  }
  async function up(k){if(cdp)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(key[k]);}
  async function advance(n){return page.evaluate(n=>window.advance(n),n)}
  async function tap(k){await down(k);await advance(1);await up(k);}
  function save(row,id,mode){
   assert.ok(row.calls>0&&row.triangles>0&&!row.contextLost);
   const bytes=Buffer.from(row.png.split(',')[1],'base64');assert.ok(bytes.length>1000);
   delete row.png;row.id=id;row.mode=mode;row.sha256=createHash('sha256').update(bytes).digest('hex');
   writeFileSync(out+'/'+profile.name+'-'+variant+'-'+id+'-'+mode+'.png',bytes);
   return row;
  }
  try{
   await page.goto(origin+'/'+variant+'/index.html');await page.waitForFunction(()=>window.ready===true);
   const rows=[];
   for(const id of [2,3,5]){
    await page.evaluate(id=>window.init(id),id);
    if(id===2){
      await down('action');await advance(150);
      rows.push(save(await page.evaluate(()=>window.capture()),id,'playable'));
      const s=await advance(42);await up('action');assert.equal(s.metric,'1 / 8');
    }else if(id===3){
      await advance(160);rows.push(save(await page.evaluate(()=>window.capture()),id,'playable'));
      await tap('action');await tap('left');assert.equal((await advance(1)).metric,'1 / 4');
    }else{
      await down('left');await advance(24);await up('left');
      await down('action');await advance(115);await up('action');
      rows.push(save(await page.evaluate(()=>window.capture()),id,'playable'));
      assert.equal((await advance(1)).metric,'1 / 12');
    }
    rows.push(save(await page.evaluate(id=>window.closeup(id),id),id,'closeup'));
   }
   assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   reports.push({profile:profile.name,variant,rows});
  }finally{await ctx.close();}
 }
 for(const p of profiles){
  const a=reports.find(r=>r.profile===p.name&&r.variant==='after'),b=reports.find(r=>r.profile===p.name&&r.variant==='before');
  for(let j=0;j<a.rows.length;j++){
   assert.deepEqual(a.rows[j].frame,b.rows[j].frame);
   assert.deepEqual(a.rows[j].status,b.rows[j].status);
   if(a.rows[j].mode==='closeup')assert.notEqual(a.rows[j].sha256,b.rows[j].sha256);
  }
 }
 writeFileSync(out+'/paired.json',JSON.stringify(reports,null,2));console.log(JSON.stringify(reports,null,2));
}finally{if(browser)await browser.close();await new Promise(ok=>server.close(ok));}
