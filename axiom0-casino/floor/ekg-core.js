// Blueback University EKG lab: rhythm models with no rendering, so Node can test them.
// Each beat is a sum of Gaussian waves (P, Q, R, S, T), placed on a beat schedule
// that each rhythm builds from its own rules (rate, PR, conduction, irregularity).
// Teaching strips for learning to read rhythms; not for diagnosing anyone.

export const PAPER = { mmPerSec: 25, mmPerMv: 10, smallBox: 0.04, bigBox: 0.2 };   // seconds per box at 25 mm/s

// Small seeded random, so a strip is the same every time it is drawn for a quiz.
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

const g = (t, mu, sd, amp) => amp * Math.exp(-((t - mu) ** 2) / (2 * sd * sd));

// One normal beat's waves, relative to the start of QRS (t = 0), in seconds and mV.
const NORMAL = { p: { at: -0.16, sd: 0.022, amp: 0.15 }, q: { at: 0.012, sd: 0.008, amp: -0.1 }, r: { at: 0.04, sd: 0.011, amp: 1.2 }, s: { at: 0.068, sd: 0.01, amp: -0.25 }, t: { at: 0.3, sd: 0.045, amp: 0.3 } };

export const RHYTHMS = {
  nsr: { name: 'Normal sinus rhythm', rate: [60, 100], regular: true, notes: 'Rate 60 to 100, regular, a P before every QRS, PR 0.12 to 0.20 s, QRS under 0.12 s.' },
  brady: { name: 'Sinus bradycardia', rate: [40, 59], regular: true, notes: 'Like sinus rhythm but under 60 a minute.' },
  tachy: { name: 'Sinus tachycardia', rate: [101, 150], regular: true, notes: 'Like sinus rhythm but over 100 a minute. Look for the cause: pain, fever, blood loss.' },
  afib: { name: 'Atrial fibrillation', rate: [80, 150], regular: false, notes: 'Irregularly irregular, no clear P waves, a wavy baseline.' },
  flutter: { name: 'Atrial flutter', rate: [75, 75], regular: true, notes: 'Sawtooth flutter waves at about 300 a minute; here 4:1 conduction gives 75.' },
  avb1: { name: 'First-degree AV block', rate: [60, 90], regular: true, notes: 'Every P conducts, but the PR is longer than 0.20 s.' },
  avb2i: { name: 'Second-degree AV block, type I (Wenckebach)', rate: [60, 80], regular: false, notes: 'The PR grows longer each beat until a P wave is not followed by a QRS.' },
  avb2ii: { name: 'Second-degree AV block, type II', rate: [40, 60], regular: false, notes: 'The PR stays the same, then a P wave suddenly fails to conduct.' },
  avb3: { name: 'Third-degree (complete) AV block', rate: [30, 45], regular: true, notes: 'P waves and QRS complexes march to their own beats; no relationship between them.' },
  pvc: { name: 'Sinus rhythm with PVCs', rate: [70, 90], regular: false, notes: 'Early, wide, bizarre QRS complexes with no P wave, then a pause.' },
  vtach: { name: 'Ventricular tachycardia', rate: [150, 200], regular: true, notes: 'Fast, wide QRS complexes, no P waves. Check for a pulse.' },
  vfib: { name: 'Ventricular fibrillation', rate: [0, 0], regular: false, notes: 'Chaotic waves, no QRS. Start CPR and defibrillate.' },
  asystole: { name: 'Asystole', rate: [0, 0], regular: true, notes: 'A flat line. Confirm in two leads; start CPR. Asystole is not shockable.' },
  stemi: { name: 'Sinus rhythm with ST elevation', rate: [70, 95], regular: true, notes: 'The ST segment is raised above the baseline: a sign of a heart attack in progress. Call it in.' },
};

// Build the beat list for a strip of `seconds`. Each beat: { qrs (time of QRS start), p (P time or null), wide, stE }
// plus lone P waves for blocks: { p, qrs: null }.
export function schedule(id, seconds = 10, seed = 7) {
  const R = RHYTHMS[id]; if (!R) throw Error('unknown rhythm ' + id);
  const rand = rng(seed);
  const rate = R.rate[0] + (R.rate[1] - R.rate[0]) * rand();
  const beats = [];
  const rr = rate ? 60 / rate : 0;
  if (id === 'vfib' || id === 'asystole') return { id, rate: 0, beats, seconds, seed };
  if (id === 'avb3') {
    const atrial = 60 / (70 + 20 * rand());
    for (let t = 0.2 + rand() * 0.3; t < seconds; t += atrial) beats.push({ p: t, qrs: null });
    for (let t = 0.5 + rand() * 0.4; t < seconds; t += rr) beats.push({ p: null, qrs: t, wide: true });
    return { id, rate, atrialRate: 60 / atrial, beats: beats.sort((a, b) => (a.qrs ?? a.p) - (b.qrs ?? b.p)), seconds, seed };
  }
  let t = 0.35 + rand() * 0.2, n = 0;
  let pr = id === 'avb1' ? 0.28 + rand() * 0.06 : id === 'avb2ii' ? 0.18 : 0.14 + rand() * 0.04;
  let wencke = 0;
  while (t < seconds) {
    if (id === 'afib') { beats.push({ p: null, qrs: t }); t += rr * (0.55 + rand() * 0.9); continue; }
    if (id === 'flutter') { beats.push({ p: null, qrs: t }); t += rr; continue; }
    if (id === 'vtach') { beats.push({ p: null, qrs: t, wide: true }); t += rr; continue; }
    if (id === 'avb2i') {
      const thisPr = 0.16 + wencke * 0.08;
      if (wencke === 3) { beats.push({ p: t, qrs: null }); wencke = 0; t += rr; continue; }
      beats.push({ p: t, qrs: t + thisPr, pr: thisPr }); wencke++; t += rr; continue;
    }
    if (id === 'avb2ii' && n % 4 === 3) { beats.push({ p: t, qrs: null }); n++; t += rr; continue; }
    if (id === 'pvc' && n % 5 === 3) {
      const early = t - rr * 0.35;
      beats.push({ p: null, qrs: early, wide: true, pvc: true });
      n++; t = early + rr * 1.7; continue;                       // compensatory pause
    }
    beats.push({ p: t, qrs: t + pr, pr, stE: id === 'stemi' });
    n++; t += rr * (R.regular ? 1 : 1 + (rand() - 0.5) * 0.04);
  }
  return { id, rate, beats, seconds, seed };
}

// Voltage (mV) at time t for a schedule, lead II style.
export function voltage(sch, t) {
  const { id } = sch;
  let v = 0;
  if (id === 'asystole') return 0.015 * Math.sin(t * 3.1) + 0.01 * Math.sin(t * 17.3);
  if (id === 'vfib') return 0.35 * Math.sin(t * 2 * Math.PI * 5.1) * (0.6 + 0.4 * Math.sin(t * 1.7)) + 0.18 * Math.sin(t * 2 * Math.PI * 7.9 + 1) + 0.1 * Math.sin(t * 2 * Math.PI * 3.3 + 2);
  if (id === 'afib') v += 0.04 * Math.sin(t * 2 * Math.PI * 6.3) + 0.03 * Math.sin(t * 2 * Math.PI * 8.7 + 1.3);
  if (id === 'flutter') { const ph = (t * 5) % 1; v += 0.2 * (ph < 0.8 ? -ph / 0.8 : (ph - 1) / 0.2 + 0) + 0.1; }      // sawtooth at 300/min
  for (const b of sch.beats) {
    const ref = b.qrs ?? b.p;
    if (Math.abs(t - ref) > 1.2) continue;
    if (b.p !== null && b.p !== undefined) { const P = NORMAL.p; v += g(t, b.p, P.sd, P.amp); }
    if (b.qrs !== null && b.qrs !== undefined) {
      const q = b.qrs;
      if (b.wide) {
        // Wide QRS (ventricular origin): one broad deflection and an opposite T.
        v += g(t, q + 0.06, 0.035, b.pvc ? 1.4 : 1.1) + g(t, q + 0.13, 0.03, -0.5) + g(t, q + 0.34, 0.07, b.pvc ? -0.45 : -0.3);
      } else {
        const N = NORMAL;
        v += g(t, q + N.q.at, N.q.sd, N.q.amp) + g(t, q + N.r.at, N.r.sd, N.r.amp) + g(t, q + N.s.at, N.s.sd, N.s.amp) + g(t, q + N.t.at, N.t.sd, N.t.amp * (b.stE ? 1.6 : 1));
        if (b.stE) v += 0.3 * smoothBox(t, q + 0.09, q + 0.3);   // raised ST segment
      }
    }
  }
  return v;
}
function smoothBox(t, a, b) { const k = 0.015; return 1 / (1 + Math.exp(-(t - a) / k)) - 1 / (1 + Math.exp(-(t - b) / k)); }

// What a reader should measure on this strip.
export function answers(sch) {
  const q = sch.beats.filter(b => b.qrs != null).map(b => b.qrs);
  const rr = q.slice(1).map((x, i) => x - q[i]);
  const conducted = sch.beats.filter(b => b.p != null && b.qrs != null);
  const prs = conducted.map(b => b.qrs - b.p);
  const wide = sch.beats.some(b => b.wide && !b.pvc);
  return {
    rhythm: sch.id, name: RHYTHMS[sch.id].name,
    rate: rr.length ? Math.round(60 / (rr.reduce((a, b) => a + b, 0) / rr.length)) : 0,
    sixSecondRate: q.filter(x => x >= 0 && x < 6).length * 10,
    regular: rr.length > 1 ? Math.max(...rr) - Math.min(...rr) < 0.12 : true,
    pr: prs.length ? +(prs.reduce((a, b) => a + b, 0) / prs.length).toFixed(2) : null,
    qrs: wide ? 0.14 : 0.08,
    droppedP: sch.beats.filter(b => b.p != null && b.qrs == null).length,
  };
}

// 12-lead electrode placement, on the lab's torso drawing (0..100 across, 0..100 down).
// Positions follow the standard landmarks; tolerance is in the same units.
export const ELECTRODES = [
  { id: 'V1', x: 44, y: 41, where: '4th intercostal space, right edge of the sternum' },
  { id: 'V2', x: 56, y: 41, where: '4th intercostal space, left edge of the sternum' },
  { id: 'V3', x: 61, y: 46, where: 'Halfway between V2 and V4' },
  { id: 'V4', x: 66, y: 50, where: '5th intercostal space, left midclavicular line' },
  { id: 'V5', x: 74, y: 50, where: 'Left anterior axillary line, level with V4' },
  { id: 'V6', x: 79, y: 50, where: 'Left midaxillary line, level with V4' },
  { id: 'RA', x: 14, y: 30, where: 'Right arm (or right shoulder)' },
  { id: 'LA', x: 86, y: 30, where: 'Left arm (or left shoulder)' },
  { id: 'RL', x: 34, y: 92, where: 'Right leg (or lower right abdomen): the ground' },
  { id: 'LL', x: 66, y: 92, where: 'Left leg (or lower left abdomen)' },
];
export const PLACE_TOLERANCE = 5.5;
export function checkPlacement(id, x, y) {
  const e = ELECTRODES.find(e => e.id === id);
  const d = Math.hypot(x - e.x, y - e.y);
  return { ok: d <= PLACE_TOLERANCE, distance: +d.toFixed(1), where: e.where };
}

// Rate from two R waves measured with the calipers.
export const rateFromRR = rrSeconds => rrSeconds > 0 ? Math.round(60 / rrSeconds) : 0;
export const rateFrom300 = bigBoxes => bigBoxes > 0 ? Math.round(300 / bigBoxes) : 0;
