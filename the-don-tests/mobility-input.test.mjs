import test from 'node:test';
import assert from 'node:assert/strict';
import {MobilityInput,menuDirection} from '../public/the-don/mobility-input.js';
const pad=(buttons=[],axes=[0,0],index=0,mapping='standard')=>({connected:true,id:'virtual',index,mapping,axes,buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i),value:buttons.includes(i)?1:0}))});
test('controller neutral handshake; deadzone, finite axes and opposing power',()=>{
 const c=new MobilityInput();
 assert.equal(c.poll([pad([0],[1,0])]).armed,false);
 assert.equal(c.poll([pad([],[.1,-.1])]).armed,true);
 const moved=c.poll([pad([4,5],[1,-1])]);assert.equal(moved.x,1);assert.equal(moved.y,1);assert.equal(moved.power,0);
 assert.equal(c.poll([pad([5],[NaN,Infinity])]).x,0);assert.equal(c.poll([pad([5],[2,-3])]).y,1);
 assert.equal(c.poll([pad([5])]).power,1);
});
test('edge-only commands never repeat while held; releases and re-presses fire',()=>{
 const c=new MobilityInput();c.poll([pad()]);
 assert.deepEqual(c.poll([pad([0,2,3,9])]).edges,[0,2,3,9]);
 assert.deepEqual(c.poll([pad([0,2,3,9])]).edges,[]);
 c.poll([pad()]);assert.deepEqual(c.poll([pad([0])]).edges,[0]);
});
test('controller disconnect, replacement and focus reset ignore stale commands',()=>{
 const c=new MobilityInput();c.poll([pad()]);assert.equal(c.poll([]).lost,true);assert.equal(c.poll([]).lost,false);
 assert.equal(c.poll([pad([9])]).armed,false);assert.equal(c.poll([pad()]).armed,true);
 const swap=c.poll([pad([0],[1,0],1)]);assert.equal(swap.lost,true);assert.equal(swap.armed,false);
 assert.equal(c.poll([pad([],[],1)]).armed,true);c.reset();
 assert.deepEqual(c.poll([pad([0])]).edges,[]);assert.equal(c.poll([pad([],[0,0],0,'')]).connected,false);
});

test('staggered opposing directions suppress accepts without replaying held input',()=>{
 const c=new MobilityInput();c.poll([pad()]);
 let r=c.poll([pad([12])]);assert.equal(menuDirection(r.edges,r.buttons),'up');
 r=c.poll([pad([12,13])]);assert.deepEqual(r.edges,[13]);assert.equal(menuDirection(r.edges,r.buttons),'cancel');
 r=c.poll([pad([0,12,13])]);assert.deepEqual(r.edges,[0]);assert.equal(menuDirection(r.edges,r.buttons),'cancel');
 // A valid orthogonal fresh edge still wins. Release will not manufacture a move.
 r=c.poll([pad([12,13,15])]);assert.equal(menuDirection(r.edges,r.buttons),'right');
 r=c.poll([pad([13,15])]);assert.deepEqual(r.edges,[]);assert.equal(menuDirection(r.edges,r.buttons),null);
 r=c.poll([pad([0,13,15])]);assert.equal(menuDirection(r.edges,r.buttons),null);
 r=c.poll([pad()]);assert.deepEqual(r.edges,[]);
 r=c.poll([pad([14])]);assert.equal(menuDirection(r.edges,r.buttons),'left');
 r=c.poll([pad([14,15])]);assert.equal(menuDirection(r.edges,r.buttons),'cancel');
 r=c.poll([pad([0,14,15])]);assert.equal(menuDirection(r.edges,r.buttons),'cancel');
 r=c.poll([pad()]);assert.deepEqual(r.edges,[]);
 r=c.poll([pad([0])]);assert.equal(menuDirection(r.edges,r.buttons),null);
});

test('active controller owns the input until disconnected, regardless of slot ordering or another connected pad',()=>{
 const c=new MobilityInput();
 const primary=(buttons=[],axes=[0,0])=>({...pad(buttons,axes,2),id:'driver'});
 const secondary=(buttons=[],axes=[0,0])=>({...pad(buttons,axes,0),id:'guest'});
 assert.equal(c.poll([null,null,primary()]).armed,true);
 let r=c.poll([secondary([9],[1,-1]),null,primary([5],[.8,-.7])]);
 assert.equal(r.lost,false);assert.equal(r.armed,true);assert.deepEqual(r.edges,[5]);
 assert.ok(r.x>0&&r.x<1&&r.y>0&&r.y<1);assert.equal(r.power,1);
 r=c.poll([primary([5],[.8,-.7]),secondary([0,4],[-1,1])]);
 assert.equal(r.lost,false);assert.deepEqual(r.edges,[]);assert.equal(r.power,1);
 // Resuming still belongs to the same driver, even with a neutral guest.
 c.requireNeutral();
 r=c.poll([secondary(),primary([5],[1,-1])]);assert.equal(r.lost,false);assert.equal(r.armed,false);
 r=c.poll([secondary([9]),primary()]);assert.equal(r.armed,true);assert.equal(r.lost,false);
 r=c.poll([secondary([9]),{...primary(),connected:false}]);assert.equal(r.lost,true);assert.equal(r.armed,false);
 r=c.poll([primary([0]),secondary([9])]);assert.equal(r.lost,false);assert.equal(r.armed,false);
 r=c.poll([primary([0]),secondary()]);assert.equal(r.armed,true);assert.deepEqual(r.edges,[]);
 r=c.poll([primary([0]),secondary([2])]);assert.deepEqual(r.edges,[2]);assert.equal(r.lost,false);
 // A disconnected or nonstandard pad cannot retain ownership.
 r=c.poll([{...secondary(),mapping:'unknown'},primary([0])]);assert.equal(r.lost,true);assert.equal(r.armed,false);
 assert.equal(c.poll([primary()]).armed,true);assert.deepEqual(c.poll([primary([0])]).edges,[0]);
});
