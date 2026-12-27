// Blueback SimKit — spatial / scenario interchange (Simulation Standards,
// charter §2). Before this cycle rig layouts and scenarios lived only as
// code: a yard rig was whatever yardStart() built, a scenario was whatever
// object literals a lab module happened to pass to ScenarioGraph, and there
// was no way to save, diff, hash, hand off, or validate either one outside
// the process that created it (audit: Spatial interchange 1, design-guide).
//
// This module is the versioned interchange format of record for the line:
//   schema  "blueback-simkit-rig-scenario-1"
//   version 1
// A document is plain JSON data — no functions, no class instances, no
// live state. It carries:
//   rig      { id, kind, parts[] }   — the spatial layout of a machine:
//              each part is a disc/segment frame {kind, x, z, yaw, front,
//              back, hitch, drawbar?} in the local ENU yard frame (metres,
//              radians), exactly the fields yardStart()/yardStep() use.
//   env      the extended-dynamics environment record (ENV_DEFAULTS keys
//              plus seed), with the same ranges the dynamics core clamps to.
//   scenario (optional) a data-only ScenarioGraph: nodes with string `next`
//              routing, numeric effects and credits. Function routing
//              (`next` as a function, `requires`, `outcome`) is NOT
//              serializable and is rejected by name, never silently dropped.
//
// OpenDRIVE / OpenSCENARIO / OpenUSD / 3D Tiles are design guides here
// (charter §2): this format borrows their discipline — versioned schema,
// explicit frames/units, data-not-code scenarios — and claims conformance
// to none of them. No XODR/USD import or export is claimed.
//
// Canonical form: serialization goes through simkit-replay's canonicalState
// (keys sorted recursively, numbers rounded to the 1e-6 quantum), so two
// documents with the same meaning serialize byte-identically regardless of
// key order, and documentHash() is the same FNV-1a state hash the Grade 1
// determinism harness uses. Validation is strict and bounded: unknown keys
// are errors (a misspelled field must not silently become a default),
// loop bounds are fixed (<=16 parts, <=128 nodes, <=16 choices/node,
// <=256 KiB serialized), and every error is reported, sorted, in one pass.
import { canonicalState, stateHash } from './simkit-replay.js';
import { ScenarioGraph } from './simkit-core.js';

export const INTERCHANGE_SCHEMA = 'blueback-simkit-rig-scenario-1';
export const INTERCHANGE_VERSION = 1;
export const MAX_PARTS = 16;
export const MAX_NODES = 128;
export const MAX_CHOICES = 16;
export const MAX_BYTES = 256 * 1024;

const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const PART_KINDS = new Set(['tractor', 'trailer', 'dolly']);
const PART_KEYS = new Set(['kind', 'x', 'z', 'yaw', 'front', 'back', 'hitch', 'drawbar']);
const ENV_KEYS = new Set(['windDir', 'windSpeed', 'gust', 'surface', 'load', 'fatigue', 'seed']);
const DOC_KEYS = new Set(['schema', 'version', 'rig', 'env', 'scenario']);
const RIG_KEYS = new Set(['id', 'kind', 'parts']);
const SCENARIO_KEYS = new Set(['id', 'title', 'tier', 'start', 'nodes']);
const NODE_KEYS = new Set(['id', 'name', 'terminal', 'choices']);
const CHOICE_KEYS = new Set(['text', 'credit', 'next', 'effects']);
const EFFECT_AXES = new Set(['reputation', 'condition', 'budget', 'time']);
const TIERS = new Set(['guided', 'standard', 'exam']);

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isFin = (v) => typeof v === 'number' && Number.isFinite(v);

// Reject anything JSON cannot carry losslessly, by path. Functions in a
// scenario graph are the common case: they must be named, not dropped.
function scanSerializable(v, path, errors, seen) {
  if (typeof v === 'function' || typeof v === 'symbol' || typeof v === 'bigint' || v === undefined) {
    errors.push(`${path}: non-serializable ${typeof v}`);
    return;
  }
  if (typeof v === 'number' && !Number.isFinite(v)) { errors.push(`${path}: non-finite number`); return; }
  if (v && typeof v === 'object') {
    if (seen.has(v)) { errors.push(`${path}: circular reference`); return; }
    seen.add(v);
    if (Array.isArray(v)) v.forEach((x, i) => scanSerializable(x, `${path}[${i}]`, errors, seen));
    else for (const k of Object.keys(v)) scanSerializable(v[k], `${path}.${k}`, errors, seen);
    seen.delete(v);
  }
}

function unknownKeys(obj, allowed, path, errors) {
  for (const k of Object.keys(obj)) if (!allowed.has(k)) errors.push(`${path}: unknown key "${k}"`);
}

// Validate a document (object form). Returns {ok, errors} with errors
// sorted so reports and test expectations are deterministic. Never throws.
export function validateDocument(doc) {
  const errors = [];
  if (!isObj(doc)) return { ok: false, errors: ['document: must be an object'] };
  scanSerializable(doc, 'document', errors, new Set());
  if (errors.length) return { ok: false, errors: errors.sort() };
  unknownKeys(doc, DOC_KEYS, 'document', errors);
  if (doc.schema !== INTERCHANGE_SCHEMA) errors.push(`schema: must be "${INTERCHANGE_SCHEMA}"`);
  if (doc.version !== INTERCHANGE_VERSION) errors.push(`version: must be ${INTERCHANGE_VERSION}`);

  // --- rig (required) ---
  if (!isObj(doc.rig)) errors.push('rig: required object');
  else {
    unknownKeys(doc.rig, RIG_KEYS, 'rig', errors);
    if (typeof doc.rig.id !== 'string' || !ID_RE.test(doc.rig.id)) errors.push('rig.id: invalid id');
    if (typeof doc.rig.kind !== 'string' || !doc.rig.kind) errors.push('rig.kind: required string');
    if (!Array.isArray(doc.rig.parts) || doc.rig.parts.length < 1 || doc.rig.parts.length > MAX_PARTS) {
      errors.push(`rig.parts: must be an array of 1..${MAX_PARTS} parts`);
    } else {
      doc.rig.parts.forEach((p, i) => {
        const at = `rig.parts[${i}]`;
        if (!isObj(p)) { errors.push(`${at}: must be an object`); return; }
        unknownKeys(p, PART_KEYS, at, errors);
        if (!PART_KINDS.has(p.kind)) errors.push(`${at}.kind: must be one of tractor|trailer|dolly`);
        for (const f of ['x', 'z', 'yaw', 'front', 'back', 'hitch']) if (!isFin(p[f])) errors.push(`${at}.${f}: finite number required`);
        if (p.drawbar !== undefined && !isFin(p.drawbar)) errors.push(`${at}.drawbar: finite number required`);
        for (const f of ['front', 'back']) if (isFin(p[f]) && p[f] < 0) errors.push(`${at}.${f}: must be >= 0`);
      });
      if (doc.rig.parts[0] && doc.rig.parts[0].kind !== 'tractor') errors.push('rig.parts[0].kind: first part must be the tractor');
    }
  }

  // --- env (required) ---
  if (!isObj(doc.env)) errors.push('env: required object');
  else {
    unknownKeys(doc.env, ENV_KEYS, 'env', errors);
    for (const k of Object.keys(doc.env)) if (!isFin(doc.env[k])) errors.push(`env.${k}: finite number required`);
    if (isFin(doc.env.windSpeed) && doc.env.windSpeed < 0) errors.push('env.windSpeed: must be >= 0');
    if (isFin(doc.env.gust) && doc.env.gust < 0) errors.push('env.gust: must be >= 0');
    if (isFin(doc.env.surface) && (doc.env.surface < 0.35 || doc.env.surface > 1.15)) errors.push('env.surface: must be in [0.35, 1.15] (dynamics clamp band)');
    if (isFin(doc.env.load) && (doc.env.load < 0 || doc.env.load > 1)) errors.push('env.load: must be in [0, 1]');
    if (isFin(doc.env.fatigue) && (doc.env.fatigue < 0 || doc.env.fatigue > 1)) errors.push('env.fatigue: must be in [0, 1]');
    if (doc.env.seed !== undefined && (!Number.isInteger(doc.env.seed))) errors.push('env.seed: integer required');
  }

  // --- scenario (optional, data-only) ---
  if (doc.scenario !== undefined) {
    const sc = doc.scenario;
    if (!isObj(sc)) errors.push('scenario: must be an object');
    else {
      unknownKeys(sc, SCENARIO_KEYS, 'scenario', errors);
      if (typeof sc.id !== 'string' || !ID_RE.test(sc.id)) errors.push('scenario.id: invalid id');
      if (sc.tier !== undefined && !TIERS.has(sc.tier)) errors.push('scenario.tier: must be guided|standard|exam');
      if (!Array.isArray(sc.nodes) || sc.nodes.length < 1 || sc.nodes.length > MAX_NODES) {
        errors.push(`scenario.nodes: must be an array of 1..${MAX_NODES} nodes`);
      } else {
        const ids = new Set();
        sc.nodes.forEach((n, i) => {
          const at = `scenario.nodes[${i}]`;
          if (!isObj(n)) { errors.push(`${at}: must be an object`); return; }
          unknownKeys(n, NODE_KEYS, at, errors);
          if (typeof n.id !== 'string' || !ID_RE.test(n.id)) errors.push(`${at}.id: invalid id`);
          else if (ids.has(n.id)) errors.push(`${at}.id: duplicate node id "${n.id}"`);
          else ids.add(n.id);
          if (typeof n.name !== 'string' || !n.name || n.name.length > 200) errors.push(`${at}.name: required string <= 200 chars`);
          if (n.terminal !== undefined && typeof n.terminal !== 'boolean') errors.push(`${at}.terminal: boolean required`);
          if (n.choices !== undefined) {
            if (!Array.isArray(n.choices) || n.choices.length > MAX_CHOICES) errors.push(`${at}.choices: array of <= ${MAX_CHOICES} required`);
            else n.choices.forEach((c, j) => {
              const cat = `${at}.choices[${j}]`;
              if (!isObj(c)) { errors.push(`${cat}: must be an object`); return; }
              unknownKeys(c, CHOICE_KEYS, cat, errors);
              if (typeof c.text !== 'string' || !c.text || c.text.length > 200) errors.push(`${cat}.text: required string <= 200 chars`);
              if (c.credit !== undefined && (!isFin(c.credit) || c.credit < -1 || c.credit > 1)) errors.push(`${cat}.credit: must be in [-1, 1]`);
              if (c.next !== undefined && typeof c.next !== 'string') errors.push(`${cat}.next: string node id or "end" required (function routing is not serializable)`);
              if (c.effects !== undefined) {
                if (!isObj(c.effects)) errors.push(`${cat}.effects: object required`);
                else for (const [k, v] of Object.entries(c.effects)) {
                  if (k !== 'meters' && !EFFECT_AXES.has(k) && !ID_RE.test(k)) errors.push(`${cat}.effects: invalid axis "${k}"`);
                  if (k === 'meters') { if (!isObj(v)) errors.push(`${cat}.effects.meters: object required`); else for (const mv of Object.values(v)) if (!isFin(mv)) errors.push(`${cat}.effects.meters: finite numbers required`); }
                  else if (!isFin(v)) errors.push(`${cat}.effects.${k}: finite number required`);
                }
              }
            });
          }
        });
        // Cross-references, checked only once ids are known.
        if (typeof sc.start !== 'string' || !ids.has(sc.start)) errors.push('scenario.start: must name an existing node');
        sc.nodes.forEach((n, i) => (n.choices || []).forEach((c, j) => {
          if (typeof c.next === 'string' && c.next !== 'end' && !ids.has(c.next)) errors.push(`scenario.nodes[${i}].choices[${j}].next: dangling node id "${c.next}"`);
        }));
      }
    }
  }
  errors.sort();
  return { ok: errors.length === 0, errors };
}

function assertValid(doc) {
  const { ok, errors } = validateDocument(doc);
  if (!ok) throw Error(`invalid interchange document: ${errors.join('; ')}`);
  return doc;
}

// Canonical serialization: key-sorted, quantum-rounded, byte-stable.
export function serializeDocument(doc) {
  assertValid(doc);
  const s = JSON.stringify(canonicalState(doc));
  if (s.length > MAX_BYTES) throw Error(`interchange document exceeds ${MAX_BYTES} bytes`);
  return s;
}

// Parse a serialized document (string) or re-validate an object. Returns a
// fresh canonical object (numbers already on the 1e-6 quantum grid).
export function parseDocument(input) {
  let doc = input;
  if (typeof input === 'string') {
    if (input.length > MAX_BYTES) throw Error(`interchange document exceeds ${MAX_BYTES} bytes`);
    try { doc = JSON.parse(input); } catch (e) { throw Error(`interchange document is not JSON: ${e.message}`); }
  }
  assertValid(doc);
  return canonicalState(doc);
}

export function documentHash(doc) { return stateHash(parseDocument(doc)); }

// Build a document from a live yard state (yardStart/yardStartEx output).
// Only the serializable layout fields are taken; live counters (speed,
// psi, hit lists, ...) are run state, not layout, and are named as such.
export function rigDocumentFromYard(state, { id = 'yard-rig', env = {} } = {}) {
  if (!state || !Array.isArray(state.parts)) throw Error('rigDocumentFromYard needs a yard state with parts[]');
  const parts = state.parts.map((p) => {
    const out = { kind: p.kind, x: p.x, z: p.z, yaw: p.yaw, front: p.front, back: p.back, hitch: p.hitch };
    if (p.drawbar !== undefined) out.drawbar = p.drawbar;
    return out;
  });
  const mergedEnv = { windDir: 0, windSpeed: 0, gust: 0, surface: 1, load: 0, fatigue: 0, ...(state.env || {}), ...env };
  return parseDocument({ schema: INTERCHANGE_SCHEMA, version: INTERCHANGE_VERSION, rig: { id, kind: state.kind, parts }, env: mergedEnv });
}

// Reconstruct a yard-state skeleton from a document's rig. The result has
// exactly the shape yardStep() consumes (plus zeroed run counters), so a
// reconstructed rig stepped with the same input log must replay to the
// same state hash as the original — that is the round-trip proof.
export function yardStateFromRig(doc) {
  const d = parseDocument(doc);
  return {
    kind: d.rig.kind,
    parts: d.rig.parts.map((p) => ({ ...p })),
    speed: 0, steer: 0, psi: 120, temp: 140, distance: 0,
    maxArt: 0, collision: 0, hit: [], stopped: false,
  };
}

// Build a runnable ScenarioGraph from a document's data-only scenario.
export function scenarioGraphFromDocument(doc) {
  const d = parseDocument(doc);
  if (!d.scenario) throw Error('document carries no scenario');
  const nodes = d.scenario.nodes.map((n) => ({
    id: n.id, name: n.name, ...(n.terminal ? { terminal: true } : {}),
    choices: (n.choices || []).map((c) => ({ ...c })),
  }));
  return new ScenarioGraph(nodes, { start: d.scenario.start, tier: d.scenario.tier || 'standard', title: d.scenario.title || d.scenario.id });
}
