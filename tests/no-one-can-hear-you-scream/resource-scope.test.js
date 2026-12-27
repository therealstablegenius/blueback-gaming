import test from 'node:test';import assert from 'node:assert/strict';
import {ResourceScope} from '../src/graphics/ResourceScope.js';
test('parent tracks child assets; deduplicated reverse-order release and mixer cleanup',()=>{
 const root=new ResourceScope('engine'),child=new ResourceScope('scene',root),order=[];
 const a={dispose(){order.push('a');}},b={dispose(){order.push('b');}};
 let elapsed=0;const mixer={update(dt){elapsed+=dt;},stopAllAction(){order.push('stop');},getRoot(){return a;},uncacheRoot(v){assert.equal(v,a);order.push('uncache');}};
 child.trackMany([a,b,a]);child.trackMixer(mixer);assert.equal(root.trackedResourceCount,3);
 child.updateMixers(.05);assert.equal(elapsed,.05);child.dispose();child.dispose();assert.deepEqual(order,['stop','uncache','b','a']);assert.equal(root.trackedResourceCount,0);assert.throws(()=>child.track(a),/disposed/);
});
test('cleanup attempts all remaining resources when one throws',()=>{
 const scope=new ResourceScope();let clean=0;scope.track({dispose(){clean++;}});scope.track({dispose(){throw Error('test failure');}});assert.throws(()=>scope.dispose(),AggregateError);assert.equal(clean,1);assert.equal(scope.trackedResourceCount,0);
});
test('cross-scope duplicate ownership is rejected before registration',()=>{
 const root=new ResourceScope('engine'),a=new ResourceScope('a',root),b=new ResourceScope('b',root);
 const x={dispose(){}};a.track(x);assert.throws(()=>b.track(x),/another scope/);b.dispose();assert.equal(root.trackedResourceCount,1);a.dispose();assert.equal(root.trackedResourceCount,0);
});
