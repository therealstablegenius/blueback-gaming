// Scoped presentation tests: no flight-model or credit-system changes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const root = resolve('axiom0-casino/floor'), stage = mkdtempSync(join(tmpdir(), 'checkride-map-'));
process.on('exit', () => rmSync(stage, { recursive: true, force: true }));
for (const f of ['chamber-flight.js', 'jet-core.js', 'aerospace-core.js']) cpSync(join(root, f), join(stage, f));
const three = resolve('node_modules/three/build/three.module.js');
cpSync(existsSync(three) ? three : resolve('in-the-margin/game/js/three.module.js'), join(stage, 'three.module.js'));
writeFileSync(join(stage, 'package.json'), '{"type":"module"}');
const { checkrideMap, drawCheckrideMap, RWY, onStrip, Checkride } = await import(pathToFileURL(join(stage,'chamber-flight.js')));
const near = (a,b) => assert.ok(Math.abs(a-b)<1e-8, `${a} != ${b}`);
test('one metric scale for runway width, length and projected position', () => {
  const m=checkrideMap({x:10,z:100}); near(m.strip.width / RWY.width, m.pxPerM); near(m.strip.height / RWY.length,m.pxPerM);
  near(m.marker.x-360,10*m.pxPerM); near(m.marker.y-220,100*m.pxPerM);
  near(m.strip.width/m.strip.height,RWY.width/RWY.length);
});
test('rendered strip membership agrees with physical strip at edges', () => {
  for(const pos of [{x:23,z:850},{x:-23,z:-850},{x:23.1,z:0},{x:0,z:850.1},{x:0,z:790},{x:400,z:2000}]){
    const {strip:r,marker:p}=checkrideMap(pos);
    const visible=p.x>=r.x-1e-9 && p.x<=r.x+r.width+1e-9 && p.y>=r.y-1e-9 && p.y<=r.y+r.height+1e-9;
    assert.equal(visible,onStrip(pos),JSON.stringify(pos));
  }
});
test('zoom tiers preserve metric geometry and never clamp marker to strip', () => {
  let previous=Infinity;
  for (const n of [0, 790, 1600, 4800, 12000, 50000]) {
    const m=checkrideMap({x:n,z:-n});
    assert.ok(m.pxPerM<=previous); previous=m.pxPerM;
    near((m.marker.x-360)/m.pxPerM,n); near((220-m.marker.y)/m.pxPerM,n);
    assert.ok(m.marker.x>=44 && m.marker.x<=676); assert.ok(m.marker.y>=52 && m.marker.y<=388);
    near(m.scaleM*m.pxPerM,50);
  }
});
test('absent/invalid coordinates do not draw a false aircraft position', () => {
  assert.equal(checkrideMap(null).marker,null); assert.equal(checkrideMap({x:Infinity,z:0}).marker,null);
  assert.equal(checkrideMap({x:0,z:NaN}).marker,null);
});
test('original runway draw uses source-metric bounds and restores canvas state', () => {
  const calls=[]; const ctx=new Proxy({}, {get(o,k){return (...args)=>calls.push([k,...args])},set(o,k,v){o[k]=v;calls.push(['style',k,v]);return true;}});
  const pos={x:0,z:790}, m=drawCheckrideMap(ctx,{pos,heading:0.4},{gold:'#ff0',cream:'#fff'});
  assert.ok(calls.some(c=>c[0]==='fillRect' && c[1]===m.strip.x && c[2]===m.strip.y && c[3]===m.strip.width && c[4]===m.strip.height));
  assert.ok(calls.some(c=>c[0]==='translate' && c[1]===m.marker.x && c[2]===m.marker.y));
  assert.ok(calls.some(c=>c[0]==='rotate' && c[1]===0.4));
  assert.equal(calls.filter(c=>c[0]==='save').length,calls.filter(c=>c[0]==='restore').length);
  assert.ok(calls.some(c=>c[0]==='fillText'&&c[1]==='Not an airport chart'));
});
test('checkride source starts at the visual runway end and draw cannot mutate model', () => {
  const ride=new Checkride('skylark'), state=ride.state(), m=checkrideMap(state.pos);
  assert.ok(onStrip(state.pos)); near((m.marker.y-220)/m.pxPerM,RWY.length/2-60);
  assert.deepEqual(ride.state(),state);
  assert.ok(readFileSync(join(root,'chamber-sims.js'),'utf8').includes('drawCheckrideMap(ctx, s, { gold: GOLD, cream: CREAM })'));
});
