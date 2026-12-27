/** The list of homes for sale, address by address. The /homes page and the panel in Kansas City 3D both use it. */
import { commute, commutePanel, drive, milesText, minutesText, toWork } from './homes-commute.js';
import { SORTS, list, money, place, specs, lines, noted, dated, buffet, MARKET_LABELS } from './homes-core.js';
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
/** The listing's own photos, one at a time. onPhoto(i): somebody asked for picture i, so the map can show it too. */
function gallery(h, onPhoto) {
  const box = el('figure', '', 'sheet-photos'), img = el('img'), n = h.photos.length; let i = 0; img.loading = 'lazy'; img.decoding = 'async'; img.width = 960; img.height = 640;
  const put = () => { img.src = '/api/homes/photo/' + h.photos[i] + '.webp'; img.alt = `${h.labels[i] || 'Listing photo'} (${i + 1} of ${n}), ${h.address}`; count.textContent = [h.labels[i], `${i + 1} of ${n}`].filter(Boolean).join(', '); }, count = el('span'); img.addEventListener('error', () => { box.hidden = true; }); img.addEventListener('load', () => { box.hidden = false; }); box.append(img);
  if (n > 1) { const bar = el('figcaption'), step = (text, by) => { const b = el('button', text); b.type = 'button'; b.setAttribute('aria-label', text + ' photo'); b.addEventListener('click', () => { i = (i + by + n) % n; put(); onPhoto?.(i); }); return b; }; count.setAttribute('role', 'status'); bar.append(step('Previous', -1), count, step('Next', 1)); box.append(bar); }
  put(); return box;
}
/** The body of a property sheet, the same for a home in the list and a building on the map. */
export function sheet({ price = '', specs = [], lines = [], notes = [] }) {
  const box = el('div', '', 'sheet'); if (price) box.append(el('p', price, 'sheet-price'));
  if (specs.length) { const d = el('dl', '', 'sheet-specs'); for (const [v, k] of specs) { const c = el('div'); c.append(el('dt', k), el('dd', String(v))); d.append(c); } box.append(d); }
  if (lines.length) { const d = el('dl', '', 'sheet-lines'); for (const [k, v] of lines) { const c = el('div'); c.append(el('dt', k), el('dd', v)); d.append(c); } box.append(d); }
  if (notes.length) { const d = el('details'), ul = el('ul'); d.append(el('summary', notes.length + (notes.length === 1 ? ' public record' : ' public records'))); ul.append(...notes.map((n) => el('li', noted(n)))); d.append(ul); box.append(d); }
  return box;
}
/** Closest groceries, shopping, school and hospital. The public school is the closest one, which may not be the assigned one. */
function nearbyList(h) {
  const box = el('section', '', 'nearby'), d = el('dl'); box.append(el('h4', 'Nearby'), d);
  for (const n of h.nearby) { const q = drive(n.straight), r = el('div'), t = el('dt'), v = el('dd'); t.append(el('span', n.kind), el('b', n.name)); v.append(el('b', minutesText(q.minutes)), el('span', milesText(q.miles))); r.append(t, v); d.append(r); }
  box.append(el('p', 'Estimated drives. The closest school may not be the assigned one.', 'commute-fine')); return box;
}
export const homeSheet = (h, onPhoto) => { const box = sheet({ price: money(h.price), specs: specs(h), lines: lines(h), notes: h.notes }); if (h.photos.length) box.prepend(gallery(h, onPhoto)); if (h.details.description) box.append(el('h4', 'About this home'), el('p', h.details.description, 'sheet-about'));
  for (const [name, rows] of buffet(h)) { const d = el('dl', '', 'sheet-lines'); for (const [k, v] of rows) { const r = el('div'); r.append(el('dt', k), el('dd', v)); d.append(r); } box.append(el('h4', name), d); }
  if (h.nearby.length) box.append(nearbyList(h));
  if(h.source)box.append(el('p',[h.source.sample?'SAMPLE — not a real listing.':'',MARKET_LABELS[h.market],h.source.broker&&'Source: '+h.source.broker,h.source.credit,h.source.updated&&'As of '+dated(h.source.updated),'Confirm price and status with the listing broker.'].filter(Boolean).join(' · '),'homes-credit'));
  return box; };
const PAGE = 40;
/** go(home): shown as "Show on the map" when the map is on this page. from(): where you are, for Nearest. */
export function homesList(host, feed, { go = null, inside = null, from = null } = {}) {
  const form = el('form', '', 'homes-find'), q = el('input'), market=el('select'), max = el('select'), beds = el('select'), sort = el('select'), total = el('p', '', 'homes-count'), rows = el('ol', '', 'homes-rows'), next = el('button', 'Show more homes'); let shown = PAGE, opened = null;
  q.type = 'search'; q.name = 'q'; q.maxLength = 80; q.placeholder = 'Street, city, ZIP or MLS number'; q.setAttribute('aria-label', 'Street, city, ZIP or MLS number'); q.autocomplete = 'off'; next.type = 'button';
  for (const [s, label, opts] of [[max, 'Highest price', [['', 'Any price'], ...[75, 100, 150, 200, 300, 500, 750].map((k) => [k * 1000, 'Up to $' + k + 'K'])]], [beds, 'Bedrooms', [['', 'Any beds'], ...[1, 2, 3, 4, 5].map((n) => [n, n + '+ beds'])]], [sort, 'Sort by', Object.entries(SORTS).filter(([k]) => (k !== 'near' || from) && k !== 'work')]]) { s.setAttribute('aria-label', label); s.append(...opts.map(([v, t]) => new Option(t, v))); }
  market.setAttribute('aria-label','Market');market.append(new Option('Both cities','all'),...Object.entries(MARKET_LABELS).map(([k,v])=>new Option(v,k)));
  form.append(q, market, max, beds, sort); total.setAttribute('role', 'status');
  const row = (h) => {
    const li = el('li'), acts = el('div', '', 'homes-acts'), at = h.lat.toFixed(6) + ',' + h.lon.toFixed(6); li.dataset.id = h.id; li.append(el('h3', h.address)); if(h.market)li.append(el('p',MARKET_LABELS[h.market],'sheet-place')); if (place(h)) li.append(el('p', place(h), 'sheet-place')); { const w = toWork(h); if (w) { const p = el('p', '', 'to-work'); p.append(el('b', minutesText(w.minutes)), ' to work, about ' + milesText(w.miles)); li.append(p); } } li.append(homeSheet(h));
    if (go) { const b = el('button', 'Show on the map'); b.type = 'button'; b.addEventListener('click', () => go(h)); acts.append(b); }
    if (inside && h.rooms.length) { const b = el('button', '3D tour'); b.type = 'button'; b.addEventListener('click', () => inside(h)); acts.append(b); }
    const link = (text, href, out) => { const a = el('a', text); a.href = href; if (out) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } acts.append(a); };
    if (!go) link('See it on the 3D map', '/kc-3d?at=' + at + '&home=' + encodeURIComponent(h.id)); if (!go && h.rooms.length) link('3D tour', '/kc-3d?at=' + at + '&home=' + encodeURIComponent(h.id) + '&inside=1'); if (h.tour) link('Broker\u2019s tour', h.tour, true); if (h.model) link('3D model', h.model, true);
    li.append(acts); return li;
  };
  const draw = () => { const found = list(feed.homes, { q: q.value, market:market.value, max: +max.value || Infinity, beds: +beds.value || 0, sort: sort.value, from: from?.(), work: commute.get().work }); if (opened) { const i = found.findIndex((h) => h.id === opened); if (i >= shown) shown = i + 1; }
    const region=market.value==='all'?feed.homes:feed.homes.filter(h=>(h.market||'kc')===market.value);
    total.textContent = !region.length && market.value!=='all' && feed.markets?.[market.value]?.status!=='ready' ? MARKET_LABELS[market.value]+' listings are not available yet.' : found.length === region.length ? found.length.toLocaleString('en-US') + (found.length === 1 ? ' home for sale' : ' homes for sale') : found.length ? found.length.toLocaleString('en-US') + ' of ' + feed.homes.length.toLocaleString('en-US') + ' homes match' : 'No homes match. Try a higher price or fewer beds.';
    rows.replaceChildren(...found.slice(0, shown).map(row)); next.hidden = found.length <= shown; };
  const fresh = () => { shown = PAGE; opened = null; draw(); }; form.addEventListener('input', fresh); form.addEventListener('submit', (e) => { e.preventDefault(); fresh(); }); next.addEventListener('click', () => { shown += PAGE; draw(); });
  const sources=feed.markets?Object.values(feed.markets):[feed];
  const src=el('div','','homes-credit');for(const m of sources){
    const label=MARKET_LABELS[m.market]||'Listings', status=m.status==='unavailable'?'temporarily unavailable':m.status==='not_configured'?'awaiting an authorized feed':m.status==='sample'?'SAMPLE — not real listings':m.homes.length+' active listings';
    src.append(el('p',[label+': '+status,m.credit,m.broker&&'Shown by '+m.broker,m.updated&&'As of '+dated(m.updated)].filter(Boolean).join(' · ')));
  }src.append(el('p','Confirm price and status with the listing broker. Real listings are informational; game transactions do not buy real property.'));
  const byWork = new Option(SORTS.work, 'work'), sync = () => { const on = !!commute.get().work; if (on && !byWork.parentNode) sort.append(byWork); if (!on && byWork.parentNode) { if (sort.value === 'work') sort.value = 'address'; byWork.remove(); } draw(); }; if (commute.get().work) sort.append(byWork); commute.hear(sync);
  host.append(commutePanel(), form, total, rows, next, src); draw();
  return { refresh: draw, mark(id) { opened = id;const h=feed.homes.find(x=>x.id===id);if(h&&market.value!=='all'&&market.value!==(h.market||'kc'))market.value=h.market||'kc'; draw(); for (const li of rows.children) li.toggleAttribute('data-on', li.dataset.id === id); rows.querySelector('[data-on]')?.scrollIntoView({ block: 'nearest' }); } };
}
