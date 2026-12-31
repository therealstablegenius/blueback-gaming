import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/casino-floor/three.module.js';
import {WorldRenderer} from '../public/the-don/render.js';
import {createRun,interact} from '../public/the-don/game-core.js';
import {EPISODES} from '../public/the-don/campaign.js';

const near=(a,b,tol=1e-7)=>Math.abs(a-b)<=tol;
const floorAt=(ep,x,z)=>['port','city','island','fortress','river'].includes(ep.theme)&&
  ((Math.abs(x)<=4.5&&Math.abs(z)<=51)||(Math.abs(x)<=51&&Math.abs(z-8)<=3.5))?.045:-.06;
const bounds=o=>{o.updateWorldMatrix(true,true);return new T.Box3().setFromObject(o,true);};
const baseMesh=o=>o.children.find(m=>m.geometry?.type==='BoxGeometry'&&near(m.geometry.parameters.width,.95));
const capMesh=o=>o.children.find(m=>m.geometry?.type==='BoxGeometry'&&near(m.geometry.parameters.width,.62));

test('all fifteen existing data modules contact the actual visible arena surface; ring stays 3 cm clear',t=>{
  const rows=[],angles=[];
  for(const ep of EPISODES.filter(e=>e.mode==='collect')){
    const state=createRun(ep,'ally');
    const view={ep};
    for(const ob of state.objects){
      const o=WorldRenderer.prototype.marker.call(view,'data');
      WorldRenderer.prototype.positionObjective.call(view,o,ob,.016,true);
      const floor=floorAt(ep,ob.x,ob.z);
      for(const angle of [0,Math.PI/4,Math.PI*1.5]){
        o.rotation.y=angle;
        const body=bounds(baseMesh(o)),cap=bounds(capMesh(o)),ring=o.children.find(m=>m.geometry?.type==='RingGeometry');
        const ringY=bounds(ring).min.y;
        assert.equal(o.position.x,ob.x);assert.equal(o.position.z,ob.z);
        assert.ok(near(cap.min.y-body.max.y,-.025),'existing cap remains attached');
        assert.equal(o.children.length,3,'no extra geometry');
        assert.ok(near(body.max.y-body.min.y,.65));
        assert.ok(near(cap.max.y-cap.min.y,.18));
        if(angle===0)rows.push({episode:ep.id,id:ob.id,x:ob.x,z:ob.z,floor,caseBottom:body.min.y,gap:body.min.y-floor,ringClearance:ringY-floor});
        angles.push(near(body.min.y,floor)&&near(ringY-floor,.03));
      }
    }
  }
  t.diagnostic(JSON.stringify(rows));
  assert.equal(rows.length,15);
  assert.equal(rows.filter(r=>near(r.gap,0)).length,15,'grounded housing count');
  assert.equal(rows.filter(r=>near(r.ringClearance,.03)).length,15,'visible ring count');
  assert.equal(angles.filter(Boolean).length,45,'all spin orientations retain contact');
});
test('objective core interactions, all original x/z coordinates and score remain unchanged',()=>{
  for(const ep of EPISODES.filter(e=>e.mode==='collect')){
    const s=createRun(ep,'don');
    const positions=s.objects.map(({id,x,z})=>({id,x,z}));
    for(const ob of s.objects){
      s.player.x=ob.x;s.player.z=ob.z;
      assert.equal(interact(s),true);
      assert.equal(ob.state,'secured');
    }
    assert.equal(s.progress,ep.count);assert.equal(s.score,150*ep.count);
    assert.deepEqual(s.objects.map(({id,x,z})=>({id,x,z})),positions);
  }
});
