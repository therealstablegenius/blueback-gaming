// Exact source in Node VM with native Skia Canvas2D. NOT an actual browser.
// Run in a directory containing before/public and after/public.
const {createCanvas}=require('@napi-rs/canvas');
const {readFileSync,writeFileSync,mkdirSync}=require('node:fs');
const {createHash}=require('node:crypto');
const vm=require('node:vm'),assert=require('node:assert/strict');
const hash=x=>createHash('sha256').update(x).digest('hex');
mkdirSync('evidence',{recursive:true});
function harness(variant,size){
 const callbacks={},elements={},storage=new Map([['blueback.hha.cinematic.v2',JSON.stringify({scene:15,clues:[],done:false})]]);
 function element(id){return elements[id]||={id,checked:!['reduceSetting','voiceSetting','soundSetting','guideSetting'].includes(id),value:35,style:{},hidden:false,children:[],events:{},addEventListener(k,f){this.events[k]=f},replaceChildren(){this.children=[]},append(x){this.children.push(x)},setAttribute(){},setPointerCapture(){}}}
 const surface=createCanvas(640,360);surface.addEventListener=()=>{};surface.setPointerCapture=()=>{};elements.world=surface;
 const doc={getElementById:element,createElement:type=>type==='canvas'?createCanvas(1,1):element('new'+Object.keys(elements).length),querySelectorAll:()=>['w','a','s','d','arrowright','arrowleft','c','shift'].map(key=>Object.assign(element('button-'+key),{dataset:{key}})),addEventListener(){}};
 const ctx=vm.createContext({console,Math,Date,URL,URLSearchParams,document:doc,location:{search:'?audit=1',protocol:'http:',href:'http://localhost/'},localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance:{now:()=>0},innerWidth:size[0],innerHeight:size[1],matchMedia:()=>({matches:false}),requestAnimationFrame(){},setTimeout(){return 0},clearTimeout(){},window:{addEventListener:(k,f)=>callbacks[k]=f}});
 vm.runInContext(readFileSync(variant+'/public/hells-half-acre/game.js','utf8'),ctx);
 const run=s=>vm.runInContext(s,ctx),audit=ctx.window.__HHA_AUDIT__;
 elements.resume.onclick();
 return {run,audit,storage,surface,callbacks,elements};
}
const results=[];
for(const variant of ['before','after'])for(const [profile,size] of [['desktop',[1280,800]],['touch',[390,844]]]){
 const h=harness(variant,size),{run,audit}=h;assert.equal(audit.get().scene,15);
 const inventory=audit.scenes();assert.equal(inventory.length,23);assert.equal(inventory.reduce((n,s)=>n+s.goals.length,0),46);
 let ev={key:'w',preventDefault(){},pointerId:1};
 if(profile==='touch')h.elements['button-w'].events.pointerdown(ev);else h.callbacks.keydown(ev);
 run('for(let i=0;i<20;i++)step(.025)');
 if(profile==='touch')h.elements['button-w'].events.pointerup(ev);else h.callbacks.keyup(ev);
 const movement=audit.get().x-2.5;assert.ok(Math.abs(movement-1.325)<1e-10);
 // Same deterministic camera facing existing turtle at (6.5,6.5).
 run('state.x=6.5;state.y=4.7;state.angle=Math.PI/2;state.time=15.25;elapsed=0;bump=0;render()');
 const scene=h.surface.toBuffer('image/png');writeFileSync('evidence/'+variant+'-'+profile+'-scene.png',scene);
 const hashes={};for(const name of ['turtle','dog','snake','ring','table','ledger','clock']){
  const c=run('sprite('+JSON.stringify(name)+')'),png=c.toBuffer('image/png');
  hashes[name]=hash(png);if(name==='turtle'&&profile==='desktop')writeFileSync('evidence/'+variant+'-turtle.png',png);
 }
 assert.equal(run('sprite("turtle")===sprite("turtle")'),true);
 const bounds=run('{const c=sprite("turtle"),d=c.getContext("2d").getImageData(0,0,144,144).data;let minX=144,minY=144,maxX=-1,maxY=-1,n=0;for(let y=0;y<144;y++)for(let x=0;x<144;x++)if(d[(y*144+x)*4+3]){minX=Math.min(x,minX);minY=Math.min(y,minY);maxX=Math.max(x,maxX);maxY=Math.max(y,maxY);n++};[minX,minY,maxX,maxY,n]}');
 run('pause()');assert.equal(audit.get().paused,true);
 const t0=run('state.time');run('for(let i=0;i<80;i++)step(.025)');assert.equal(run('state.time'),t0);
 run('unpause()');assert.equal(audit.get().paused,false);
 // Audit repositioning near objectives only; invoke real crouch and interaction handlers.
 run('state.x=6.5;state.y=8.8;state.angle=Math.PI/2');
 if(profile==='touch')h.elements['button-c'].events.pointerdown({...ev,key:'c'});
 else h.callbacks.keydown({...ev,key:'c'});
 run('step(.025)');
 if(profile==='touch')h.elements.interact.onclick();else h.callbacks.keydown({...ev,key:'e'});
 assert.equal(audit.get().goal,1);
 if(profile==='touch')h.elements['button-c'].events.pointerdown({...ev,key:'c'});else h.callbacks.keyup({...ev,key:'c'});
 run('state.x=10.5;state.y=12.7;state.angle=Math.PI/2;step(.025)');
 if(profile==='touch')h.elements.interact.onclick();else h.callbacks.keydown({...ev,key:'e'});
 assert.equal(audit.get().scene,16);
 const checkpoint=JSON.parse(h.storage.get('blueback.hha.cinematic.v2'));assert.deepEqual(checkpoint,{scene:16,clues:[],done:false});
 const result={variant,profile,canvas:[h.surface.width,h.surface.height],movement,inventoryHash:hash(JSON.stringify(inventory)),hashes,bounds:Array.from(bounds),sceneHash:hash(scene),pauseFreeze:true,goalsCleared:2,checkpoint};results.push(result);console.log(JSON.stringify(result));
}
assert.equal(new Set(results.map(x=>x.inventoryHash)).size,1);
for(const key of ['dog','snake','ring','table','ledger','clock'])assert.equal(new Set(results.map(r=>r.hashes[key])).size,1,key);
assert.notEqual(results[0].hashes.turtle,results[2].hashes.turtle);
for(const profile of ['desktop','touch']){const [a,b]=results.filter(r=>r.profile===profile);assert.notEqual(a.sceneHash,b.sceneHash);}
writeFileSync('evidence/raster-result.json',JSON.stringify(results,null,2)+'\n');
