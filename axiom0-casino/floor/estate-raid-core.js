/**
 * RANCH RAIDS — the rules, with nothing drawn (testable in Node).
 *  Land on someone else's ranch and you can fight them for it. An owner who is online gets 60 seconds to come
 *  defend; an owner who is offline (or never comes) leaves it to the ranch hands. The loser pays a 20% AFK toll
 *  to the winner. An owner who loses gives up that deed (the raider gets it) and the ranch starts over: its farm
 *  resets, and if it was their only deed, their next one is free again.
 *  AFK are Blueback test tokens: no real money.
 */
export const RAID_TOLL = 0.2, FIGHTER_HP = 100, HANDS_OFFLINE = 6, HANDS_DEFENDED = 3;
export const RANCH_HANDS = ['enforcer', 'enforcer', 'marksman', 'enforcer', 'breacher', 'enforcer'];

/** The fallback gun on every ranch, for players with nothing from the Truth Ave armory. */
export const RANCH_RIFLE = Object.freeze({ id: 'ranch_rifle', category: 'WEAPON', name: 'Ranch Lever Rifle', key: '1', costAFK: 0,
  ballistics: { muzzleVelMps: 610, fireRateRpm: 95, magCapacity: 8, damage: 38, headshotMult: 1.6, spreadRad: 0.006, recoilPitchRad: 0.05, recoilYawRad: 0.012, reloadSec: 2.4, rangeM: 180 },
  color: 0x6b4a2a, accent: 0xd4a54a, pbrSpec: { metalness: 0.5, roughness: 0.45, emissiveHex: 0x000000 } });

/** Your gun for the fight: what you have equipped in the Truth Ave armory if you own it (and it shoots), else the ranch rifle. */
export function pickWeapon(save, catalog) {
  const A = save && save.armory, id = A && A.equipped, w = id && catalog.find((x) => x.id === id);
  if (w && A.owned.includes(id) && !w.ballistics.melee) return w;
  const any = A && catalog.find((x) => A.owned.includes(x.id) && !x.ballistics.melee);
  return any || RANCH_RIFLE;
}
/** Owner lost: the deed goes, the ranch starts over, the toll comes off. Returns the toll. */
export function loseRanch(save, estate) {
  save.estates = Array.isArray(save.estates) ? save.estates.filter((e) => e !== estate) : [];
  if (save.farm && save.farm[estate]) delete save.farm[estate];
  if (save.estateLast && save.estateLast.id === estate) delete save.estateLast;
  return payToll(save);
}
/** Raider won: the deed is theirs. */
export function winRanch(save, estate) { save.estates = Array.isArray(save.estates) ? save.estates : []; if (!save.estates.includes(estate)) save.estates.push(estate); return save.estates; }
/** The loser's toll: 20% of their AFK (whole tokens). */
export function payToll(save) { const afk = Math.max(0, Math.floor(Number(save.afk ?? 250))), toll = Math.floor(afk * RAID_TOLL); save.afk = afk - toll; return toll; }
/** A shot: damage after armor (armor soaks half until it's gone). Returns { hp, armor }. */
export function takeHit(hp, armor, dmg) { const soak = Math.min(armor, dmg * 0.5); return { hp: Math.max(0, hp - (dmg - soak)), armor: armor - soak }; }
/** Ray (origin o, unit dir d) against an upright cylinder (x, z, y0..y1, radius r): distance along the ray or -1. */
export function rayCylinder(o, d, c) {
  const ox = o.x - c.x, oz = o.z - c.z, a = d.x * d.x + d.z * d.z, b = 2 * (ox * d.x + oz * d.z), cc = ox * ox + oz * oz - c.r * c.r;
  if (a < 1e-9) return -1; const disc = b * b - 4 * a * cc; if (disc < 0) return -1;
  for (const t of [(-b - Math.sqrt(disc)) / (2 * a), (-b + Math.sqrt(disc)) / (2 * a)]) { if (t < 0) continue; const y = o.y + d.y * t; if (y >= c.y0 && y <= c.y1) return t; }
  return -1;
}
