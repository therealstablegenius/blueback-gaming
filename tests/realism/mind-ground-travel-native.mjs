import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const path='public/what-the-mind-cannot/game.js', base='958da5fbdb6e71c58cf9a2c241d584d047e04043';
function runNative(before, after) {
  let checks=0;
  const ok=(condition,label)=>{checks++;if(!condition)throw new Error(label);};
  const eq=(a,b,label)=>ok(Math.abs(a-b)<1e-7,label+" ("+a+" vs "+b+")");
  function boot(code, candidate, reduced=false) {
    const events=[], rectangles=[], nodes=new Map();
    const noop=()=>{};
    let ctx;
    ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),fillRect:(...args)=>rectangles.push({color:ctx.fillStyle,args})},{get:(o,k)=>k in o?o[k]:noop});
    const doc={getElementById(id){if(!nodes.has(id))nodes.set(id,{style:{},getContext:()=>ctx,getBoundingClientRect:()=>({width:960,height:600}),setAttribute:noop,addEventListener:noop,focus:noop});return nodes.get(id);},querySelectorAll:()=>[]};
    const win={matchMedia:()=>({matches:reduced}),devicePixelRatio:1,addEventListener:noop};
    const storage={getItem:()=>null,setItem:noop};
    const state=candidate?", footTravel,walkPhase,walkHeading,walkMoving":"";
    const additional=candidate?"resetGait();":"footClock=0;";
    return new Function("document","window","localStorage","requestAnimationFrame","ResizeObserver","events","rectangles",code+
      "\nsfx=(kind)=>events.push(kind); return {place(x,y){player.x=x;player.y=y;},setKeys(...ks){keys.clear();ks.forEach(k=>keys.add(k));},setAim(a){player.angle=a;aim={time:clock};},step(n,dt){for(let i=0;i<n;i++)move(dt);},mode(){running=true;tap('v');},restart(){startMission(0);},resetAll(){reset();},init(){running=true;startMission(0);"+additional+"},state(){return {x:player.x,y:player.y,angle:player.angle,car,chapter,progress"+state+",steps:events.filter(x=>x==='step').length};},drawBoots(){rectangles.length=0;draw();return rectangles.filter(x=>x.color==='#151820');}};")(doc,win,storage,noop,undefined,events,rectangles);
  }
  const make=(candidate,reduced=false)=>{const g=boot(candidate?after:before,candidate,reduced);g.init();return g;};
  let old=make(false),now=make(true);
  for(const g of [old,now]){g.place(934,1000);g.setKeys("d");g.step(100,.01);}
  eq(old.state().x,934,"old blocked x");eq(now.state().x,934,"new blocked x");
  ok(old.state().steps>0,"baseline phantom steps reproduced");eq(now.state().steps,0,"wall contact is silent");ok(!now.state().walkMoving,"stationary gait");
  const blockedSteps=old.state().steps;
  for(const g of [old,now]){g.place(900,900);g.setKeys("d");g.step(100,.01);}
  eq(old.state().x,now.state().x,"unchanged free movement");eq(now.state().x,1045,"145-unit walk");eq(now.state().steps,2,"actual distance cadence");
  eq(now.state().footTravel,145-2*55.1,"distance residual");ok(now.state().walkMoving,"moving gait");eq(now.state().walkHeading,0,"walk heading");
  now.setKeys();now.step(30,.01);ok(!now.state().walkMoving,"idle gait neutral");eq(now.state().steps,2,"idle no step");
  const idleBoots=now.drawBoots();ok(idleBoots.length===2,"two original boot silhouettes");eq(idleBoots[0].args[0],idleBoots[1].args[0],"idle equal feet");
  now.setKeys("d");now.step(16,.01);const movingBoots=now.drawBoots();ok(movingBoots.length===2,"moving boots present");ok(Math.abs(movingBoots[0].args[0]-movingBoots[1].args[0])>0.1,"moving feet alternate");
  now=make(true,true);now.setKeys("d");now.step(16,.01);const reducedBoots=now.drawBoots();eq(reducedBoots[0].args[0],reducedBoots[1].args[0],"reduced motion feet neutral");
  old=make(false);now=make(true);for(const g of [old,now]){g.place(934,1000);g.setKeys("d","s");g.step(50,.01);}
  eq(old.state().x,now.state().x,"slide collision x unchanged");eq(old.state().y,now.state().y,"slide y unchanged");eq(now.state().x,934,"wall slide x");eq(now.state().walkHeading,Math.PI/2,"heading follows resolved slide, not diagonal input");ok(now.state().walkMoving,"slide is ground motion");
  old=make(false);now=make(true);for(const g of [old,now]){g.setAim(1.1);g.setKeys("d","shift");g.step(100,.01);}
  eq(old.state().x,now.state().x,"sprint movement preserved");eq(now.state().x,1130,"230-unit sprint");eq(now.state().angle,1.1,"aim kept");eq(now.state().walkHeading,0,"walk heading separate");eq(now.state().steps,4,"sprint distance cadence");
  now=make(true);now.setKeys("d");now.step(30,.01);ok(now.state().footTravel>0,"partial stride");now.mode();eq(now.state().footTravel,0,"enter car clears partial step");ok(!now.state().walkMoving,"car no gait");now.step(100,.01);eq(now.state().steps,0,"car silent");eq(now.drawBoots().length,0,"car no footwear");now.mode();eq(now.state().footTravel,0,"exit car clears gait");ok(!now.state().walkMoving,"exit car neutral");
  now.setKeys("a");now.step(30,.01);now.restart();eq(now.state().footTravel,0,"mission restart clears step");eq(now.state().walkPhase,0,"mission reset phase");now.resetAll();ok(!now.state().walkMoving,"full reset clears gait");eq(now.state().chapter,0,"checkpoint unchanged");
  return {assertions:checks,wallBlockedBaselineSteps:blockedSteps,wallBlockedCandidateSteps:0,walkUnitsPerSecond:145,sprintUnitsPerSecond:230,candidateStepDistance:55.1,footwear:"2 original silhouettes",note:"V8 full classic script with controlled DOM/canvas mocks, not browser or audio hardware."};
}
console.log(JSON.stringify(runNative(execFileSync('git',['show',base+':'+path],{encoding:'utf8'}),readFileSync(path,'utf8')),null,2));
