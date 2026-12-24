// ============================================================================
// IN THE MARGIN — the Armory (game code / data).
// Howard's directive (2026-12-23): pull the blade assets — clarified by him
// the same day: the movies are his reference for SKILLS he wants in the game
// (see js/skills-plus.js, the BLADE discipline). The armory itself holds
// Howard's OWN blade material from his own projects — nothing from any
// franchise, no third-party IP.
//
// PULLED (with provenance):
//  - The Tactical Blade + its blade-edge attachment set (Factory Edge /
//    Carbon Edge / EMP Emitter), from Howard's Truth Ave ArsenalSystem
//    (~/workspace/itch-uploads/truth-ave/truth-ave-arsenal.js) — the full
//    source files are copied byte-identical to game/assets/blueback-armory/
//    as reference. The blade's stats below are extracted from that source;
//    its AfroKoin shop pricing does NOT carry over (this game has no shop
//    currency — the blade is expedition kit, earned through the BLADE
//    discipline, js/skills-plus.js).
//  - INFINITE QUEEN SLOT: Howard directed pulling the Infinite Queen
//    player-skills package and armory "as well" (2026-12-23). That source
//    has not been received anywhere reachable (searched: workspace, memory,
//    his GitHub) — the slot below stands open and labeled, exactly as the
//    Build 2 spec §9 records. Nothing is invented in its name.
//
// The blade is the fight verb for the danger layer (serpents, predators) —
// see the BLADE discipline's escape/threat mechanics in skills-plus.js.
// This module is data + a small procedural viewmodel-style mesh builder in
// the same spirit as the arsenal's kit builder (grip, guard, blade, tip).
// STATUS: game code. NOT run-tested — pending Howard's run approval.
// ============================================================================
import * as THREE from "./three.module.js";

export const ARMORY = {
  // From Howard's Truth Ave arsenal (tactical_blade entry + edge catalogue).
  tacticalBlade: {
    id: "tactical_blade",
    name: "Tactical Blade",
    source: "Truth Ave — ArsenalSystem (Howard Rice / Blueback Gaming)",
    desc: "Melee blade: instant slash, no ammo. In the Margin it is the climber's answer to the ravine — reach, escape, and a tracked throw (BLADE discipline).",
    ballistics: { melee: true, damage: 85, reachM: 2.6, swingRpm: 110 },
    edges: {
      plain_edge:  { name: "Factory Edge", damageMult: 1.0 },
      carbon_edge: { name: "Carbon Edge", damageMult: 1.3 },
      emp_emitter: { name: "EMP Emitter", damageMult: 1.0, emp: 2.5 },
    },
  },
  // INFINITE QUEEN — pulled 2026-12-23 from the LIVE game at
  // bluebackgaming.com/infinite-queen (Howard chose the live pull when the
  // source package could not be found). Live source archived byte-identical
  // in vendor/infinite-queen-live/. Skills live in js/queen.js (QUEEN
  // discipline); the bow below is a working verb there (hold H, release).
  infiniteQueen: {
    id: "infinite_queen",
    name: "Infinite Queen Armory",
    source: "Infinite Queen, Episode I (Howard Rice / Blueback Gaming) — live pull",
    received: true,
    items: [
      {
        id: "queen_bow",
        name: "Queen Bow",
        desc: "Draw-and-release bow: hold H to draw, release to loose. Arrows fly on this world's gravity and stick where they land; long shots (40m+) earn QUEEN XP. Her hunting verb, beside the Tactical Blade.",
        ballistics: { drawTimeS: 1.1, speedMin: 16, speedMax: 46, gravity: 16.0 },
      },
      {
        id: "queen_wing",
        name: "Queen's Wing",
        desc: "Wing glide: hold Space in the air with the paraglider stowed — a slower, tighter glide than the canopy. Earned through the QUEEN discipline; sink rate improves by tier.",
        ballistics: null,
      },
      {
        id: "queen_pistols",
        name: "Her Pistols (1 / 2)",
        desc: "Present in Infinite Queen. NOT integrated into the Margin — whether firearms belong on the mountain is Howard's explicit call, still open.",
        ballistics: null,
        integrated: false,
      },
    ],
  },
};

export function armoryItems() {
  const items = [{
    ...ARMORY.tacticalBlade,
    edges: Object.entries(ARMORY.tacticalBlade.edges).map(([id, e]) => ({ id, ...e })),
  }];
  return items;
}

// Small procedural blade mesh (grip / guard / blade / tip), echoing the
// arsenal kit builder's proportions. Local -Z = forward (blade out).
export function buildBladeMesh(edgeId = "plain_edge") {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({
    color: edgeId === "carbon_edge" ? 0x1a1a1a : 0xd6d9de,
    metalness: 1, roughness: 0.12,
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x24211c, roughness: 0.85 });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.09, 0.68), steel);
  blade.position.set(0, 0.02, -0.42);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.14, 4), steel);
  tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0.02, -0.82); tip.scale.x = 0.25;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x8f8574, metalness: 0.8, roughness: 0.35 }));
  guard.position.set(0, 0.01, -0.08);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.24, 8), gripMat);
  handle.rotation.x = Math.PI / 2; handle.position.set(0, 0, 0.06);
  g.add(blade, tip, guard, handle);
  g.name = "TacticalBlade";
  return g;
}
