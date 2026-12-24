// Kansas City right now, for the games: GET /api/kc-today.
// What downtown is measuring (National Weather Service), what the last two days left on the ground (Open-Meteo), what warnings are up,
// and a few local headlines with links to where they came from. It runs by itself: every reader gets the same answer, about five
// minutes old at most. No crime, no deaths, no private trouble: a headline with any of that is left out. No model writes any of it.
type Fetch = (u: string, i?: any) => Promise<Response>;
const KC = {lat: 39.0997, lon: -94.5786}, STATION = 'KMKC';
const HEADERS = {'User-Agent': 'kc-weather-reader/1.0', Accept: 'application/geo+json, application/json, application/rss+xml, text/xml, */*'};
export const FEEDS = [['KCUR', 'https://www.kcur.org/news.rss'], ['KMBC 9', 'https://www.kmbc.com/topstories-rss'], ['Flatland, Kansas City PBS', 'https://flatlandkc.org/feed/']] as const;
const LEAVE_OUT = /\b(crim(e|es|inal\w*)|arson\w*|fires?|evacuat\w*|congress\w*|medicaid|kill\w*|dead\w*|deaths?|die[sd]?|dying|fatal\w*|murder\w*|homicid\w*|manslaughter|shoot\w*|shot|gun\w*|stab\w*|assault\w*|abus\w*|rap(e|ed|ist)|sex\w*|molest\w*|arrest\w*|charg(e|ed|es)|suspect\w*|victim\w*|police|officers?|sheriff|deput(y|ies)|jail\w*|prison\w*|inmate\w*|sentenc\w*|court\w*|trial|lawsuit\w*|sue[sd]?|judge|crash\w*|wreck\w*|collision|injur\w*|hospitali[sz]\w*|missing|kidnap\w*|abduct\w*|robber\w*|burglar\w*|theft|stolen|drugs?|cocaine|fentanyl|overdos\w*|suicid\w*|funeral|obituary|remember\w*|mourn\w*|tragic|tragedy|body|bodies|remains|bomb\w*|threat\w*|hostage|explosi\w*|explod\w*|immigration|deport\w*|ice agents?|abortion|elections?|ballot|candidate\w*|senat\w*|governor|president|trump|republican\w*|democrat\w*)\b/i;
const clean = (s: string) => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/<[^>]*>/g, '')
  .replace(/&#(\d{1,6});/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]{1,5});/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Headlines worth playing with: recent, linked, and none of the things above. */
export function headlines(xml: string, source: string, now = Date.now()) {
  const out: any[] = [];
  for (const [, item] of xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/g)) {
    const get = (t: string) => clean(new RegExp(`<${t}[^>]*>([\\s\\S]*?)</${t}>`).exec(item)?.[1] || '');
    const title = get('title'), url = get('link') || get('guid'), at = Date.parse(get('pubDate')), about = get('description').slice(0, 400);
    if (!title || title.length > 160 || !/^https:\/\//.test(url) || !(at <= now && now - at < 3 * 864e5) || LEAVE_OUT.test(title) || LEAVE_OUT.test(about)) continue;
    out.push({title, url, source, at: new Date(at).toISOString()});
  }
  return out;
}

/** What it looks like out, from the words the weather observer used. */
export function kindFrom(words: string, visibilityM: number | null) {
  const w = (words || '').toLowerCase();
  if (/thunder/.test(w)) return 'storm';
  if (/snow|flurr|sleet|pellet|wintry/.test(w)) return 'snow';
  if (/rain|drizzle|shower/.test(w)) return 'rain';
  if (/fog|mist|haze|smoke/.test(w)) return visibilityM !== null && visibilityM < 1700 ? 'fog' : 'cloudy';
  if (/overcast|mostly cloudy/.test(w)) return 'cloudy';
  if (/partly|few|scattered/.test(w)) return 'partly';
  if (/cloud/.test(w)) return 'cloudy';
  return /clear|fair|sunny/.test(w) ? 'clear' : null;
}

/** Two days of hours in, what's lying on the street out: an estimate. hours: [{t °C, snow cm, rain mm}], oldest first; depthCm: the model's own depth now. */
export function lying(hours: {t: number, snow: number, rain: number}[], depthCm = 0, falling: string | null = null) {
  let cm = 0, water = 0;
  for (const h of hours) {
    cm = Math.max(0, cm + (h.snow || 0) - Math.max(0, h.t) * 0.15 - (h.rain || 0) * 0.05);
    water = Math.max(0, water * (h.t > 0 ? 0.55 : 0.86) + (h.rain || 0) + (h.t > 0 && cm > 0 ? 0.4 : 0));
  }
  const t = hours.at(-1)?.t ?? 10;
  if (depthCm > 0.5) cm = Math.max(cm, depthCm * 0.8);
  if (falling === 'snow' && t < 1.5) cm = Math.max(cm, 1);
  const kind: 'dry' | 'wet' | 'slush' | 'snow' | 'ice' = cm >= 0.8 ? (t > 1 ? 'slush' : 'snow') : t <= -0.5 && water > 0.4 ? 'ice' : falling === 'rain' || falling === 'storm' || water > 0.3 ? 'wet' : 'dry';
  return {kind, inches: +(cm / 2.54).toFixed(1), cover: +(cm < 0.3 ? 0 : Math.min(1, 0.35 + cm / 9)).toFixed(2), wet: kind === 'dry' ? 0 : kind === 'wet' || kind === 'slush' ? 1 : 0.5, grip: {dry: 1, wet: 0.7, slush: 0.55, snow: 0.45, ice: 0.28}[kind]};
}

/** One job a day, picked by what the city is really dealing with. Weather first, then the news. [id, headline, title, act, unit] */
const JOBS: [string, RegExp | null, string, string, string][] = [
  ['snow', null, 'Dig out the block', 'Shovel a walk', 'walks shoveled'], ['ice', null, 'Salt the steps', 'Put down salt', 'steps salted'],
  ['heat', null, 'Water run', 'Leave cold water', 'porches stocked'], ['cold', null, 'Coat run', 'Hang a coat', 'coats hung'],
  ['rain', null, 'Clear the drains', 'Clear a storm drain', 'drains cleared'], ['wind', null, 'Down limbs', 'Drag a limb off the walk', 'limbs cleared'],
  ['water', /water main|boil (water )?(order|advisory)|water (service|outage|pressure)/i, 'Water jugs', 'Fill a jug', 'jugs filled'],
  ['roads', /pothole|resurfac|repav|road (work|closure)|\bbridge|sidewalk/i, 'Fix the street', 'Fill a pothole', 'potholes filled'],
  ['transit', /streetcar|bus (route|service)|\bride ?kc\b|transit|airport/i, 'Route signs', 'Put up a route sign', 'signs up'],
  ['food', /food (pantry|bank|drive)|grocer|supermarket|\bmeals?\b|harvesters|restaurant|barbecue|bbq/i, 'Pantry run', 'Drop off a box', 'boxes dropped'],
  ['game', /chiefs|royals|sporting kc|kc current|mavericks|arrowhead|stadium|playoff|world cup/i, 'Watch party', 'Set up a table', 'tables set'],
  ['school', /school|student|teacher|librar|college|university/i, 'Book drive', 'Leave a box of books', 'boxes left'],
  ['trees', /\btrees?\b|\bparks?\b|garden|trail|zoo/i, 'Plant the block', 'Plant a tree', 'trees planted'],
  ['music', /music|jazz|concert|museum|artist|festival|theat|mural|holiday|christmas/i, 'Hang the flyers', 'Hang a flyer', 'flyers up'],
  ['block', null, 'Walk the block', 'Check on a porch light', 'porches checked'],
];
export function job(weather: any, alerts: any[], news: any[]) {
  const NWS = {source: 'National Weather Service', url: 'https://www.weather.gov/eax/'};
  const pick = (id: string, why: string, src: any) => { const j = JOBS.find((q) => q[0] === id)!; return {id, title: j[2], act: j[3], unit: j[4], why, source: src.source, url: src.url}; };
  const up = alerts[0] ? `${alerts[0].event}. ` : '';
  if (weather?.ok) {
    const g = weather.ground, f = weather.feels ?? weather.tempF;
    if (g.kind === 'snow' || g.kind === 'slush') return pick('snow', up + (g.inches >= 0.5 ? `About ${g.inches} inches on the ground, by estimate.` : 'Snow on the ground.'), NWS);
    if (g.kind === 'ice') return pick('ice', `${up}Ice on the ground at ${weather.tempF}°F.`, NWS);
    if (f >= 98) return pick('heat', `${up}It feels like ${f}°F.`, NWS);
    if (f <= 8) return pick('cold', `${up}It feels like ${f}°F.`, NWS);
    if (weather.kind === 'rain' || weather.kind === 'storm') return pick('rain', `${up}${weather.kind === 'storm' ? 'Storms' : 'Rain'} over downtown.`, NWS);
    if ((weather.gust || 0) >= 38) return pick('wind', `${up}Gusts to ${weather.gust} mph.`, NWS);
  }
  for (const n of news) for (const [id, re] of JOBS) if (re?.test(n.title)) return pick(id, n.title, n);
  return pick('block', 'No matching headline or weather job was available. This is a fictional neighborhood check.', {source: 'Blueback Gaming', url: 'https://bluebackgaming.com/'});
}

const F = (c: any) => (c === null || c === undefined ? null : Math.round(c * 9 / 5 + 32)), mph = (k: any) => (k === null || k === undefined ? null : Math.round(k * 0.621371));
const hour = (iso: string) => { const m = /T(\d\d):(\d\d)/.exec(iso || ''); return m ? +m[1] + +m[2] / 60 : null; };
export async function today(f: Fetch, now = Date.now()) {
  const missing: string[] = [];
  const get = async (name: string, u: string, as: 'json' | 'text' = 'json') => {
    try { const r = await f(u, {headers: HEADERS, signal: AbortSignal.timeout(6000)}); if (!r.ok) throw Error(String(r.status)); return as === 'json' ? await r.json() : await r.text(); } catch { missing.push(name); return null; }
  };
  const OM = `https://api.open-meteo.com/v1/forecast?latitude=${KC.lat}&longitude=${KC.lon}&current=temperature_2m,apparent_temperature,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,precipitation,snow_depth,is_day&hourly=temperature_2m,snowfall,rain&past_days=2&forecast_days=1&daily=sunrise,sunset&timezone=America%2FChicago`;
  const [om, obs, al, ...feeds]: any[] = await Promise.all([get('Open-Meteo', OM), get('NWS observation', `https://api.weather.gov/stations/${STATION}/observations/latest`), get('NWS alerts', `https://api.weather.gov/alerts/active?point=${KC.lat},${KC.lon}`), ...FEEDS.map(([n, u]) => get(n, u, 'text'))]);
  const c = om?.current, p = obs?.properties, fresh = p && now - Date.parse(p.timestamp) < 100 * 60000 ? p : null, code = c?.weather_code ?? null;
  const model = code === null ? null : code <= 1 ? 'clear' : code === 2 ? 'partly' : code === 3 ? 'cloudy' : code <= 48 ? 'fog' : code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : 'rain';
  const kind = (fresh && kindFrom(fresh.textDescription, fresh.visibility?.value ?? null)) || model || 'clear';
  const H = om?.hourly, hours: any[] = c && H ? H.time.map((t: string, i: number) => ({at: t, t: H.temperature_2m[i], snow: H.snowfall[i], rain: H.rain[i]})).filter((h: any) => h.at <= c.time) : [];
  const di = c ? (om.daily?.time || []).indexOf(c.time.slice(0, 10)) : -1, tC = fresh?.temperature?.value ?? c?.temperature_2m ?? null, ok = tC !== null;
  if (ok && hours.length) hours[hours.length - 1].t = tC;
  const weather = {
    ok, code, kind, words: fresh?.textDescription || null, tempF: F(tC), feels: F(fresh?.windChill?.value ?? fresh?.heatIndex?.value ?? c?.apparent_temperature ?? tC),
    wind: mph(fresh?.windSpeed?.value ?? c?.wind_speed_10m) ?? 0, gust: mph(fresh?.windGust?.value ?? c?.wind_gusts_10m), cloud: c?.cloud_cover ?? 0, precip: c?.precipitation ?? 0,
    rise: hour(om?.daily?.sunrise?.[di]), set: hour(om?.daily?.sunset?.[di]),
    ground: lying(hours.length ? hours : [{t: tC ?? 10, snow: 0, rain: 0}], (c?.snow_depth ?? 0) * 100, kind),
    source: fresh?.temperature?.value != null ? 'National Weather Service, downtown airport' : 'Open-Meteo', observed: fresh?.timestamp || c?.time || null,
  };
  const alerts = (al?.features || []).map((x: any) => x.properties).filter((x: any) => x?.status === 'Actual' && !/child|missing|law enforcement|civil/i.test(x.event || ''))
    .slice(0, 4).map((x: any) => ({event: x.event, until: x.ends || x.expires, url: 'https://www.weather.gov/eax/'}));
  const lists = feeds.map((x, i) => (x ? headlines(x, FEEDS[i][0], now) : [])), news: any[] = [];
  for (let i = 0; news.length < 8 && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && news.length < 8 && !news.some((n) => n.title === l[i].title)) news.push(l[i]);
  return {at: new Date(now).toISOString(), city: 'Kansas City, Missouri', weather, alerts, news, job: job(weather, alerts, news), missing};
}

let held: {at: number, body: any} | null = null;
const out = (b: any, status = 200) => new Response(JSON.stringify(b), {status, headers: {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': status === 200 ? 'public, max-age=120' : 'no-store', 'X-Content-Type-Options': 'nosniff'}});
/** opt.cache is Cloudflare's shared cache, so the sources are asked about once every five minutes per data center, not once per player. */
export async function kcToday(request: Request, opt: {fetch?: Fetch, cache?: any, waitUntil?: (p: Promise<any>) => void, now?: number} = {}): Promise<Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD') return out({error: 'method'}, 405);
  const now = opt.now ?? Date.now(), key = `${new URL(request.url).origin}/api/kc-today?slot=${Math.floor(now / 3e5)}`;
  if (held && now - held.at < 3e5) return out(held.body);
  const saved = await opt.cache?.match(key); if (saved) return saved;
  const body = await today(opt.fetch || ((u, i) => fetch(u, i)), now);
  if (!body.weather.ok) return held && now - held.at < 36e5 ? out(held.body) : out({error: 'weather sources unavailable'}, 502); // an hour-old reading beats none; older than that, say so
  held = {at: now, body}; const res = out(body);
  if (opt.cache) { const put = opt.cache.put(key, res.clone()).catch(() => {}); opt.waitUntil ? opt.waitUntil(put) : await put; }
  return res;
}
export const forget = () => { held = null; };
