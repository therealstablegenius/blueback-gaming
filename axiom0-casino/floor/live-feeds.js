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

/** Fills a container with link buttons for a region. */
export function renderLive(el, region, note = '') {
  if (!el) return;
  el.textContent = '';
  const h = document.createElement('div'); h.className = 'live-head'; h.textContent = 'LIVE NEAR YOU' + (note ? ' · ' + note : ''); el.append(h);
  for (const [label, url] of LIVE[region] || LIVE.mid) {
    const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.className = 'live-link'; a.textContent = label; el.append(a);
  }
  const f = document.createElement('p'); f.className = 'live-fine'; f.textContent = 'Opens the official page in a new tab. Scanner audio is public-safety radio — listen, don\'t interfere.'; el.append(f);
}
export const regionForMile = (m) => (m < 35 ? 'kc' : m > 205 ? 'stl' : 'mid');
