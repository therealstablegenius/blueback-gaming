import test from 'node:test';
import assert from 'node:assert/strict';
import {EPISODES} from '../public/the-don/campaign.js';
import {createRun,triggerShield,step,interact} from '../public/the-don/game-core.js';
import {UTILITY,itemFor,useUtility,utilityDebrief,utilityStatus} from '../public/the-don/arsenal.js';
import {renderUtilityDebrief} from '../public/the-don/arsenal-ui.js';

const run=(id,chapter=1,mode='ally')=>createRun(EPISODES[chapter-1],mode,'runner',id);
const end=(s,status='complete')=>{s.status=status;return utilityDebrief(s)};
const use=s=>assert.equal(useUtility(s).ok,true);

test('every utility and chapter in both roles has a clean terminal receipt, without advertising impossible charges',()=>{
 for(const role of ['don','ally'])for(const ep of EPISODES)for(const item of UTILITY){
  const s=run(item.id,ep.id,role);
  assert.equal(utilityDebrief(s),null);
  s.status='paused';assert.equal(utilityDebrief(s),null);
  const r=end(s,'failed');
  assert.equal(r.name,item.name);assert.equal(r.used,0);assert.equal(r.detail,'');
  assert.equal(r.capacity,(item.effect==='escort-beacon'&&!['rescue','escort'].includes(ep.mode)||item.effect==='module-check'&&ep.mode!=='collect'||item.effect==='relay-repair'&&ep.mode!=='defend')?0:
   item.effect==='care-checkin'&&!['rescue','escort'].includes(ep.mode)?1:item.charges);
  if(!r.compatible)assert.match(r.summary,/Not usable in this episode/);
  else assert.match(r.summary,/0\//);
 }
});

test('successful healing and restoration attribute only immediate, actual capped gains, not damage, passive regen or mission score',()=>{
 const s=run('mender');
 s.player.hp=90;s.ally.hp=92;use(s);
 s.player.hp=70;s.ally.hp=75;s.time=20;use(s);
 assert.equal(s.player.hp,95);
 assert.equal(useUtility(s).ok,false); // cooldown
 s.score+=500;s.player.hp=1;s.ally.hp=100;
 let r=end(s);assert.equal(r.used,2);assert.equal(r.detail,'Your health restored: 35');
 const t=run('triage',4,'don');t.player.hp=99.5;t.ally.hp=80;use(t);
 assert.equal(end(t,'failed').detail,'Your health restored: 0.5 · Companion health restored: 16');
 const w=run('whisper');assert.ok(triggerShield(w));use(w);step(w,.06);w.score+=90;
 assert.equal(end(w).detail,'Shield restored: 30');
 const h=run('shelter');h.player.hp=85;h.shield=94;use(h);
 assert.equal(end(h).detail,'Your health restored: 15 · Shield restored: 6');
});

test('medsling recovery is distinct from healing; refused attempts, pause and terminal actions cannot add receipts',()=>{
 const s=run('medsling');assert.equal(useUtility(s).ok,false);s.ally.hp=0;use(s);
 const frozen=structuredClone(s.inventory.receipt);
 s.status='paused';step(s,.08);assert.equal(useUtility(s).ok,false);assert.deepEqual(s.inventory.receipt,frozen);
 assert.equal(end(s,'failed').detail,'Companion recoveries: 1');
 assert.equal(useUtility(s).ok,false);assert.deepEqual(s.inventory.receipt,frozen);
 const restarted=run('medsling');assert.equal(end(restarted).detail,'');
});

test('supply/check-in/archive points do not double-count mission rewards, and unavailable check-ins are excluded',()=>{
 const s=run('supply');use(s);s.time=10;s.player.x=0;s.player.z=-34;use(s);s.score+=500;
 assert.equal(end(s).detail,'Optional utility points: +150');
 const c=run('caretaker',3);use(c);assert.equal(end(c).summary,'Caretaker · 1/1 check-in used');
 assert.equal(utilityDebrief(c).detail,'Optional utility points: +30');
 const a=run('storybox',3);a.player.x=a.objects[0].x;a.player.z=a.objects[0].z;
 assert.equal(interact(a),true);use(a);assert.equal(a.score,200);
 assert.equal(end(a).detail,'Optional utility points: +50');
});

test('glyph starts consume charges but only fully matched patterns award utility points',()=>{
 const s=run('glyph');use(s);assert.equal(useUtility(s).ok,false);
 for(let i=0;i<3;i++){
  while(utilityStatus(s).glyph.dial!==utilityStatus(s).glyph.target)s.time+=.5;
  use(s);
 }
 assert.equal(s.score,100);s.time=24;use(s);
 const r=end(s,'failed');
 assert.equal(r.summary,'Glyph Key · 2/2 charges used');assert.equal(r.detail,'Archive patterns completed: 1 · Optional utility points: +100');
 const unfinished=run('glyph');use(unfinished);assert.equal(end(unfinished).detail,'Archive patterns completed: 0');
});

test('report and barrier uses count without implying score, mission progress or prevented damage',()=>{
 for(const id of ['iris','glimpse','echo','harbor','lifeline','bridge-guard']){
  const s=run(id);use(s);assert.equal(end(s).used,1);assert.equal(utilityDebrief(s).detail,'');
 }
 const petal=run('float',3);assert.equal(useUtility(petal).ok,false);
 assert.equal(end(petal).summary,'Float Petal · Not usable in this episode');
});

test('terminal view overwrites and hides stale benefit text on repeat and inactive attempts',()=>{
 const fields={summary:{},detail:{}};
 const root={querySelector:s=>s.endsWith('summary')?fields.summary:fields.detail};
 const a=run('whisper');a.shield=80;use(a);end(a);renderUtilityDebrief(root,a);
 assert.equal(root.hidden,false);assert.equal(fields.summary.textContent,'Whisper Bead · 1/3 charges used');
 assert.equal(fields.detail.textContent,'Shield restored: 20');assert.equal(fields.detail.hidden,false);
 const b=run('harbor');end(b,'failed');renderUtilityDebrief(root,b);
 assert.equal(fields.summary.textContent,'Harbor Lens · 0/'+itemFor('harbor').charges+' charges used');
 assert.equal(fields.detail.textContent,'');assert.equal(fields.detail.hidden,true);
 renderUtilityDebrief(root,run('iris'));assert.equal(root.hidden,true);assert.equal(fields.summary.textContent,'');
});
