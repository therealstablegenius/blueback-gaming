import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const moduleUrl = new URL('./axiom0-casino/floor/ems-planning-preview.js', import.meta.url);
// This independent ES module has no imports, so a data URL avoids altering
// the existing browser package's module type in the test runtime.
const source = await readFile(moduleUrl, 'utf8');
const {replayPlanningWave: replay, mountPlanningPreview: mount, FIXTURE_VINTAGE} =
  await import('data:text/javascript;base64,' + Buffer.from(source).toString('base64'));

test('baseline gives exact deterministic synthetic hourly accounting', () => {
  const baseline = replay();
  assert.deepEqual(baseline, replay());
  assert.equal(baseline.source, 'SIM');
  assert.match(FIXTURE_VINTAGE, /^SIM illustrative fixture/);
  assert.deepEqual(baseline.hours, [
    {hour:1,requested:6,served:6,unserved:0},
    {hour:2,requested:13,served:10,unserved:3},
    {hour:3,requested:7,served:7,unserved:0},
  ]);
  assert.equal(baseline.meanRouteMinutes,12.1);
  assert.equal(baseline.withinCapacityPercent,88.5);
  assert.deepEqual(baseline.capacity,{stationSlotsPerHour:10,hospitalSlotsPerHour:12,effectiveSlotsPerHour:10,ceilingLimitedBy:'STATIONS'});
  assert.equal(baseline.peakHourlyShortfall,3);

  assert.deepEqual(baseline.sectorTotals, [
    {sector:'A',requested:9,served:9,unserved:0},
    {sector:'B',requested:11,served:11,unserved:0},
    {sector:'C',requested:6,served:3,unserved:3},
  ]);
});
test('all 36 supported presets conserve demand and respect aggregate capacity', () => {
  for (const demand of [1,2]) for (const throughput of [3,5,8])
    for (const traffic of [1,1.5,2]) for (const diversion of [false,true]) {
      const r = replay({demand,throughput,traffic,diversion});
      assert.equal(r.requested,26*demand);
      assert.equal(r.served+r.unserved,r.requested);
      const hospitalSlots=diversion?6:12,stationSlots=throughput*2;
      const ceiling=Math.min(stationSlots,hospitalSlots);
      assert.deepEqual(r.capacity,{stationSlotsPerHour:stationSlots,hospitalSlotsPerHour:hospitalSlots,effectiveSlotsPerHour:ceiling,
        ceilingLimitedBy:stationSlots===hospitalSlots?'BOTH':stationSlots<hospitalSlots?'STATIONS':'HOSPITALS'});
      assert.equal(r.withinCapacityPercent,Math.round(r.served/r.requested*1000)/10);
      assert.equal(r.peakHourlyShortfall,Math.max(...r.hours.map(h=>h.unserved)));
      assert.ok(r.hours.every(h=>h.served===Math.min(h.requested,ceiling)));

      for (const h of r.hours) {
        assert.equal(h.served+h.unserved,h.requested);
        assert.ok(h.served<=Math.min(throughput*2,diversion?6:12));
        assert.ok(h.unserved>=0);
      }
      assert.equal(r.served,r.hours.reduce((n,h)=>n+h.served,0));
      assert.deepEqual(r.sectorTotals.map(s=>s.sector),['A','B','C']);
      assert.deepEqual(r.sectorTotals.map(s=>s.requested),[9,11,6].map(n=>n*demand));
      for(const s of r.sectorTotals){
        assert.ok(s.served>=0&&s.unserved>=0);
        assert.equal(s.served+s.unserved,s.requested);
      }
      for(const key of ['requested','served','unserved'])
        assert.equal(r[key],r.sectorTotals.reduce((n,s)=>n+s[key],0));
    }
});
test('surge, reduced capacity, diversion and traffic have separate effects', () => {
  const base = replay();
  assert.equal(replay({demand:2}).unserved,22);
  assert.equal(replay({diversion:true}).unserved,8);
  assert.deepEqual(replay({diversion:true}).sectorTotals.map(s=>s.unserved),[0,4,4]);
  assert.ok(replay({throughput:3}).unserved>base.unserved);
  const slow = replay({traffic:2});
  assert.equal(slow.served,base.served);
  assert.equal(slow.meanRouteMinutes,24.2);
  assert.deepEqual(slow.coverage.map(c=>c.band),['>5–10 min','>5–10 min','>10 min']);
});
test('unsupported inputs never silently become a live or unbounded scenario', () => {
  for (const bad of [{demand:0},{throughput:1e9},{traffic:NaN},{diversion:'true'}])
    assert.throws(()=>replay(bad),RangeError);
  assert.doesNotMatch(source,/\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|geolocation)\s*\(/);
});
test('UI mount is idempotent, reruns only its own fictional form and clears stale results', () => {
  const inputs={demand:{value:'1'},throughput:{value:'5'},traffic:{value:'1'},diversion:{checked:false}};
  const summary={},detail={},run={disabled:true}; let submit, mounts=0, prevented=0;
  const form={elements:{namedItem:k=>inputs[k]},addEventListener:(event,fn)=>{assert.equal(event,'submit');submit=fn;mounts++;}};
  const panel={dataset:{},querySelector:k=>({'[data-ems-form]':form,'[data-ems-summary]':summary,'[data-ems-detail]':detail,'[data-ems-run]':run}[k])};
  mount(null); mount(panel);mount(panel);
  assert.equal(mounts,1);
  assert.equal(run.disabled,false);
  assert.match(summary.textContent,/26 hypothetical requests; 23 within modeled capacity; 3 above capacity/);
  assert.match(detail.textContent,/Sector C: 3\/6 within capacity, 3 above/);
  assert.match(detail.textContent,/A–C accounting order/);
  assert.match(detail.textContent,/88.5% of fictional requests within capacity/);
  assert.match(detail.textContent,/10 station slots · 12 hospital slots · 10 effective slots per hour/);
  assert.match(detail.textContent,/Ceiling limited by stations/);
  assert.match(detail.textContent,/Peak hourly shortfall: 3 fictional requests/);
  assert.match(detail.textContent,/No carryover between hours/);
  assert.match(detail.textContent,/not actual service coverage/);

  inputs.diversion.checked=true;submit({preventDefault(){prevented++;}});
  assert.equal(prevented,1);
  assert.match(summary.textContent,/18 within modeled capacity; 8 above capacity/);
  assert.match(detail.textContent,/Sector C: 8 min/);
  assert.match(detail.textContent,/Sector C: 2\/6 within capacity, 4 above/);
  assert.match(detail.textContent,/69.2% of fictional requests within capacity/);
  assert.match(detail.textContent,/10 station slots · 6 hospital slots · 6 effective slots per hour/);
  assert.match(detail.textContent,/Ceiling limited by hospitals/);
  assert.match(detail.textContent,/Peak hourly shortfall: 7 fictional requests/);

  inputs.traffic.value='bad';submit({preventDefault(){}});
  assert.match(summary.textContent,/unavailable/);
  assert.equal(detail.textContent,'');
});
test('actual map and assembly include accessible SIM-only preview without replacing call controls',async()=>{
  const html=await readFile(new URL('./axiom0-casino/floor/kc-3d.html',import.meta.url),'utf8');
  const build=await readFile(new URL('./deploy/build-casino.mjs',import.meta.url),'utf8');
  assert.match(html,/<details data-ems-planning>/);
  assert.match(html,/not Kansas City coverage or operational guidance/);
  assert.match(html,/data-ems-summary role="status"/);
  assert.match(html,/<form data-ems-form method="dialog">/);
  assert.match(html,/data-ems-run disabled/);
  assert.match(html,/src="\.\/ems-planning-preview\.js"/);
  assert.match(html,/data-safety-service="EMS"/);
  assert.match(build,/'public-safety-manager\.js','ems-planning-preview\.js'/);
});
