// Test data for the Kansas City map (never shipped). REAL: the records the three federal services returned for
// 27th & Prospect on 2026-12-22. MADE UP: a plain grid of streets, houses and numbers everywhere else, only so tests can load a whole neighbourhood offline.
const P = (s) => s.split(' ').map((v) => v.split(',').map((n, i) => (i ? 39 : -94) + (i ? 1 : -1) * n / 1e6));
export const REAL = {
  box: [-94.5535, 39.076, -94.5515, 39.0775],
  streets: [['Prospect Ave', '1106087449270', P('552265,81804 552315,80722 552398,78906 552480,77094 552531,76017 552567,75284 552586,74891 552639,73808 552654,73503 552693,72755')],
    ['Lockridge Ave', '110381520401', P('552531,76017 549043,75883 546826,75793')], ['E 27th St', '1108310724208', P('558240,77294 557101,77256 555946,77217 554789,77177 553630,77135 552480,77094 551273,77050 550159,77008 548990,76964 548359,76941')],
    ['Montgall Ave', '110381517180', P('551111,80685 551204,78868 551273,77050')]],
  buildings: [['Residential', 'Multi - Family Dwelling', 4.32, '551682,76516 551685,76441 551891,76446 551888,76521 551682,76516'], ['Commercial', 'Retail Trade', 4.2, '552000,77444 551999,77182 552163,77178 552161,77397 552198,77393 552199,77443 552000,77444'],
    ['Residential', 'Multi - Family Dwelling', 7.54, '551877,76746 551982,76745 551985,76851 551880,76853 551877,76746'], ['Residential', 'Multi - Family Dwelling', 8.07, '551895,76297 551898,76187 552021,76189 552018,76299 551895,76297'],
    ['Residential', 'Multi - Family Dwelling', 8.54, '552065,76285 552068,76195 552193,76197 552191,76287 552065,76285'], ['Residential', 'Multi - Family Dwelling', 7.56, '551700,76174 551814,76172 551817,76302 551702,76303 551700,76174'],
    ['Residential', 'Multi - Family Dwelling', 6.37, '551747,76746 551848,76745 551850,76850 551750,76851 551747,76746'], ['Commercial', 'Entertainment and Recreation', null, '553181,76810 552670,76797 552679,76588 552783,76590 552787,76496 553099,76504 553095,76591 553190,76594 553181,76810'],
    ['Residential', 'Unclassified', 5.78, '551742,77218 551837,77216 551840,77321 551744,77323 551742,77218'], ['Commercial', 'Entertainment and Recreation', 4.36, '552241,76681 552362,76675 552352,76948 552326,76982 552230,76983 552241,76681'],
    ['Residential', 'Multi - Family Dwelling', 7.04, '551612,76739 551722,76737 551724,76841 551615,76842 551612,76739'], ['Residential', 'Multi - Family Dwelling', 7.92, '551533,76168 551656,76166 551659,76289 551536,76291 551533,76168'],
    ['Government', 'Emergency Response', 7.17, '553342,77362 553343,77259 553477,77260 553476,77362 553342,77362'], ['Residential', 'Unclassified', 7.18, '552001,76744 552113,76743 552115,76853 552003,76855 552001,76744']].map(([a, b, h, r]) => [a, b, h, P(r)]),
  addresses: [[2701, null, 'PROSPECT', 'Avenue', 552274, 76773], [2705, null, 'PROSPECT', 'Avenue', 552274, 76773], [2717, null, 'PROSPECT', 'Avenue', 552324, 76495], [2718, null, 'PROSPECT', 'Avenue', 552886, 76222], [2700, null, 'PROSPECT', 'Avenue', 552886, 76222], [2604, null, 'LOCKRIDGE', 'Street', 552157, 76324],
    [2610, null, 'LOCKRIDGE', 'Street', 551979, 76318], [2614, null, 'LOCKRIDGE', 'Street', 551801, 76313], [2611, 'East', '27TH', 'Street', 551962, 76766], [2610, 'East', '27TH', 'Street', 551776, 77264], [2615, 'East', '27TH', 'Street', 551830, 76762], [2606, 'East', '27TH', 'Street', 552171, 77329], [2638, null, 'MONTGALL', 'Avenue', 551776, 77480]].map(([n, d, s, t, x, y]) => [n, d, s, t, -94 - x / 1e6, 39 + y / 1e6]),
};
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], cover = (p) => [Math.min(...p.map((v) => v[0])), Math.min(...p.map((v) => v[1])), Math.max(...p.map((v) => v[0])), Math.max(...p.map((v) => v[1]))];
const DX = 0.00125, DY = 0.0018, OX = -94.784, OY = 38.82, r = (i, j, k = 0) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s); };
function made(kind, b) {
  const out = [], i0 = Math.floor((b[0] - OX) / DX), i1 = Math.ceil((b[2] - OX) / DX), j0 = Math.floor((b[1] - OY) / DY), j1 = Math.ceil((b[3] - OY) / DY), real = (x, y) => hit([x - 2e-4, y - 2e-4, x + 2e-4, y + 2e-4], [-94.5545, 39.0745, -94.5503, 39.0785]);
  if (kind === 'streets') { // whole lines, as the Census sends them
    for (let i = i0; i <= i1; i++) { const x = OX + i * DX, p = []; for (let j = j0 - 1; j <= j1 + 1; j++) if (!real(x, OY + j * DY)) p.push([x, OY + j * DY]); if (p.length > 1) out.push(['Test ' + i + (i % 6 ? ' Ave' : ' Blvd'), 'v' + i, p]); }
    for (let j = j0; j <= j1; j++) { const y = OY + j * DY, p = []; for (let i = i0 - 1; i <= i1 + 1; i++) if (!real(OX + i * DX, y)) p.push([OX + i * DX, y]); if (p.length > 1) out.push(['E ' + j + 'th St', 'h' + j, p]); }
  } else for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) for (let k = 0; k < 8; k++) {
    const east = k > 3, cx = OX + (i + (east ? 0.72 : 0.28)) * DX, cy = OY + (j + 0.17 + (k % 4) * 0.215) * DY; if (real(cx, cy) || r(i, j, k) < 0.12) continue;
    if (kind === 'buildings') { const tall = Math.hypot(cx + 94.58, cy - 39.1) < 0.006 && r(i, j) > 0.5, w = 0.00006 + r(i, j, k + 9) * 0.00003, h = 0.00004 + r(i, j, k + 20) * 0.00002, box = [[cx - w, cy - h], [cx - w, cy + h], [cx + w, cy + h], [cx + w, cy - h], [cx - w, cy - h]]; out.push([tall ? 'Commercial' : 'Residential', tall ? 'Business' : 'Single Family Dwelling', tall ? 30 + r(i, j, 3) * 90 : 4.5 + r(i, j, k + 5) * 4, box]); }
    else out.push([(j + 1) * 100 + k * 6 + (east ? 1 : 0), null, 'TEST ' + (i + (east ? 1 : 0)), (i + (east ? 1 : 0)) % 6 ? 'Avenue' : 'Boulevard', cx, cy]);
  }
  return out;
}
export const asked = [];
/** Stands in for fetch() to the federal services. fail: names of sources to take down. */
export function fakeSources({ fail = [], onlyReal = false } = {}) {
  return async (url) => {
    asked.push(url); const u = new URL(url), kind = /Transportation/.test(url) ? 'streets' : /USA_Structures/.test(url) ? 'buildings' : /Address_Database/.test(url) ? 'addresses' : /Hydro/.test(url) ? 'water' : 'geocoder';
    const send = (d, s = 200) => new Response(JSON.stringify(d), { status: s }); if (fail.includes(kind)) return send({}, 503);
    if (kind === 'geocoder') return send({ result: { addressMatches: /^414 E 12th/i.test(u.searchParams.get('address')) ? [{ matchedAddress: '414 E 12TH ST, KANSAS CITY, MO, 64106', coordinates: { x: -94.57831661036, y: 39.099814257695 } }, { matchedAddress: '414 E 12TH ST, KANSAS CITY, KS, 1', coordinates: { x: -95.9, y: 39.09 } }] : /^2701 Prospect/i.test(u.searchParams.get('address')) ? [{ matchedAddress: '2701 PROSPECT AVE, KANSAS CITY, MO, 64128', coordinates: { x: -94.5524, y: 39.07685 } }] : [] } });
    const b = u.searchParams.get('geometry').split(',').map(Number);
    if (kind === 'water') { // one test river across the middle of every square: areal outline on /1/, centre line on /0/
      const mid = (b[1] + b[3]) / 2, d = (b[3] - b[1]) * 0.06;
      if (/\/1\//.test(u.pathname)) return send({ features: [{ attributes: { NAME: 'Test River', OID: 'tw1', MTFCC: 'H3010' }, geometry: { rings: [[[b[0] - 0.01, mid - d], [b[2] + 0.01, mid - d], [b[2] + 0.01, mid + d], [b[0] - 0.01, mid + d], [b[0] - 0.01, mid - d]]] } }] });
      return send({ features: [{ attributes: { NAME: 'Test River', OID: 'tw2', MTFCC: 'H3010' }, geometry: { paths: [[[b[0] - 0.01, mid], [b[2] + 0.01, mid]]] } }] });
    }
    if (kind === 'streets') { if (!/\/8\//.test(u.pathname)) return send({ features: [] }); const names = /IN \('(.*?)','(.*?)'\)/.exec(u.searchParams.get('where')); const all = names ? REAL.streets : REAL.streets.concat(onlyReal ? [] : made(kind, b));
      return send({ features: all.filter((s) => names ? names.slice(1).includes(s[0].replace(/^E /, '').replace(/ \w+$/, '').toUpperCase()) : hit(cover(s[2]), b)).map(([NAME, OID, p]) => ({ attributes: { NAME, OID, MTFCC: 'S1400', BASENAME: NAME.replace(/^E /, '').replace(/ \w+$/, '') }, geometry: { paths: [p] } })) }); }
    if (kind === 'buildings') return send({ features: REAL.buildings.concat(onlyReal ? [] : made(kind, b)).filter((s) => hit(cover(s[3]), b)).map(([OCC_CLS, PRIM_OCC, HEIGHT, p]) => ({ attributes: { OCC_CLS, PRIM_OCC, HEIGHT }, geometry: { rings: [p] } })) });
    return send({ features: REAL.addresses.concat(onlyReal ? [] : made(kind, b)).filter((a) => a[4] >= b[0] && a[4] <= b[2] && a[5] >= b[1] && a[5] <= b[3]).map(([Add_Number, St_PreDir, St_Name, St_PosTyp, x, y]) => ({ attributes: { Add_Number, AddNum_Suf: null, St_PreDir, St_Name, St_PosTyp, Zip_Code: '64128' }, geometry: { x, y } })) });
  };
}
