/**
 * Live public feeds by place — links out to the official listening/viewing pages (opened in a new tab).
 * Scanner audio stays on Broadcastify / LiveATC / PulsePoint: their terms don't allow re-streaming it inside
 * another app, so the games link to them instead of playing them. Traffic cameras: MoDOT's Traveler
 * Information Map (statewide), KC Scout (Kansas City), Gateway Guide (St. Louis).
 */
export const LIVE = {
  kc: [
    ['📻 KC Regional Public Safety (incl. Missouri State Highway Patrol)', 'https://www.broadcastify.com/listen/feed/23630'],
    ['🚒 Kansas City Fire & EMS', 'https://www.broadcastify.com/listen/feed/36219'],
    ['✈️ MCI air traffic (Broadcastify)', 'https://www.broadcastify.com/listen/feed/44501'],
    ['✈️ KMCI tower & approach (LiveATC)', 'https://www.liveatc.net/search/?icao=KMCI'],
    ['🚑 PulsePoint live 911 incidents', 'https://web.pulsepoint.org/'],
    ['📷 KC Scout traffic cameras', 'https://www.kcscout.net/'],
    ['🗺️ MoDOT Traveler Information Map (cameras, crashes, work zones)', 'https://traveler.modot.org/map/'],
  ],
  mid: [
    ['🗺️ MoDOT Traveler Information Map (I-70 cameras, crashes, work zones)', 'https://traveler.modot.org/map/'],
    ['🚑 PulsePoint live 911 incidents', 'https://web.pulsepoint.org/'],
    ['📻 Broadcastify — Missouri feeds', 'https://www.broadcastify.com/listen/'],
  ],
  stl: [
    ['📻 St. Louis Metro scanner feeds', 'https://www.broadcastify.com/listen/mid/31'],
    ['🚒 St. Louis City feeds (fire dispatch & more)', 'https://www.broadcastify.com/listen/ctid/1593'],
    ['📻 St. Louis County feeds', 'https://www.broadcastify.com/listen/ctid/1573'],
    ['✈️ KSTL Lambert tower & approach (LiveATC)', 'https://www.liveatc.net/search/?icao=KSTL'],
    ['🚑 PulsePoint live 911 incidents', 'https://web.pulsepoint.org/'],
    ['📷 Gateway Guide / MoDOT cameras', 'https://traveler.modot.org/map/'],
  ],
};
LIVE.como = LIVE.mid; LIVE.jc = LIVE.mid;

// Fixed Greater London reference. The game never reads this value or sends a player position.
const endpoint = 'https://environment.data.gov.uk/flood-monitoring/id/stations/3400TH/readings?latest';
const measure = 'http://environment.data.gov.uk/flood-monitoring/id/measures/3400TH-level-stage-i-15_min-mASD';
const minute = 60000, cooldown = 15 * minute, delayed = 60 * minute, expiry = 360 * minute;
const cacheKey = 'bb-thames-3400TH-mASD-v1';
function usable(sample, now) {
  return Number.isFinite(sample?.at) && sample.at <= now && now - sample.at < expiry &&
    Number.isFinite(sample.metres) && sample.metres >= -5 && sample.metres <= 20;
}

export function kingstonStage(data, now) {
  if (!Array.isArray(data?.items)) return null;
  let latest = null;
  for (const row of data.items) {
    if (row?.measure !== measure || typeof row.dateTime !== 'string' ||
        !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(row.dateTime)) continue;
    const sample = { at: Date.parse(row.dateTime), metres: row.value };
    if (usable(sample, now) && new Date(sample.at).toISOString() === row.dateTime.replace('Z', '.000Z') &&
        (!latest || sample.at > latest.at)) latest = sample;
  }
  return latest;
}

export function stageText(sample, now, cached) {
  if (!usable(sample, now)) return 'Reading unavailable. You can still resume your run.';
  const time = new Date(sample.at).toISOString().slice(0, 16).replace('T', ' ');
  const label = now - sample.at >= delayed ? 'Delayed observation' : 'Observed';
  return (cached ? 'Cached · ' : '') + label + ' ' + time + ' UTC · ' + sample.metres.toFixed(3) + ' m above local gauge datum';
}

function londonPanel(el) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'live-link';
  button.textContent = 'Check Thames level at Kingston · Environment Agency';
  const status = document.createElement('p');
  status.className = 'mono';
  status.setAttribute('role', 'status');
  const info = document.createElement('p');
  info.className = 'live-fine';
  info.textContent = 'Upstream of central London. For game context only. This uses Environment Agency flood and river level data from the real-time data API (Beta). ';
  const licence = document.createElement('a');
  licence.href = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
  licence.className = 'live-link';
  licence.textContent = 'Open Government Licence v3 (new tab)';
  licence.target = '_blank';
  licence.rel = 'noopener noreferrer';
  info.append(licence);
  el.append(button, status, info);

  let attempted = -Infinity, sample = null, cached = true, pending = false, timer;
  try {
    const saved = JSON.parse(sessionStorage.getItem(cacheKey));
    if (Number.isFinite(saved?.attempted) && saved.attempted <= Date.now()) {
      attempted = saved.attempted;
      if (usable(saved.sample, Date.now())) sample = saved.sample;
    }
  } catch { /* Session storage is optional. */ }
  function save() {
    try { sessionStorage.setItem(cacheKey, JSON.stringify({ attempted, sample })); } catch { /* memory only */ }
  }
  function draw() {
    clearTimeout(timer);
    const now = Date.now();
    const wait = attempted <= now ? attempted + cooldown - now : 0;
    button.setAttribute('aria-disabled', String(pending || wait > 0));
    const hint = wait > 0 ? ' Next check from ' + new Date(attempted + cooldown).toISOString().slice(11, 19) + ' UTC.' : '';
    const text = pending ? 'Checking Kingston gauge…' : attempted === -Infinity
      ? 'Select to request a reading from the Environment Agency.'
      : stageText(sample, now, cached) + hint;
    if (status.textContent !== text) status.textContent = text;
    if (pending || !el.isConnected) return;
    const ageLimit = usable(sample, now) ? sample.at + (now - sample.at < delayed ? delayed : expiry) - now : Infinity;
    const next = Math.min(wait > 0 ? wait : Infinity, ageLimit);
    if (Number.isFinite(next)) timer = setTimeout(draw, next + 1);
  }
  button.addEventListener('click', async () => {
    const now = Date.now();
    if (pending || document.hidden || el.closest('.hidden, [hidden]') ||
        (attempted <= now && now - attempted < cooldown)) return;
    attempted = now;
    pending = true;
    cached = true;
    save();
    draw();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(endpoint, { signal: controller.signal, credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error' });
      if (!response.ok) return;
      const next = kingstonStage(await response.json(), Date.now());
      if (next && (!usable(sample, Date.now()) || next.at >= sample.at)) {
        sample = next;
        cached = false;
      }
    } catch { /* Keep a usable prior reading if offline. */ }
    finally { clearTimeout(timeout); pending = false; save(); draw(); }
  });
  window.addEventListener('pageshow', draw);
  document.addEventListener('visibilitychange', draw);
  draw();
}

/** Fills a container with link buttons for a region. */
export function renderLive(el, region, note = '') {
  if (!el) return;
  el.textContent = '';
  if (region === 'ldn') return londonPanel(el);
  // Never substitute Missouri links in unsupported worlds.
  if (!Object.hasOwn(LIVE, region)) return;
  const h = document.createElement('div'); h.className = 'live-head'; h.textContent = 'LIVE NEAR YOU' + (note ? ' · ' + note : ''); el.append(h);
  for (const [label, url] of LIVE[region]) {
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'live-link'; a.textContent = label; el.append(a);
  }
  const f = document.createElement('p'); f.className = 'live-fine'; f.textContent = 'Opens the official page in a new tab. Scanner audio is public-safety radio — listen, don\'t interfere.'; el.append(f);
}
export const regionForMile = (m) => (m < 35 ? 'kc' : m > 205 ? 'stl' : 'mid');
