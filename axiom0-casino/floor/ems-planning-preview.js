// SIM-only aggregate planning exercise. No real geography, contacts, patient
// records, public-safety dispatcher integration, or network data.
const SECTORS = [
  { sector: 'A', demand: [2, 4, 3], from: [4, 9], to: [6, 11] },
  { sector: 'B', demand: [3, 6, 2], from: [7, 5], to: [9, 7] },
  { sector: 'C', demand: [1, 3, 2], from: [12, 8], to: [14, 10] },
];
export const FIXTURE_VINTAGE = 'SIM illustrative fixture v1 (2026-12-27)';
const valid = (value, options, name) => {
  if (!options.includes(value)) throw new RangeError('Unknown SIM ' + name);
  return value;
};

export function replayPlanningWave({ demand = 1, throughput = 5, traffic = 1, diversion = false } = {}) {
  valid(demand, [1, 2], 'demand');
  valid(throughput, [3, 5, 8], 'throughput');
  valid(traffic, [1, 1.5, 2], 'traffic');
  valid(diversion, [false, true], 'diversion');
  const hours = [];
  const sectorTotals = SECTORS.map(({sector}) => ({sector, requested:0, served:0, unserved:0}));
  const stationSlotsPerHour = 2 * throughput;
  const hospitalSlotsPerHour = diversion ? 6 : 12;
  const capacity = {
    stationSlotsPerHour, hospitalSlotsPerHour,
    effectiveSlotsPerHour: Math.min(stationSlotsPerHour, hospitalSlotsPerHour),
    ceilingLimitedBy: stationSlotsPerHour === hospitalSlotsPerHour ? 'BOTH'
      : stationSlotsPerHour < hospitalSlotsPerHour ? 'STATIONS' : 'HOSPITALS',
  };
  let routeMinutes = 0, served = 0, requested = 0;
  for (let hour = 0; hour < 3; hour++) {
    const station = [throughput, throughput];
    const hospital = [6, diversion ? 0 : 6];
    let hourlyDemand = 0, hourlyServed = 0;
    // Stable alphabetical sector ordering is an accounting convention,
    // not clinical prioritization. Unserved counts do not roll over.
    for (const [index, sector] of SECTORS.entries()) {
      const total = sectorTotals[index];
      const count = sector.demand[hour] * demand;
      total.requested += count;
      hourlyDemand += count;
      let remaining = count;
      const pairs = sector.from.flatMap((from, s) => sector.to.map((to, h) => ({
        s, h, minutes: (from + to) * traffic,
      }))).sort((a,b) => a.minutes-b.minutes || a.s-b.s || a.h-b.h);
      for (const {s, h, minutes} of pairs) {
        const n = Math.min(remaining, station[s], hospital[h]);
        station[s] -= n; hospital[h] -= n; remaining -= n;
        routeMinutes += n * minutes;
        hourlyServed += n;
      }
      total.served += count - remaining;
      total.unserved += remaining;
    }
    requested += hourlyDemand; served += hourlyServed;
    hours.push({hour: hour + 1, requested: hourlyDemand, served: hourlyServed, unserved: hourlyDemand - hourlyServed});
  }
  // Nearest hypothetical station travel time only; not an arrival prediction.
  const coverage = SECTORS.map(({sector, from}) => {
    const minutes = Math.min(...from) * traffic;
    return {sector, minutes, band: minutes <= 5 ? '0–5 min' : minutes <= 10 ? '>5–10 min' : '>10 min'};
  });
  return {source: 'SIM', vintage: FIXTURE_VINTAGE, hours, sectorTotals, requested, served, unserved: requested-served,
    capacity, withinCapacityPercent: requested ? Math.round(served / requested * 1000) / 10 : null,
    peakHourlyShortfall: Math.max(...hours.map(h => h.unserved)),
    meanRouteMinutes: served ? Math.round(routeMinutes / served * 10) / 10 : null, coverage};
}

export function mountPlanningPreview(panel) {
  if (!panel || panel.dataset.emsMounted === 'true') return;
  const form = panel.querySelector('[data-ems-form]');
  const summary = panel.querySelector('[data-ems-summary]');
  const detail = panel.querySelector('[data-ems-detail]');
  const run = panel.querySelector('[data-ems-run]');
  if (!form || !summary || !detail || !run) return;
  function update(event) {
    event?.preventDefault();
    try {
      const r = replayPlanningWave({
        demand: Number(form.elements.namedItem('demand').value),
        throughput: Number(form.elements.namedItem('throughput').value),
        traffic: Number(form.elements.namedItem('traffic').value),
        diversion: form.elements.namedItem('diversion').checked,
      });
      summary.textContent = 'SIM · ' + r.requested + ' hypothetical requests; ' + r.served + ' within modeled capacity; ' + r.unserved + ' above capacity.';
      const c = r.capacity;
      const limiter = {STATIONS:'stations', HOSPITALS:'hospitals', BOTH:'both stations and hospitals'}[c.ceilingLimitedBy];
      detail.textContent = r.withinCapacityPercent + '% of fictional requests within capacity (not actual service coverage). ' +
        c.stationSlotsPerHour + ' station slots · ' + c.hospitalSlotsPerHour + ' hospital slots · ' + c.effectiveSlotsPerHour +
        ' effective slots per hour. Ceiling limited by ' + limiter + '. Peak hourly shortfall: ' + r.peakHourlyShortfall +
        ' fictional requests. No carryover between hours. Travel-time multiplier affects modeled travel time only, not capacity. ' +
        r.hours.map(h => 'Hour ' + h.hour + ': ' + h.served + '/' + h.requested + ' within capacity').join(' · ') +
        '. Invented sector totals: ' + r.sectorTotals.map(s => 'Sector ' + s.sector + ': ' + s.served + '/' + s.requested + ' within capacity, ' + s.unserved + ' above').join('; ') +
        '. Totals depend on the A–C accounting order, not clinical priority or geographic equity. Nearest invented station travel: ' + r.coverage.map(c => 'Sector ' + c.sector + ': ' + c.minutes + ' min (' + c.band + ')').join('; ') +
        '. Mean combined modeled route: ' + (r.meanRouteMinutes === null ? 'not available' : r.meanRouteMinutes + ' min') + '.';
    } catch {
      summary.textContent = 'SIM preview unavailable. Select a listed preset.';
      detail.textContent = '';
    }
  }
  panel.dataset.emsMounted = 'true';
  form.addEventListener('submit', update);
  update();
  run.disabled = false;
}
if (typeof document !== 'undefined') mountPlanningPreview(document.querySelector('[data-ems-planning]'));
