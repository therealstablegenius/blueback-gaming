import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../public/hells-half-acre/game.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('const sprites={}'),source.indexOf('function render()'));
function harness(){
  let allocations=0, strokes=[], clears=0,path=[];
  const g={beginPath(){path=[]},moveTo(x,y){path.push([x,y])},lineTo(x,y){path.push([x,y])},
    stroke(){strokes.push({path:path.slice(),color:this.strokeStyle,width:this.lineWidth})},
    fillRect(){},ellipse(){},fill(){},clearRect(){clears++}};
  const env={TAU:Math.PI*2,Math,reduced:false,state:{time:0},document:{createElement(){allocations++;return {getContext:()=>g}}}};
  runInNewContext(body+'\nthis.sprite=sprite;',env);
  return {env,stats:()=>({allocations,strokes:strokes.slice(),clears}),at(t,reduce=false){env.state.time=t;env.reduced=reduce;strokes=[];const sprite=env.sprite('clock');return {sprite,strokes:strokes.slice()}}};
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
test('original analog dial contains 60 interval marks and three coaxial hands on same-sized canvas',()=>{
 const h=harness(),{sprite,strokes}=h.at(0);
 assert.equal(sprite.width,144);assert.equal(sprite.height,144);
 assert.equal(strokes.length,63);
 for(let i=0;i<60;i++){const a=i*Math.PI*2/60, r=i%5===0?28:32;
  near(strokes[i].path[0][0],72+Math.sin(a)*r);near(strokes[i].path[0][1],74-Math.cos(a)*r);
  near(strokes[i].path[1][0],72+Math.sin(a)*34);near(strokes[i].path[1][1],74-Math.cos(a)*34);
 }
});
test('hands follow physically proportional clockwise periods, including hour and 12-hour wrap',()=>{
 const h=harness();
 for(const t of [0,1,15,30,59,60,3600,43199,43200]){
  const {strokes}=h.at(t);const hands=strokes.slice(-3);
  assert.equal(strokes.length,63);
  for(let i=0;i<3;i++){const [period,length]=[[43200,18],[3600,25],[60,30]][i];
   const a=(t%43200)*Math.PI*2/period,[p,q]=hands[i].path;
   near(p[0],72);near(p[1],74);near(q[0],72+Math.sin(a)*length);near(q[1],74-Math.cos(a)*length);
  }
 }
});
test('only one clock canvas; no repaint during same whole second, reduced motion freezes at midnight',()=>{
 const h=harness(),a=h.at(0),b=h.at(.9),c=h.at(1),d=h.at(1.99),e=h.at(10,true),f=h.at(100,true),g=h.at(100,false);
 assert.equal(a.sprite,b.sprite);assert.equal(a.sprite,c.sprite);assert.equal(a.sprite,g.sprite);
 assert.equal(b.strokes.length,0);assert.equal(c.strokes.length,63);assert.equal(d.strokes.length,0);
 assert.deepEqual(e.strokes,a.strokes);assert.equal(f.strokes.length,0);assert.equal(g.strokes.length,63);
 assert.equal(h.stats().allocations,1);assert.equal(h.stats().clears,4);
});
test('unrelated static table sprite still uses its original single cache entry',()=>{
 const h=harness();const t=h.env.sprite('table');h.at(1);h.at(4);assert.equal(h.env.sprite('table'),t);assert.equal(h.stats().allocations,2);
});
