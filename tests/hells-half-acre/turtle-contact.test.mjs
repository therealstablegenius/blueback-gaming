import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source=readFileSync(new URL('../../public/hells-half-acre/game.js',import.meta.url),'utf8');
const body=source.slice(source.indexOf('const sprites={}'),source.indexOf('function render()'));
function trace(){
 let ops=[],path=[],alloc=0;
 const g={beginPath(){path=[]},moveTo(x,y){path.push(['m',x,y])},lineTo(x,y){path.push(['l',x,y])},
  ellipse(...a){path.push(['e',...a])},fill(){ops.push({kind:'fill',color:this.fillStyle,path:path.slice()})},
  stroke(){ops.push({kind:'stroke',color:this.strokeStyle,width:this.lineWidth,path:path.slice()})}};
 const env={TAU:Math.PI*2,Math,reduced:false,state:{time:0},document:{createElement(){alloc++;return {getContext:()=>g}}}};
 runInNewContext(body+'\nthis.sprite=sprite;',env);
 const c=env.sprite('turtle');return {c,ops,env,alloc:()=>alloc};
}
const ell=o=>o.path?.[0]?.[0]==='e'?o.path[0].slice(1,5):null;
const overlap=(a,b)=>Math.hypot((a[0]-b[0])/(a[2]+b[2]),(a[1]-b[1])/(a[3]+b[3]))<1;
test('four separately drawn limb silhouettes overlap original body footprint, near feet meet ground band',()=>{
 const {ops}=trace();
 const far=ops.filter(o=>o.color==='#303f36').map(ell),near=ops.filter(o=>o.color==='#46533b').map(ell);
 const body=ell(ops.find(o=>o.color==='#364034')||{});
 assert.equal(far.length,2);assert.equal(near.length,2);assert.ok(body);
 assert.deepEqual(body,[72,121,30,11]);
 for (const f of [...far,...near])assert.ok(overlap(f,body),'limb must attach beneath body');
 for (const f of near){assert.ok(f[1]+f[3]>=134&&f[1]+f[3]<=137);}
 const toes=ops.filter(o=>o.color==='#758060');assert.equal(toes.length,6);
});
test('neck, tail, eye and shell seam endpoints remain inside original sprite and contact their neighbors',()=>{
 const {ops}=trace();
 const neck=ops.find(o=>o.color==='#414f39'),tail=ops.find(o=>o.color==='#354439');
 const head=ell(ops.find(o=>o.color==='#52624b')||{});
 const eye=ell(ops.find(o=>o.color==='#161e18')||{});
 const shell=ell(ops.find(o=>o.color==='#3e503c')||{});
 assert.ok(neck&&tail&&head&&eye&&shell);
 assert.ok(overlap(head,eye));
 const within=(x,y,e)=>((x-e[0])/e[2])**2+((y-e[1])/e[3])**2<=1;
 assert.ok(within(neck.path[0][1],neck.path[0][2],[72,121,30,11]));
 assert.ok(within(neck.path[1][1],neck.path[1][2],head));
 assert.ok(within(tail.path[0][1],tail.path[0][2],[72,121,30,11]));
 const seams=ops.filter(o=>o.color==='#89906a');
 assert.equal(seams.length,9);
 for(const s of seams)for(const [,x,y] of s.path)assert.ok(within(x,y,shell),`seam endpoint ${x},${y} outside shell`);
});
test('turtle canvas allocation and cache stay unchanged',()=>{
 const h=trace(),n=h.ops.length;
 assert.deepEqual([h.c.width,h.c.height],[144,144]);
 assert.equal(h.env.sprite('turtle'),h.c);assert.equal(h.alloc(),1);assert.equal(h.ops.length,n);
});
