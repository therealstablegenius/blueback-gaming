import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source=readFileSync(new URL('../../public/hells-half-acre/game.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('const sprites={}'),source.indexOf('function render()'));

function trace(){
  let alloc=0, path=[], ops=[];
  const g={beginPath(){path=[]},moveTo(x,y){path.push(['move',x,y])},lineTo(x,y){path.push(['line',x,y])},
    ellipse(...args){path.push(['ellipse',...args])},stroke(){ops.push({op:'stroke',path:path.slice(),color:this.strokeStyle,width:this.lineWidth})},
    fill(){ops.push({op:'fill',path:path.slice(),color:this.fillStyle})},
    fillRect(...rect){ops.push({op:'rect',rect,color:this.fillStyle})},clearRect(){}};
  const env={TAU:Math.PI*2,Math,reduced:false,state:{time:0},document:{createElement(){alloc++;return {getContext:()=>g}}}};
  runInNewContext(body+'\nthis.sprite=sprite;',env);
  return {env,alloc:()=>alloc,draw(type){ops=[];const canvas=env.sprite(type);return {canvas,ops:ops.slice()}}};
}

const ellipse=p=>p.path?.[0]?.[0]==='ellipse'?p.path[0].slice(1):null;
test('the ring is a compact foreshortened original band seated against the existing tabletop',()=>{
  const h=trace(),{canvas,ops}=h.draw('ring');
  assert.deepEqual([canvas.width,canvas.height],[144,144]);
  const tabletop=ops.find(p=>p.op==='rect'&&p.rect[0]===15&&p.rect[1]===79);
  assert.ok(tabletop);assert.equal(tabletop.rect[2],114);
  const band=ops.find(p=>p.op==='stroke'&&p.color==='#785323'),e=ellipse(band||{});
  assert.ok(e,'band has lower contact edge');
  const [x,y,rx,ry]=e;assert.ok(rx<=8&&ry<=3);
  assert.ok(Math.abs(y+ry+band.width/2-tabletop.rect[1])<.3);
  const glint=ops.find(p=>p.op==='stroke'&&p.color==='#ffe6a0');
  assert.ok(glint&&ellipse(glint)[5]===Math.PI);
  assert.ok(x-rx>tabletop.rect[0]&&x+rx<tabletop.rect[0]+tabletop.rect[2]);
});

test('stoneware mug has a hollow handle attached to body, interior rim, foot and contact shadow',()=>{
  const {ops}=trace().draw('ring');
  const handle=ops.find(p=>p.op==='stroke'&&p.color==='#70685c');
  const body=ops.find(p=>p.op==='rect'&&p.color==='#a69f8d');
  const foot=ops.find(p=>p.op==='fill'&&p.color==='#777365');
  const interior=ops.find(p=>p.op==='fill'&&p.color==='#594638');
  const shadow=ops.find(p=>p.op==='fill'&&p.color==='#3b2a1d88');
  assert.ok(handle&&body&&foot&&interior&&shadow);
  const [hx,hy,hrx,hry]=ellipse(handle),[bx,by,bw,bh]=body.rect,[fx,fy,frx,fry]=ellipse(foot);
  assert.ok(hx-hrx<bx+bw&&hx+hrx>bx+bw);
  assert.ok(hy-hry>=by&&hy+hry<=by+bh);
  assert.ok(ops.indexOf(handle)<ops.indexOf(body));
  assert.ok(Math.abs(fy+fry-79)<1.5);
  assert.ok(ellipse(interior)[2]<frx&&ellipse(interior)[1]===by);
  assert.ok(ops.indexOf(shadow)<ops.indexOf(foot));
});

test('static art caches once, table and ledger keep their existing tabletop and 144px canvas',()=>{
  const h=trace(),r=h.draw('ring'),r2=h.draw('ring');
  assert.equal(r.canvas,r2.canvas);assert.equal(r2.ops.length,0);assert.equal(h.alloc(),1);
  for(const name of ['table','ledger']){
    const {canvas,ops}=h.draw(name);
    assert.equal(canvas.width,144);assert.equal(canvas.height,144);
    assert.ok(ops.some(p=>p.op==='rect'&&p.rect.join(',')==='15,79,114,8'));
    assert.ok(!ops.some(p=>p.color==='#70685c'));
  }
  assert.equal(h.alloc(),3);
});
