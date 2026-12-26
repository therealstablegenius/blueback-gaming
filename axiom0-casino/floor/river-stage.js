// Optional launch-menu observation only. Never feed station stage into simulated depth or physics.
const endpoint = 'https://api.water.noaa.gov/nwps/v1/gauges/06893000';
const minute = 60_000, refresh = 15 * minute, expiry = 360 * minute;
const key = 'bb-river-kcdm7-v1';
const localTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric',
  hour: 'numeric', minute: '2-digit', timeZoneName: 'short'
});

function usable(sample, now) {
  return Number.isFinite(sample?.feet) && sample.feet >= -50 && sample.feet <= 100 &&
    Number.isFinite(sample.at) && sample.at <= now && now - sample.at < expiry;
}

const formatDischarge = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

function dischargeCfs(observed) {
  if (observed.secondaryUnit !== 'kcfs' || !Number.isFinite(observed.secondary) ||
      observed.secondary < 0) return null;
  const cfs = observed.secondary * 1000;
  return cfs <= Number.MAX_SAFE_INTEGER ? cfs : null;
}

export function observation(data, now = Date.now()) {
  const row = data?.status?.observed;
  if (data?.usgsId !== '06893000' || data.lid !== 'KCDM7' || row?.primaryUnit !== 'ft' ||
      typeof row.validTime !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(row.validTime)) return null;
  const sample = { feet: row.primary, at: Date.parse(row.validTime), dischargeCfs: dischargeCfs(row) };
  return usable(sample, now) ? sample : null;
}

export function describeStage(sample, now, fallback = false) {
  if (!usable(sample, now)) return 'Observation unavailable. You can still cast off.';
  const prefix = fallback ? 'Cached · ' : '';
  const age = now - sample.at >= 60 * minute ? 'Delayed observation' : 'Observed';
  const stage = prefix + age + ' · ' + sample.feet.toFixed(2) + ' ft · ' + localTime.format(sample.at);
  // Older cached stage records have no discharge field.
  if (!Number.isFinite(sample.dischargeCfs) || sample.dischargeCfs < 0 ||
      sample.dischargeCfs > Number.MAX_SAFE_INTEGER) return stage;
  return stage + ' · Discharge ' + formatDischarge.format(sample.dischargeCfs) + ' ft³/s';
}

export function mountGauge(panel, output) {
  let sample = null, attempted = -Infinity, pending = false, failed = false, timer;
  try {
    const saved = JSON.parse(sessionStorage.getItem(key));
    if (Number.isFinite(saved?.attempted) && saved.attempted <= Date.now()) {
      attempted = saved.attempted;
      if (usable(saved.sample, Date.now())) sample = saved.sample;
      failed = saved.failed === true;
    }
  } catch { /* Private browsing can disable storage. */ }
  function save() {
    try { sessionStorage.setItem(key, JSON.stringify({attempted, sample, failed})); } catch { /* memory only */ }
  }
  function visible() { return panel.open && !document.hidden && !panel.closest('[hidden]'); }
  function draw() {
    clearTimeout(timer);
    if (!visible()) return;
    const now = Date.now();
    const label = pending ? 'Checking river gauge…' : describeStage(sample, now, failed);
    if (output.textContent !== label) output.textContent = label;
    // Age the label locally, even if left open. There is no background network poll.
    if (!pending && usable(sample, now)) {
      const limit = now - sample.at < 60 * minute ? 60 * minute : expiry;
      timer = setTimeout(draw, sample.at + limit - now + 1);
    }
  }
  async function open() {
    const now = Date.now();
    if (!visible() || pending || (now >= attempted && now - attempted < refresh)) return draw();
    attempted = now;
    pending = true;
    failed = true;
    save();
    draw();
    const controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint, { signal: controller.signal, credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error', cache: 'no-store' });
      if (!response.ok) return;
      const next = observation(await response.json());
      if (next && (!usable(sample, Date.now()) || next.at >= sample.at)) {
        sample = next;
        failed = false;
      }
    } catch { /* Timeout, offline, CORS and malformed data all keep the last usable reading. */ }
    finally { clearTimeout(deadline); pending = false; save(); draw(); }
  }
  panel.addEventListener('toggle', open);
  document.addEventListener('visibilitychange', draw);
  window.addEventListener('pageshow', draw);
  document.getElementById('rr-go')?.addEventListener('click', () => { panel.open = false; clearTimeout(timer); });
}

const panel = globalThis.document?.getElementById('rr-gauge');
if (panel) mountGauge(panel, document.getElementById('rr-reading'));
