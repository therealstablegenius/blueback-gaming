/**
 * KC-3D — ON THE BEAT: Patrol the Living City (Premium Feature Agent, 2026-12-29).
 * Three end-to-end premium offerings in one guarded module, all beta-open to
 * every player, tier-badged, play credits only:
 *   1. ON THE BEAT base game (VIP) — Howard's spec, premium-agent-ledger
 *      Assignment #1 (2026-12-28 12:18 CST): jurisdiction select, roster
 *      officer + unit, free patrol, violators from the living traffic,
 *      lightbar stop sequence, citations by the house enforcement engine's
 *      own evaluateViolation math (no forked fine math), shift pay in play
 *      credits, shift report filed to the Chief's desk (Chief Howard Rice,
 *      all jurisdictions — routing recorded in the shift ledger).
 *   2. CAREER LADDER (VIP) — Howard's authored careerLadder.js contract
 *      (drops 5+7+8, filed 2026-12-28 12:29): ranks, XP awards, shift pay
 *      bonuses and jurisdiction unlocks EXACTLY as he wrote them; gates ON
 *      THE BEAT shifts only — free-roam driving is never touched.
 *   3. DISPATCH CALLOUTS (SEASON PASS) — Howard's dispatch contract (drops
 *      5+6): weighted living-city beats, one per jurisdiction, named
 *      semi-soul citizens (statistical drivers who wake on talk — never
 *      sentient) with persistent encounter memory, response windows and
 *      in-jurisdiction / cross-jurisdiction bonus math from his spec.
 * Doctrine locks (his, exact): kineticActionsEnabled false — no ramming,
 * PIT or weapons; a stop completes only by lightbar + yield; contact with
 * the violator's car cancels the attempt (no crash mechanics); a violator
 * never flees kinetically — an uncompleted stop simply expires.
 * Stop-sequence state names reuse the officer rig's: LIGHTBAR_LOCK →
 * SHOULDER_INTERCEPT → CITATION_WRITEUP → STAND_DOWN.
 * [BUILD-COMPLETED] delivery adaptations (flagged in the premium ledger):
 * the shift unit is a charcoal Crown-class drive spec badged with the
 * roster vehicleId (the floor garage has no patrol body mesh); the Tulsa
 * and corridor citizens (Mara Ellison, Dale Renner) and all citizens'
 * spoken lines are builder-authored in Howard's beat format; shiftSummary
 * math is inlined from his filed contract values.
 */
import { speedOf } from './kc-traffic.js';
import { evaluateViolation, pickOfficer } from './kc-law-enforcement-engine.js';
import { POLICE_ROSTER, TACTICAL_SUPPORT_PROFILES } from './kc-police-roster.js';
import { getEffectiveSpeedLimit } from './kc-municipal-laws.js';

/* ============ CAREER LADDER — Howard's authored contract, verbatim values ============ */
export const CAREER_RANKS = [
  { level: 0, title: 'Rookie', minXp: 0, shiftPayBonus: 0, unlocks: ['kansas_city'] },
  { level: 1, title: 'Officer', minXp: 250, shiftPayBonus: 40, unlocks: ['st_louis'] },
  { level: 2, title: 'Senior Officer', minXp: 600, shiftPayBonus: 85, unlocks: ['chicago'] },
  { level: 3, title: 'Corporal', minXp: 1100, shiftPayBonus: 140, unlocks: ['oklahoma_city', 'tulsa'] },
  { level: 4, title: 'Sergeant', minXp: 1800, shiftPayBonus: 220, unlocks: ['corridor_hp'] },
];
export const XP_AWARDS = { warningIssued: 35, cleanCitation: 55, zeroFleeDeescalation: 30, calloutInJurisdiction: 75, calloutCrossJurisdiction: 40, courtUpheld: 20 };
export const SPECIALIZATION_TRACKS = {
  traffic: { id: 'traffic', label: 'Traffic Enforcement', minRankLevel: 0, calloutRoadClasses: ['arterial', 'local'], bonusMultiplier: 1.1 },
  corridor_interceptor: { id: 'corridor_interceptor', label: 'Corridor Interceptor', minRankLevel: 1, calloutRoadClasses: ['highway'], bonusMultiplier: 1.2 },
  community_patrol: { id: 'community_patrol', label: 'Community Patrol', minRankLevel: 0, calloutRoadClasses: ['local', 'arterial'], bonusMultiplier: 1.15 },
};
const CAREER_KEY = 'on_the_beat_career_v1';
const LEDGER_KEY = 'on_the_beat_shift_ledger_v1';
const MEMORY_KEY = 'on_the_beat_npc_memory_v1';
/* Howard's shiftSummary.js filed contract (drop 8): base 150, warning 25, citation 40, zero-flee 30, ledger cap 25. */
const SHIFT_PAY = { base: 150, warning: 25, citation: 40, zeroFlee: 30, ledgerCap: 25 };

export function loadCareer() {
  try { const p = JSON.parse(localStorage.getItem(CAREER_KEY)); if (p && typeof p.xp === 'number') return { specializationId: 'traffic', shiftsCompleted: 0, calloutsAnswered: 0, activeJurisdictionId: 'kansas_city', xpBySource: {}, ...p }; } catch { /* fresh */ }
  return { xp: 0, shiftsCompleted: 0, calloutsAnswered: 0, specializationId: 'traffic', activeJurisdictionId: 'kansas_city', unlockedJurisdictions: ['kansas_city'], promotionLog: [], xpBySource: {} };
}
export function saveCareer(r) { try { localStorage.setItem(CAREER_KEY, JSON.stringify(r)); } catch { /* in-memory */ } return r; }
export function rankForXp(xp = 0) {
  let cur = CAREER_RANKS[0]; for (const r of CAREER_RANKS) if (xp >= r.minXp) cur = r;
  const next = CAREER_RANKS[cur.level + 1] || null;
  return { ...cur, nextRankTitle: next ? next.title : null, nextRankXp: next ? next.minXp : null, xpToNext: next ? Math.max(0, next.minXp - xp) : 0 };
}
function awardXp(rec, eventType) {
  const gain = XP_AWARDS[eventType] || 0; if (!gain) return { gain: 0, promoted: null };
  const before = rankForXp(rec.xp); rec.xp += gain;
  rec.xpBySource = rec.xpBySource || {};
  rec.xpBySource[eventType] = (rec.xpBySource[eventType] || 0) + gain;
  const unlocked = new Set(rec.unlockedJurisdictions || ['kansas_city']);
  for (const r of CAREER_RANKS) if (rec.xp >= r.minXp) for (const j of r.unlocks) unlocked.add(j);
  rec.unlockedJurisdictions = [...unlocked];
  const after = rankForXp(rec.xp);
  const promoted = after.level > before.level ? after : null;
  if (promoted) (rec.promotionLog = rec.promotionLog || []).push({ title: promoted.title, xp: rec.xp, at: Date.now() });
  saveCareer(rec); return { gain, promoted };
}
function loadLedger() { try { const p = JSON.parse(localStorage.getItem(LEDGER_KEY)); return Array.isArray(p) ? p : []; } catch { return []; } }
function loadMemory() { try { const p = JSON.parse(localStorage.getItem(MEMORY_KEY)); return p && typeof p === 'object' ? p : {}; } catch { return {}; } }
function saveMemory(m) { try { localStorage.setItem(MEMORY_KEY, JSON.stringify(m)); } catch { /* in-memory */ } }

/* ============ DISPATCH BEATS — Howard's four citizens verbatim + two [BUILD-COMPLETED] ============ */
export const BEATS = [
  { id: 'beat-kc', jurisdictionId: 'kansas_city', weight: 3, roadClass: 'arterial', districtHint: 'I-70 corridor, east side', responseWindowSec: 90, baseShiftBonus: 120,
    headline: 'Courier beating the clock on the east side', citizen: { id: 'tessa-kowalczyk', name: 'Tessa Kowalczyk', archetype: 'Late-Shift Courier', vehicleLabel: 'cargo van',
      lines: { firstMeet: 'Officer, I know, I know — the route sheet is due at the depot and I was pressing.', rememberWarning: 'You let me off with a warning last time. I slowed down — mostly.', rememberTicket: 'That ticket is still on my visor. I am not proud of it.' } } },
  { id: 'beat-stl', jurisdictionId: 'st_louis', weight: 2, roadClass: 'arterial', districtHint: 'Grand Blvd arts district', responseWindowSec: 90, baseShiftBonus: 120,
    headline: 'Bassist running late to a session across town', citizen: { id: 'devon-baptiste', name: 'Devon Baptiste', archetype: 'Session Bassist', vehicleLabel: 'fastback coupe',
      lines: { firstMeet: 'Man, the session started twenty minutes ago. My foot got heavy, that is on me.', rememberWarning: 'You warned me once and I heard you. Tonight just got away from me.', rememberTicket: 'I still owe the court on the last one. Fair is fair, officer.' } } },
  { id: 'beat-chi', jurisdictionId: 'chicago', weight: 2, roadClass: 'arterial', districtHint: 'Lake Shore corridor', responseWindowSec: 90, baseShiftBonus: 120,
    headline: 'Photographer chasing the last of the light', citizen: { id: 'nina-rostova', name: 'Nina Rostova', archetype: 'Night Photographer', vehicleLabel: 'hatchback',
      lines: { firstMeet: 'The light was perfect and leaving. That is an explanation, not an excuse.', rememberWarning: 'Your warning is taped inside my camera bag. I remember.', rememberTicket: 'Twice now. The city is keeping my portfolio honest, officer.' } } },
  { id: 'beat-okc', jurisdictionId: 'oklahoma_city', weight: 2, roadClass: 'local', districtHint: 'fleet yards, south side', responseWindowSec: 90, baseShiftBonus: 120,
    headline: 'Fleet mechanic road-testing past the limit', citizen: { id: 'omar-haddad', name: 'Omar Haddad', archetype: 'Fleet Mechanic', vehicleLabel: 'pickup truck',
      lines: { firstMeet: 'Road test, officer — she pulls left at speed and I was proving it. Too much speed, I admit.', rememberWarning: 'You were fair with the warning. The truck thanks you too.', rememberTicket: 'I frame my tickets in the shop. Motivation, officer.' } } },
  { id: 'beat-tulsa', jurisdictionId: 'tulsa', weight: 2, roadClass: 'arterial', districtHint: 'Route 66 east leg', responseWindowSec: 90, baseShiftBonus: 120,
    headline: 'Archivist late for a Route 66 dedication', citizen: { id: 'mara-ellison', name: 'Mara Ellison', archetype: 'Route 66 Archivist', vehicleLabel: 'sedan',
      lines: { firstMeet: 'Sixty years of road history and I am the one speeding on it. Noted, officer.', rememberWarning: 'I put your warning in the archive. Under “lessons.”', rememberTicket: 'A ticket on Route 66. My colleagues will never let this go.' } } },
  { id: 'beat-hp', jurisdictionId: 'corridor_hp', weight: 2, roadClass: 'highway', districtHint: 'the interstate corridor', responseWindowSec: 90, baseShiftBonus: 140,
    headline: 'Long-haul driver making up lost time on the corridor', citizen: { id: 'dale-renner', name: 'Dale Renner', archetype: 'Long-Haul Driver', vehicleLabel: 'box truck',
      lines: { firstMeet: 'Dispatch has me two hours behind since Salina. Heavy foot, my call.', rememberWarning: 'Trooper warned me fair last run. I should have kept it.', rememberTicket: 'Logbook says one thing, speedometer said another. You win.' } } },
];
const JURIS_LABEL = { kansas_city: 'Kansas City', st_louis: 'St. Louis', chicago: 'Chicago', oklahoma_city: 'Oklahoma City', tulsa: 'Tulsa', corridor_hp: 'Highway Patrol Corridor' };
const MPH = 2.237;

/* ============ THE SHIFT ENGINE ============ */
export function createOnTheBeat(host) {
  const career = loadCareer();
  let shift = null;           // active shift state
  // Bodycam (connection pass, 2026-12-29): the premium bodycam rides the
  // shift when its script is on the page. Every use is guarded - the shift
  // runs exactly as before if the module is absent. Access is immediate:
  // the camera starts with the shift, no separate step.
  let cam = null;
  try { cam = window.BBBodycam ? window.BBBodycam.createBodycam({}) : null; } catch { cam = null; }
  let lastFootage = null;
  let panel = null, els = {};
  let lastTickError = null;

  const memOf = (cid) => { const m = loadMemory(); return m[cid] || { encounters: 0, warnings: 0, tickets: 0 }; };
  const recordEncounter = (citizen, outcome) => {
    const m = loadMemory(); const e = m[citizen.id] || { encounters: 0, warnings: 0, tickets: 0 };
    e.encounters++; if (outcome === 'WARNING') e.warnings++; if (outcome === 'TICKET') e.tickets++; e.lastAt = Date.now();
    m[citizen.id] = e; saveMemory(m); return e;
  };
  const recordCallout = (citizen, info) => {
    const m = loadMemory(); const e = m[citizen.id] || { encounters: 0, warnings: 0, tickets: 0 };
    e.lastCallout = { bonus: info.bonus, inJurisdiction: !!info.inJurisdiction, at: Date.now() };
    m[citizen.id] = e; saveMemory(m); return e;
  };
  const openerFor = (citizen) => { const e = memOf(citizen.id); return e.tickets > 0 ? citizen.lines.rememberTicket : e.encounters > 0 ? citizen.lines.rememberWarning : citizen.lines.firstMeet; };
  const moodFor = (citizen) => { const e = memOf(citizen.id); return e.tickets > 1 ? 'defiant' : e.encounters > 0 ? 'chastened' : 'hurried'; };

  function ensurePanel() {
    if (panel) return panel;
    const style = document.createElement('style');
    style.textContent = `
#otb-panel{position:fixed;left:10px;bottom:10px;z-index:60;width:min(94vw,380px);max-height:78vh;overflow:auto;background:#14161a;color:#f3ead8;border:1px solid #c9a227;border-radius:12px;padding:12px 14px;font:14px/1.45 system-ui,sans-serif;box-shadow:0 10px 34px rgba(0,0,0,.55)}
#otb-panel h2{margin:0 0 2px;font-size:17px;letter-spacing:.04em;color:#e8c85a}
#otb-panel h3{margin:12px 0 4px;font-size:13px;letter-spacing:.08em;color:#c9a227;text-transform:uppercase}
#otb-panel .sub{color:#bdb49e;font-size:12.5px;margin:0 0 6px}
#otb-panel button{background:#23262d;color:#f3ead8;border:1px solid #4a4436;border-radius:8px;padding:7px 10px;margin:2px 3px 2px 0;cursor:pointer;font:inherit;font-size:13px}
#otb-panel button:hover{border-color:#c9a227}
#otb-panel button:disabled{opacity:.45;cursor:default}
#otb-panel button.primary{background:#c9a227;color:#14161a;font-weight:700;border-color:#c9a227}
#otb-panel button.danger{border-color:#8a3b2e}
#otb-panel .badge{display:inline-block;background:#c9a227;color:#14161a;border-radius:6px;padding:0 6px;font-size:11px;font-weight:700;letter-spacing:.06em;vertical-align:2px}
#otb-panel .bar{height:8px;background:#23262d;border-radius:4px;overflow:hidden;margin:4px 0}
#otb-panel .bar i{display:block;height:100%;background:#c9a227}
#otb-panel .row{display:flex;justify-content:space-between;gap:8px}
#otb-panel .card{border:1px solid #4a4436;border-radius:10px;padding:8px 10px;margin:6px 0;background:#191c21}
#otb-panel .quote{font-style:italic;color:#e6dcc0}
#otb-panel .hot{color:#ff9d5c;font-weight:700}
#otb-panel .ok{color:#8fd18a}
#otb-panel [data-close]{float:right}`;
    document.head.append(style);
    panel = document.createElement('section'); panel.id = 'otb-panel'; panel.hidden = true;
    panel.setAttribute('aria-label', 'ON THE BEAT — Patrol the Living City');
    document.body.append(panel);
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-otb]'); if (!b || b.disabled) return;
      const act = b.dataset.otb;
      if (act === 'close') { panel.hidden = true; }
      else if (act === 'view') { panelView = b.dataset.v; render(); }
      else if (act === 'juris') selectJurisdiction(b.dataset.j);
      else if (act === 'spec') setSpec(b.dataset.s);
      else if (act === 'start') startShift();
      else if (act === 'end') endShift();
      else if (act === 'lightbar') pressLightbar();
      else if (act === 'accept') acceptCallout();
      else if (act === 'decline') { if (shift) { shift.callout = null; host.say('Callout declined. Dispatch will roll it to the next unit.'); render(); } }
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyL' && shift && !panel.hidden) pressLightbar();
      if (e.code === 'KeyL' && shift && panel.hidden) pressLightbar();
    });
    return panel;
  }

  function selectJurisdiction(j) {
    if (shift) return;
    if (!(career.unlockedJurisdictions || []).includes(j)) { host.say(`Locked. ${JURIS_LABEL[j]} opens at ${CAREER_RANKS.find((r) => r.unlocks.includes(j))?.title || 'a higher rank'} — the Career Ladder gates shifts only; the whole map stays free to drive.`); return; }
    career.activeJurisdictionId = j; saveCareer(career); render();
  }
  function setSpec(id) {
    const t = SPECIALIZATION_TRACKS[id]; if (!t) return;
    if (rankForXp(career.xp).level < t.minRankLevel) { host.say(`${t.label} opens at ${CAREER_RANKS[t.minRankLevel].title}.`); return; }
    career.specializationId = id; saveCareer(career); host.say(`Specialization set: ${t.label}.`); render();
  }

  function startShift() {
    if (shift) return;
    const jid = career.activeJurisdictionId || 'kansas_city';
    const roster = POLICE_ROSTER[jid] || POLICE_ROSTER.corridor_hp;
    const officer = pickOfficer(jid);
    shift = { jurisdictionId: jid, startedAt: Date.now(), stops: 0, warnings: 0, citations: 0, zeroFlee: 0,
      calloutsCompleted: 0, calloutBonus: 0, xpEarned: 0, hot: null, hotT: 0, state: 'PATROL',
      callout: null, calloutT: 20 + Math.random() * 20, spawnT: 6, holdT: 0, officer, roster, settled: false };
    shift.id = 'SHF-' + shift.startedAt;
    lastFootage = null;
    try { const port = window.BBMemberIdentity && window.BBMemberIdentity.portraitFor ? window.BBMemberIdentity.portraitFor('officer') : null; if (cam) cam.startShift({ shiftId: shift.id, officerId: port ? port.memberId : null, officerName: officer?.name || 'Officer', jurisdictionId: jid }); } catch { /* bodycam never gates a shift */ }
    host.beginUnit(roster);
    if (jid !== 'corridor_hp') host.goToJurisdiction(jid);
    host.say(`ON THE BEAT — shift started. ${officer?.name || 'Officer'} · ${roster.department} · unit ${roster.vehicleId}. Chief Howard Rice holds the desk — every stop, complaint and review files to him. Play credits only.`);
    try { host.police?.audio?.playRadioSquelch?.((TACTICAL_SUPPORT_PROFILES[jid] || TACTICAL_SUPPORT_PROFILES.corridor_hp).audioProfile?.squelchTailMs || 140); } catch { /* audio is garnish */ }
    render();
  }

  function endShift() {
    if (!shift || shift.settled) return;
    shift.settled = true;
    const rank = rankForXp(career.xp);
    const enforcementPay = shift.warnings * SHIFT_PAY.warning + shift.citations * SHIFT_PAY.citation + shift.zeroFlee * SHIFT_PAY.zeroFlee;
    const total = SHIFT_PAY.base + rank.shiftPayBonus + enforcementPay + Math.round(shift.calloutBonus);
    const summary = { id: shift.id || `SHF-${Date.now()}`, jurisdictionId: shift.jurisdictionId, rankTitle: rank.title,
      durationMs: Date.now() - shift.startedAt, stops: shift.stops, warnings: shift.warnings, citations: shift.citations,
      calloutsCompleted: shift.calloutsCompleted, xpEarned: shift.xpEarned,
      breakdown: { basePay: SHIFT_PAY.base, rankBonus: rank.shiftPayBonus, enforcementPay, calloutPay: Math.round(shift.calloutBonus) },
      totalCredits: total, settlementMode: 'PLAY_CREDITS_ONLY', filedTo: 'Chief Howard Rice — all calls, complaints and reviews', endedAt: Date.now() };
    host.grantCredits(total, { source: 'ON_THE_BEAT_SHIFT', shiftId: summary.id, jurisdictionId: summary.jurisdictionId });
    career.shiftsCompleted = (career.shiftsCompleted || 0) + 1; saveCareer(career);
    const ledger = loadLedger(); ledger.unshift(summary); try { localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger.slice(0, SHIFT_PAY.ledgerCap))); } catch { /* in-memory */ }
    host.endUnit();
    host.say(`ON THE BEAT — Shift Report ${summary.id}: ${shift.stops} stops · ${shift.citations} citations · ${shift.warnings} warnings · +${total} play credits (base ${SHIFT_PAY.base} · rank +${rank.shiftPayBonus} · stops +${enforcementPay} · calls +${Math.round(shift.calloutBonus)}). Filed to Chief Howard Rice.`);
    if (cam) {
      const sumRef = summary;
      cam.endShift().then((footage) => {
        lastFootage = footage || null;
        try {
          const withCam = cam.attachToShiftReport ? cam.attachToShiftReport({ ...sumRef }, footage) : { ...sumRef, bodycam: footage };
          const led = loadLedger(); const ix = led.findIndex((s) => s.id === sumRef.id);
          if (ix >= 0) { led[ix] = withCam; try { localStorage.setItem(LEDGER_KEY, JSON.stringify(led.slice(0, SHIFT_PAY.ledgerCap))); } catch { /* in-memory */ } }
        } catch { /* footage is garnish */ }
        render();
      }).catch(() => { /* bodycam never gates a shift */ });
    }
    shift = null; render();
  }

  function designateHot(car, citizen, fromCallout) {
    const limit = speedOf(car.street);
    shift.hot = { car, citizen, over: 9 + Math.random() * 5, sustained: 0, state: 'HOT', fromCallout: !!fromCallout, bornAt: Date.now() };
    shift.state = 'LIGHTBAR_LOCK';
    host.say(`Hot unit: ${citizen.name} (${citizen.archetype}) in the ${citizen.vehicleLabel} — running ${Math.round(shift.hot.over)} over. Close in behind and hit the lightbar (L).`);
    render();
  }
  function releaseHot() { if (shift?.hot) { shift.hot = null; } if (shift) { shift.state = 'PATROL'; shift.spawnT = 10 + Math.random() * 8; } }

  function pressLightbar() {
    if (!shift?.hot || shift.state !== 'LIGHTBAR_LOCK') return;
    const P = host.player(); const c = shift.hot.car;
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (d > 60) { host.say(`Too far for the lightbar — close to within 60 m (you are ${Math.round(d)} m out).`); return; }
    shift.hot.state = 'YIELDING'; shift.state = 'SHOULDER_INTERCEPT'; shift.holdT = 0;
    try { if (cam) cam.markEvent('stop', { citizen: shift.hot.citizen.name }); } catch { /* garnish */ }
    host.say(`Lightbar on. ${shift.hot.citizen.name} is yielding — pull in behind and hold position. No contact: touching their car cancels the stop.`);
    render();
  }

  function concludeStop() {
    const hot = shift.hot; const citizen = hot.citizen;
    const jid = host.jurisdictionOf(hot.car.x, hot.car.z) || shift.jurisdictionId;
    const limit = getEffectiveSpeedLimit(jid, hot.car.street?.cls === 1 ? 'highway' : hot.car.street?.arterial ? 'arterial' : 'local', false);
    const rec = memOf(citizen.id);
    const citation = evaluateViolation({ jurisdictionId: jid, violationType: 'speeding', mphOver: hot.over, fleeSeconds: 0, record: { warnings: rec.warnings, tickets: rec.tickets } });
    shift.stops++;
    const isWarning = citation.type === 'WARNING';
    if (isWarning) shift.warnings++; else shift.citations++;
    shift.zeroFlee++; // the violator yielded and never fled — his zero-flee de-escalation, every completed stop
    let xp = awardXp(career, isWarning ? 'warningIssued' : 'cleanCitation'); shift.xpEarned += xp.gain;
    const zf = awardXp(career, 'zeroFleeDeescalation'); shift.xpEarned += zf.gain;
    let bonusNote = '';
    if (hot.fromCallout && shift.callout && shift.callout.citizen.id === citizen.id) {
      const inJ = shift.callout.beat.jurisdictionId === shift.jurisdictionId;
      const spec = SPECIALIZATION_TRACKS[career.specializationId] || SPECIALIZATION_TRACKS.traffic;
      const roadClass = hot.car.street?.cls === 1 ? 'highway' : hot.car.street?.arterial ? 'arterial' : 'local';
      const specMult = spec.calloutRoadClasses.includes(roadClass) ? spec.bonusMultiplier : 1;
      const bonus = Math.round(shift.callout.beat.baseShiftBonus * (inJ ? 1 : 0.65) * specMult);
      shift.calloutBonus += bonus; shift.calloutsCompleted++; career.calloutsAnswered = (career.calloutsAnswered || 0) + 1;
      recordCallout(citizen, { bonus, inJurisdiction: inJ });
      const cx = awardXp(career, inJ ? 'calloutInJurisdiction' : 'calloutCrossJurisdiction'); shift.xpEarned += cx.gain;
      bonusNote = ` Dispatch callout cleared: +${bonus} cr shift bonus (${inJ ? 'in jurisdiction' : 'cross-jurisdiction 0.65×'}${specMult > 1 ? ` · ${spec.label} ×${specMult}` : ''}).`;
      shift.callout = null;
    }
    try { if (cam) { cam.markEvent(isWarning ? 'warning' : 'citation', { citizen: citizen.name, violation: citation.violation }); cam.markEvent('deescalation', { citizen: citizen.name }); } } catch { /* garnish */ }
    const after = recordEncounter(citizen, citation.type);
    saveCareer(career);
    const promoted = xp.promoted || zf.promoted;
    host.say(`${citation.type === 'WARNING' ? 'Warning issued' : 'Citation written'} — ${citizen.name}: “${openerFor(citizen)}” ${citation.violation} · fine ${citation.fine} play credits to the driver · municipal code · +${xp.gain + zf.gain} XP.${bonusNote}${promoted ? ` PROMOTION: ${promoted.title} — new shifts unlocked.` : ''} (${after.encounters} encounter${after.encounters === 1 ? '' : 's'} on file.)`);
    shift.state = 'STAND_DOWN'; releaseHot(); render();
  }

  function makeCallout() {
    const unlocked = career.unlockedJurisdictions || ['kansas_city'];
    const pool = BEATS.filter((b) => unlocked.includes(b.jurisdictionId));
    const weighted = []; for (const b of pool) { const w = b.jurisdictionId === shift.jurisdictionId ? b.weight * 2 : b.weight; for (let i = 0; i < w; i++) weighted.push(b); }
    const beat = weighted[Math.floor(Math.random() * weighted.length)] || BEATS[0];
    const prof = TACTICAL_SUPPORT_PROFILES[beat.jurisdictionId] || TACTICAL_SUPPORT_PROFILES.corridor_hp;
    shift.callout = { beat, citizen: beat.citizen, expiresAt: Date.now() + beat.responseWindowSec * 1000, netChannel: prof.netChannel || 'TAC-01', callsign: prof.callsign || 'DISPATCH', accepted: false };
    try { host.police?.audio?.playRadioSquelch?.(prof.audioProfile?.squelchTailMs || 140); } catch { /* garnish */ }
    host.say(`DISPATCH (${shift.callout.netChannel}): ${beat.headline} — ${beat.districtHint}. ${beat.responseWindowSec}s window, +${beat.baseShiftBonus} cr in jurisdiction. Open ON THE BEAT to accept.`);
    render();
  }
  function acceptCallout() {
    if (!shift?.callout) return;
    shift.callout.accepted = true;
    try { if (cam) cam.markEvent('callout', { citizen: shift.callout.citizen.name }); } catch { /* garnish */ }
    host.say(`Callout accepted. Watch for ${shift.callout.citizen.name} — ${shift.callout.citizen.vehicleLabel}, ${shift.callout.beat.districtHint}.`);
    render();
  }

  /* -------- per-frame -------- */
  function tick(dt) {
    if (!shift || lastTickError) return;
    try { tickInner(dt); } catch (e) { lastTickError = e; console.error('[kc-3d] ON THE BEAT tick disabled after error (city continues):', e); if (host.say) host.say('ON THE BEAT hit a snag and stood down safely — the city is unaffected. End the shift from the Members tab.'); }
  }
  function tickInner(dt) {
    const P = host.player(); if (!host.driving()) return;
    const cars = host.trafficCars();
    /* callout clock */
    if (!shift.callout) { shift.calloutT -= dt; if (shift.calloutT <= 0) { makeCallout(); shift.calloutT = 55 + Math.random() * 35; } }
    else if (!shift.callout.accepted && Date.now() > shift.callout.expiresAt) { host.say('Dispatch: that callout rolled to another unit. No penalty — patrol on.'); shift.callout = null; render(); }
    /* violator lifecycle */
    if (!shift.hot) {
      shift.spawnT -= dt;
      if (shift.spawnT <= 0) {
        const wantCitizen = shift.callout?.accepted ? shift.callout.citizen : null;
        let best = null, bd = 300;
        for (const c of cars) { if (c.bus || c.kind === 'bike') continue; const d = Math.hypot(c.x - P.x, c.z - P.z); if (d < bd && d > 25) { bd = d; best = c; } }
        if (best) {
          const here = host.jurisdictionOf(best.x, best.z) || shift.jurisdictionId;
          const citizen = wantCitizen || (BEATS.find((b) => b.jurisdictionId === here) || BEATS[0]).citizen;
          designateHot(best, citizen, !!wantCitizen);
        } else shift.spawnT = 4;
      }
      return;
    }
    const hot = shift.hot, c = hot.car;
    if (!cars.includes(c)) { host.say('Lost the unit — the stop expires, no penalty.'); releaseHot(); render(); return; }
    const d = Math.hypot(c.x - P.x, c.z - P.z);
    if (hot.state === 'HOT') {
      c.v = Math.max(c.v, speedOf(c.street) + hot.over / MPH); // sustained speeder: re-asserted every frame after traffic steps
      hot.sustained += dt;
      if (Date.now() - hot.bornAt > 75000) { host.say('The hot unit got away clean — stop expired, no punishment spiral. Patrol on.'); releaseHot(); render(); }
    } else if (hot.state === 'YIELDING') {
      c.v = 0; // the driver yields and stops — non-kinetic, always
      if (d < 5.5) { host.say('Contact — stop cancelled. ON THE BEAT is non-kinetic: lightbar and yield only.'); releaseHot(); render(); return; }
      if (c.v <= 0.01 && Math.abs(P.v || 0) < 1 && d < 16) { shift.holdT += dt; if (shift.holdT >= 1.2) { shift.state = 'CITATION_WRITEUP'; concludeStop(); } }
      else shift.holdT = 0;
    }
    if (Math.floor(performance.now() / 500) !== tickInner._r) { tickInner._r = Math.floor(performance.now() / 500); if (!panel.hidden) render(); }
  }

  /* -------- panel rendering: THREE DISTINCT VIEWS (Howard's panels fix,
   * connection pass 2026-12-29) — the three MEMBERS entries no longer share
   * one room: 'shift' is the game door, 'career' is the ladder itself,
   * 'dispatch' is the live callout board. openPanel(view) picks the view;
   * render() refreshes keep the current one. Each view reads only its own
   * system: career view <- career record (xpBySource is tallied additively
   * in awardXp), dispatch view <- dispatch beats + citizen memory +
   * the shift ledger. No forked math, no new storage keys. -------- */
  let panelView = 'shift';
  function openPanel(section) { ensurePanel(); if (section === 'shift' || section === 'career' || section === 'dispatch') panelView = section; panel.hidden = false; render(); }
  function viewTabs() {
    const t = (v, label, badge) => `<button data-otb="view" data-v="${v}" ${panelView === v ? 'class="primary"' : ''}>${label} <span class="badge">${badge}</span></button>`;
    return `<div>${t('shift', 'Shift', 'VIP')} ${t('career', 'Career Ladder', 'VIP')} ${t('dispatch', 'Dispatch', 'SEASON PASS')}</div>`;
  }
  function calloutCard() {
    const co = shift?.callout; if (!co) return '';
    const left = Math.max(0, Math.round((co.expiresAt - Date.now()) / 1000));
    return `<div class="card"><strong>DISPATCH · ${co.netChannel} · ${co.callsign}</strong> <span class="badge">SEASON PASS</span><br>${co.beat.headline} — ${co.beat.districtHint}.<br>
    <span class="sub">Citizen: ${co.citizen.name} · ${co.citizen.archetype} · ${co.citizen.vehicleLabel} · mood ${moodFor(co.citizen)} · ${memOf(co.citizen.id).encounters} prior encounters</span><br>
    <span class="quote">“${openerFor(co.citizen)}”</span><br>
    ${co.accepted ? `<span class="ok">Accepted — the next hot unit is your callout citizen.</span>` : `<button class="primary" data-otb="accept">Accept (${left}s)</button> <button data-otb="decline">Decline</button>`}</div>`;
  }
  function careerView(rank, pct) {
    const src = career.xpBySource || {};
    const SRC_LABEL = { warningIssued: 'Warnings issued', cleanCitation: 'Clean citations', zeroFleeDeescalation: 'Zero-flee de-escalations', calloutInJurisdiction: 'Callouts — in jurisdiction', calloutCrossJurisdiction: 'Callouts — cross-jurisdiction', courtUpheld: 'Court upheld' };
    let h = `<h3>Career Ladder <span class="badge">VIP</span></h3>
    <div class="card"><strong>${rank.title}</strong> · ${career.xp} XP · +${rank.shiftPayBonus} cr rank pay per shift · ${career.shiftsCompleted || 0} shifts · ${career.calloutsAnswered || 0} callouts answered
    <div class="bar"><i style="width:${pct}%"></i></div>
    <span class="sub">${rank.nextRankTitle ? `${rank.xpToNext} XP to ${rank.nextRankTitle} — unlocks ${CAREER_RANKS[rank.level + 1].unlocks.map((j) => JURIS_LABEL[j]).join(', ')}` : 'Top rank on the ladder — every jurisdiction is open to your shifts.'}</span></div>
    <h3>XP by source</h3>`;
    const rows = Object.keys(SRC_LABEL).filter((k) => src[k] > 0);
    if (!rows.length) h += `<p class="sub">No XP on the books yet — work a shift: warnings, clean citations, zero-flee stops and callouts all pay XP here.</p>`;
    for (const k of rows) h += `<div class="row"><span>${SRC_LABEL[k]} <span class="sub">(${XP_AWARDS[k]} XP each)</span></span><strong>${src[k]} XP</strong></div>`;
    h += `<h3>Jurisdiction unlocks</h3>`;
    for (const j of Object.keys(JURIS_LABEL)) {
      const un = (career.unlockedJurisdictions || []).includes(j);
      const opensAt = CAREER_RANKS.find((r) => r.unlocks.includes(j));
      h += `<div class="row"><span>${un ? '' : '🔒 '}${JURIS_LABEL[j]}</span><span class="sub">${un ? (j === career.activeJurisdictionId ? 'active' : 'open') : `opens at ${opensAt ? opensAt.title : '—'}`}</span></div>`;
    }
    h += `<h3>Specialization</h3><div>`;
    for (const t of Object.values(SPECIALIZATION_TRACKS)) h += `<button data-otb="spec" data-s="${t.id}" ${rank.level < t.minRankLevel ? 'disabled' : ''}>${t.label} ×${t.bonusMultiplier}${career.specializationId === t.id ? ' ●' : ''}</button>`;
    h += `</div><p class="sub">Your track multiplies callout bonuses on its road classes. The ladder gates ON THE BEAT shifts only — the map itself is never locked.</p>`;
    if ((career.promotionLog || []).length) {
      h += `<h3>Promotions</h3>`;
      for (const p of career.promotionLog.slice(-3).reverse()) h += `<div class="row"><span>${p.title}</span><span class="sub">${new Date(p.at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · at ${p.xp} XP</span></div>`;
    }
    return h;
  }
  function dispatchView() {
    const last = loadLedger()[0];
    let h = `<h3>Dispatch Callouts <span class="badge">SEASON PASS</span></h3>`;
    if (shift?.callout) h += calloutCard();
    else if (shift) h += `<p class="sub">You are on shift and the net is quiet — callouts arrive as the city calls them in. Keep patrolling.</p>`;
    else h += `<p class="sub">Callouts ride the net while you are on shift. Start a shift from the Shift door and dispatch will put you on the call — named citizens, a response window, and the in-jurisdiction bonus.</p>`;
    h += `<h3>Citizens on file</h3>`;
    const filed = BEATS.map((b) => ({ citizen: b.citizen, beat: b, mem: memOf(b.citizen.id) })).filter((x) => x.mem.lastCallout || x.mem.encounters > 0);
    if (!filed.length) h += `<p class="sub">No encounters yet. The citizens on these beats are semi-souls — statistical residents who wake on talk; the board remembers every stop.</p>`;
    for (const x of filed) {
      const m = x.mem;
      h += `<div class="card"><strong>${x.citizen.name}</strong> · ${x.citizen.archetype} · ${JURIS_LABEL[x.beat.jurisdictionId]}<br>
      <span class="sub">${m.encounters} encounter${m.encounters === 1 ? '' : 's'} · ${m.warnings} warning${m.warnings === 1 ? '' : 's'} · ${m.tickets} ticket${m.tickets === 1 ? '' : 's'}${m.lastCallout ? ` · last callout +${m.lastCallout.bonus} cr (${m.lastCallout.inJurisdiction ? 'in jurisdiction' : 'cross-jurisdiction'})` : ''}</span></div>`;
    }
    if (last) h += `<p class="sub">Last shift's calls: ${last.calloutsCompleted} completed · +${last.breakdown.calloutPay} cr in callout bonuses.</p>`;
    return h;
  }
  function shiftView(rank, last) {
    let h = '';
    if (!shift) {
      h += `<h3>Jurisdiction</h3><div>`;
      for (const j of Object.keys(JURIS_LABEL)) {
        const un = (career.unlockedJurisdictions || []).includes(j);
        h += `<button data-otb="juris" data-j="${j}" ${un ? '' : 'disabled'}>${un ? '' : '🔒 '}${JURIS_LABEL[j]}${j === career.activeJurisdictionId ? ' ●' : ''}</button>`;
      }
      h += `</div><p style="margin-top:10px"><button class="primary" data-otb="start">Start Shift — ${JURIS_LABEL[career.activeJurisdictionId]}</button></p>
      <p class="sub">Free patrol in your roster unit. Violators are living traffic running 9+ over; lightbar (L) starts the stop, the driver yields, hold behind them to write it up with the house engine's own fine math. Shift pay: 150 base + rank bonus + 25/warning + 40/citation + 30/zero-flee stop. Non-kinetic: no ramming, no PIT, no weapons — contact cancels the stop. Rank, XP and your specialization live on the Career Ladder door; live calls ride the Dispatch door.</p>`;
      if (last) { h += `<div class="card"><strong>Last Shift ${last.id}</strong> · ${JURIS_LABEL[last.jurisdictionId]} · +${last.totalCredits} cr<br><span class="sub">Base ${last.breakdown.basePay} · Rank +${last.breakdown.rankBonus} · Stops +${last.breakdown.enforcementPay} · Calls +${last.breakdown.calloutPay} · ${last.stops} stops · filed to ${last.filedTo}</span></div>`;
        if (last.bodycam) {
          h += `<div class="card"><strong>Bodycam</strong> · ${last.bodycam.footageRef || 'footage filed'}<br><span class="sub">Filed to the Chief's review queue (Chief Howard Rice) — the footage rides this shift report.</span>`;
          if (lastFootage && window.BBExchange) h += window.BBExchange.buildSendFormHTML({ gameId: 'on-the-beat', kind: 'bodycam' });
          h += `</div>`;
        }
      }
    } else {
      const s = shift;
      h += `<h3>On Shift — ${JURIS_LABEL[s.jurisdictionId]} · ${s.roster.department}</h3>
      <p class="sub">${s.officer?.name || 'Officer'} · unit ${s.roster.vehicleId} · State: <strong>${s.state.replaceAll('_', ' ')}</strong><br>
      Stops ${s.stops} · Citations ${s.citations} · Warnings ${s.warnings} · Callouts ${s.calloutsCompleted} · XP this shift ${s.xpEarned}</p>`;
      try {
        const rec = cam && cam.recIndicator ? cam.recIndicator() : null;
        const port = window.BBMemberIdentity && window.BBMemberIdentity.portraitFor ? window.BBMemberIdentity.portraitFor('officer') : null;
        if (rec && rec.visible) h += `<p class="sub"><span class="hot">${rec.label}</span> — bodycam rolling; the footage files to the Chief's review queue at end of shift.</p>`;
        if (port && port.hasPhoto) h += `<p class="sub"><img src="${port.photoDataUrl}" alt="Officer portrait" style="width:44px;height:44px;object-fit:cover;border-radius:50%;border:2px solid #c9a227;vertical-align:middle"> ${port.displayName || 'Member officer'} — on duty, on camera.</p>`;
      } catch { /* bodycam garnish */ }
      h += calloutCard();
      if (s.hot) {
        const c = s.hot.car; const P = host.player(); const d = Math.round(Math.hypot(c.x - P.x, c.z - P.z));
        h += `<div class="card"><span class="hot">HOT UNIT</span> — ${s.hot.citizen.name}, ${s.hot.citizen.vehicleLabel} · ${Math.round(s.hot.over)} mph over · ${d} m ${s.hot.state === 'YIELDING' ? '· YIELDING — pull in behind and hold' : ''}</div>
        ${s.state === 'LIGHTBAR_LOCK' ? '<button class="primary" data-otb="lightbar">LIGHTBAR (L)</button>' : ''}`;
      } else h += `<p class="sub">Patrolling — traffic is live; a violator will show hot shortly. Dispatch callouts arrive on the net as they come in.</p>`;
      h += `<p><button class="danger" data-otb="end">End Shift — file report to the Chief</button></p>`;
    }
    return h;
  }
  function render() {
    if (!panel) return;
    const rank = rankForXp(career.xp);
    const last = loadLedger()[0];
    const pct = rank.nextRankXp ? Math.min(100, Math.round(100 * (career.xp - rank.minXp) / (rank.nextRankXp - rank.minXp))) : 100;
    let h = `<button data-otb="close" data-close aria-label="Close">✕</button>
    <h2>ON THE BEAT <span class="badge">VIP</span></h2>
    <p class="sub">Patrol the Living City · ${rank.title} · ${career.xp} XP · +${rank.shiftPayBonus} cr rank pay · Shifts: ${career.shiftsCompleted || 0}<br>
    Chief of Police, all jurisdictions: Howard Rice — every call, complaint and review files to the Chief's desk. Beta: open to all players, memberships not on sale. Play credits only.</p>
    ${viewTabs()}`;
    if (panelView === 'career') h += careerView(rank, pct);
    else if (panelView === 'dispatch') h += dispatchView();
    else h += shiftView(rank, last);
    panel.innerHTML = h;
    const sf = panel.querySelector('form.bb-send-form');
    if (sf && lastFootage && cam && window.BBExchange) {
      try { window.BBExchange.bindSendForm(sf, window.BBExchange.exchange(), cam.sendInput(lastFootage)); } catch { /* garnish */ }
    }
  }

  return { openPanel, tick, get onShift() { return !!shift; }, career, SHIFT_PAY, CAREER_RANKS, BEATS };
}
