/**
 * KC-3D LAW ENFORCEMENT ENGINE — the engine core.
 * Howard's kit (2026-12-28: src/systems/lawEnforcementEngine.js), woven into the floor
 * with ONLY the import paths adapted to the floor's module names
 * (kc-police-roster.js / kc-municipal-laws.js / kc-law-link-guard.js). Logic verbatim.
 *
 * Patrol detection, warnings, scaled tickets, fleeing escalation, court rulings,
 * localStorage persistence (record key 'living_city_driving_record_v2').
 * Court model: courtDueAt = issuance + COURT_WINDOW_MS (15 minutes). Pay from the
 * docket with play credits, plead guilty (−20% fine), or contest (30% dismissal when
 * the stop was not flee-escalated; otherwise a 50% fine/points reduction band).
 * The world side (patrol units, polygons, road class, signal nodes) is kc-police.js.
 */
import { POLICE_ROSTER } from './kc-police-roster.js';
import { MUNICIPAL_LAWS, getEffectiveSpeedLimit } from './kc-municipal-laws.js';
import { resolveLawLink } from './kc-law-link-guard.js';
import { resolveCitation } from './kc-law-citations.js';

/* THE LIVING CODE (staged institution build, 2026-12-29): additive changes only —
 * (a) Kansas City citations carry their real KCMO section via kc-law-citations.js;
 * (b) where the instituted code sets no general limit (KC highway), the world's
 * posted segment limit (frame.postedLimit) governs, and speeding is not evaluated
 * on that class when no posted limit is known. All other logic verbatim. */

const STORAGE_KEY = 'living_city_driving_record_v2';

const FINE_TIERS = [
  { minOver: 7, maxOver: 14, baseFine: 75, points: 1, label: 'Minor Speeding' },
  { minOver: 15, maxOver: 24, baseFine: 150, points: 2, label: 'Moderate Speeding' },
  { minOver: 25, maxOver: 999, baseFine: 300, points: 4, label: 'Excessive Speeding' }
];

const SIGNAL_FINE = { baseFine: 180, points: 2, label: 'Signal / Stop Violation' };
const COURT_WINDOW_MS = 1000 * 60 * 15;

export function createEnforcementState() {
  return {
    jurisdictionId: 'kansas_city',
    lastBannerAt: 0,
    bannerText: '',
    speedingTimer: 0,
    stopTimer: 0,
    pursuitActive: false,
    fleeSeconds: 0,
    pendingViolation: null,
    activeCitation: null
  };
}

export function loadDrivingRecord() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (_) {}
  return { warnings: 0, tickets: 0, points: 0, totalFinesPaid: 0, history: [], docket: [] };
}

export function saveDrivingRecord(record) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record));
  } catch (_) {}
  return record;
}

export function resolveJurisdiction(x, z, polygons = []) {
  for (const poly of polygons) {
    if (x >= poly.minX && x <= poly.maxX && z >= poly.minZ && z <= poly.maxZ) {
      return poly.id;
    }
  }
  return 'corridor_hp';
}

export function pickOfficer(jurisdictionId) {
  const dept = POLICE_ROSTER[jurisdictionId] || POLICE_ROSTER.corridor_hp;
  const officer = dept.officers[Math.floor(Math.random() * dept.officers.length)];
  return { jurisdictionId, department: dept.department, unitPrefix: dept.unitPrefix, vehicleId: dept.vehicleId, ...officer };
}

export function tickEnforcement(state, frame) {
  const {
    dt, x, z, speedMph, roadClass = 'local', isRuralCorridor = false,
    hasPatrolNearby = false, nodeViolation = null, polygons = [], now = Date.now()
  } = frame;

  const nextJurisdiction = resolveJurisdiction(x, z, polygons);
  const codeLimit = getEffectiveSpeedLimit(nextJurisdiction, roadClass, isRuralCorridor);
  const limit = codeLimit ?? (typeof frame.postedLimit === 'number' ? frame.postedLimit : null);
  const law = MUNICIPAL_LAWS[nextJurisdiction] || MUNICIPAL_LAWS.corridor_hp;

  if (nextJurisdiction !== state.jurisdictionId && now - state.lastBannerAt > 3000) {
    state.jurisdictionId = nextJurisdiction;
    state.lastBannerAt = now;
    state.bannerText = `Now entering ${law.jurisdiction} — ${law.department} · limit ${limit ?? 'posted'}`;
  }

  // Pull-over always ends pursuit cleanly
  if (state.pursuitActive) {
    if (speedMph < 3) {
      state.stopTimer += dt;
      if (state.stopTimer >= 1.5) {
        const record = loadDrivingRecord();
        const citation = evaluateViolation({
          jurisdictionId: state.pendingViolation?.jurisdictionId || state.jurisdictionId,
          violationType: state.pendingViolation?.type || 'speeding',
          mphOver: state.pendingViolation?.mphOver || 0,
          roadClass: state.pendingViolation?.roadClass || roadClass,
          limit: state.pendingViolation?.limit ?? limit,
          fleeSeconds: state.fleeSeconds,
          record
        });
        commitCitation(citation);
        state.activeCitation = citation;
        state.pursuitActive = false;
        state.pendingViolation = null;
        state.fleeSeconds = 0;
        state.stopTimer = 0;
      }
    } else {
      state.stopTimer = 0;
      state.fleeSeconds += dt;
    }
    return state;
  }

  if (!hasPatrolNearby) {
    state.speedingTimer = 0;
    return state;
  }

  const mphOver = limit == null ? 0 : speedMph - limit;
  if (limit != null && mphOver >= 7) {
    state.speedingTimer += dt;
    if (state.speedingTimer >= 2.5) {
      state.pursuitActive = true;
      state.fleeSeconds = 0;
      state.speedingTimer = 0;
      state.pendingViolation = { jurisdictionId: state.jurisdictionId, type: 'speeding', mphOver, roadClass, limit };
    }
  } else {
    state.speedingTimer = Math.max(0, state.speedingTimer - dt * 0.5);
  }

  if (nodeViolation && (nodeViolation === 'signal' || nodeViolation === 'stop')) {
    const cameraEnforced = nodeViolation === 'signal' && law.camerasEnabled;
    if (hasPatrolNearby || cameraEnforced) {
      state.pursuitActive = true;
      state.fleeSeconds = 0;
      state.pendingViolation = { jurisdictionId: state.jurisdictionId, type: nodeViolation, mphOver: 0 };
    }
  }

  return state;
}

export function evaluateViolation({ jurisdictionId, violationType, mphOver = 0, roadClass = null, limit = null, fleeSeconds = 0, record }) {
  const law = MUNICIPAL_LAWS[jurisdictionId] || MUNICIPAL_LAWS.corridor_hp;
  const officer = pickOfficer(jurisdictionId);
  const lawLink = resolveLawLink(law.lawRef);
  const isFirst = record.warnings === 0 && record.tickets === 0;

  const codeCitation = jurisdictionId === 'kansas_city'
    ? resolveCitation({ jurisdictionId, violationType, mphOver, roadClass, limit })
    : null;

  if (isFirst) {
    return {
      codeSection: codeCitation?.section || null,
      citationText: codeCitation?.citationText || null,
      id: `WRN-${Date.now()}`,
      type: 'WARNING',
      violation: violationType === 'speeding' ? `Speeding (+${Math.round(mphOver)} mph)` : SIGNAL_FINE.label,
      jurisdictionId,
      department: officer.department,
      officer,
      lawLink,
      voiceLine: officer.voiceLines.warning,
      fine: 0,
      points: 0,
      fleeEscalated: fleeSeconds > 8,
      courtDueAt: null,
      status: 'CLOSED',
      timestamp: Date.now()
    };
  }

  let baseFine = SIGNAL_FINE.baseFine;
  let points = SIGNAL_FINE.points;
  let label = SIGNAL_FINE.label;

  if (violationType === 'speeding') {
    const tier = FINE_TIERS.find(t => mphOver >= t.minOver && mphOver <= t.maxOver) || FINE_TIERS[0];
    baseFine = tier.baseFine;
    points = tier.points;
    label = `${tier.label} (+${Math.round(mphOver)} mph)`;
  }

  const repeatMult = Math.min(2.0, 1 + record.tickets * 0.15);
  const fleeTicks = fleeSeconds > 8 ? Math.floor((fleeSeconds - 8) / 8) + 1 : 0;
  const fleeMult = 1 + fleeTicks * 0.25;

  return {
    codeSection: codeCitation?.section || null,
    citationText: codeCitation?.citationText || null,
    id: `TKT-${Date.now()}`,
    type: 'TICKET',
    violation: label,
    jurisdictionId,
    department: officer.department,
    officer,
    lawLink,
    voiceLine: fleeTicks > 0 ? officer.voiceLines.fleeEnd : officer.voiceLines.ticket,
    fine: Math.round(baseFine * repeatMult * fleeMult),
    points: points + (fleeTicks > 0 ? 1 : 0),
    fleeEscalated: fleeTicks > 0,
    courtDueAt: Date.now() + COURT_WINDOW_MS,
    status: 'OPEN',
    timestamp: Date.now()
  };
}

export function commitCitation(citation) {
  const record = loadDrivingRecord();
  if (citation.type === 'WARNING') {
    record.warnings += 1;
    record.history.unshift(citation);
  } else {
    record.tickets += 1;
    record.points += citation.points;
    record.docket.unshift(citation);
  }
  return saveDrivingRecord(record);
}

export function payTicket(ticketId, spendPlayCredits) {
  const record = loadDrivingRecord();
  const idx = record.docket.findIndex(t => t.id === ticketId);
  if (idx === -1) return { ok: false, reason: 'Ticket not found' };
  const ticket = record.docket[idx];
  if (typeof spendPlayCredits === 'function' && !spendPlayCredits(ticket.fine)) {
    return { ok: false, reason: 'Insufficient play credits' };
  }
  ticket.status = 'PAID';
  record.totalFinesPaid += ticket.fine;
  record.docket.splice(idx, 1);
  record.history.unshift(ticket);
  saveDrivingRecord(record);
  return { ok: true, ticket, record };
}

export function resolveInCourt(ticketId, plea = 'contest') {
  const record = loadDrivingRecord();
  const idx = record.docket.findIndex(t => t.id === ticketId);
  if (idx === -1) return { ok: false, reason: 'Ticket not found' };
  const ticket = record.docket[idx];
  const roll = Math.random();

  if (plea === 'guilty') {
    ticket.fine = Math.round(ticket.fine * 0.8);
    ticket.status = 'REDUCED';
  } else if (roll < 0.3 && !ticket.fleeEscalated) {
    record.points = Math.max(0, record.points - ticket.points);
    ticket.fine = 0;
    ticket.points = 0;
    ticket.status = 'DISMISSED';
    record.docket.splice(idx, 1);
    record.history.unshift(ticket);
  } else if (roll < 0.75) {
    const reducedPts = Math.floor(ticket.points / 2);
    record.points = Math.max(0, record.points - (ticket.points - reducedPts));
    ticket.fine = Math.round(ticket.fine * 0.5);
    ticket.points = reducedPts;
    ticket.status = 'REDUCED';
  }

  saveDrivingRecord(record);
  return { ok: true, ticket, record };
}
