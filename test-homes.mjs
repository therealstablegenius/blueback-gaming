// Homes for sale: a real run of the importer on a pretend drop, then the feed, the list, the signs' places and the route.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {homesFeed} from './src/homes.ts';
import {GRID} from './src/kc-tiles.ts';
const dir = mkdtempSync(join(tmpdir(), 'homes-')); process.on('exit', () => rmSync(dir, {recursive: true, force: true}));
writeFileSync(join(dir, 'core.mjs'), readFileSync('axiom0-casino/floor/homes-core.js')); const H = await import(pathToFileURL(join(dir, 'core.mjs')).href);
const py = (code) => execFileSync('python3', ['-c', `import sys; sys.dont_write_bytecode = True; sys.path.insert(0, 'tools/homes'); import make_sample as m, ingest_bundle as g\n${code}`], {encoding: 'utf8'});
const at = (n) => join(dir, n), ingest = (...a) => spawnSync('python3', ['-B', 'tools/homes/ingest_bundle.py', ...a], {encoding: 'utf8'});
py(`m.build(${JSON.stringify(at('a.zip'))}); m.build(${JSON.stringify(at('b.zip'))}, rows=m.R[:1]); m.build(${JSON.stringify(at('no.zip'))}, permitted=False)`);
const first = ingest(at('a.zip'), at('x.db'), at('x.geojson'), '--feed', at('homes.json')), raw = readFileSync(at('homes.json'), 'utf8'), feed = H.readFeed(JSON.parse(raw));

test('importer: only homes for sale, bad rows named, parcels joined, no unsafe or unlicensed links', () => {
  assert.equal(first.status, 0, first.stderr); assert.match(first.stdout, /\[skip\] line \d+: no lat\/lng \(SAMPLE 100 Nowhere St\)/); assert.equal(feed.homes.length, 4); assert.ok(!raw.includes('2720 Montgall'), 'sold');
  const a = feed.homes.find((h) => h.id === 'S-1'), b = feed.homes.find((h) => h.id === 'S-2'), c = feed.homes.find((h) => h.id === 'S-3'), d = feed.homes.find((h) => h.id === 'S-6');
  assert.equal(a.price, 185000); assert.equal(a.zoning, 'R-1.5', '29-440-01 is 2944001'); assert.equal(a.tour, 'https://example.com/tour'); assert.equal(a.model, '');
  assert.equal(b.address, 'SAMPLE 2715 Prospect Ave, rear house', 'a line break inside a quoted cell'); assert.equal(c.tour, '', 'no license, no link'); assert.equal(d.price, null); assert.ok(d.approx && !a.approx, 'a 0.55 match gets no sign'); assert.equal(H.place(d), 'Unit 2B, ZIP 64108-1234'); assert.match(first.stdout, /a mail drop, not a building \(PO Box 44\)/);
  assert.deepEqual(H.specs(a), [[3, 'Beds'], [1.5, 'Baths'], ['1,420', 'Sq ft'], [2, 'Floors']]); assert.deepEqual(H.lines(a)[0], ['Price per sq ft', '$130']); assert.deepEqual(H.specs(d), []); assert.equal(H.money(d.price), 'Price not listed');
  assert.ok(!/owner|parcel|2944001/i.test(raw)); assert.equal(JSON.parse(readFileSync(at('x.geojson'), 'utf8')).features.find((f) => f.id === 'S-1').geometry.type, 'Polygon');
});
test('importer: a home missing from the next drop comes down, unless the drop is partial; no permission, no feed', () => {
  assert.match(ingest(at('b.zip'), at('x.db'), at('x.geojson'), '--partial').stdout, /exported 4 homes/); assert.match(ingest(at('b.zip'), at('x.db'), at('x.geojson')).stdout, /taken down=4\).*exported 1 homes/s);
  const no = ingest(at('no.zip'), at('y.db'), at('y.geojson'), '--feed', at('no.json')); assert.notEqual(no.status, 0); assert.match(no.stderr, /No feed written/); assert.throws(() => readFileSync(at('no.json')));
  const kc = JSON.parse(py('import json; print(json.dumps(g.KC))')); for (const [a, b] of [[kc.south, GRID.lat0], [kc.west, GRID.lon0], [kc.north, GRID.lat0 + GRID.rows * GRID.dLat], [kc.east, GRID.lon0 + GRID.cols * GRID.dLon]]) assert.ok(Math.abs(a - b) < 1e-9);
});
test('records: matched by parcel, address and shared book and page; only checked, current, public layers leave the database', () => {
  const a = feed.homes.find((h) => h.id === 'S-1'); assert.deepEqual(a.notes.map((n) => n.layer), ['Flood zone', 'Recorded easement', 'Historic district', 'Plat']); assert.match(H.noted(a.notes[2]), /^Historic district: .* \(Sample preservation office, 2026-03-01\)$/);
  assert.ok(feed.homes.filter((h) => h.id !== 'S-1').every((h) => !h.notes.length), 'the hole in the flood zone counts as outside'); assert.match(first.stdout, /overlays=1/); assert.match(first.stdout, /unknown layer 'gossip'/); assert.match(first.stdout, /records=6/);
  for (const w of ['estate matter', 'unchecked scan', 'ended abatement']) assert.ok(!raw.includes(w), w); assert.ok(!readFileSync(at('x.geojson'), 'utf8').includes('estate matter'));
  assert.equal(py('print(sorted(set(g.PUBLIC_LAYERS) & g.PRIVATE_LAYERS))').trim(), '[]');
});
test('pins: a correction survives the next drop and is logged; bad ones are refused', () => {
  const pin = (...a) => spawnSync('python3', ['-B', 'tools/homes/pin.py', at('p.db'), ...a], {encoding: 'utf8'}), again = () => { const r = ingest(at('a.zip'), at('p.db'), at('p.geojson'), '--feed', at('p.json')); assert.equal(r.status, 0, r.stderr); return H.readFeed(JSON.parse(readFileSync(at('p.json'), 'utf8'))).homes.find((h) => h.id === 'S-6'); };
  assert.ok(again().approx); assert.equal(pin('S-6', '39.0915', '-94.5631', '--by', 'Howard').status, 0); const h = again(); assert.deepEqual([h.lat, h.lon, h.approx], [39.0915, -94.5631, false]);
  for (const bad of [['S-6', '51.5', '-0.1', '--by', 'H'], ['nope', '39.09', '-94.56', '--by', 'H'], ['S-6', '39.09', '-94.56']]) assert.notEqual(pin(...bad).status, 0); assert.equal(pin('S-6', '--remove', '--by', 'Howard').status, 0); assert.ok(again().approx);
  assert.equal(py(`import sqlite3; print([r for r in sqlite3.connect(${JSON.stringify(at('p.db'))}).execute('select actor, action from audit_log')])`).trim(), "[('Howard', 'CREATE_PIN'), ('Howard', 'DELETE_PIN')]");
});
const pillow = spawnSync('python3', ['-c', 'import PIL']).status === 0;
test('photos: front first, camera data gone, only with permission, served from this site by fingerprint', {skip: !pillow && 'needs Pillow'}, async () => {
  py(`m.build(${JSON.stringify(at('ph.zip'))}, photos=True); m.build(${JSON.stringify(at('ph0.zip'))}, photos=True, photos_ok=False); m.build(${JSON.stringify(at('ph1.zip'))}, rows=m.R[:1])`);
  const run = (z) => { const r = ingest(at(z), at('ph.db'), at('ph.geojson'), '--feed', at('ph.json')); assert.equal(r.status, 0, r.stderr); return [r.stdout, H.readFeed(JSON.parse(readFileSync(at('ph.json'), 'utf8')))]; };
  const [log, f] = run('ph.zip'), a = f.homes.find((h) => h.id === 'S-1'), c = f.homes.find((h) => h.id === 'S-3'); assert.equal(a.photos.length, 5); assert.deepEqual(a.labels, ['Front', 'Side yard', 'Living room', 'Kitchen', 'Rear']); assert.deepEqual(a.rooms.map((r) => r.label), ['Living room', 'Kitchen'], 'yards are not rooms');
  const rgb = (n) => [n >> 16, (n >> 8) & 255, n & 255], close = (n, want) => rgb(n).every((v, i) => Math.abs(v - want[i]) < 20); assert.ok(close(a.look[0], [196, 160, 112]) && close(a.look[1], [70, 62, 60]), 'wall and roof colors from the photo: ' + a.look.map((n) => n.toString(16))); assert.equal(c.photos.length, 0, 'a broken file is skipped'); assert.match(log, /photos\/gone: no such listing/);
  const up = JSON.parse(readFileSync(at('ph-photos-001.json'), 'utf8')); assert.equal(up.length, 6); assert.equal(up[0].key.length, 30); assert.ok(up.every((q) => q.base64 && q.expiration_ttl === 2592000));
  const store = {get: async (k, t) => { const q = up.find((v) => v.key === k); return q && t === 'arrayBuffer' ? Buffer.from(q.value, 'base64') : null; }}, get = (n) => homesFeed(new Request('https://x.test/api/homes/photo/' + n), store);
  const one = await get(a.photos[0] + '.webp'), bytes = Buffer.from(await one.arrayBuffer()); assert.equal(one.headers.get('Content-Type'), 'image/webp'); assert.equal(bytes.toString('latin1', 8, 12), 'WEBP'); assert.ok(!bytes.includes('SECRET-CAMERA')); assert.ok(bytes.length < 200000);
  for (const bad of ['feed', '../feed', 'f'.repeat(24) + '.webp', a.photos[0]]) assert.equal((await get(bad)).status, 404, bad);
  const [held, g] = run('ph0.zip'); assert.match(held, /Photos held back/); assert.ok(g.homes.every((h) => !h.photos.length)); run('ph1.zip'); assert.equal(py(`import sqlite3; print(sqlite3.connect(${JSON.stringify(at('ph.db'))}).execute("select count(distinct listing_key) from photos").fetchone()[0])`).trim(), '1', 'a home taken down loses its photos');
});
test('a real MLS export: standard column names, and the pictures attached to each address', {skip: !pillow && 'needs Pillow'}, () => {
  const out = JSON.parse(py(`import json, zipfile, csv, io, sys, contextlib, tempfile, pathlib
d = pathlib.Path(tempfile.mkdtemp()); asked = []
def fake(url):
    asked.append(url)
    if 'gone' in url: raise OSError('no')
    return m.picture(url[-5:], (196, 160, 112)) if 'front' in url else m.interior(url[-5:], (222, 208, 184), (150, 108, 70))
g.download_photo = fake
H = 'ListingKey ListingId StandardStatus ListPrice BedroomsTotal BathroomsTotalInteger LivingArea UnparsedAddress StreetNumber StreetName StreetSuffix PostalCode Latitude Longitude ListOfficeName InternetEntireListingDisplayYN Media photos'.split()
media = json.dumps([{'Order': 2, 'MediaURL': 'https://x.test/kitchen', 'ShortDescription': 'Kitchen', 'MediaCategory': 'Photo'}, {'Order': 1, 'MediaURL': 'https://x.test/front', 'ShortDescription': 'Front of house'}, {'Order': 3, 'MediaURL': 'https://x.test/v', 'MediaCategory': 'Video'}])
rows = [H, ['K1', 'M1', 'Active', 185000, 3, 2, 1420, 'SAMPLE 2701 Prospect Ave', '', '', '', '64128', 39.07677, -94.55227, 'Sample Realty', 'true', media, ''],
        ['K2', 'M2', 'Active', 90000, 2, 1, 900, '', '2715', 'SAMPLE Prospect', 'Ave', '64128', 39.0764, -94.5523, 'Sample Realty', '', '', 'https://x.test/front2, https://x.test/gone|https://x.test/den'],
        ['K3', 'M3', 'Active', 90000, 2, 1, 900, 'SAMPLE 1 Hidden St', '', '', '', '64128', 39.0764, -94.5523, 'Sample Realty', 'N', '', 'https://x.test/hidden'],
        ['K4', 'M4', 'Closed', 90000, 2, 1, 900, 'SAMPLE 2 Sold St', '', '', '', '64128', 39.0764, -94.5523, 'Sample Realty', '', '', 'https://x.test/sold'], ['K5', 'M5', 'Active', 1, '', '', '', 'SAMPLE 3 Media St', '', '', '', '64128', 39.0764, -94.5523, '', '', '', '']]
with zipfile.ZipFile(d / 'z.zip', 'w') as z:
    z.writestr('listings.csv', m.table(rows)); z.writestr('media.csv', m.table([['ResourceRecordID', 'MediaURL', 'Order'], ['M5', 'https://x.test/front5', 1], ['nobody', 'https://x.test/x', 1]]))
    z.writestr('manifest.json', json.dumps({'display': {'permitted': True, 'photos_permitted': True, 'broker': 'Sample Realty', 'credit': 'SAMPLE'}}))
sys.argv = ['x', str(d / 'z.zip'), str(d / 'r.db'), str(d / 'g.json'), '--feed', str(d / 'f.json')]
with contextlib.redirect_stdout(io.StringIO()): g.main()
bad = 0
for u in ('http://example.com/a', 'https://127.0.0.1/a', 'https://10.0.0.5/a', 'https://169.254.169.254/latest', 'https://localhost/a', 'https://u:p@example.com/a', 'file:///etc/passwd'):
    try: g.PublicOnly.check(u)
    except Exception: bad += 1
print(json.dumps({'feed': json.loads((d / 'f.json').read_text()), 'asked': sorted(asked), 'bad': bad}))`)), f = H.readFeed(out.feed), by = Object.fromEntries(f.homes.map((h) => [h.id, h]));
  assert.deepEqual(Object.keys(by).sort(), ['K1', 'K2', 'K5'], 'sold and hidden homes stay out'); assert.equal(by.K1.price, 185000); assert.equal(by.K1.office, 'Sample Realty'); assert.equal(by.K2.address, '2715 SAMPLE Prospect Ave');
  assert.deepEqual(by.K1.labels, ['Front of house', 'Kitchen']); assert.deepEqual(by.K1.rooms.map((q) => q.label), ['Kitchen']); assert.equal(by.K2.photos.length, 2, 'a dead link is skipped'); assert.equal(by.K5.photos.length, 1, 'found by MLS number');
  assert.deepEqual(out.asked, ['den', 'front', 'front2', 'front5', 'gone', 'kitchen'].map((n) => 'https://x.test/' + n), 'nothing fetched for sold or hidden homes, or videos'); assert.equal(out.bad, 7, 'links cannot reach private machines');
});
test('photos on the house: the street wall is chosen, the picture keeps its proportions', async () => {
  writeFileSync(join(dir, 'ph.mjs'), readFileSync('axiom0-casino/floor/homes-photos.js', 'utf8').replace(/^import \* as THREE.*$/m, '').replace('./homes-core.js', './core.mjs')); const P = await import(pathToFileURL(join(dir, 'ph.mjs')).href);
  const house = [[0, 0], [10, 0], [10, 14], [0, 14]].map(([x, z]) => ({x, z})); for (const pts of [house, [...house].reverse()]) { const w = P.frontWall(pts, {x: 5, z: -12}); assert.deepEqual([w.x, w.z, Math.round(w.nz), w.len], [5, 0, -1, 10]); }
  for (const [wall, tall, asp] of [[10, 6, 1.5], [6, 9, 0.75], [40, 5, 1.78]]) { const f = P.fitPhoto(wall, tall, asp); assert.ok(Math.abs(f.w / f.h - asp) < 1e-9); assert.ok(f.h <= Math.max(2.6, tall * 1.3) + 1e-9); } assert.equal(P.nearness(100), 0); assert.equal(P.nearness(10), 1);
});
test('inside: the picture is exact from the doorway, every wall is out of reach, and an old house keeps its colors', async () => {
  writeFileSync(join(dir, 'tour.mjs'), readFileSync('axiom0-casino/floor/homes-tour.js', 'utf8').replace(/^import .*$/gm, '')); const R = await import(pathToFileURL(join(dir, 'tour.mjs')).href), l = R.lens(1.5);
  assert.deepEqual(R.seen(0, R.ROOM.eye, -5, l), {u: 0.5, v: 0.5}); for (const z of [-1, -3, -5]) { const q = R.seen(-z * l.x, R.ROOM.eye - z * l.y, z, l); assert.ok(Math.abs(q.u - 1) < 1e-9 && Math.abs(q.v - 1) < 1e-9); } assert.equal(R.seen(0, 1, 1, l), null, 'nothing behind the camera');
  for (const [x, z] of [[99, 99], [-99, -99]]) { const p = R.step(x, z); assert.ok(Math.abs(p.x) < R.ROOM.w / 2 - 0.5 && p.z > -R.ROOM.back + 1 && p.z < R.ROOM.front - 0.5); }
  writeFileSync(join(dir, 'grid.mjs'), readFileSync('axiom0-casino/floor/kc-grid.js', 'utf8')); const G = await import(pathToFileURL(join(dir, 'grid.mjs')).href), b = {pts: [[0, 0], [9, 0], [9, 12], [0, 12]].map(([x, z]) => ({x, z})), kind: 1, h: 7}, tile = (look) => ({origin: {x: 0, z: 0}, streets: [], addresses: [], buildings: [look ? {...b, look} : b]}), make = (t) => G.buildGeometry(t, {triangulate: (p) => p.slice(2).map((_, i) => [0, i + 1, i + 2])}).layers;
  const painted = make(tile({wall: 0x3366cc, roof: 0xaa2211})), plain = make(tile()); assert.ok(painted.siding.pos.length > 0); assert.notDeepEqual(painted.roof.col, plain.roof.col); assert.deepEqual(make(tile({wall: null, roof: null})), plain);
});
test('nearby and the drive to work: closest of each kind, sensible times, honest limits', async () => {
  writeFileSync(join(dir, 'com.mjs'), readFileSync('axiom0-casino/floor/homes-commute.js')); const W = await import(pathToFileURL(join(dir, 'com.mjs')).href), a = feed.homes.find((h) => h.id === 'S-1');
  assert.deepEqual(a.nearby.map((n) => [n.kind, n.name]), [['Groceries', 'SAMPLE Market'], ['Shopping', 'SAMPLE Shopping Center'], ['Public school', 'SAMPLE Elementary School'], ['Hospital', 'SAMPLE Hospital']]); assert.match(first.stdout, /places.csv line \d+: needs a kind/);
  assert.ok(Math.abs(W.line({lat: 39.0835, lon: -94.5522}, a) - a.nearby[0].straight) < 0.01, 'the importer and the page measure alike');
  let last = 0; for (let m = 0; m < 40; m += 0.25) { const d = W.drive(m), r = W.drive(m, true); assert.ok(d.minutes >= last && r.minutes >= d.minutes); last = d.minutes; } assert.equal(W.drive(0).minutes, 1); assert.ok(W.drive(10).minutes > 16 && W.drive(10).minutes < 26, 'ten miles: ' + W.drive(10).minutes);
  const c = W.cost({miles: 10, minutes: 20}, {days: 5, mpg: 25, gas: 3}); assert.equal(c.month, 48); assert.equal(c.hours, 160); assert.deepEqual(W.clean({days: 99, mpg: 0, gas: 'x', work: {label: 1}}), {work: null, days: 7, mpg: 5, gas: 3, rush: true});
  const work = {lat: 39.0912, lon: -94.5634}; assert.equal(H.list(feed.homes, {sort: 'work', work})[0].id, 'S-6');
  const got = JSON.parse(py(`import json, places as p
pages = [{'features': [{'attributes': {'NAME': 'TRUMAN HOSPITAL', 'STATUS': 'OPEN'}, 'geometry': {'x': -94.5, 'y': 39}}, {'attributes': {'NAME': 'Old', 'STATUS': 'CLOSED'}, 'geometry': {'x': -94.5, 'y': 39}}], 'exceededTransferLimit': True}, {'features': [{'attributes': {'NAME': 'Second', 'STATUS': 'OPEN'}, 'geometry': {'x': -94.6, 'y': 39.1}}]}]
print(json.dumps(p.fetch('hospital', lambda u: pages.pop(0))))`)); assert.deepEqual(got, [['hospital', 'Truman Hospital', 39, -94.5], ['hospital', 'Second', 39.1, -94.6]]);
});
test('the full sheet: every public detail, grouped, and nothing private from the export', () => {
  const a = feed.homes.find((h) => h.id === 'S-1'), g = Object.fromEntries(H.buffet(a).map(([k, rows]) => [k, Object.fromEntries(rows)]));
  assert.deepEqual(Object.keys(g), ['The home', 'Inside', 'Outside', 'Costs and history']); assert.equal(g['The home'].Built, '1924'); assert.equal(g.Outside.Lot, '5,227 sq ft'); assert.equal(g.Inside.Heating, 'Forced Air, Natural Gas'); assert.equal(g['Costs and history']['Property tax a year'], '$1,840'); assert.equal(g['Costs and history'].Listed, 'December 10, 2026'); assert.match(a.details.description, /^SAMPLE description/);
  for (const file of [raw, readFileSync(at('x.geojson'), 'utf8')]) assert.doesNotMatch(file, /PRIVATE-NOTE|OWNER-NAME|LOCKBOX/); assert.deepEqual(H.buffet(feed.homes.find((h) => h.id === 'S-3')), []);
});
test('list: house by house down the block, search, price and beds', () => {
  assert.deepEqual(H.list(feed.homes).map((h) => h.id), ['S-3', 'S-1', 'S-2', 'S-6']); assert.deepEqual(H.list(feed.homes, {q: 'prospect 64128'}).length, 2); assert.deepEqual(H.list(feed.homes, {max: 200000}).map((h) => h.id), ['S-1', 'S-2']); assert.equal(H.list(feed.homes, {beds: 4}).length, 1);
  assert.deepEqual(H.list(feed.homes, {sort: 'low'}).map((h) => h.id), ['S-2', 'S-1', 'S-3', 'S-6'], 'no price goes last'); assert.equal(H.list(feed.homes, {sort: 'near', from: {lat: 39.0912, lon: -94.5634}})[0].id, 'S-6'); assert.equal(H.short(1250000), '$1.25M'); assert.equal(H.short(185000), '$185K');
});
test('nearby finds what a full search finds in a big market, and signs stand beside the road', () => {
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, many = Array.from({length: 12000}, (_, i) => ({id: i, x: r() * 38000 - 19000, z: r() * 64000 - 32000})), ix = new H.Nearby(many);
  for (let i = 0; i < 40; i++) { const x = r() * 30000 - 15000, z = r() * 50000 - 25000; assert.deepEqual(ix.near(x, z, 380).map((h) => h.id).sort(), many.filter((h) => Math.hypot(h.x - x, h.z - z) < 380).map((h) => h.id).sort()); }
  const p = H.signSpot({x: 0, z: 20}, {x: 0, z: 0, d: 20, width: 10}); assert.ok(p.z > 5 && p.z < 12); assert.ok(Math.abs(Math.sin(p.yaw)) < 1e-9 && Math.cos(p.yaw) < 0, 'faces the street');
});
test('route: empty without a store, one read per five minutes, trouble says so', async () => {
  const get = (o) => new Request('https://x.test/api/homes', o), none = await homesFeed(get()); assert.deepEqual((await none.json()).homes, []);
  let reads = 0; const saved = new Map(), cache = {match: async (k) => saved.get(k)?.clone(), put: async (k, v) => { saved.set(k, v); }}, store = {get: async () => { reads++; return raw; }};
  for (let i = 0; i < 3; i++) assert.equal(H.readFeed(await (await homesFeed(get(), store, {cache})).json()).homes.length, 4); assert.equal(reads, 1);
  assert.equal((await homesFeed(get(), {get: async () => { throw Error('down'); }})).status, 503); assert.equal((await homesFeed(get({method: 'POST'}), store)).status, 405);
  const bad = await H.loadHomes(async () => new Response('no', {status: 503})); assert.equal(bad.failed, true); assert.equal(bad.homes.length, 0);
});
test('the hourly worker: good drops go up, bad ones never do, a dead source comes down by itself', {skip: !pillow && 'needs Pillow'}, () => {
  const r = spawnSync('python3', ['-B', 'tools/homes/test_worker.py'], {encoding: 'utf8'}); assert.equal(r.status, 0, r.stderr); assert.match(r.stderr, /Ran 5 tests/);
  const y = readFileSync('.github/workflows/homes-worker.yml', 'utf8'); assert.match(y, /contents: read/); assert.doesNotMatch(y, /contents: write|git push|wrangler deploy/);
});
