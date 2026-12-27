import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const source=p=>readFileSync(new URL('../../axiom0-casino/floor/'+p,import.meta.url),'utf8');
const url=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const coreUrl=url(source('simkit-core.js'));
const cUrl=url(source('cdl-training-core.js'));
const replayUrl=url(source('simkit-replay.js').replaceAll("'./simkit-core.js'",JSON.stringify(coreUrl)));
const threeStub=url('class O{constructor(){this.children=[];this.position={set(){}};this.rotation={};this.userData={}}add(...c){this.children.push(...c)}}export class Group extends O{}export class Mesh extends O{constructor(g,m){super();this.geometry=g;this.material=m}}export class BoxGeometry{}export class CircleGeometry{}export class SphereGeometry{}export class MeshStandardMaterial{constructor(o){Object.assign(this,o)}}export class MeshBasicMaterial{constructor(o){Object.assign(this,o)}}');
const load=(p,repl=[])=>{let s=source(p);for(const [a,b] of repl)s=s.replaceAll(a,b);return import(url(s))};
const core=await load('simkit-core.js');
const dyn=await load('simkit-dynamics.js',[["'./cdl-training-core.js'",JSON.stringify(cUrl)],["'./simkit-replay.js'",JSON.stringify(replayUrl)]]);
const av=await load('simkit-aviation.js',[["'./simkit-core.js'",JSON.stringify(coreUrl)]]);
const law=await load('simkit-law.js',[["'./simkit-core.js'",JSON.stringify(coreUrl)]]);
const court=await load('simkit-court-view.js',[["'./three.module.js'",JSON.stringify(threeStub)]]);
const broker=await load('simkit-broker.js');
const barber=await load('simkit-barber.js');
const swim=await load('simkit-swim.js');
const dump=await load('simkit-dump.js');

test('v2 graph branches, gates on ledger state, and debriefs with costs',()=>{
 const nodes=[
  {id:'a',name:'A',choices:[{text:'train',credit:1,effects:{meters:{skill:3}},next:'b'},{text:'skip',credit:0,next:'b'}]},
  {id:'b',name:'B',choices:[{text:'advanced',credit:1,requires:l=>l.get('meters').skill>=3,next:null},{text:'basic',credit:.5,next:null}],terminal:true}];
 const g=new core.ScenarioGraph(nodes,{start:'a'});g.choose(1);
 assert.equal(g.available()[0].available,false);assert.equal(g.choose(0).blocked,true);g.choose(1);assert.ok(g.done);
 const g2=new core.ScenarioGraph(nodes,{start:'a'});g2.choose(0);assert.equal(g2.available()[0].available,true);
 const bus=new core.EventBus(),tel=new core.Telemetry(bus);
 const costly=[{id:'a',name:'Start',choices:[{text:'rush',credit:-.5,effects:{condition:-20},rationale:'Rushing broke things.',next:'b'}]},{id:'b',name:'End',terminal:true,choices:[{text:'close',credit:1,next:null}]}];
 const g3=new core.ScenarioGraph(costly,{start:'a',bus});g3.choose(0);g3.choose(0);
 assert.equal(g3.debrief(tel).costs.condition[0].delta,-20);assert.match(g3.debriefText(tel),/Fictional classroom exercise/);
 assert.equal(core.TIERS.exam.retries,0);assert.equal(core.tierOf('nope').id,'standard');
});
test('v2 dynamics: wind drifts, fatigue dulls authority, slick yard slips',()=>{
 const calm=dyn.flightStartEx({});for(let i=0;i<600;i++)dyn.flightStepEx(calm,{power:.2},1/60);
 const windy=dyn.flightStartEx({windDir:Math.PI/2,windSpeed:10,gust:.6});for(let i=0;i<600;i++)dyn.flightStepEx(windy,{power:.2},1/60);
 assert.ok(Math.abs(windy.x-calm.x)>5||Math.abs(windy.z-calm.z)>5);
 const fresh=dyn.flightStartEx({}),tired=dyn.flightStartEx({fatigue:1});dyn.flightStepEx(fresh,{pitch:1},1);dyn.flightStepEx(tired,{pitch:1},1);
 assert.ok(Math.abs(tired.pitch)<Math.abs(fresh.pitch));
 const s=dyn.yardStartEx('single',{surface:.4,load:.5});for(let i=0;i<240;i++)dyn.yardStepEx(s,{throttle:.6},1/60,[]);assert.ok(s.distance>0);
});
test('v2 aviation: flight day is deterministic, four legs, deferrals cost condition in the air',()=>{
 assert.deepEqual(av.dayWeather(7),av.dayWeather(7));assert.equal(av.FLIGHT_DAY_LEGS.length,4);assert.equal(av.ATC_SHIFT.length,8);
 const g=av.buildFlightDay({seed:7});let guard=0;
 while(!g.done&&guard++<80){const a=g.available();g.choose((a.find(c=>c.available&&c.credit>=1)||a.find(c=>c.available)).index)}
 assert.ok(g.done);assert.ok(g.history.length>=12);
 const g2=av.buildFlightDay({seed:7});guard=0;
 while(g2.currentId!=='leg1-air'&&guard++<200){const a=g2.available();g2.choose((a.find(c=>c.available&&/mentally/.test(c.text))||a.find(c=>c.available)).index)}
 assert.equal(g2.ledger.get('meters')['deferred:f-cap'],1);
 const before=g2.ledger.get('condition');g2.choose(g2.available().find(c=>/hope/.test(c.text)).index);assert.ok(g2.ledger.get('condition')<before);
 const shift=av.buildAtcShift({});guard=0;while(!shift.done&&guard++<20){const a=shift.available();shift.choose((a.find(c=>c.available&&c.credit>=1)||a.find(c=>c.available)).index)}
 assert.equal(shift.outcome.band,'distinction');
});
test('v2 law: case arcs price the record; career file persists locally',()=>{
 const play=arc=>{let guard=0;while(!arc.done&&guard++<30){const a=arc.available();arc.choose((a.find(c=>c.available&&c.credit>=1)||a.find(c=>c.available&&c.credit>0)||a.find(c=>c.available)).index)}return arc};
 const strong=play(law.CASE_ARCS[0].build({}));assert.ok(['verdict-win','settled'].includes(strong.outcome.band),strong.outcome.band);
 assert.equal(law.CASE_ARCS.length,2);
 const career=new law.CareerFile();career.record(strong);
 assert.equal(law.CareerFile.restore(career.serialize()).summary().sittings,1);
 assert.match(career.summary().note,/Not a credential/);
});
test('v2 court record: scrub, angles, annotations, judge comparison',()=>{
 const rec=court.recordingFromDebrief({title:'T',decisions:[{node:'n1',title:'Objection',choice:'Foundation first.',credit:1},{node:'n2',title:'Closing',choice:'Argued past the record.',credit:-1}]},{benchNotes:{n1:'Credited.',n2:'Noted against.'}});
 const p=new court.RecordPlayer(rec);assert.equal(p.scrub(1).nodeId,'n2');p.setAngle('counsel');p.annotate('Watch the pause.');
 assert.equal(p.annotations().length,1);assert.equal(p.judgeComparison().alignment,0.5);
 assert.equal(court.RecordPlayer.restore(p.serialize()).length,2);
});
test('v2 broker season: news moves prices; margin call liquidates; report card is fictional-labelled',()=>{
 const s1=new broker.PaperSeason({seed:3});const before=s1.price('KITE');let ev=null;
 for(let i=0;i<5;i++){const r=s1.advanceDay();if(r.events.length)ev=r.events[0]}
 assert.ok(ev&&ev.sym==='KITE');assert.notEqual(s1.price('KITE'),before);
 const s3=new broker.PaperSeason({seed:3,cash:200000});assert.ok(s3.buy('NOVA',40,{useMargin:true}).ok);assert.ok(s3.borrowed>0);
 for(let d=0;d<10&&!s3.liquidations.length;d++){for(const c of s3.book.NOVA.candles){c.open=Math.max(50,Math.round(c.open*.7));c.close=Math.max(50,Math.round(c.close*.7));c.high=Math.max(c.open,c.close);c.low=Math.min(c.open,c.close)}s3.advanceDay()}
 assert.ok(s3.marginCalls>=1);const card=s3.reportCard();assert.equal(card.fictionalMarket,true);assert.match(card.disclaimer,/Not investment advice/);
 assert.equal(broker.SYMBOLS.length,4);assert.equal(broker.NEWS_DECK.length,12);
});
test('v2 barber: consultation gates grade; day settles economics; reputation carries',()=>{
 const day=new barber.ShopDay({seed:5,day:1});const c=day.current;assert.ok(c);
 assert.equal(day.serve(barber.barberStart()).ok,false);assert.ok(day.consult(c.id,c.wants).matched);
 const s=barber.barberStart(c.texture,c.wants);
 for(const [act,arg] of [['consent'],['sanitize'],['station','bowl'],['wet'],['shampoo'],['rinse'],['conditioner'],['rinse'],['station','chair'],['section']])assert.ok(barber.barberAction(s,act,arg).ok);
 barber.CUTS[c.wants].forEach((h,zone)=>barber.barberAction(s,'cut',{zone,tool:Object.keys(barber.TOOLS).find(t=>barber.TOOLS[t]===h)}));
 assert.ok(barber.barberAction(s,'finish').ok);const rec=day.serve(s);assert.ok(rec.grade>=85);
 assert.equal(day.nextDay().reputation,day.reputation);assert.match(day.closeDay().note,/play money/);
});
test('v2 swim: critical safety miss ends session on deck; season progresses',()=>{
 const season=new swim.SwimSeason({weeks:8});
 const deck=season.runSession(season.plan({set:'demo',drill:'posture'}),{cover:false,ready:true,lane:true,plan:true,buddy:true});
 assert.equal(deck.ended,'deck');assert.equal(season.endedEarly,1);
 const full={cover:true,ready:true,lane:true,plan:true,buddy:true};
 for(let i=0;i<4;i++){const r=season.runSession(season.plan({set:'demo',drill:'catch'}),full,0.9);assert.equal(r.ended,'complete');assert.equal(r.yards,25)}
 assert.equal(season.report().completed,4);
});
test('v2 dump week: load distribution graded; wear defects hold; maintenance clears',()=>{
 assert.ok(dump.planLoad('gravel',[3,4,3]).balance<=0.18);assert.ok(dump.planLoad('soil',[0,1,9]).balance>0.4);
 const week=new dump.DumpWeek({});assert.equal(week.run({siteId:'depot',materialId:'gravel',units:[3,4,3],arriveHour:9}).result,'completed');
 let guard=0;while(!week.defects.length&&guard++<12){week.inspect();if(!week.defects.length)week.run({siteId:'depot',materialId:'gravel',units:[5,5,5],arriveHour:9})}
 assert.ok(week.defects.length);assert.equal(week.run({siteId:'depot',materialId:'gravel',units:[3,4,3],arriveHour:9}).result,'hold');
 week.maintain(week.defects.map(d=>d.system));assert.equal(week.defects.length,0);assert.ok(week.report().holds>=1);
});
