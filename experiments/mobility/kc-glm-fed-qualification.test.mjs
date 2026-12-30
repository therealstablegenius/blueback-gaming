import test from 'node:test';
import assert from 'node:assert/strict';
import { FIXTURE, qualifyFed } from './kc-glm-fed-qualification.mjs';
const REVIEW = '2026-12-29T21:02:00.000Z';
const frame = (patch = {}) => ({ ...FIXTURE,
  start: '2026-12-29T20:50:00.000Z', end: '2026-12-29T20:55:00.000Z',
  received: '2026-12-29T20:56:00.000Z',
  cells: Array.from({ length: 16 }, (_, index) => ({
    index, coverage: 'complete', quality: 'valid', value: index === 1 ? 2.5 : index === 2 ? 1 : 0,
  })), ...patch });
function no(patch, reason, review = REVIEW, previous = null) {
  const r = qualifyFed(frame(patch), review, previous);
  assert.equal(r.status, 'rejected'); assert.equal(r.reason, reason);
  for (const k of ['maximumPerCell', 'positiveCellFraction', 'observedUniqueFlashes', 'groundStrikes']) assert.equal(r[k], null);
  assert.equal(r.liveEligible, false); assert.equal(r.runtimeEligible, false);
}
test('complete invented cells preserve fractional extent and avoid counting unique flashes', () => {
  const r = qualifyFed(frame(), REVIEW);
  assert.equal(r.status, 'synthetic-qualified'); assert.equal(r.maximumPerCell, 2.5);
  assert.equal(r.positiveCellFraction, 2/16); assert.equal(r.observedUniqueFlashes, null);
  assert.equal(r.groundStrikes, null); assert.equal(r.runtimeEligible, false); assert.equal(r.liveEligible, false);
  assert.equal(r.ageMs, 420000);
});
test('explicit complete zero grid is not missing data', () => {
  const r = qualifyFed(frame({cells:frame().cells.map(c=>({...c,value:0}))}), REVIEW);
  assert.equal(r.status, 'synthetic-qualified'); assert.equal(r.maximumPerCell, 0);
  assert.equal(r.positiveCellFraction, 0); assert.equal(r.observedUniqueFlashes, null);
});
test('order independent gridding, no mutation', () => {
  const f=frame({cells:frame().cells.reverse()}); const copy=structuredClone(f);
  assert.deepEqual(qualifyFed(f, REVIEW),qualifyFed(frame(),REVIEW)); assert.deepEqual(f,copy);
});
test('real-source, foreign region, wrong units and product denied', () => {
  for(const patch of [{origin:'observed'}, {grid:'OTHER'}, {satellite:'GOES-18'}, {units:'ground-strikes'}, {product:'GLM-L2'}])
    no(patch,'unsupported-provenance');
});
test('missing provenance denied',()=>no({origin:undefined},'unsupported-provenance'));
test('non-canonical or impossible timestamps denied',()=>{
  for(const end of ['2026-12-29T20:55:00Z','2026-12-29T14:55:00-06:00','2026-02-30T20:55:00.000Z',null])no({end},'invalid-time');
});
test('incorrect duration denied',()=>no({start:'2026-12-29T20:51:00.000Z'},'invalid-window'));
test('receipt before observation end denied',()=>no({received:'2026-12-29T20:54:00.000Z'},'future-or-reversed-time'));
test('future receipt denied',()=>no({received:'2026-12-29T21:03:00.000Z'},'future-or-reversed-time'));
test('replayed or reversed frames denied',()=>{
  for(const prior of ['2026-12-29T20:55:00.000Z','2026-12-29T20:56:00.000Z'])no({},'non-increasing-frame',REVIEW,prior);
});
test('newer frame allowed',()=>assert.equal(qualifyFed(frame(), REVIEW,'2026-12-29T20:50:00.000Z').status,'synthetic-qualified'));
test('source age cannot be laundered by a new receipt',()=>no({received:'2026-12-29T21:11:00.000Z'},'stale','2026-12-29T21:11:00.000Z'));
test('receipt age bounded',()=>no({},'stale','2026-12-29T21:06:00.001Z'));
test('inclusive age limits and one ms beyond',()=>{
  const f=frame({received:'2026-12-29T21:00:00.000Z'});
  assert.equal(qualifyFed(f,'2026-12-29T21:10:00.000Z').status,'synthetic-qualified');
  no({received:f.received},'stale','2026-12-29T21:10:00.001Z');
});
test('missing or oversized grids denied',()=>{for(const cells of [[],frame().cells.slice(1),[...frame().cells,frame().cells[0]],null])no({cells},'incomplete-grid')});
test('duplicate slot cannot replace missing cell',()=>no({cells:frame().cells.map((c,i)=>i===15?{...c,index:0}:c)},'duplicate-cell'));
test('out of grid or fractional slot denied',()=>{for(const index of [-1,16,1.5,'1'])no({cells:frame().cells.map((c,i)=>i===1?{...c,index}:c)},'invalid-cell')});
test('unverified or masked cells cannot imply quiet conditions',()=>{for(const patch of [{coverage:'partial'},{quality:'masked'},{quality:undefined}])no({cells:frame().cells.map((c,i)=>i===0?{...c,...patch}:c)},'unverified-coverage')});
test('negative, missing, infinite, NaN, and numeric string denied',()=>{for(const value of [-1,null,Infinity,NaN,'0',undefined])no({cells:frame().cells.map((c,i)=>i===1?{...c,value}:c)},'invalid-value')});
test('invalid envelope and review/prior time fail closed',()=>{
  assert.equal(qualifyFed(null,REVIEW).reason,'invalid-envelope'); no({},'invalid-time','today'); no({},'invalid-time',REVIEW,'today');
});
