import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const get=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const src=get('axiom0-casino/floor/diesel.js'),room=get('public/room.js');
const section=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const code=section(src,'const neutralPad=','function readDrivePad()');
const {neutralPad,sampleDrivePad}=vm.runInNewContext(code+';({neutralPad,sampleDrivePad})');
function pad({index=0,x=0,gas=0,brake=0,y=false,mapping='standard'}={}){const buttons=Array.from({length:17},()=>({pressed:false,value:0}));buttons[3].pressed=y;buttons[7].value=gas;buttons[6].value=brake;return {index,connected:true,mapping,axes:[x],buttons};}
let state=neutralPad();
const tick=(p,enabled=true)=>{const r=sampleDrivePad(p,state,enabled);state=r.state;return r.input;};
test('opt-in, deadzones, analogue range and braking priority',()=>{
 state=neutralPad();assert.equal(tick([pad({gas:1})],false).throttle,0);
 assert.equal(tick([pad({x:.08,gas:.04})]).steer,0);assert.equal(state.armed,true);
 let r=tick([pad({x:-.56,gas:.525})]);assert.ok(Math.abs(r.steer-.5)<1e-9);assert.ok(Math.abs(r.throttle-.5)<1e-9);
 r=tick([pad({x:1,gas:1,brake:1})]);assert.equal(r.steer,-1);assert.equal(r.throttle,0);assert.equal(r.brake,1);
});
test('arming on neutral, camera edge, disconnect and re-focus safety',()=>{
 state=neutralPad();assert.equal(tick([pad({gas:1,y:true})]).throttle,0);assert.equal(state.armed,false);
 tick([pad()]);assert.equal(state.armed,true);assert.equal(tick([pad({y:true})]).camera,true);assert.equal(tick([pad({y:true})]).camera,false);
 tick([pad()]);assert.equal(tick([pad({y:true})]).camera,true);
 assert.equal(tick([]).throttle,0);assert.equal(tick([pad({gas:1})]).throttle,0);tick([pad()]);
 assert.equal(tick([pad({gas:1})]).throttle,1);assert.equal(tick([pad({gas:1})],false).throttle,0);
 assert.equal(tick([pad({gas:1})]).throttle,0);assert.equal(tick([pad({mapping:'',gas:1})]).connected,false);
 tick([pad()]);assert.equal(tick([pad({index:1,gas:1})]).throttle,0);
});
test('unchanged driving and server interaction logic',()=>{
 const base=process.env.EXCEED_BASE;assert.ok(base);
 const prior=readFileSync(base+'/axiom0-casino/floor/diesel.js','utf8'),oldRoom=readFileSync(base+'/public/room.js','utf8');
 for(const [a,b] of [['function driveFrame(dt)','function yardDog()'],['function yardDog()','const doorMarker'],['function choose(steps)','/** AI turns'],['function gameOver()',"$('sd-again')"]])assert.equal(section(src,a,b),section(prior,a,b));
 for(const [a,b] of [['async function send(action)','// Opponent-only'],['async function pollRoom()','async function loadTables()'],['const canPlay=s.hand.some','else if(game===\'craps\')']])assert.equal(section(room,a,b),section(oldRoom,a,b));
 // Presentation module has no API, storage, action dispatch or hidden tile access.
 const inspector=section(room,'function dominoInspector','function render()');
 assert.doesNotMatch(inspector,/BB\.api|\bsend\(|localStorage|opponentHand/);
 assert.match(src,/const CAB_SEATS=Object.freeze\(\{standard:\[3.45,\.28\]/);
});
