/** The Blueback Grand: see-through luxury cars furnished from the same plans the passengers use, and the people aboard. Original designs. */
import * as THREE from './three.module.js';
import { Kit, CAR_MODELS } from './kc-rail-stock.js';
import { PLANS, FLOOR as F } from './kc-rail-people.js';
const NAVY = 0x16284f, GOLD = 0xd9a441, WOOD = 0x6b4022, DARKWOOD = 0x3f2615, CREAM = 0xe9dcc3, LEATHER = 0xb98d5c, VELVET = 0x1f4c5c, WINE = 0x6d1f2b, MARBLE = 0xece8e1, STEEL = 0xb5bbc2, CARPET = 0x24365e, LINEN = 0xf6f3ec, WARM = 0xffdf9e, SCREEN = 0x8fc4ff, GREEN = 0x3c6a46, BLACK = 0x15161a;
/** Furniture, in a seat's own frame: +z is the way it faces. */
class Room extends Kit {
  at(layer, color, cx, cz, yaw, x0, x1, y0, y1, z0, z1) { const c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw)), X = [x0 * c + z0 * s, x1 * c + z1 * s], Z = [z0 * c - x0 * s, z1 * c - x1 * s]; return this.box(layer, color, cx + Math.min(...X), cx + Math.max(...X), F + y0, F + y1, cz + Math.min(...Z), cz + Math.max(...Z)); }
  r(color, x0, x1, y0, y1, z0, z1) { return this.box('room', color, x0, x1, F + y0, F + y1, z0, z1); }
  lamp(x, y, z, r = 0.07, color = WARM) { return this.box('glow', color, x - r, x + r, F + y - r, F + y + r, z - r, z + r); }
  chair(x, z, yaw, color, { w = 0.27, back = 0.72, arms = true } = {}) { const q = (c, ...b) => this.at('room', c, x, z, yaw, ...b); q(DARKWOOD, -w + 0.03, w - 0.03, 0, 0.3, -0.2, 0.2); q(color, -w, w, 0.3, 0.46, -0.24, 0.3); q(color, -w, w, 0.44, 0.44 + back, -0.36, -0.22); q(CREAM, -w + 0.06, w - 0.06, 0.24 + back, 0.45 + back, -0.225, -0.205); if (arms) { q(WOOD, -w - 0.03, -w + 0.04, 0.3, 0.64, -0.24, 0.22); q(WOOD, w - 0.04, w + 0.03, 0.3, 0.64, -0.24, 0.22); } return this; }
  wall(z, x0, x1, color = WOOD, top = 2.52) { return this.r(color, x0, x1, 0, top, z - 0.025, z + 0.025); }
}
/** The body: real window openings, lined inside, doors through both ends. */
function shell(k, { glassRoof = false, blinds = null } = {}) {
  const E = 12.75; k.truck(9, 2, 2.6, 0.46).truck(-9, 2, 2.6, 0.46).couplers(26); k.box('fixed', 0x24272c, -1.2, 1.2, 0.5, 1.02, -5.5, 5.5); k.box('fixed', 0x2a2d33, -1.46, 1.46, 1.0, 1.15, -E, E); k.r(CARPET, -1.44, 1.44, -0.1, 0, -E, E); k.r(GOLD, -1.44, -1.4, 0, 0.012, -E, E).r(GOLD, 1.4, 1.44, 0, 0.012, -E, E);
  for (const s of [-1, 1]) {
    const wall = (y0, y1, z0, z1) => { k.box('paint', 0xffffff, Math.min(s * 1.47, s * 1.5), Math.max(s * 1.47, s * 1.5), y0, y1, z0, z1); k.box('room', WOOD, Math.min(s * 1.43, s * 1.47), Math.max(s * 1.43, s * 1.47), y0, y1, z0, z1); };
    wall(1.0, 2.0, -E, E); wall(3.3, 3.78, -E, E); const n = 12, w = 2 * E / n; for (let i = 0; i <= n; i++) { const z = -E + i * w, g = 0.2; wall(2.0, 3.3, Math.max(-E, z - g), Math.min(E, z + g)); } for (let i = 0; i < n; i++) { const z0 = -E + i * w + 0.2, z1 = z0 + w - 0.4; k.box('clear', 0x9fc3d8, Math.min(s * 1.475, s * 1.485), Math.max(s * 1.475, s * 1.485), 2.0, 3.3, z0, z1); if (blinds) k.box('room', blinds, Math.min(s * 1.4, s * 1.42), Math.max(s * 1.4, s * 1.42), 2.0, 3.3, z0 - 0.02, z0 + 0.16).box('room', blinds, Math.min(s * 1.4, s * 1.42), Math.max(s * 1.4, s * 1.42), 2.0, 3.3, z1 - 0.16, z1 + 0.02); }
    const band = (c, y0, y1) => k.box('fixed', c, Math.min(s * 1.5, s * 1.512), Math.max(s * 1.5, s * 1.512), y0, y1, -E, E); band(GOLD, 1.62, 1.7); band(GOLD, 3.5, 3.55); k.box('glow', WARM, Math.min(s * 1.36, s * 1.4), Math.max(s * 1.36, s * 1.4), 3.66, 3.7, -11.6, 11.6);
    for (const e of [-1, 1]) { const z0 = Math.min(e * (E - 0.06), e * E), z1 = Math.max(e * (E - 0.06), e * E); k.box('paint', 0xffffff, Math.min(s * 0.46, s * 1.5), Math.max(s * 0.46, s * 1.5), 1.0, 3.78, z0, z1); k.box('room', DARKWOOD, Math.min(s * 0.46, s * 1.44), Math.max(s * 0.46, s * 1.44), F, 3.7, Math.min(e * (E - 0.1), e * (E - 0.06)), Math.max(e * (E - 0.1), e * (E - 0.06))); k.box('fixed', BLACK, Math.min(s * 0.5, s * 0.62), Math.max(s * 0.5, s * 0.62), 1.05, 3.45, Math.min(e * E, e * 13.02), Math.max(e * E, e * 13.02)); }
  }
  for (const e of [-1, 1]) { const z0 = Math.min(e * (E - 0.1), e * E), z1 = Math.max(e * (E - 0.1), e * E); k.box('paint', 0xffffff, -0.5, 0.5, 3.36, 3.9, z0, z1); k.box('fixed', BLACK, -0.62, 0.62, 3.36, 3.5, Math.min(e * E, e * 13.02), Math.max(e * E, e * 13.02)).box('room', 0x33363c, -0.5, 0.5, F - 0.05, F, Math.min(e * E, e * 13.02), Math.max(e * E, e * 13.02)); }
  const arch = [[-1.5, 3.76], [-1.05, 4.3], [1.05, 4.3], [1.5, 3.76], [1.44, 3.72], [1.0, 4.22], [-1.0, 4.22], [-1.44, 3.72]], lining = [[-1.44, 3.7], [-1.0, 4.2], [1.0, 4.2], [1.44, 3.7], [1.42, 3.68], [0.98, 4.17], [-0.98, 4.17], [-1.42, 3.68]], end = glassRoof ? [[-E, -8], [10.8, E]] : [[-E, E]];
  for (const [a, b] of end) { k.loft('paint', 0xffffff, arch, a, b); k.loft('room', CREAM, lining, a, b); for (let z = Math.ceil(a) + 0.5; z < b; z += 2) k.box('glow', WARM, -0.16, 0.16, 4.14, 4.16, z - 0.3, z + 0.3); } if (glassRoof) { k.loft('clear', 0xa8cbe0, arch, -8, 10.8); for (let z = -8; z < 10.9; z += 1.88) k.loft('room', GOLD, arch.map(([x, y]) => [x * 1.005, y + 0.01]), z - 0.035, z + 0.035); k.lamp(0, 2.35, -7, 0.1); }
  for (const z of [-11, 11]) k.box('fixed', 0xb9bdc2, -0.7, 0.7, 4.28, 4.42, z - 1, z + 1); k.pair('glow', 0xff3020, 1.1, 1.25, 3.62, 3.74, -12.78, -12.76); return k;
}
function parlor() {
  const k = shell(new Room(), { blinds: NAVY }); for (const s of PLANS.parlor.spots) { k.chair(s.x, s.z, 0, s.x > 0 ? LEATHER : VELVET, { back: 0.78 }); k.at('room', BLACK, s.x, s.z, 0, -0.17, 0.17, 0.78, 1.02, -0.4, -0.37).at('glow', SCREEN, s.x, s.z, 0, -0.14, 0.14, 0.81, 0.99, -0.41, -0.4).at('room', LEATHER, s.x, s.z, 0, -0.18, 0.18, 0.2, 0.28, 0.72, 0.98); }
  for (let i = 0; i < 10; i++) k.r(WOOD, 1.34, 1.43, 0.62, 0.68, 8.15 - i * 1.8, 8.75 - i * 1.8).lamp(1.38, 0.82, 8.3 - i * 1.8, 0.05); k.r(WOOD, -1.42, -0.55, 0, 2.4, 9.9, 11.6).r(GOLD, -0.55, -0.53, 1, 1.06, 10.5, 10.9).r(DARKWOOD, 0.85, 1.42, 0, 1.0, 9.9, 11.4).r(MARBLE, 0.82, 1.43, 1.0, 1.05, 9.85, 11.45); // washroom, pantry
  k.r(DARKWOOD, -1.42, -0.5, 0, 0.95, -11.4, -9.6).r(MARBLE, -1.43, -0.46, 0.95, 1.0, -11.45, -9.55).r(STEEL, -1.25, -0.95, 1.0, 1.4, -10.4, -10.0); for (let i = 0; i < 5; i++) k.r([WINE, GREEN, GOLD][i % 3], -1.3, -1.22, 1.0, 1.3, -11.3 + i * 0.16, -11.22 + i * 0.16); k.r(WOOD, 0.95, 1.42, 0, 2.3, -11.5, -9.6); return k.done();
}
function suite() {
  const k = shell(new Room(), { blinds: WINE }), W = -1.42, D = 0.42; for (let i = 0; i <= 10; i++) k.wall(11.35 - i * 2.3 + 0.03, W, D, i % 2 ? WOOD : DARKWOOD);
  for (let i = 0; i < 10; i++) { const a = 9.05 - i * 2.3 + 0.03, b = a + 2.3, s = PLANS.suite.spots[i * 2]; k.r(WOOD, D - 0.02, D + 0.02, 0, 2.5, a, a + 0.08).r(WOOD, D - 0.02, D + 0.02, 0, 2.5, a + 0.8, b).r(WOOD, D - 0.02, D + 0.02, 2.05, 2.5, a, b).r(GOLD, D + 0.02, D + 0.03, 1.4, 1.55, a + 0.95, a + 1.13);
    k.r(NAVY, W, 0.02, 0.38, 0.52, s.z - 0.28, s.z + 0.3).r(NAVY, W, 0.02, 0.5, 1.15, s.z - 0.38, s.z - 0.24).r(DARKWOOD, W, 0.02, 0, 0.38, s.z - 0.28, s.z + 0.26); // sofa
    k.r(DARKWOOD, W, 0.32, 0, 0.3, b - 1.36, b - 0.05).r(LINEN, W, 0.32, 0.3, 0.5, b - 1.36, b - 0.05).r(i % 2 ? VELVET : WINE, -0.75, 0.34, 0.5, 0.54, b - 1.38, b - 0.04).r(LINEN, W + 0.03, -1.1, 0.5, 0.62, b - 1.28, b - 0.76).r(LINEN, W + 0.03, -1.1, 0.5, 0.62, b - 0.66, b - 0.12); // bed
    k.r(BLACK, -0.9, -0.1, 1.35, 1.8, b - 0.09, b - 0.05).box('glow', SCREEN, -0.87, -0.13, F + 1.38, F + 1.77, b - 0.1, b - 0.09).lamp(-1.3, 1.2, a + 0.14, 0.06).r(MARBLE, 0.1, 0.4, 0.78, 0.84, a + 0.8, a + 0.93).r(STEEL, 0.36, 0.395, 1.1, 1.7, a + 0.82, a + 1.3); k.lamp(0.5, 2.2, a + 1.1, 0.05); } return k.done();
}
function diner() {
  const k = shell(new Room(), { blinds: GOLD }); for (const s of PLANS.diner.spots) k.chair(s.x, s.z, s.yaw, WINE, { w: 0.22, back: 0.6, arms: false });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const z = 9.6 - i * 2.15, x0 = Math.min(s * 0.4, s * 1.41), x1 = Math.max(s * 0.4, s * 1.41); k.r(LINEN, x0, x1, 0.7, 0.75, z - 0.36, z + 0.36).r(LINEN, x0 + 0.01, x1 - 0.01, 0.5, 0.7, z - 0.37, z - 0.35).r(LINEN, x0 + 0.01, x1 - 0.01, 0.5, 0.7, z + 0.35, z + 0.37).r(DARKWOOD, s * 0.9 - 0.06, s * 0.9 + 0.06, 0, 0.7, z - 0.06, z + 0.06); for (const x of [1.13, 0.64]) for (const q of [-0.22, 0.22]) k.tube('room', MARBLE, 'y', 0.1, 0.015, s * x, F + 0.76, z + q, 12).tube('room', GOLD, 'y', 0.025, 0.12, s * (x - 0.16), F + 0.81, z + q, 6); k.tube('room', GOLD, 'y', 0.03, 0.16, s * 1.3, F + 0.83, z, 8).lamp(s * 1.3, 0.97, z, 0.06); k.r(WINE, s * 0.9 - 0.05, s * 0.9 + 0.05, 0.75, 0.9, z - 0.05, z + 0.05); }
  k.wall(1.0, -1.42, 0.38, DARKWOOD).r(WOOD, 0.38, 0.42, 0, 2.5, -11.4, -2.2).r(WOOD, 0.38, 0.42, 0, 0.95, -2.2, 0.9).r(MARBLE, 0.2, 0.5, 0.95, 1.0, -2.2, 0.9).wall(-11.4, -1.42, 0.42, DARKWOOD); // galley behind a serving hatch
  k.r(STEEL, -1.42, -0.85, 0, 0.92, -11.2, 0.8).r(0x8d949b, -1.43, -0.82, 0.92, 0.96, -11.2, 0.8).r(BLACK, -1.35, -0.9, 0.96, 0.98, -4, -2.6).r(STEEL, -1.42, -1.0, 1.7, 2.1, -4.2, -2.4).r(STEEL, -1.42, -0.85, 0.96, 2.1, -11.2, -9.9); for (let i = 0; i < 4; i++) k.tube('room', [STEEL, GOLD][i % 2], 'y', 0.13, 0.16, -1.12, F + 1.06, -2.8 - i * 0.34, 14); for (let i = 0; i < 6; i++) k.r([GREEN, WINE, GOLD, LINEN][i % 4], -1.25, -1.05, 0.96, 1.08, -5.2 - i * 0.5, -5.0 - i * 0.5); return k.done();
}
function lounge() {
  const k = shell(new Room(), { glassRoof: true }); for (const s of PLANS.lounge.spots) { if (s.pose === 'perch') { k.tube('room', GOLD, 'y', 0.03, 0.66, s.x, F + 0.33, s.z, 8).tube('room', WINE, 'y', 0.19, 0.08, s.x, F + 0.7, s.z, 16); continue; } k.chair(s.x, s.z, s.yaw, s.z > 0 ? VELVET : LEATHER, { w: s.z > 0 ? 0.53 : 0.33, back: 0.55 }); }
  k.r(DARKWOOD, -0.62, -0.3, 0, 1.0, -2.3, 2.1).r(MARBLE, -0.7, -0.2, 1.0, 1.06, -2.4, 2.2).r(GOLD, -0.24, -0.2, 0.2, 0.24, -2.3, 2.1).r(WOOD, -1.43, -1.25, 0, 2.2, -2.4, 2.2); for (let y = 0; y < 3; y++) { k.box('glow', WARM, -1.25, -1.24, F + 1.02 + y * 0.38, F + 1.05 + y * 0.38, -2.3, 2.1); for (let i = 0; i < 16; i++) k.tube('room', [WINE, GREEN, GOLD, CREAM, 0x8a4b1f][(i * 3 + y) % 5], 'y', 0.035, 0.24, -1.2, F + 1.18 + y * 0.38, -2.1 + i * 0.27, 7); } // bar
  k.r(BLACK, -1.3, -0.3, 0.68, 0.98, -4.5, -3.3).r(BLACK, -1.28, -0.95, 0.68, 0.96, -3.3, -2.75).r(LINEN, -1.25, -0.35, 0.7, 0.73, -4.72, -4.5).r(BLACK, -1.3, -0.3, 0.6, 0.7, -4.74, -3.3); for (const [x, z] of [[-1.2, -4.6], [-0.4, -4.6], [-1.1, -2.9]]) k.tube('room', BLACK, 'y', 0.04, 0.6, x, F + 0.3, z, 8); k.r(WINE, -1.05, -0.4, 0.38, 0.48, -5.2, -4.85).r(BLACK, -1.0, -0.45, 0, 0.38, -5.15, -4.9); // piano
  k.r(MARBLE, -1.43, -1.05, 0, 1.15, -7.2, -5.8).r(BLACK, -1.06, -1.04, 0.15, 0.8, -6.95, -6.05); for (let i = 0; i < 5; i++) k.box('glow', [0xff8a2a, 0xffc24a][i % 2], -1.04, -1.02, F + 0.17, F + 0.35 + (i * 7 % 4) * 0.08, -6.85 + i * 0.16, -6.75 + i * 0.16); k.r(GOLD, -1.12, -1.0, 1.15, 1.2, -7.25, -5.75); // fireplace
  for (let y = 0; y < 4; y++) { k.r(DARKWOOD, 1.2, 1.43, 0.3 + y * 0.45, 0.33 + y * 0.45, -11.4, -8); for (let i = 0; i < 22; i++) k.r([WINE, NAVY, GREEN, LEATHER, CREAM][(i * 2 + y) % 5], 1.24, 1.42, 0.33 + y * 0.45, 0.6 + y * 0.45 + (i % 3) * 0.03, -11.35 + i * 0.15, -11.23 + i * 0.15); } return k.done();
}
function wellness() {
  const k = shell(new Room(), { blinds: GREEN }); for (const s of PLANS.wellness.spots) { if (s.use === 'film') k.chair(s.x, s.z, 0, WINE, { back: 0.72 }); else if (s.pose === 'walk') { k.r(BLACK, s.x - 0.33, s.x + 0.33, -0.01, 0.02, s.z - 0.7, s.z + 0.7).r(STEEL, s.x - 0.36, s.x - 0.31, 0, 1.15, s.z + 0.55, s.z + 0.6).r(STEEL, s.x + 0.31, s.x + 0.36, 0, 1.15, s.z + 0.55, s.z + 0.6).r(BLACK, s.x - 0.33, s.x + 0.33, 1.1, 1.4, s.z + 0.56, s.z + 0.62).box('glow', SCREEN, s.x - 0.25, s.x + 0.25, F + 1.15, F + 1.35, s.z + 0.54, s.z + 0.56); } else if (s.pose === 'lie') k.r(DARKWOOD, s.x - 0.3, s.x + 0.3, 0, 0.45, s.z - 0.75, s.z + 0.75).r(LINEN, s.x - 0.36, s.x + 0.36, 0.45, 0.54, s.z - 0.95, s.z + 0.95); else { k.chair(s.x, s.z, s.yaw, BLACK, { back: 0.5 }); } }
  for (const z of [7.15, 4.7, 2.4]) k.wall(z, -1.42, 0.05, GREEN); for (const z of [6.9, 4.5]) k.lamp(-1.3, 1.0, z, 0.06, 0xffb878); k.r(STEEL, -0.2, 0, 0.9, 0.96, 2.5, 3.0); for (const z of [1.6, 0.1]) k.r(MARBLE, 1.1, 1.43, 0.75, 0.8, z - 0.5, z + 0.5).box('clear', 0xd8eaf2, 1.4, 1.42, F + 0.9, F + 1.9, z - 0.4, z + 0.4).lamp(1.38, 2.0, z, 0.05);
  k.wall(-0.95, -1.42, 0.1, DARKWOOD).r(BLACK, -1.38, 0.05, 0.55, 1.95, -1.1, -0.98).box('glow', SCREEN, -1.33, 0, F + 0.6, F + 1.9, -1.12, -1.1); for (let i = 0; i < 4; i++) k.tube('room', [GREEN, CREAM, WINE, NAVY][i], 'x', 0.09, 0.5, 1.2, F + 0.25 + i * 0.22, 9.5, 12); return k.done();
}
function crew() {
  const k = shell(new Room(), { blinds: CARPET }); for (let i = 0; i < 4; i++) for (let y = 0; y < 3; y++) k.r(DARKWOOD, -1.42, -0.55, 0.3 + y * 0.75, 0.36 + y * 0.75, 4.4 + i * 1.75, 6.05 + i * 1.75).r(LINEN, -1.4, -0.57, 0.36 + y * 0.75, 0.46 + y * 0.75, 4.42 + i * 1.75, 6.03 + i * 1.75).r(NAVY, -1.4, -0.57, 0.46 + y * 0.75, 0.48 + y * 0.75, 4.42 + i * 1.75, 5.5 + i * 1.75); for (let i = 0; i < 5; i++) k.r(WOOD, -1.42, -0.52, 0, 2.5, 4.3 + i * 1.75, 4.36 + i * 1.75); // 12 bunks
  k.r(WOOD, -1.4, -0.3, 0.7, 0.75, 1.6, 2.5).chair(-0.95, 3.2, Math.PI, NAVY, { arms: false }).chair(-0.95, 0.95, 0, NAVY, { arms: false }).chair(-0.45, 0.95, 0, NAVY, { arms: false }).wall(-1.9, -1.42, 0.05, LINEN).r(LINEN, -1.4, -0.75, 0.5, 0.62, -5.0, -3.0).r(STEEL, -1.36, -0.8, 0, 0.5, -4.9, -3.1).r(0xc8202c, -1.05, -0.75, 1.55, 1.63, -1.94, -1.92).r(0xc8202c, -0.94, -0.86, 1.44, 1.74, -1.94, -1.92).wall(-5.4, -1.42, 0.05, LINEN); // mess, first aid
  for (let i = 0; i < 9; i++) for (let y = 0; y < 3; y++) { const z = -11.5 + i * 0.66; k.r([LEATHER, NAVY, BLACK, WINE, GREEN][(i * 2 + y * 3) % 5], -1.38, -0.75 + (i % 3) * 0.08, 0.12 + y * 0.78, 0.55 + y * 0.78 + (i % 2) * 0.12, z, z + 0.55).r(STEEL, -1.42, -0.55, 0.06 + y * 0.78, 0.1 + y * 0.78, z, z + 0.66); } return k.done();
}
Object.assign(CAR_MODELS, { parlor, suite, diner, cafe, party, lounge, wellness, crew });


/** What the in-car screens play. The feeds are the city's own, named here so the cars and the city never drift apart:
 *  cafe \u2014 Mandingo Wave videos: the video playlist of the city's Mandingo Wave player (sexchun8.js, whose rotation
 *  is built from the official video ids in bb-music.js). The screens are playing surfaces in the car; the station
 *  itself, with its sound, is the same player the city's Mandingo Wave toggle controls.
 *  party \u2014 Blueback TV: the channel guide data the city itself carries in tv.js (Blueback Main rotation, Fountain
 *  City TV / KCMO Channel 2 live, Granicus committee clips, and honest "stream pending" slates). Blueback TV is a
 *  28-channel lineup; only channels already cleared for Blueback TV appear, and PPV stays locked. */
export const CAR_SCREENS = {
  cafe: { plays: 'Mandingo Wave videos', source: 'sexchun8.js onAir rotation over bb-music.js video ids' },
  party: { plays: 'Blueback TV', source: 'tv.js CHANNELS guide data (Blueback TV 28-channel lineup)', ppv: 'locked' },
};
function cafe() {
  const k = shell(new Room(), { blinds: GOLD }); for (const s of PLANS.cafe.spots) k.chair(s.x, s.z, s.yaw, LEATHER, { w: 0.22, back: 0.55, arms: false });
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const z = 9.4 - i * 2.2; k.r(DARKWOOD, s * 0.82 - 0.3, s * 0.82 + 0.3, 0.7, 0.75, z - 0.3, z + 0.3).tube('room', GOLD, 'y', 0.025, 0.12, s * 0.82, F + 0.81, z, 6); }
  k.r(DARKWOOD, -1.42, -0.62, 0, 1.02, -11.4, 11.4).r(MARBLE, -1.44, -0.58, 1.02, 1.08, -11.45, 11.45); for (let i = 0; i < 7; i++) k.tube('room', [STEEL, GOLD][i % 2], 'y', 0.11, 0.14, -1.05, F + 1.14, -9 + i * 3, 14); k.r(STEEL, -1.4, -0.95, 1.35, 2.05, -11.3, -8.6).r(BLACK, -1.32, -1.02, 1.5, 1.9, -10.2, -9.7); // the counter, stools, urns and the back-bar
  for (const z of [-5.5, 0.5, 6.5]) { k.r(BLACK, 1.28, 1.44, 1.5, 2.3, z - 1.1, z + 1.1).box('glow', SCREEN, 1.42, 1.44, F + 1.55, F + 2.25, z - 1.0, z + 1.0); } // video screens over the seating side: Mandingo Wave
  k.r(BLACK, -0.4, 0.4, 1.7, 2.35, -11.55, -11.4).box('glow', SCREEN, -0.36, 0.36, F + 1.75, F + 2.3, -11.42, -11.4); // end screen: Mandingo Wave
  for (let i = 0; i < 5; i++) k.r([WINE, GREEN, GOLD][i % 3], -1.3, -1.22, 1.08, 1.3, 3.5 + i * 0.17, 3.64 + i * 0.17); return k.done();
}
function party() {
  const k = shell(new Room(), { blinds: NAVY }); for (const s of PLANS.party.spots) { if (s.pose === 'perch') { k.tube('room', GOLD, 'y', 0.03, 0.66, s.x, F + 0.33, s.z, 8).tube('room', WINE, 'y', 0.19, 0.08, s.x, F + 0.7, s.z, 16); continue; } k.chair(s.x, s.z, s.yaw, s.z > 0 ? VELVET : LEATHER, { w: s.z > 0 ? 0.53 : 0.33, back: 0.55 }); }
  k.r(DARKWOOD, -0.62, -0.3, 0, 1.0, -2.3, 2.1).r(MARBLE, -0.7, -0.2, 1.0, 1.06, -2.4, 2.2).r(GOLD, -0.24, -0.2, 0.2, 0.24, -2.3, 2.1).r(WOOD, -1.43, -1.25, 0, 2.2, -2.4, 2.2); for (let y = 0; y < 3; y++) { k.box('glow', WARM, -1.25, -1.24, F + 1.02 + y * 0.38, F + 1.05 + y * 0.38, -2.3, 2.1); for (let i = 0; i < 10; i++) k.tube('room', [WINE, GREEN, GOLD, CREAM][(i * 3 + y) % 4], 'y', 0.035, 0.24, -1.2, F + 1.18 + y * 0.38, -2.1 + i * 0.42, 7); } // bar
  k.r(BLACK, -1.15, 1.15, 1.15, 2.6, 11.35, 11.55).box('glow', SCREEN, -1.05, 1.05, F + 1.25, F + 2.5, 11.5, 11.56); // the big screen: Blueback TV
  for (const s of [-1, 1]) k.r(BLACK, s * 1.44 - 0.02, s * 1.44 + 0.02, 1.5, 2.3, -7.1, -4.9).box('glow', SCREEN, Math.min(s * 1.42, s * 1.44), Math.max(s * 1.42, s * 1.44), F + 1.55, F + 2.25, -7.0, -5.0); // side screens: Blueback TV guide + playing channel
  k.r(WINE, -0.9, 0.9, 0.02, 0.1, -10.8, -3.4); for (let i = 0; i < 4; i++) k.lamp(-1.2 + i * 0.8, 2.3, -10.5, 0.06); return k.done(); // dance floor + party lights
}

/* ---------- people ---------- */
const SKIN = [0x4a2c1c, 0x6b4128, 0x8a5a3a, 0xa8764f, 0xc99a72, 0xe0b48f, 0xefcdb0], HAIR = [0x120d0b, 0x1e1512, 0x3a2416, 0x5b3a1e, 0x8f8a84, 0xb58a4a], TOP = [0xb23a48, 0x2f6690, 0xe0a458, 0x4f772d, 0x6d597a, 0xf1ede4, 0x1f2937, 0x0f766e, 0xc2562d, 0x9db4c0, 0x7c2d4a, 0xd6c7a1], LEGS = [0x1f2430, 0x2f3e5c, 0x4a4038, 0x6a6258, 0x26262b, 0x3b4a3a], UNIFORM = 0x16284f;
export function figure(pose) { // 1.72 m, facing +z, floor at 0
  const k = new Kit(), sit = pose === 'sit' || pose === 'perch', up = pose === 'perch' ? 0.28 : 0, h = sit ? 0.5 + up : 0.86, swing = pose === 'stepA' ? 0.2 : pose === 'stepB' ? -0.2 : 0, limb = (layer, r, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CapsuleGeometry(r, A.distanceTo(B), 3, 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z); k.add(layer, g, 0xffffff); }, ball = (layer, r, x, y, z, sx = 1, sy = 1, sz = 1) => { const g = new THREE.SphereGeometry(r, 12, 9); g.scale(sx, sy, sz); g.translate(x, y, z); k.add(layer, g, 0xffffff); };
  const t = new THREE.CapsuleGeometry(0.155, 0.3, 4, 12); t.scale(1.15, 1, 0.74); t.translate(0, h + 0.31, 0); k.add('top', t, 0xffffff); limb('skin', 0.05, [0, h + 0.58, 0], [0, h + 0.66, 0]); ball('skin', 0.105, 0, h + 0.76, 0.012, 0.92, 1.15, 1); ball('hair', 0.112, 0, h + 0.79, -0.014, 0.95, 1.08, 0.98); ball('hair', 0.012, -0.036, h + 0.77, 0.112); ball('hair', 0.012, 0.036, h + 0.77, 0.112); ball('skin', 0.018, 0, h + 0.745, 0.118);
  for (const s of [-1, 1]) { const q = swing * s; if (sit) { limb('legs', 0.072, [s * 0.09, h + 0.02, 0.02], [s * 0.1, h + 0.02, 0.4]); limb('legs', 0.055, [s * 0.1, h - 0.03, 0.42], [s * 0.1, 0.09 + up * 0.8, 0.43]); k.box('hair', 0xffffff, s * 0.1 - 0.045, s * 0.1 + 0.045, up * 0.8, 0.08 + up * 0.8, 0.37, 0.6); limb('top', 0.045, [s * 0.21, h + 0.47, 0], [s * 0.23, h + 0.24, 0.05]); limb('top', 0.04, [s * 0.23, h + 0.23, 0.06], [s * 0.15, h + 0.16, 0.26]); ball('skin', 0.045, s * 0.13, h + 0.15, 0.31); }
    else { limb('legs', 0.075, [s * 0.09, h, 0], [s * 0.095, 0.46, q * 0.7]); limb('legs', 0.055, [s * 0.095, 0.44, q * 0.7], [s * 0.095, 0.1, q * 1.15]); k.box('hair', 0xffffff, s * 0.095 - 0.045, s * 0.095 + 0.045, 0, 0.08, q * 1.15 - 0.08, q * 1.15 + 0.17); limb('top', 0.045, [s * 0.21, h + 0.47, 0], [s * 0.24, h + 0.22, -q * 0.5]); limb('top', 0.04, [s * 0.24, h + 0.2, -q * 0.5], [s * 0.23, h - 0.02, -q * 0.9 + 0.05]); ball('skin', 0.045, s * 0.23, h - 0.07, -q + 0.06); } }
  return k.done();
}
/** Everyone aboard, in a few draws. */
export class Riders {
  constructor(parent, { shadows = false } = {}) { this.group = new THREE.Group(); this.group.name = 'railroad passengers'; parent.add(this.group); this.sets = {}; this.c = new THREE.Color(); this.M = new THREE.Matrix4(); this.R = new THREE.Matrix4(); this.glow = { value: 0.2 };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 }); mat.onBeforeCompile = (s) => lamplit(s, this.glow); for (const pose of ['sit', 'perch', 'stand', 'stepA', 'stepB']) { const g = figure(pose); this.sets[pose] = { n: 0, parts: ['skin', 'hair', 'top', 'legs'].map((name) => { const m = new THREE.InstancedMesh(g[name], mat, 130); m.frustumCulled = false; m.castShadow = shadows; m.count = 0; m.setColorAt(0, this.c.set(0xffffff)); m.userData.name = name; this.group.add(m); return m; }) }; } }
  /** cars: a matrix for each car in view, or nothing. */
  draw(aboard, cars, t, dusk, me = null) {
    this.glow.value = 0.16 + dusk * 0.45; for (const s of Object.values(this.sets)) s.n = 0;
    for (const p of [...aboard.people, ...aboard.crew]) { if (p.cab) continue; const car = cars[p.car]; if (!car || (me && p.car === me.car && Math.hypot(p.z - me.z, p.x - PLANS[aboard.cars[p.car]].aisle(me.z)) < 0.95)) continue; /* nobody stands inside your eyes */ const moving = p.pose === 'step' || p.pose === 'walk', s = this.sets[moving ? (Math.floor(t * 3.4 + p.id * 0.37) % 2 ? 'stepA' : 'stepB') : p.pose === 'lie' ? 'stand' : p.pose], i = s.n++; if (i >= 130) continue; const size = p.look.tall;
      this.M.makeRotationY(p.yaw || 0); if (p.pose === 'lie') { this.M.multiply(this.R.makeRotationX(-Math.PI / 2)); this.M.setPosition(p.x - Math.sin(p.yaw) * -0.85, 1.25 + 0.66, p.z - Math.cos(p.yaw) * -0.85); } else this.M.setPosition(p.x, 1.25 + (p.pose === 'walk' ? 0.02 : 0), p.z - (p.pose === 'sit' ? 0.06 * Math.cos(p.yaw) : 0)); this.M.scale(new THREE.Vector3(size, size, size)).premultiply(car);
      for (const m of s.parts) { m.setMatrixAt(i, this.M); const l = p.look, n = m.userData.name; m.setColorAt(i, this.c.set(n === 'skin' ? SKIN[l.skin] : n === 'hair' ? HAIR[l.hair] : n === 'top' ? (l.top < 0 ? (/Chef|Cook|Medic|Spa/.test(p.role) ? 0xf4f4f0 : UNIFORM) : TOP[l.top]) : l.legs < 0 ? 0x1a1c22 : LEGS[l.legs])); } }
    for (const s of Object.values(this.sets)) for (const m of s.parts) { m.count = Math.min(130, s.n); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }
  clear() { for (const s of Object.values(this.sets)) for (const m of s.parts) m.count = 0; }
}
/** Rooms carry their own warm light, so they read through the windows and stay readable inside. */
export function lamplit(s, glow) { s.uniforms.uRoom = glow; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uRoom;\nvoid main() {').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( 1.0, 0.9, 0.74 ) * uRoom;'); }
