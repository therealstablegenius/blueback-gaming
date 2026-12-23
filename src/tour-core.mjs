/**
 * The history bus: one timetable for the whole world. A bus leaves every hour on the hour, takes on riders for the ten minutes before (DOORS),
 * can be booked AHEAD hours in advance, and runs the same loop on real streets.
 * Where it is depends only on when it left, so every rider's screen and the server agree without sending the bus's position.
 * Used by the server (src/tour-hub.ts) and the game (kc-tour.js). Route: OSRM, on OpenStreetMap data (ODbL).
 */
export const EVERY = 3_600_000, DOORS = 600_000, AHEAD = 24, SEATS = 25, SPEED = 24, PULL = 2.4, DWELL = 46_000, FARE = 25;
export const PATH = 'y}pmFhuh`Qs@RA?CAOcAYeBVKTGLEBA@ABOHDB?B@BABABE@C@EJa@?E@OnADv@Dl@BfAFb@BD@H?H?FCLEBT@P@F@X?J?X?J?D?RBVF\\L\\HNHNJ\\RpAFb@^BL?D@VN|@t@\\VNLz@l@{@m@OM]W}@u@WOEAM?_@CFb@Fh@Ft@JdA?L?bA@j@?h@?xABd@DbABf@BdA?\\?ZEnE?D?TChA?b@Z@fBDT?f@@X@N?A`@CdBA~@Ab@?\\CpC?p@L@zCFV@RBHBB@NH\\P\\RNFPDPDVB`@Ab@Q~Ay@r@MtAB|@@BmA@uA@]N@`@@x@Dv@Aj@Cl@Ib@Kt@Wn@]l@]h@k@BEb@i@b@c@j@e@l@Yj@Sd@Ih@Cn@@j@Hh@@n@Ip@Of@CZEBHDFFBD?HEBEBK?IAIEGEAPsBB_@b@QX[NUb@w@fAyBHKb@i@NIHGHGJEjCq@LGv@]ZI^Et@AdCCnBA|@Cb@A~@CV?J~@TdBThBBL?dAAJALE^T@L?fCFL?T@DBF@DBB?T?L@H?BAHEV@d@@tABfBD`@@v@Bl@@T@V@pABV@`ABHBF@V@L@N?X@FADCf@@N@~@@xADX@Z@fBDp@@@@BBD@X@BABCF?T@z@@d@@R@b@@F@HBH?H?J@DADCJ@@?\\@T?f@@R@L?DDB@J?F?F?FE\\@D?Z@nBDp@@P?N@t@Bd@@^@f@@L?b@@zADT@j@@N@N?HDD@N@L?F?F?FADCX@AVVp@??Zx@Rj@Rh@DN~@q@pAaAJIEMcAoCM[LIp@g@TOHGL@bAs@FE`@[DODCBChA{@PM`@Yn@c@v@g@x@c@`@Ql@On@IhBKT?T?~@@X?dCNjBX|Dz@XF~@Jt@BZAb@AD?jAMf@K~@Ql@M`B]BAt@OdB_@HAh@IpAZHBHDFDFFFDDHCfC?RAXEvDAl@?TPALAf@Ib@IFAAMEe@Dd@@LG@c@Hg@HM@?O@o@F_E?[@YBsDAI?GAECG@[BkB@gA?G?S@g@?C?K@K?C@sA@k@?S?O@S@iA@sAD{E?MD[?M@M@M?G@_@?]?OB_A?O?E@S?W@eBF_F@uBB}ABoB@e@AOA[?O?GD_DFyDBC@G?Q?G?ECEFeFDwD@k@BEBE?E?QAEAE@_@@Y?S?M?cA@[?a@@G@eA?]?EB{ADaDBeABqB?K?sADK@M?MCk@?OIgBAUCu@AQOcDMkAGk@Ks@UaAEQQo@y@{AWm@IM}AmCi@gA[gAWkAOyA?eABa@?C?CHs@Fm@Je@Lm@F]\\yApA{Fc@NoAf@{LvEmAj@aBf@eDj@aBNaFTwFI{_@y@cZwAwVu@{Ta@sI]YCkEAuE^{Fz@eGvAeB^aQxDu@P{A\\_KxB}Aj@m@V_Bv@qBhA]Xi@`@gA`@}ArAkBfBQRs@x@QNIFKFIDKBA@MBM?a@@yCo@kAUsAUq@QYISEyBc@MFoH{AmAYo@Oc@EsCCI?K?eACy@Ce@AC?iACM?A]?m@BuB?M@Q?QBoB@oA?O?M@MD_E?Q?OHsE@q@DyDF_F@a@@{ABeA?O?S@S?G@cBO?OA_@AAbA?V@DX@BC@}AN@N?BeBBkCBwAFeF@iC@cA@]S?w@CQ?]AkBCI?e@Aa@?wAEm@AG?O?cEM}ACE?QAY?y@Ca@AQ?c@AI?a@AMAc@?iCEg@C_@?k@Ac@AeDG]AYAY?QAW?[AaCEu@A{BEK?g@Ci@AmACK?KA{CEO?MAq@AS?a@A]?YAY?SAsDIM?cCEc@AgACmAAICIGKKKIIEICQEk@CYA_HMS?GAK?yBEo@CaEGsACMAI@G?KDCLCfDGVITKPONQHUHW@YQi@a@uBqBYS]Qa@Sa@O_@K_@Gc@Ek@Cs@As@@m@Dq@Hm@Le@N[LSPONMRMTIVGZE`@?Z?n@B^C_@?o@?[Da@F[HWLULSNORQZMd@Ol@Mp@Il@Er@Ar@@j@Bb@D^F^J`@N`@R\\PXRtBpBh@`@XPVATIPINOJQHUFWBgDBMJEF?HA?S?EBoBAyAAO?e@GoG?_@OEGCGEKMKOU]OUQUOQSMQOQIOGUIQEOAW?mBE[AKAIAICGEGGEICICMCOAM?M?GAW@Y?a@?Y@E?S@_@?I?I?S?SBW?M?O?C?C@G@G?E@CFGBGBI@IAIAICIAAEGGEIAG@GBE@IAGCCAKEKCIAMAa@BiAEQ?OAIAICKCMGMGIGMKIIKMAAEIKOEMIUIYEWCU?E?A?GAS@_AB_B?WUAw@AmAC?P?BApB?H?HBF@BDBJBN?H@F?D?F@D@BFBF?F?P?B?PD?N@N@D@HBVPHXHTDLJNDH@@JLHHLJHFLFLFJBHBH@N@P?hADh@JLBHBFDDHDJ?@DJ@HBHLXBH@DBF@L@JDV?R?R?HJ`@FLFNFHHFFFNFRDr@@vBDj@@B?x@BH?vHNV@R?nBDpEHR?P@zFJ`ABR@?ZAlACjAErEA`@?RAR?XAj@?`@?L?LAd@?RAfAA`AANCzCAN?ZEbDC`BAp@CxBC~A?h@C|AAP?LEnEAL?LEjCC|B?JEpCAPAhAAb@?RAN?f@EzEA\\?`@C~@?RAf@A~@?^IfG?HAPE\\ArACx@?H?TBl@?XAx@Cd@?`@CrCAp@AdACnAErDCfCA\\ApAAd@CvEAHAvACbBC`CE`CGbF?V?RE|CEp@Mf@IVOTcFlFQRYRMDcCj@KB@Jj@bFXzBJx@J~@Jx@Jz@@BRdBBLMBG@SDODeAX]HK?Q?C@?D@F@JD^i@LFd@Ge@h@ME_@AK^O\\IdAYNEREFALCHClBa@t@QLCHC@?TGTEb@EJ?P@`@D~ATf@H^DLD`@L`@Jz@TPDFBJBJBH?\\@F?j@BL?l@@J@N?`CF\\@N?H@d@?z@BX?|ABL?J@|@@X?X@F?p@@b@@@?F?J?L@tABF@@?H?X@N?`ABJ@?W?CD{A?a@@{@@Q?OBgB@}A?Y@O?GB{A@qA?O@OO?oBEA?aBEO??RCjBApA?L?B?@APAdBA^?FA~@?NARExD?D?N?VADA`BCxA?R?RGrD?HAJL?B?l@@?F?NA`AAj@AlAAL?PCnB?b@Ax@?JAP?R?LAd@?HA|@?HCzA?BAP?ROA_DGIAkACM??O@Y?K@cB@K@gB@O?MBmBBuB?I@K@w@?]?KCQKkAAIAMP?d@@h@@V@P?F?R@H?J@b@@H?L?B?l@@N@tCFL?J@tABF?r@@N@nABH?N@z@@n@@P@b@@f@@j@@J@J?b@@x@@^?P@L?J?B?hADN?@@N?L@N?pABp@@Z@l@@L?L?|A@X@fABH?J@h@?B@V?z@BN?@@z@@^@l@@N@N?P@R?xBB~ADT?R@~DJP?D@T?T@nDJV@n@H\\@vENv@BAL@D@H@LBDDFHDRFCNA@C@MDUFWJXdBNbAB@@?r@S';
/** The stops, in order: where along the route (metres) . The loop ends where it began. */
export const STOPS = Object.freeze([
  { s: 0, name: 'Union Station', lat: 39.0848, lon: -94.5853 },
  { s: 741, name: 'Liberty Memorial', lat: 39.08028, lon: -94.58611 },
  { s: 2495, name: 'The Scout', lat: 39.0757, lon: -94.5928 },
  { s: 5440, name: 'Westport', lat: 39.05333, lon: -94.59194 },
  { s: 7170, name: 'Country Club Plaza', lat: 39.04132, lon: -94.59181 },
  { s: 15474, name: 'Paseo YMCA', lat: 39.09028, lon: -94.56472 },
  { s: 15733, name: '18th & Vine', lat: 39.09123, lon: -94.56336 },
  { s: 16395, name: 'Arthur Bryant\u2019s', lat: 39.09138, lon: -94.55612 },
  { s: 19837, name: 'Cliff Drive & Pendleton Heights', lat: 39.11586, lon: -94.55235 },
  { s: 21933, name: 'Corinthian Hall', lat: 39.1158, lon: -94.54241 },
  { s: 26461, name: 'River Market', lat: 39.10978, lon: -94.58149 },
  { s: 28129, name: 'City Hall', lat: 39.10057, lon: -94.578 },
  { s: 29045, name: 'Folly Theater', lat: 39.10194, lon: -94.58694 },
]);
/** Route text → [lat, lon] pairs. */
export function decode(text = PATH) {
  const out = []; let i = 0, lat = 0, lon = 0; const one = () => { let r = 0, sh = 0, b; do { b = text.charCodeAt(i++) - 63; r |= (b & 31) << sh; sh += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < text.length) { lat += one(); lon += one(); out.push([lat / 1e5, lon / 1e5]); } return out;
}
const R = 6371008.8, rad = Math.PI / 180, far = (a, b) => { const h = Math.sin((b[0] - a[0]) * rad / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin((b[1] - a[1]) * rad / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
/** The route with the distance to each point: { pts, at, length }. */
export function route() { const pts = decode(), at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + far(pts[i - 1], pts[i])); return { pts, at, length: at.at(-1) }; }
export const LENGTH = route().length;
/** Milliseconds to cover d metres from a standstill to a standstill. */
const legTime = (d) => { const ramp = SPEED * SPEED / PULL; return 1000 * (d >= ramp ? d / SPEED + SPEED / PULL : 2 * Math.sqrt(d / PULL)); };
const legAt = (d, ms) => { const t = ms / 1000, T = legTime(d) / 1000, v = Math.min(SPEED, Math.sqrt(d * PULL)), a = v / PULL; return t < a ? PULL * t * t / 2 : t > T - a ? d - PULL * (T - t) ** 2 / 2 : v * a / 2 + v * (t - a); };
const LEGS = STOPS.map((q, i) => (i + 1 < STOPS.length ? STOPS[i + 1].s : LENGTH) - q.s);
export const TRIP = LEGS.reduce((n, d) => n + DWELL + legTime(d), 0);
/** The number of the bus that boards now: it leaves when the clock reaches (n + 1) × EVERY. */
export const boarding = (now) => Math.floor(now / EVERY);
export const leaves = (n) => (n + 1) * EVERY;
/** Are the doors open on bus n? They stay open while it is on the road, so late riders can hop on. */
export const doors = (n, now) => now >= leaves(n) - DOORS && busAt(n, now).state !== 'done';
/** The departures that can still be booked, soonest first. */
export const departures = (now) => Array.from({ length: AHEAD }, (_, i) => boarding(now) + i);
/** Where bus n is: { s: metres along, stop: index while standing at a stop, next: index of the next stop, state: 'boarding' | 'rolling' | 'done' }. */
export function busAt(n, now) {
  let t = now - leaves(n); if (t < 0) return { s: 0, stop: null, next: 0, state: 'boarding', left: -t };
  for (let i = 0; i < STOPS.length; i++) { if (t < DWELL) return { s: STOPS[i].s, stop: i, next: i, state: 'rolling', into: t }; t -= DWELL; const T = legTime(LEGS[i]); if (t < T) return { s: STOPS[i].s + legAt(LEGS[i], t), stop: null, next: (i + 1) % STOPS.length, state: 'rolling' }; t -= T; }
  return { s: LENGTH, stop: null, next: 0, state: 'done' };
}
/** Every bus on the road or boarding right now. */
export function buses(now) { const top = boarding(now), out = []; for (let n = top; busAt(n, now).state !== 'done'; n--) out.push(n); return out; }

/** How people get around on the tour. seats: places for a friend. */
export const RIDES = Object.freeze([
  { id: '280zx', name: '1983 Datsun 280ZX', seats: 1, car: true }, { id: 'transam', name: '1981 Pontiac Trans Am', seats: 1, car: true }, { id: 'escalade', name: '2007 Cadillac Escalade ESV', seats: 1, car: true }, { id: 'challenger', name: 'Dodge Challenger', seats: 1, car: true },
  { id: 'cycle', name: 'Bicycle' }, { id: 'recumbent', name: 'Recumbent bike' }, { id: 'valkyrie', name: 'Motorcycle' }, { id: 'glide', name: 'Paraglider' }, { id: 'vtol', name: 'VTOL' }, { id: 'walk', name: 'Walk' },
]);
/** One step of the paraglider: it always moves forward; Space is the motor, C pulls the brakes, W leans on the speed bar. */
export function stepGlide(g, dt, { ahead = 0, turn = 0, up = false, brake = false } = {}, floor = 0) {
  const landed = g.y <= floor + 0.02 && !up, v = landed ? 0 : 11 + (ahead > 0 ? 4 : 0) - (brake || ahead < 0 ? 4 : 0), sink = up ? 2.6 : brake ? -2.2 : ahead > 0 ? -1.9 : -1.15;
  const vy = g.vy + (sink - g.vy) * Math.min(1, dt * 1.6), sp = g.v + (v - g.v) * Math.min(1, dt * 1.4), bank = g.bank + (turn * 0.55 - g.bank) * Math.min(1, dt * 2.2), yaw = g.yaw + bank * 0.95 * dt * Math.min(1, sp / 6), y = Math.max(floor, g.y + vy * dt);
  return { x: g.x + Math.sin(yaw) * sp * dt, z: g.z + Math.cos(yaw) * sp * dt, y, yaw, v: sp, vy: y === floor ? 0 : vy, bank, landed: y <= floor + 0.02 };
}
