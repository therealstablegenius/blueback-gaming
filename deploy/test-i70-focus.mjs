import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const source = readFileSync(process.argv[2] || new URL('../axiom0-casino/floor/i70.js', import.meta.url), 'utf8');
const start = source.indexOf('const keys = new Set();');
const end = source.indexOf('\n}', source.indexOf('function input() {')) + 2;
assert.ok(start >= 0 && end > start, 'input block is present');
function fixture() {
  const win = new EventTarget(), document = new EventTarget(), nodes = {};
  document.hidden = false;
  for (const id of ['t-gas','t-brake','t-left','t-right','t-exit']) nodes[id] = new EventTarget();
  let pause = 0, exit = 0;
  const gp = {axes:[0],buttons:Array.from({length:8},()=>({pressed:false,value:0}))};
  const context = {document, addEventListener:win.addEventListener.bind(win), $:id=>nodes[id], togglePause:()=>pause++, tryExit:()=>exit++, navigator:{getGamepads:()=>[gp]}};
  runInNewContext(source.slice(start, end)+'\nthis.readInput = input;', context);
  const fire=(t,type,props={})=>{const e=new Event(type,{cancelable:true});Object.assign(e,props);t.dispatchEvent(e);};
  const key=(type,code,repeat=false)=>fire(win,type,{code,repeat});
  const read=()=>JSON.parse(JSON.stringify(context.readInput()));
  return {win,document,nodes,gp,fire,key,read,get pause(){return pause},get exit(){return exit}};
}
const neutral = {gas:0,brake:false,steer:0};
{
 const f=fixture();
 f.key('keydown','KeyW');f.key('keydown','KeyD');f.key('keydown','Space');
 assert.deepEqual(f.read(),{gas:1,brake:true,steer:1});
 f.key('keyup','Space');f.key('keyup','KeyW');f.key('keyup','KeyD');assert.deepEqual(f.read(),neutral);
 f.key('keydown','ArrowUp');f.key('keydown','ArrowLeft');f.fire(f.win,'blur');assert.deepEqual(f.read(),neutral,'blur releases held keyboard');
 f.key('keydown','ArrowUp',true);assert.deepEqual(f.read(),neutral,'repeat must not re-latch after blur');
 f.key('keydown','ArrowUp');assert.equal(f.read().gas,1,'fresh press restores control');f.key('keyup','ArrowUp');
}
{
 const f=fixture();
 for(const id of ['t-gas','t-brake','t-left']) f.fire(f.nodes[id],'pointerdown');
 assert.deepEqual(f.read(),{gas:1,brake:true,steer:-1});
 f.document.hidden=true;f.fire(f.document,'visibilitychange');assert.deepEqual(f.read(),neutral,'hidden releases touch');
 f.key('keydown','KeyW');assert.deepEqual(f.read(),neutral,'hidden ignores keys');
 f.document.hidden=false;f.fire(f.document,'visibilitychange');f.fire(f.nodes['t-right'],'pointerdown');assert.equal(f.read().steer,1);
 f.fire(f.nodes['t-right'],'pointercancel');assert.deepEqual(f.read(),neutral);
 f.fire(f.nodes['t-gas'],'pointerdown');f.fire(f.nodes['t-gas'],'pointerleave');assert.deepEqual(f.read(),neutral);
}
{
 const f=fixture();
 for(const code of ['KeyP','Escape','KeyE','Enter']){f.key('keydown',code);for(let i=0;i<8;i++)f.key('keydown',code,true);f.key('keyup',code)}
 assert.equal(f.pause,2,'pause toggles once per press');assert.equal(f.exit,2,'exit attempts once per press');
}
{
 const f=fixture();f.fire(f.win,'gamepadconnected');f.gp.axes[0]=.5;f.gp.buttons[7].value=.6;f.gp.buttons[6].value=.4;f.gp.buttons[0].pressed=true;
 assert.deepEqual(f.read(),{gas:.6,brake:true,steer:.5});f.read();assert.equal(f.exit,1);
 f.fire(f.win,'blur');assert.deepEqual(f.read(),{gas:.6,brake:true,steer:.5});assert.equal(f.exit,1);
}
console.log('PASS: keyboard release and fresh presses, focus/visibility cleanup, touch cancellation, action repeat, existing gamepad path.');
