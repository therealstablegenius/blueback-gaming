// Run: node --test evidence/classic-motion.test.cjs (baseline, candidate paths optional via env).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const title='public/night-shift-on-the-river/game.js';
const before=fs.readFileSync(process.env.BASELINE||'baseline/'+title,'utf8');
const after=fs.readFileSync(process.env.CANDIDATE||'candidate/'+title,'utf8');
function setup(source){
  let rects=[];const methods={fillRect:(...args)=>rects.push([ctx.fillStyle,...args]),createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*7})};
  const ctx=new Proxy(methods,{get:(o,k)=>k in o?o[k]:(()=>{})});
  const canvas={getContext:()=>ctx,addEventListener(){}};
  const context=vm.createContext({document:{getElementById:()=>canvas,body:{classList:{add(){}}},querySelectorAll:()=>[]},matchMedia:()=>({matches:false}),addEventListener(){},requestAnimationFrame(){}});
  vm.runInContext(source,context);return {run:s=>vm.runInContext(s,context),rects,reset:()=>{rects.length=0;}};
}
const serialize=(x)=>JSON.stringify(x);
test('only original actor presentation changed; input, level geometry, physics and story byte-identical',()=>{
  assert.equal(before.split('function drawWorld(){')[0],after.split('// Classic-only original silhouette')[0]);
  assert.equal(before.split('function panel(y,h)')[1],after.split('function panel(y,h)')[1]);
  const b=setup(before),a=setup(after);
  assert.equal(b.run('JSON.stringify({LV,CHOICES,KEYMAP,SPEED,JUMP,GRAV})'),a.run('JSON.stringify({LV,CHOICES,KEYMAP,SPEED,JUMP,GRAV})'));
});
test('nine-level differential control/state traces: 2,160 frames match exactly',()=>{
  const b=setup(before),a=setup(after);let n=0;
  for(let i=0;i<9;i++){
    for(const h of [b,a])h.run(`loadLevel(${i});state='play';prevJump=false;for(const k in held)delete held[k];`);
    for(let f=0;f<240;f++){
      const script=`held.right=${f%80<48};held.left=${f%80>=64};held.jump=${f%41<10};held.fire=${f%29<5};update();render();JSON.stringify({state,stateT,lvlIdx,L,P,guards,items,bullets,tick,camX,lightX,msg,msgT,failMsg,seed,prevJump,snow})`;
      assert.equal(a.run(script),b.run(script),`level ${i+1} frame ${f}`);n++;
    }
  }
  assert.equal(n,2160);console.log('trace frames exactly equal:',n);
});
test('both stance feet have zero world drift throughout each half-cycle; opposite lifts 0–4px',()=>{
  const a=setup(after);let max=0,lift=0,samples=0;
  for(const face of [-1,1])for(let i=0;i<1000;i++){
    const p=(i+.25)/1000,advance=.001;
    const [f0,f1,n0,n1]=a.run(`[classicFoot(${p}),classicFoot(${p}+.5),classicFoot(${p+advance}),classicFoot(${p+advance}+.5)]`);
    assert.notEqual(f0.stance,f1.stance);
    for(const [f,n] of [[f0,n0],[f1,n1]]){
      assert.ok(f.lift>=0&&f.lift<=4.00000001);lift=Math.max(lift,f.lift);
      if(f.stance&&n.stance){const err=Math.abs(face*(28*advance+n.x-f.x));max=Math.max(max,err);samples++;}
    }
  }
  assert.ok(max<1e-9);assert.ok(lift>3.99);console.log('planted interval samples:',samples,'max drift px:',max,'max lift px:',lift);
});
test('idle, blocked, jump, direction reversal and fresh actor use presentation-only state',()=>{
  const a=setup(after);
  const r=JSON.parse(a.run(`(()=>{const actor={x:0,y:430,w:22,h:40};const orig=JSON.stringify(actor);const idle=classicPose(actor,1,true);const untouched=JSON.stringify(actor)===orig;actor.x+=3.4;const walk=classicPose(actor,1,true);const blocked=classicPose(actor,1,true);actor.x+=3.4;const jump=classicPose(actor,1,false);actor.x-=3.4;const left=classicPose(actor,-1,true);const fresh=classicPose({...actor},-1,true);return JSON.stringify({idle,untouched,walk,blocked,jump,left,fresh})})()`));
  assert.equal(r.untouched,true);assert.ok(r.idle.every(f=>f.stance));assert.ok(r.blocked.every(f=>f.stance));assert.ok(r.jump.every(f=>f.lift>0&&!f.stance));assert.equal(r.walk.filter(f=>f.stance).length,1);assert.equal(r.left.filter(f=>f.stance).length,1);assert.ok(r.fresh.every(f=>f.stance));
});
test('four original actor palettes: two separate sole boxes at ground plane, airborne soles above',()=>{
  const a=setup(after);for(const role of ['rell','guard','boss','dorsey']){
    for(const grounded of [true,false]){
      a.reset();a.run(`drawClassicActor({x:0,y:430,w:22,h:40},'${role}',1,${grounded})`);
      const shoes=a.rects.filter(r=>r[0]==='#41464a'||r[0]==='#697075');assert.equal(shoes.length,2);
      for(const [,x,y,w,h] of shoes){assert.ok(x>=-11&&x+w<=11);assert.ok(grounded?Math.abs(y+h-40)<1e-9:y+h<40);}
    }
  }
  console.log('four role palettes, eight pose cases, two soles per case');
});
