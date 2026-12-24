// Synthetic regression for cancelled touch motion; no browser/game launch.
// From a checkout of this branch, run: node deploy/test-arena-touchcancel.mjs
// Baseline commit must be available locally. Browser integration is a separate release gate.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const path='axiom0-casino/floor/killa-city.js';
const parent='45db6298a879903dc7b7eef63b8cb949f57d9d51';
const before=execFileSync('git',['show',parent+':'+path],{encoding:'utf8'});
const after=readFileSync(path,'utf8');
const old="  window.addEventListener('touchend', (e) => { for (const t of e.changedTouches) { if (t.identifier === touch.stickId) { touch.stickId = null; touch.fx = touch.fz = 0; knob.style.transform = ''; } if (t.identifier === touch.lookId) touch.lookId = null; } });";
const next="  const releaseMotionTouch = (e) => { for (const t of e.changedTouches) { if (t.identifier === touch.stickId) { touch.stickId = null; touch.fx = touch.fz = 0; knob.style.transform = ''; } if (t.identifier === touch.lookId) touch.lookId = null; } };\n  window.addEventListener('touchend', releaseMotionTouch);\n  window.addEventListener('touchcancel', releaseMotionTouch);";
assert.equal(before.split(old).length,2);
assert.equal(after.split(next).length,2);
function scenario(snippet,events) {
  const callback={},window={addEventListener:(type,fn)=>{(callback[type]??=[]).push(fn);}},
    touch={stickId:11,lookId:22,fx:.75,fz:-.4,sprint:true,lx:100,ly:200},
    knob={style:{transform:'translate(20px, 10px)'}};
  // Compile only the exact asserted listener fragment, never the full game.
  new Function('window','touch','knob',snippet)(window,touch,knob);
  for(const [type,ids] of events) for(const fn of callback[type]??[]) fn({changedTouches:ids.map(identifier=>({identifier}))});
  return {touch,transform:knob.style.transform,registered:Object.keys(callback)};
}
const baseline=scenario(old,[['touchcancel',[11,22]]]), corrected=scenario(next,[['touchcancel',[11,22]]]);
const cases=[];
function check(label,fn){fn();cases.push(label);}
const eq=assert.deepStrictEqual;
check('baseline leaves both IDs and displacement when cancelled',()=>{eq(baseline.touch.stickId,11);eq(baseline.touch.lookId,22);eq(baseline.touch.fx,.75);eq(baseline.transform,'translate(20px, 10px)')});
check('candidate cancel both releases motion',()=>{eq(corrected.touch.stickId,null);eq(corrected.touch.lookId,null);eq(corrected.touch.fx,0);eq(corrected.touch.fz,0);eq(corrected.transform,'')});
check('candidate cancel stick only keeps look',()=>{const x=scenario(next,[['touchcancel',[11]]]);eq(x.touch.stickId,null);eq(x.touch.lookId,22);eq(x.touch.fx,0);eq(x.transform,'')});
check('candidate cancel look only keeps stick',()=>{const x=scenario(next,[['touchcancel',[22]]]);eq(x.touch.lookId,null);eq(x.touch.stickId,11);eq(x.touch.fx,.75);eq(x.transform,'translate(20px, 10px)')});
check('unrelated touch cancellation ignored',()=>{const x=scenario(next,[['touchcancel',[99]]]);eq(x.touch,baseline.touch);eq(x.transform,baseline.transform)});
check('normal touchend remains identical to baseline',()=>{const a=scenario(old,[['touchend',[11,22]]]),b=scenario(next,[['touchend',[11,22]]]);eq(a.touch,b.touch);eq(a.transform,b.transform)});
check('cancel then duplicate end is idempotent',()=>{const x=scenario(next,[['touchcancel',[11,22]],['touchend',[11,22]]]);eq(x.touch,corrected.touch);eq(x.transform,corrected.transform)});
check('keeps sprint toggle and stored look values',()=>{eq(corrected.touch.sprint,true);eq(corrected.touch.lx,100);eq(corrected.touch.ly,200)});
check('no diff outside extracted handler',()=>eq(after.replace(next,old),before));
console.log(JSON.stringify({scope:'Exact extracted event handler in synthetic JS listener/touch/knob mock; not a real browser or game run',checks:cases,passed:cases.length,baseline,corrected},null,2));
