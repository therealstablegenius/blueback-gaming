// Blueback SimKit — Truth Logistics rig visuals (host-side, Three.js).
//
// Built in the floor's own pattern (i70-fleet.js): original shapes made
// from numbers, one geometry batch per body kind, "looks only — it reads
// where the sim has put each vehicle and never writes the drive."
//
// WHY PROCEDURAL: the repo has NO Freightliner 3D cab model. The
// photoreal programme's own MANIFEST (assets/photoreal/MANIFEST.md,
// 2026-12-22) lists "tractor cab (Peterbilt/Freightliner-class
// proportions, original)" as a next gap, still unbuilt; the only trailer
// GLB is the 53 ft dry van in BLUEBACK FREIGHT livery
// (semi-trailer-53ft-blueback_lod0.glb) with no cab. So the tractor here
// is a Freightliner-class procedural cab in the i70-fleet.js buildTractor
// idiom, wearing Truth black-and-gold; singles may alternatively skin
// the staged 53 ft GLB with the Truth side texture below. Doubles and
// triples are articulated pup chains (28.5 ft pups + converter dollies)
// — no pup model exists in the repo, so pups are procedural too, in the
// same idiom. Named honestly: this is the repo's vehicle idiom, not a
// licensed Freightliner model.
//
// LIVERY: canvas texture generated from the fleet palette in
// truth-logistics-data.js (black trailer, gold band, TRUTH LOGISTICS
// lettering, HQ city line) — drawn from the repo rig art's scheme
// (truth-and-i70/assets/truth-logistics-rig-i70.webp), not copied pixels.
//
// SIGNAGE / CAMPAIGN ROTATION: each trailer's side carries a banner
// panel whose material is bb-campaign's bannerSkin(slot) — the existing
// in-game signage rotation (HRM pack 00:00–12:00 CT, campaign pack
// 12:00–24:00 CT, inside games only; pack "on":false or app-store
// builds show none of it). The Truth livery texture is the panel's base
// identity underneath the rotation slot frame; nothing campaign is
// hard-coded here and nothing leaves the game world.

import * as THREE from '../three.module.js';
import { bannerSkin } from '../bb-campaign.js';
import { COMPANY, CONFIGS } from './truth-logistics-data.js';

const L = COMPANY.livery;

/** Canvas livery texture for a trailer side (or the 53 ft GLB re-skin). */
export function truthSideTexture(makeCanvas, { pup = false } = {}) {
  const c = makeCanvas(1024, 256), g = c.getContext('2d');
  g.fillStyle = '#101014'; g.fillRect(0, 0, 1024, 256);
  g.fillStyle = '#c99700'; g.fillRect(0, 178, 1024, 10);            // gold band
  g.fillStyle = '#d8b13a'; g.font = 'bold 92px Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText(pup ? 'TRUTH' : 'TRUTH LOGISTICS', 48, 96);
  g.font = 'bold 34px Arial, sans-serif'; g.fillStyle = '#e8e2d2';
  g.fillText('OKLAHOMA CITY, OK', 50, 152);
  g.font = '28px Arial, sans-serif';
  g.fillText('USDOT 3927148 · MC 1472201', 560, 152);               // fictional in-world numbers
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); return m;
}

/** Freightliner-class tractor: black cab, gold stripe, chrome tanks. */
export function buildTruthTractor() {
  const grp = new THREE.Group();
  const black = new THREE.MeshStandardMaterial({ color: L.cab, roughness: 0.45, metalness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: L.stripe, roughness: 0.35, metalness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, roughness: 0.25, metalness: 0.9 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x1a2733, roughness: 0.1, metalness: 0.4 });
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
  // hood + cab + sleeper (z forward), overall ~7.3 m
  grp.add(box(2.5, 1.15, 1.9, black, 0, 1.25, 2.55));                 // hood
  grp.add(box(2.5, 1.9, 1.7, black, 0, 1.95, 0.95));                  // cab
  grp.add(box(2.44, 0.85, 1.55, glass, 0, 2.45, 1.06));               // windshield band
  grp.add(box(2.55, 2.25, 1.9, black, 0, 2.05, -0.95));               // sleeper
  grp.add(box(2.56, 0.28, 3.6, gold, 0, 1.32, -0.1));                 // gold stripe
  grp.add(box(2.2, 0.5, 0.12, chrome, 0, 0.85, 3.52));                // grille/bumper
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.5, 12), chrome);
  tank.rotation.z = Math.PI / 2; tank.position.set(0, 0.72, 0.6); grp.add(tank);
  const wg = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 14);
  for (const [x, z] of [[-1.05, 2.6], [1.05, 2.6], [-1.05, -1.15], [1.05, -1.15], [-1.05, -2.15], [1.05, -2.15]]) {
    const w = new THREE.Mesh(wg, tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.52, z); grp.add(w);
  }
  return grp;
}

/** One trailer (van or pup) with livery sides + rotation banner panel. */
export function buildTruthTrailer({ lenM, pup = false, bannerSlot = 0, makeCanvas }) {
  const grp = new THREE.Group();
  const side = new THREE.MeshStandardMaterial({ map: truthSideTexture(makeCanvas, { pup }), roughness: 0.6, metalness: 0.15 });
  const plain = new THREE.MeshStandardMaterial({ color: L.trailer, roughness: 0.6, metalness: 0.15 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.9, lenM),
    [side, side, plain, plain, plain, plain]);
  body.position.y = 2.55; grp.add(body);
  // Rotation banner panel on both sides: bb-campaign bannerSkin — the
  // material the existing loader reserves "for a bus or trailer banner".
  for (const sx of [-1.32, 1.32]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(lenM * 0.52, 1.5), bannerSkin(bannerSlot));
    panel.position.set(sx, 2.7, 0); panel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    grp.add(panel);
  }
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
  const wg = new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12);
  for (const [x, z] of [[-1.05, -lenM / 2 + 1.1], [1.05, -lenM / 2 + 1.1], [-1.05, -lenM / 2 + 2.1], [1.05, -lenM / 2 + 2.1]]) {
    const w = new THREE.Mesh(wg, tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.5, z); grp.add(w);
  }
  grp.userData.lenM = lenM;
  return grp;
}

/** Converter dolly between pups (doubles/triples). */
export function buildDolly() {
  const grp = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, roughness: 0.7, metalness: 0.5 });
  grp.add(box(1.6, 0.25, 1.5, steel, 0, 0.62, 0));
  const wg = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
  const tyre = new THREE.MeshStandardMaterial({ color: 0x0b0b0b, roughness: 0.9 });
  for (const x of [-0.95, 0.95]) { const w = new THREE.Mesh(wg, tyre); w.rotation.z = Math.PI / 2; w.position.set(x, 0.42, 0); grp.add(w); }
  return grp;
}

/**
 * A full combination for one unit. Host places the group at the
 * tractor's route position/heading, then positions each trailer from
 * the sim's hitch chain (trailerOffsetsM in truth-fleet.js): trailer k
 * sits at arc-length offset[k] behind the tractor along the road, with
 * its own heading from the road at that arc-length — true articulation,
 * not a rigid train.
 */
export function buildTruthCombination(configId, { bannerSlot = 0, makeCanvas } = {}) {
  const cfg = CONFIGS[configId];
  const grp = new THREE.Group();
  const tractor = buildTruthTractor(); grp.add(tractor);
  const trailers = [], dollies = [];
  for (let k = 0; k < cfg.trailers; k++) {
    const t = buildTruthTrailer({ lenM: cfg.trailerLenM, pup: cfg.trailers > 1, bannerSlot: bannerSlot + k, makeCanvas });
    trailers.push(t); grp.add(t);
    if (k > 0) { const d = buildDolly(); dollies.push(d); grp.add(d); }
  }
  grp.userData = { config: configId, trailers, dollies, totalLenM: cfg.totalLenM, turnFactor: cfg.turnFactor };
  return grp;
}
