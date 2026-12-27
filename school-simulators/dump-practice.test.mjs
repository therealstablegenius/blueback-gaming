import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync(new URL('../axiom0-casino/floor/'+p,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const {createPractice,command,stepPractice,objective,DT}=await import(url(source('dump-practice-core.js').replace("'./simkit-dump.js'",JSON.stringify(url(source('simkit-dump.js'))))));
const ticks=(p,n,input={})=>{for(let i=0;i<n;i++)stepPractice(p,input);return p;};
function arrive(p){
 assert.ok(command(p,'parking'));
 for(let i=0;i<1200&&p.truck.z<35;i++)stepPractice(p,{throttle:1});
 ticks(p,180,{brake:true});assert.ok(p.truck.z>=31&&p.truck.z<=45);
 assert.ok(command(p,'parking'));assert.equal(p.truck.speed,0);
 return p;
}
test('parking prevents movement and unverified hoist stays down',()=>{
 const p=createPractice(true);ticks(p,180,{throttle:1,raise:true});
 assert.equal(p.truck.z,0);assert.equal(p.truck.bed,0);assert.equal(p.truck.payload,1);
 assert.ok(p.holds>0);assert.equal(command(p,'verify'),false);assert.equal(command(p,'clear'),false);
});
test('bay obstruction blocks verification and even stale authorization',()=>{
 const p=arrive(createPractice(true));assert.equal(command(p,'verify'),false);
 p.truck.clearance=true;ticks(p,180,{raise:true});
 assert.equal(p.truck.bed,0);assert.equal(p.truck.payload,1);assert.equal(p.truck.clearance,false);
 assert.ok(command(p,'clear'));assert.ok(command(p,'verify'));
});
test('fixed-step load discharge requires raised body, then body-down to complete',()=>{
 const p=arrive(createPractice(false));assert.ok(command(p,'verify'));
 ticks(p,60,{raise:true});assert.ok(Math.abs(p.truck.bed-.25)<1e-12);assert.equal(p.truck.payload,1);
 ticks(p,180,{raise:true});assert.equal(p.truck.bed,.78);assert.ok(p.truck.payload<1);assert.equal(p.truck.completed,false);
 assert.equal(command(p,'parking'),false);const z=p.truck.z;ticks(p,300,{raise:true,throttle:1});
 assert.equal(p.truck.payload,0);assert.equal(p.truck.z,z);assert.equal(p.truck.completed,false);
 ticks(p,180,{lower:true});assert.ok(p.truck.completed);assert.equal(p.truck.bed,0);assert.equal(p.truck.gate,false);assert.equal(p.discharged,1);assert.match(objective(p),/Cycle complete/);
});
test('first sub-deadband increment is retained and inhibits parking release',()=>{
 const p=arrive(createPractice(false));command(p,'verify');stepPractice(p,{raise:true});
 assert.ok(Math.abs(p.truck.bed-.25*DT)<1e-14);
 assert.equal(command(p,'parking'),false);
 const z=p.truck.z;stepPractice(p,{throttle:1});assert.equal(p.truck.z,z);
 stepPractice(p,{lower:true});assert.equal(p.truck.bed,0);assert.ok(command(p,'parking'));
});
test('partially discharged material cannot relocate in this classroom cycle',()=>{
 const p=arrive(createPractice(false));command(p,'verify');ticks(p,180,{raise:true});ticks(p,180,{lower:true});
 assert.ok(p.discharged>0&&p.discharged<1);assert.equal(p.truck.bed,0);assert.equal(command(p,'parking'),false);
});
test('full exercise replay is identical for both scenarios and log stays bounded',()=>{
 for(const fault of [true,false]){
  const run=()=>{const p=arrive(createPractice(fault));if(fault)command(p,'clear');command(p,'verify');ticks(p,600,{raise:true});ticks(p,180,{lower:true});assert.ok(p.truck.completed);return p;};
  assert.deepEqual(run(),run());
 }
 const p=createPractice();for(let i=0;i<300;i++)command(p,'verify');assert.equal(p.events.length,128);
});
test('primary school route resolves to action-only page, untouched assessment preserved',()=>{
 const build=readFileSync(new URL('./build.mjs',import.meta.url),'utf8');
 assert.ok(build.includes("dump:'/simulation-lab/dump-practice.html'"));
 const html=source('dump-practice.html');assert.doesNotMatch(html,/type="radio"|id="question"|id="choices"/);
 assert.ok(source('dump-school.html').includes('choices'));
});
