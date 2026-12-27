/** Homes for sale, on the live Kansas City map: the feed, the words and the math. No screen. The feed comes from tools/homes/ingest_bundle.py. */
const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null), str = (v, n = 160) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '');
const https = (v) => { try { const u = new URL(v); return u.protocol === 'https:' ? u.href : ''; } catch { return ''; } };
export const NONE = Object.freeze({ homes: Object.freeze([]), credit: '', broker: '', updated: null, sample: false });

export const NEARBY = { grocery: 'Groceries', shopping: 'Shopping', school: 'Public school', hospital: 'Hospital' };
/** photos: every picture's id. labels: what each shows. rooms: the ones taken indoors, for the walk inside. */
function pictures(ph) { const list = (Array.isArray(ph) ? ph : []).filter((p) => /^[a-f0-9]{24}$/.test(p?.[0])).slice(0, 12).map((p) => ({ id: p[0], label: str(p[1], 40), inside: p[2] === 1 })); return { photos: list.map((p) => p.id), labels: list.map((p) => p.label), rooms: list.filter((p) => p.inside) }; }
/** The feed, checked. A home with no address or no place on the map is left out; a missing price stays missing. */
export function readFeed(d) {
  if (d?.v !== 1 || !Array.isArray(d.homes)) throw Error('not a homes feed');
  const c = Array.isArray(d.c) ? d.c : [], homes = d.homes.map((row) => Object.fromEntries(c.map((k, i) => [k, row?.[i]]))).map((h) => ({ id: str(h.id, 60), mls: str(h.mls, 60), address: str(h.a), zip: str(h.zip, 10), price: num(h.p) > 0 ? h.p : null, beds: num(h.bd), baths: num(h.ba), sqft: num(h.sf) > 0 ? h.sf : null,
    lat: num(h.lat), lon: num(h.lon), zoning: str(h.zn, 40), assessed: num(h.av), office: str(h.by, 120), floors: num(h.fl) > 0 ? h.fl : null, unit: str(h.unit, 20), zip4: /^\d{4}$/.test(h.z4) ? h.z4 : '', approx: h.x === 1, ...pictures(h.ph), details: Object.fromEntries(Object.entries(h.dt && typeof h.dt === 'object' ? h.dt : {}).map(([k, v]) => [k, str(String(v), k === 'description' ? 1500 : 240)])), nearby: (Array.isArray(h.nr) ? h.nr : []).filter((n) => NEARBY[n?.[0]] && str(n[1]) && num(n[2]) !== null).map((n) => ({ kind: NEARBY[n[0]], name: str(n[1], 80), straight: n[2] })), look: Array.isArray(h.lk) ? h.lk.slice(0, 2).map((v) => (/^[a-f0-9]{6}$/.test(v) ? parseInt(v, 16) : null)) : null, tour: https(h.tour), model: https(h.model), notes: (Array.isArray(h.n) ? h.n : []).slice(0, 12).map((n) => ({ layer: str(n?.[0], 60), text: str(n?.[1], 200), agency: str(n?.[2], 80), date: str(n?.[3], 10) })).filter((n) => n.layer && n.text && n.agency) })).filter((h) => h.id && h.address && h.lat !== null && h.lon !== null);
  return { homes, credit: str(d.credit, 600), broker: str(d.broker, 160), updated: str(d.updated, 40) || null, sample: d.sample === true };
}
export const MARKET_LABELS = Object.freeze({kc:'Kansas City',stl:'St. Louis'});
// A separately authorized market's photos and listing IDs have their own namespace;
// the existing KC IDs and photo links stay exactly as before.
export function marketFeed(d,market='kc') {
  if(market==='stl' && (d?.market!=='stl'||d.status==='not_configured'))return {...NONE,market,status:'not_configured'};
  if(market==='stl' && (d.game_map_permitted!==true||d.sample===true))throw Error('St. Louis market is not authorized');
  const feed=readFeed(d), source={market,credit:feed.credit,broker:feed.broker,updated:feed.updated,sample:feed.sample};
  const homes=feed.homes.filter(h=>market==='kc'||(h.lat>=38.40&&h.lat<39&&h.lon>=-90.75&&h.lon<-90.10)).map(h=>{
    if(market==='kc')return {...h,market,source};
    const photos=d.photos_permitted===true?h.photos.map(id=>'stl/'+id):[], rooms=d.photos_permitted===true?h.rooms.map(p=>({...p,id:'stl/'+p.id})):[], labels=d.photos_permitted===true?h.labels:[];
    return {...h,id:'stl:'+h.id,market,source,photos,rooms,labels,look:d.photos_permitted===true?h.look:null};
  });
  return {...feed,homes,market,status:feed.sample?'sample':feed.updated?'ready':'not_configured'};
}
export async function loadMarkets(get=(u)=>fetch(u)) {
  const load=async market=>{
    try{
      const r=await get(market==='kc'?'/api/homes':'/api/homes?market=stl');
      if(!r.ok)throw Error('HTTP '+r.status);
      return marketFeed(await r.json(),market);
    }catch{return {...NONE,market,status:'unavailable',failed:true};}
  };
  const [kc,stl]=await Promise.all(['kc','stl'].map(load)),homes=[...kc.homes,...stl.homes];
  return {...kc,homes,markets:{kc,stl},failed:kc.failed===true&&stl.failed===true};
}
let asked=null;
// Independent market errors never remove the other city's listings.
export const loadHomes=(get=(u)=>fetch(u))=>(asked||=loadMarkets(get));

export const money = (n) => (n === null ? 'Price not listed' : '$' + Math.round(n).toLocaleString('en-US'));
export const short = (n) => (n === null ? 'For sale' : n >= 999500 ? '$' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : '$' + Math.round(n / 1000) + 'K');
const count = (n, one) => (n === null ? '' : n + ' ' + one + (n === 1 ? '' : 's'));
export const facts = (h) => [count(h.beds, 'bed'), count(h.baths, 'bath'), h.sqft && Math.round(h.sqft).toLocaleString('en-US') + ' sq ft', h.zip && 'ZIP ' + h.zip].filter(Boolean).join(' \u00b7 ');
/** What the property sheet shows: big numbers across the top, then labelled lines. A missing fact is left out, never guessed. */
export const place = (h) => [h.unit && 'Unit ' + h.unit.replace(/^(unit|apt|#)\s*/i, ''), h.zip && 'ZIP ' + h.zip + (h.zip4 && '-' + h.zip4)].filter(Boolean).join(', ');
export const specs = (h) => [[h.beds, h.beds === 1 ? 'Bed' : 'Beds'], [h.baths, h.baths === 1 ? 'Bath' : 'Baths'], [h.sqft && Math.round(h.sqft).toLocaleString('en-US'), 'Sq ft'], [h.floors, h.floors === 1 ? 'Floor' : 'Floors']].filter(([v]) => v !== null && v !== undefined);
export const lines = (h) => [['Price per sq ft', h.price && h.sqft ? '$' + Math.round(h.price / h.sqft).toLocaleString('en-US') : ''], ['Assessed value', h.assessed ? money(h.assessed) : ''], ['Zoning', h.zoning], ['MLS number', h.mls], ['Listed by', h.office], ['Location', h.approx ? 'Approximate. The address did not match a building.' : '']].filter(([, v]) => v);
/** The rest of what the listing says, in the order a buyer asks: [group, [[label, value]]]. Only what is there is shown. */
const NUM = (v) => { const n = Number(String(v).replace(/[$,]/g, '')); return Number.isFinite(n) ? n : null; }, dollars = (v) => { const n = NUM(v); return n === null ? v : n === 0 ? 'None' : '$' + Math.round(n).toLocaleString('en-US'); }, feet = (v) => { const n = NUM(v); return n === null ? v : n > 0 ? Math.round(n).toLocaleString('en-US') + ' sq ft' : ''; }, day = (v) => (/^\d{4}-\d\d-\d\d/.test(v) ? dated(v.slice(0, 10) + 'T18:00:00Z') : v);
const GROUPS = [['The home', { property_type: 'Type', year_built: 'Built', style: 'Style', condition: 'Condition', stories: 'Stories', rooms: 'Rooms', half_baths: 'Half baths', above_sqft: ['Above ground', feet], below_sqft: ['Below ground', feet], basement: 'Basement', fireplaces: 'Fireplaces' }],
  ['Inside', { heating: 'Heating', cooling: 'Cooling', appliances: 'Appliances', flooring: 'Floors', laundry: 'Laundry', interior: 'Features', accessibility: 'Accessibility' }],
  ['Outside', { lot_sqft: ['Lot', feet], lot_acres: ['Acres', (v) => v], construction: 'Walls', roof: 'Roof', foundation: 'Foundation', windows: 'Windows', exterior: 'Features', porch: 'Porch and patio', garage: 'Garage spaces', parking: 'Parking', fence: 'Fence', pool: 'Pool', water: 'Water', sewer: 'Sewer', green: 'Energy' }],
  ['Costs and history', { annual_tax: ['Property tax a year', dollars], tax_year: 'Tax year', hoa_fee: ['HOA fee', dollars], hoa_frequency: 'HOA billed', original_price: ['First listed at', dollars], list_date: ['Listed', day], days_on_market: 'Days on the market' }],
  ['Location', { subdivision: 'Subdivision', county: 'County', school_district: 'School district' }]];
export const buffet = (h) => GROUPS.map(([name, keys]) => [name, Object.entries(keys).map(([k, l]) => { const v = h.details[k]; if (!v || (k === 'lot_acres' && h.details.lot_sqft)) return null; return Array.isArray(l) ? [l[0], l[1](v)] : [l, v]; }).filter((r) => r && r[1])]).filter(([, rows]) => rows.length);

/** "Historic district: exterior changes need review (Landmarks office, 2026-03-01)" */
export const noted = (n) => `${n.layer}: ${n.text} (${[n.agency, n.date].filter(Boolean).join(', ')})`;
export function dated(iso) { const t = Date.parse(iso || ''); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/Chicago' }) : ''; }

/** "2701 Prospect" sorts by street, then by number, so the list reads house by house down the block. */
export function streetOf(address) { const m = /^(?:\D*?\s)?(\d+[A-Z]?)(?:-\S+)?\s+(?:[NSEW]\s+)?(.+)$/i.exec(address); return m ? { street: m[2].toUpperCase(), n: parseInt(m[1], 10) } : { street: address.toUpperCase(), n: 0 }; }
const miles = (a, h) => Math.hypot((h.lat - a.lat) * 69, (h.lon - a.lon) * 69.17 * Math.cos(a.lat * Math.PI / 180));
export const SORTS = { address: 'By street', low: 'Lowest price', high: 'Highest price', near: 'Nearest', work: 'Drive to work' };
export function list(homes, { q = '', max = Infinity, beds = 0, sort = 'address', from = null, work = null, market = 'all' } = {}) {
  const words = q.toLowerCase().split(/[\s,]+/).filter(Boolean), out = homes.filter((h) => { const t = (h.address + ' ' + h.zip + ' ' + h.mls + ' ' + (MARKET_LABELS[h.market]||'')+' '+(h.details?.property_type||'')).toLowerCase(); return (market==='all'||(h.market||'kc')===market) && words.every((w) => t.includes(w)) && (max === Infinity || (h.price !== null && h.price <= max)) && (!beds || (h.beds ?? 0) >= beds); });
  const by = { address: (a, b) => { const p = streetOf(a.address), r = streetOf(b.address); return p.street.localeCompare(r.street) || p.n - r.n; }, low: (a, b) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0, high: (a, b) => (b.price ?? -1) - (a.price ?? -1), work: (a, b) => (work ? miles(work, a) - miles(work, b) : 0), near: (a, b) => (from ? miles(from, a) - miles(from, b) : 0) };
  return out.sort((a, b) => { const d = by[sort in by ? sort : 'address'](a, b); return Number.isNaN(d) ? 0 : d; });
}
/** Which homes are close by, without looking at the rest: they are filed by 250 m square. Homes need x and z. */
export class Nearby {
  constructor(homes, size = 250) { this.size = size; this.cells = new Map(); for (const h of homes) { const k = Math.floor(h.x / size) + ',' + Math.floor(h.z / size), c = this.cells.get(k); if (c) c.push(h); else this.cells.set(k, [h]); } }
  near(x, z, r) { const s = this.size, out = []; for (let i = Math.floor((x - r) / s); i <= Math.floor((x + r) / s); i++) for (let j = Math.floor((z - r) / s); j <= Math.floor((z + r) / s); j++) for (const h of this.cells.get(i + ',' + j) || []) { const d = Math.hypot(h.x - x, h.z - z); if (d < r) out.push({ h, d }); } return out.sort((a, b) => a.d - b.d).map((q) => q.h); }
}
/** A yard sign stands by the walk in front of the house, facing its street. With no street known it stands at the listing's own point. */
export function signSpot(home, road) {
  if (!road || road.d < 0.5) return { x: home.x, z: home.z, yaw: 0 };
  const nx = (home.x - road.x) / road.d, nz = (home.z - road.z) / road.d, off = Math.min(road.d, road.width / 2 + 3.4); return { x: road.x + nx * off, z: road.z + nz * off, yaw: Math.atan2(-nx, -nz) };
}
