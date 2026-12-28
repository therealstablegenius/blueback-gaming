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
