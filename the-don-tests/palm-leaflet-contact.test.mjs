import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {buildPalm,PALM_TIERS} from '../public/the-don/environment-palm.js';

const distanceToTriangle=(p,a,b,c)=>new T.Triangle(a,b,c).closestPointToPoint(p,new T.Vector3()).distanceTo(p);
for(const [tier,low] of [['high',false],['mobile',true]])test(tier+' palm leaflet bases contact the actual triangulated rachis',t=>{
 const tree=buildPalm({x:31.15,z:-11.4,low});
 const [trunk,crown]=tree.children,cfg=PALM_TIERS[tier],pos=crown.geometry.attributes.position,index=crown.geometry.index;
 const vertex=i=>new T.Vector3().fromBufferAttribute(pos,i);
 const stride=(cfg.segments+1)*2+cfg.pairs*2*5,indexStride=cfg.segments*6+cfg.pairs*2*12;
 const gaps=[];
 for(let f=0;f<cfg.fronds;f++){
  const off=f*stride;
  for(let j=0;j<cfg.pairs;j++){
   const fraction=.20+.75*(j+.5)/cfg.pairs,k=Math.floor(fraction*cfg.segments);
   const i=f*indexStride+k*6;
   const tri=Array.from({length:6},(_,j)=>vertex(index.getX(i+j)));
   for(let s=0;s<2;s++){
    const p=vertex(off+2*(cfg.segments+1)+j*10+s*5);
    gaps.push(Math.min(distanceToTriangle(p,...tri.slice(0,3)),distanceToTriangle(p,...tri.slice(3,6))));
   }
  }
 }
 const max=Math.max(...gaps),tol=2e-6;
 t.diagnostic(JSON.stringify({tier,witnesses:gaps.length,detached:gaps.filter(x=>x>tol).length,maxGapModelUnits:max,drawObjects:tree.children.length,triangles:tree.children.reduce((n,o)=>n+o.geometry.index.count/3,0),trunkVertices:trunk.geometry.attributes.position.count,foliageVertices:pos.count,tolerance:tol}));
 assert.equal(gaps.length,cfg.fronds*cfg.pairs*2);
 assert.equal(gaps.filter(x=>x>tol).length,0,'every leaflet base must lie on a rendered rachis triangle');
});
