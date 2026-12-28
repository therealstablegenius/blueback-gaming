/**
 * Fixed regional public feeds. Columbia, Jefferson City, St. Louis, London and Anchorage offer station observations on request.
 * Scanner audio stays on Broadcastify / LiveATC / PulsePoint: their terms don't allow re-streaming it inside
 * another app, so the games link to them instead of playing them. Traffic cameras: MoDOT's Traveler
 * Information Map (statewide), KC Scout (Kansas City), Gateway Guide (St. Louis).
 */
const kansasRoads = 'https://www.kandrive.gov/';
const streetcarArrivals = 'https://kcstreetcar.org/how-to-ride/arrival-times/';
export const LIVE = {
  kc: [
    ['RideKC · Bus arrival predictions and alerts (new tab)', 'https://lets.ridekc.org/'],
    ['KC Streetcar · Stop arrival predictions (new tab)', streetcarArrivals],
    ['MCI · Airport arrivals and departures (new tab)', 'https://flykc.com/flight-information'],
    ['📻 KC Regional Public Safety (incl. Missouri State Highway Patrol)', 'https://www.broadcastify.com/listen/feed/23630'],
    ['🚒 Kansas City Fire & EMS', 'https://www.broadcastify.com/listen/feed/36219'],
    ['✈️ MCI air traffic (Broadcastify)', 'https://www.broadcastify.com/listen/feed/44501'],
    ['✈️ KMCI tower & approach (LiveATC)', 'https://www.liveatc.net/search/?icao=KMCI'],
    ['🚑 PulsePoint live 911 incidents', 'https://web.pulsepoint.org/'],
    ['📷 KC Scout traffic cameras', 'https://www.kcscout.net/'],
    ['🗺️ MoDOT Traveler Information Map (cameras, crashes, work zones)', 'https://traveler.modot.org/map/'],
    ['KDOT · Kansas road conditions and work zones (new tab)', kansasRoads],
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
  return (cached ? 'Cached · ' : '') + label + ' ' + time + ' UTC · ' + sample.metres.toFixed(3) + ' m above local gauge datum.';
}

const anchorageURL = 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?product=water_level&application=BluebackGaming&range=1&datum=MLLW&station=9455920&time_zone=gmt&units=metric&format=json';
const tideDelay = 30 * minute, tideExpiry = 120 * minute;
function usableTide(sample, now) {
  return sample?.station === '9455920' && sample.quality === 'p' &&
    usable(sample, now) && now - sample.at < tideExpiry;
}

// Fixed UTC, metric, Mean Lower Low Water request. Reject predictions and flagged samples.
export function anchorageLevel(data, now) {
  if (data?.metadata?.id !== '9455920' || !Array.isArray(data.data) || data.data.length > 12) return null;
  let latest = null;
  for (const row of data.data) {
    const reading = parseTideRow(row, now);
    if (reading && (!latest || reading.at > latest.at)) latest = reading;
  }
  return latest;
}

function parseTideRow(row, now) {
  if (row?.q !== 'p' || row.f !== '0,0,0,0' || typeof row.v !== 'string' ||
      !/^-?\d{1,2}(?:\.\d{1,3})?$/.test(row.v) || typeof row.t !== 'string' ||
      !/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(row.t)) return null;
  const utc = row.t.replace(' ', 'T') + ':00.000Z';
  const sample = { station: '9455920', quality: row.q, at: Date.parse(utc), metres: Number(row.v) };
  return usableTide(sample, now) && new Date(sample.at).toISOString() === utc ? sample : null;
}

export function tideText(sample, now, cached) {
  if (!usableTide(sample, now)) return 'Reading unavailable. You can still resume your run.';
  const time = new Date(sample.at).toISOString().slice(0, 16).replace('T', ' ');
  const label = now - sample.at >= tideDelay ? 'Delayed observation' : 'Observed';
  return (cached ? 'Cached · ' : '') + label + ' ' + time + ' UTC · ' +
    sample.metres.toFixed(3) + ' m relative to mean lower low water (preliminary).';
}

// Station identity also scopes cached readings. The region never comes from device location.
function riverGauge(id, river, city, region) {
  const station = 'USGS-' + id;
  const url = 'https://api.waterdata.usgs.gov/ogcapi/v1/collections/latest-continuous/items?monitoring_location_id=' +
    station + '&parameter_code=00065&limit=2&f=json';
  function valid(sample, now) {
    return sample?.station === station && ['Provisional','Approved'].includes(sample.quality) &&
      Number.isFinite(sample.at) && sample.at <= now && now-sample.at < expiry &&
      Number.isFinite(sample.feet) && sample.feet >= -50 && sample.feet <= 100;
  }
  function parse(data,now) {
    if(data?.type !== 'FeatureCollection' || !Array.isArray(data.features) || data.features.length > 2) return null;
    let newest = null;
    for(const feature of data.features){
      const p=feature?.properties;
      if(feature?.type !== 'Feature' || p?.monitoring_location_id !== station ||
         p.parameter_code !== '00065' || p.statistic_id !== '00011' || p.unit_of_measure !== 'ft' ||
         p.qualifier !== null || typeof p.value !== 'string' || !/^-?\d{1,3}(?:\.\d{1,3})?$/.test(p.value) ||
         typeof p.time !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|\+00:00)$/.test(p.time)) continue;
      const iso=p.time.replace(/Z$|\+00:00$/,'.000Z');
      const sample={station:p.monitoring_location_id,quality:p.approval_status,at:Date.parse(p.time),feet:Number(p.value)};
      if(valid(sample,now) && new Date(sample.at).toISOString()===iso &&
         (!newest || sample.at>newest.at)) newest=sample;
    }
    return newest;
  }
  function describe(sample,now,cached){
    if(!valid(sample,now))return 'Reading unavailable. You can still resume your run.';
    const time=new Date(sample.at).toISOString().slice(0,16).replace('T',' ');
    return (cached?'Cached · ':'')+(now-sample.at>=delayed?'Delayed observation':'Observed')+' '+time+' UTC · '+
      sample.feet.toFixed(2)+' ft relative to local gauge datum ('+sample.quality.toLowerCase()+').';
  }
  return Object.freeze({id, river, city, url, valid, parse, describe, key: 'bb-' + region + '-' + id + '-stage-ft-v1'});
}
const stLouis = riverGauge('07010000', 'Mississippi River', 'St. Louis', 'stl');
const jefferson = riverGauge('06910450', 'Missouri River', 'Jefferson City', 'jc');
const columbia = riverGauge('06910230', 'Hinkson Creek', 'Columbia', 'como');
export const {parse: comoStage, describe: comoStageText} = columbia;
export const {parse: stlStage, describe: stlStageText} = stLouis;
export const {parse: jcStage, describe: jcStageText} = jefferson;

// NOAA's estimated three-hour planetary Kp, updated every minute. Global, not local weather.
const spaceURL = 'https://services.swpc.noaa.gov/json/planetary_k_index_1m.json';
const spaceDelay = 15 * minute, spaceExpiry = 60 * minute;
function usableSpace(sample, now) {
  return sample?.kind === 'noaa-estimated-kp' && Number.isFinite(sample.at) &&
    sample.at <= now && now - sample.at < spaceExpiry &&
    Number.isFinite(sample.kp) && sample.kp >= 0 && sample.kp <= 9;
}
export function planetaryKp(data, now) {
  if (!Array.isArray(data) || data.length > 500) return null;
  let newest = null;
  for (const row of data) {
    if (typeof row?.time_tag !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:00$/.test(row.time_tag)) continue;
    const utc = row.time_tag + '.000Z';
    const sample = {kind:'noaa-estimated-kp', at:Date.parse(utc), kp:row.estimated_kp};
    if (usableSpace(sample, now) && new Date(sample.at).toISOString() === utc &&
        (!newest || sample.at > newest.at)) newest = sample;
  }
  return newest;
}
export function planetaryKpText(sample, now, cached) {
  if (!usableSpace(sample, now)) return 'Space weather estimate unavailable. You can still resume your run.';
  const time = new Date(sample.at).toISOString().slice(0,16).replace('T',' ');
  return (cached?'Cached · ':'') + (now-sample.at>=spaceDelay?'Delayed estimate':'Estimate') +
    ' ' + time + ' UTC · Global Kp ' + sample.kp.toFixed(2) + ' / 9 (estimated).';
}

const gaugeMemory = new Map(), gaugeCleanup = new WeakMap();
function gaugePanel(el, region) {
  const space = region === 'anc-kp';
  const alaska = region === 'anc';
  const gauge = region === 'jc' ? jefferson : region === 'stl' ? stLouis : region === 'como' ? columbia : null;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'live-link';
  button.textContent = space ? 'Check global space weather · NOAA' : gauge ? 'Check ' + gauge.river + ' level · USGS' : alaska ? 'Check Anchorage water level · NOAA' : 'Check Thames level at Kingston · Environment Agency';
  const status = document.createElement('p');
  status.className = 'mono';
  status.setAttribute('role', 'status');
  const info = document.createElement('p');
  info.className = 'live-fine';
  if (space) {
    info.textContent = 'NOAA SWPC · Estimated 3-hour planetary Kp, not Anchorage weather or an aurora forecast. Game context only, not navigation or safety guidance. ';
    const source = document.createElement('a');
    source.className = 'live-link';
    source.href = 'https://www.spaceweather.gov/products/planetary-k-index';
    source.textContent = 'NOAA SWPC product (new tab)';
    source.target = '_blank'; source.rel = 'noopener noreferrer';
    info.append(source);
  } else if (gauge) {
    info.textContent = 'USGS · ' + gauge.river + ' at ' + gauge.city + ' · Station ' + gauge.id +
      '. Local gauge stage only. Do not use as water depth or navigation guidance. ';
    const source=document.createElement('a');source.className='live-link';source.href='https://waterdata.usgs.gov/monitoring-location/USGS-' + gauge.id + '/';source.textContent='USGS station (new tab)';source.target='_blank';source.rel='noopener noreferrer';info.append(source);
  } else if (alaska) {
    info.textContent = 'NOAA CO-OPS · Anchorage, Alaska · Station 9455920. Local water level only. Do not use for navigation.';
  } else {
    info.textContent = 'Upstream of central London. For game context only. This uses Environment Agency flood and river level data from the real-time data API (Beta). ';
    const licence = document.createElement('a');
    licence.href = 'https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/';
    licence.className = 'live-link';
    licence.textContent = 'Open Government Licence v3 (new tab)';
    licence.target = '_blank';
    licence.rel = 'noopener noreferrer';
    info.append(licence);
  }
  const key = space ? 'bb-noaa-global-kp-estimate-v1' : gauge ? gauge.key : alaska ? 'bb-anchorage-9455920-MLLW-v1' : cacheKey;
  const valid = space ? usableSpace : gauge ? gauge.valid : alaska ? usableTide : usable;
  const describe = space ? planetaryKpText : gauge ? gauge.describe : alaska ? tideText : stageText;
  const parse = space ? planetaryKp : gauge ? gauge.parse : alaska ? anchorageLevel : kingstonStage;
  const delayAt = space ? spaceDelay : alaska ? tideDelay : delayed, expireAt = space ? spaceExpiry : alaska ? tideExpiry : expiry;
  el.append(button, status, info);

  let attempted = -Infinity, sample = null, cached = true, pending = false, timer, controller, disposed=false;
  let saved=gaugeMemory.get(key);
  try { const stored=JSON.parse(sessionStorage.getItem(key)); if(stored && (!saved || stored.attempted>saved.attempted))saved=stored; } catch { /* memory fallback */ }
  try {
    if (Number.isFinite(saved?.attempted) && saved.attempted <= Date.now()) {
      attempted = saved.attempted;
      if (valid(saved.sample, Date.now())) sample = saved.sample;
    }
  } catch { /* Session storage is optional. */ }
  function save() {
    gaugeMemory.set(key,{attempted,sample});
    try { sessionStorage.setItem(key, JSON.stringify({ attempted, sample })); } catch { /* memory only */ }
  }
  function draw() {
    clearTimeout(timer);
    if(disposed)return;
    const now = Date.now();
    const wait = attempted <= now ? attempted + cooldown - now : 0;
    button.setAttribute('aria-disabled', String(pending || wait > 0));
    const hint = wait > 0 ? ' Next check from ' + new Date(attempted + cooldown).toISOString().slice(11, 19) + ' UTC.' : '';
    const text = pending ? (space ? 'Checking NOAA space weather…' : gauge ? 'Checking ' + gauge.city + ' gauge…' : alaska ? 'Checking Anchorage station…' : 'Checking Kingston gauge…') : attempted === -Infinity
      ? (space ? 'Select to request the latest global estimate.' : gauge ? 'Select to request a USGS observation.' : alaska ? 'Select to request a preliminary observation from NOAA.' : 'Select to request a reading from the Environment Agency.')
      : describe(sample, now, cached) + hint;
    if (status.textContent !== text) status.textContent = text;
    if (pending || !el.isConnected) return;
    const ageLimit = valid(sample, now) ? sample.at + (now - sample.at < delayAt ? delayAt : expireAt) - now : Infinity;
    const next = Math.min(wait > 0 ? wait : Infinity, ageLimit);
    if (Number.isFinite(next)) timer = setTimeout(draw, next + 1);
  }
  button.addEventListener('click', async () => {
    const now = Date.now();
    if (disposed || pending || document.hidden || el.closest('.hidden, [hidden], details:not([open])') ||
        (attempted <= now && now - attempted < cooldown)) return;
    attempted = now;
    pending = true;
    cached = true;
    save();
    draw();
    controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), space ? 16000 : 8000);
    try {
      const response = await fetch(space ? spaceURL : gauge ? gauge.url : alaska ? anchorageURL : endpoint, { signal: controller.signal, credentials: 'omit',
        referrerPolicy: 'no-referrer', redirect: 'error' });
      if (!response.ok) return;
      const next = parse(await response.json(), Date.now());
      if (!disposed && next && (!valid(sample, Date.now()) || next.at >= sample.at)) {
        sample = next;
        cached = false;
      }
    } catch { /* Keep a usable prior reading if offline. */ }
    finally { clearTimeout(timeout); pending = false; if(!disposed){save();draw();} }
  });
  window.addEventListener('pageshow', draw);
  document.addEventListener('visibilitychange', draw);
  gaugeCleanup.set(el,()=>{disposed=true;clearTimeout(timer);controller?.abort();window.removeEventListener('pageshow',draw);document.removeEventListener('visibilitychange',draw);});
  draw();
}

/** Fills a container with link buttons for a region. */
export function renderLive(el, region, note = '', resumeAnchor = null) {
  if (!el) return;
  gaugeCleanup.get(el)?.();gaugeCleanup.delete(el);
  el.textContent = '';
  if (region === 'ldn') {
    gaugePanel(el, region);
    const closeGauge = gaugeCleanup.get(el);
    const boardGroup = document.createElement('div');
    boardGroup.className = 'live-feeds';
    const board = document.createElement('a');
    board.className = 'live-link';
    board.textContent = 'National Rail · Waterloo departures (new tab)';
    board.href = 'https://www.nationalrail.co.uk/live-trains/departures/london-waterloo/';
    board.target = '_blank';
    board.rel = 'noopener noreferrer';
    board.addEventListener('keydown', event => {
      if (event.key === 'Enter') event.stopPropagation();
    });
    // Keep Resume ahead of the outbound link in the London pause panel.
    boardGroup.append(board);
    if (resumeAnchor?.isConnected) resumeAnchor.after(boardGroup);
    else el.append(boardGroup);
    gaugeCleanup.set(el, () => { closeGauge?.(); boardGroup.remove(); });
    return;
  }
  if (region === 'anc') {
    // Leave the existing tide and primary Resume control in their original locations.
    gaugePanel(el, region);
    const tideCleanup = gaugeCleanup.get(el);
    const details = document.createElement('details');
    details.className = 'live-feeds'; details.id = 'anchorage-space-weather';
    const summary = document.createElement('summary');
    summary.className = 'live-link'; summary.textContent = 'Global space weather · NOAA (expand)';
    const kp = document.createElement('div'); kp.className = 'live-feeds';
    details.append(summary, kp);
    if (resumeAnchor?.isConnected) resumeAnchor.after(details);
    else el.append(details);
    gaugePanel(kp, 'anc-kp');
    gaugeCleanup.set(el, () => {
      tideCleanup?.(); gaugeCleanup.get(kp)?.(); gaugeCleanup.delete(kp); details.remove();
    });
    return;
  }
  // Never substitute Missouri links in unsupported worlds.
  if (!Object.hasOwn(LIVE, region)) return;
  const h = document.createElement('div'); h.className = 'live-head'; h.textContent = 'LIVE NEAR YOU' + (note ? ' · ' + note : ''); el.append(h);
  for (const [label, url] of LIVE[region]) {
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'live-link'; a.textContent = label;
    // Preserve native keyboard activation without triggering chat or the highway exit shortcut.
    if (url === 'https://lets.ridekc.org/' || url === streetcarArrivals || url === kansasRoads || url === 'https://flykc.com/flight-information') a.addEventListener('keydown', event => {
      if (event.key === 'Enter') event.stopPropagation();
    });
    el.append(a);
  }
  const f = document.createElement('p'); f.className = 'live-fine'; f.textContent = 'Opens the official page in a new tab. Scanner audio is public-safety radio — listen, don\'t interfere.'; el.append(f);
  if (region === 'stl' || region === 'jc' || region === 'como') gaugePanel(el, region);
}
export const regionForMile = (m) => (m < 35 ? 'kc' : m > 205 ? 'stl' : 'mid');

