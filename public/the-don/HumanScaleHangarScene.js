import * as T from '../casino-floor/three.module.js';
import { DonCharacterFactory } from './DonCharacterFactory.js';

// Metres, Y up. The launch pad is at the origin and both ends of the lane are open.
const SIDES = [-1, 1];
const RIBS = [-21.45, -14.5, -5.5, 2.5, 12.5, 21.45];
const STATIONS = [-10, 6];
const AMBER = 0xffb341, ICE = 0xc7edff, STEEL = 0x607990, INK = 0x101923;

// Each batch uses one geometry and material. The transforms and colours never
// change, so there are no per-frame uploads or per-part scene graph updates.
function install(group, name, geometry, material, parts) {
  const batch = new T.InstancedMesh(geometry, material, parts.length);
  batch.name = name;
  const transform = new T.Object3D(), tint = new T.Color();
  parts.forEach(([color, x, y, z, width, height, depth, yaw = 0, roll = 0], i) => {
    transform.position.set(x, y, z);
    transform.scale.set(width, height, depth);
    transform.rotation.set(0, yaw, roll);
    transform.updateMatrix();
    batch.setMatrixAt(i, transform.matrix);
    batch.setColorAt(i, tint.setHex(color));
  });
  batch.computeBoundingBox();
  batch.computeBoundingSphere();
  group.add(batch);
  return batch;
}

function structure(frame, lights, doors, reduced) {
  frame.push([0x1c2c3d, 0, 13.9, 0, 32, .2, 44]);
  for (const side of SIDES) {
    frame.push([0x33485d, side * 15.9, 7, 0, .2, 14, 44]);
    // Continuous service galleries, windows and cable trays above the doorways.
    for (const y of [6.4, 9.3, 10.2]) {
      frame.push([INK, side * 15.55, y, 0, .5, .26, 44]);
      frame.push([STEEL, side * 15.29, y + .09, 0, .06, .08, 44]);
    }
    for (let i = 1; i < RIBS.length; i++) {
      const z = (RIBS[i - 1] + RIBS[i]) / 2, length = RIBS[i] - RIBS[i - 1] - 1;
      frame.push([INK, side * 15.73, 7.9, z, .13, 2.42, length]);
      for (let j = -1; j <= 1; j++) {
        const center = z + j * length / 3;
        lights.push([(i + j) % 3 ? 0x40627e : 0x25415b, side * 15.65, 7.9, center, .05, 2.12, length / 3 - .14]);
        if (!reduced) lights.push([0x83afc9, side * 15.61, 8.87, center, .04, .08, length / 3 - .32]);
      }
      for (const x of [4.6, 11]) {
        frame.push([INK, side * x, 12.88, z, .8, .38, length]);
        lights.push([ICE, side * x, 12.67, z, .36, .07, length - .5]);
        if (!reduced) lights.push([0x77b0cf, side * (x + .31), 12.67, z, .05, .07, length - .5]);
      }
      if (!reduced) for (const offset of SIDES) {
        frame.push([0x45596b, side * 15.72, 3, z + offset * length * .36, .16, 6, .11]);
      }
    }
    // Four-metre sliding panels with a jamb at each edge and a separate lintel.
    for (const z of [-10, 8]) {
      doors.push([0x58728b, side * 15.65, 2, z, .18, 4, 2.6]);
      frame.push([INK, side * 15.5, 4.22, z, .58, .44, 3.38]);
      lights.push([ICE, side * 15.19, 4.21, z, .06, .11, 2.67]);
      frame.push([INK, side * 15.53, 1.93, z, .07, 3.86, .05]);
      for (const end of SIDES) {
        const jamb = z + end * 1.47;
        frame.push([0x8094a5, side * 15.51, 2, jamb, .5, 4, .34]);
        frame.push([INK, side * 15.54, 2.45, z + end * .63, .06, .9, .8]);
        lights.push([0x77aec2, side * 15.5, 2.45, z + end * .63, .04, .68, .63]);
        lights.push([AMBER, side * 15.24, .68, jamb, .06, 1.36, .11]);
      }
      // Raised station numbers 01 / 02, legible from either side of the lane.
      frame.push([INK, side * 15.67, 5.34, z, .22, 1.62, 3.36]);
      const stroke = (u, v, w, h) => lights.push([0xd9e6ec, side * 15.54, 5.34 + v, z + u * side, .05, h, w]);
      for (const end of SIDES) {
        stroke(-.43, end * .53, .65, .12);
        stroke(-.43 + end * .265, 0, .12, .98);
      }
      if (z < 0) stroke(.32, 0, .15, 1.18);
      else {
        for (const v of [-.53, 0, .53]) stroke(.43, v, .65, .12);
        for (const end of SIDES) stroke(.43 + end * .265, end * .265, .12, .46);
      }
    }
  }
  for (const z of RIBS) {
    frame.push([0x455c70, 0, 13.53, z, 31.6, .34, .55]);
    frame.push([STEEL, 0, 12.23, z, 26, .2, .43]);
    for (const side of SIDES) {
      frame.push([INK, side * 15.2, 6.75, z, 1.18, 13.5, .56]);
      frame.push([STEEL, side * 14.56, 5.33, z, .19, 10.66, .64]);
      frame.push([0x516d83, side * 12.98, 10.6, z, 4.9, .52, .54, 0, -side * .76]);
      lights.push([AMBER, side * 14.45, 2.05, z, .06, 1.9, .12]);
      if (!reduced) {
        frame.push([0x283949, side * 14.36, .54, z, .8, 1.08, 1.05]);
        lights.push([0x82bdda, side * 12.98, 10.22, z, 3.18, .07, .25, 0, -side * .76]);
      }
    }
    const n = reduced ? 10 : 16, span = 26 / n;
    for (let i = 0; i < n; i++) {
      frame.push([0x455f75, (i + .5) * span - 13, 12.88, z,
        Math.hypot(span, 1.1), .14, .19, 0, (i % 2 ? 1 : -1) * Math.atan2(1.1, span)]);
    }
  }
}

function deck(group, metal, paint, reduced) {
  const floor = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  const panels = [[0x334353, 0, 0, 0, 32, 1, 44]];
  const marks = [];
  const stripe = (color, x, z, w, d, yaw = 0) => marks.push([color, x, .008, z, w, 1, d, yaw]);
  for (const side of SIDES) {
    panels.push([INK, side * 3.5, .003, 0, .53, 1, 44]);
    panels.push([0x253343, side * 10.8, .002, 0, 5.5, 1, 44]);
    stripe(AMBER, side * 3.5, 0, .125, 44);
    stripe(0xa16b34, side * 3.69, 0, .04, 44);
    stripe(0x99b3c6, side * 7.94, 0, .06, 44);
    for (let z = -21; z <= 21; z += 2) {
      stripe(0xa9c3d5, side * 3.13, z, z % 3 ? .24 : .5, .057);
      if (!reduced) stripe(0x142737, side * 8.5, z, .63, .09, side * .65);
    }
    for (let z = -20; z <= 20; z += 4) {
      stripe(0xffdc83, side * 3.99, z, .15, .54);
      if (!reduced) stripe(0x56809b, side * 6.7, z, 1.1, .058);
    }
    for (const z of [-10, 8]) {
      for (let i = 0; i < 7; i++) stripe(0x869aa4, side * (10 + .65 * i), z, .31, 2.6);
    }
    for (const z of [-19, -17, -15, 13, 15, 17]) stripe(0xe2e6df, side * .59, z, 1.42, .18, -side * .55);
  }
  for (let z = -18; z <= 18; z += 4) panels.push([INK, 0, .004, z, 32, 1, .034]);
  for (let x = -14; x <= 14; x += 4) panels.push([INK, x, .005, 0, .03, 1, 44]);
  for (let z = -12; z <= 12; z += 2) if (Math.abs(z) > 3) stripe(0x90a6b8, 0, z, .105, .87);
  install(group, 'Flight deck', floor, metal, panels).receiveShadow = true;
  install(group, 'Lane lights and deck paint', floor, paint, marks);
  const arc = new T.RingGeometry(2.78, 2.87, reduced ? 12 : 24, 1, .12, Math.PI / 2 - .24);
  arc.rotateX(-Math.PI / 2);
  install(group, 'Launch pad', arc, paint,
    [0, 1, 2, 3].map(i => [0xd0dce0, 0, .009, 0, 1, 1, 1, i * Math.PI / 2]));
}

// Vertex alpha gives a soft falloff without a texture, post-processing or a
// separate render pass. Cylinder UVs run from 0 at the deck to 1 at the lamp.
function fade(geometry, opacity) {
  const uv = geometry.attributes.uv;
  const color = new Float32Array(uv.count * 4);
  for (let i = 0; i < uv.count; i++) color.set([1, 1, 1, opacity(uv.getX(i), uv.getY(i))], 4 * i);
  geometry.setAttribute('color', new T.BufferAttribute(color, 4));
  return geometry;
}

function lighting(group, frame, lights, reduced) {
  const glow = new T.MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
  });
  const height = 11.96, angle = .43;
  const cone = fade(new T.CylinderGeometry(.22, height * Math.tan(angle), height, reduced ? 12 : 28, 5, true),
    (_, v) => .016 + .14 * v ** 3);
  for (const z of STATIONS) {
    frame.push([INK, 0, 12.87, z, .39, 1.76, .39], [STEEL, 0, 12.16, z, .88, .34, .88]);
    lights.push([ICE, 0, 12, z, .56, .08, .56]);
    const spot = new T.SpotLight(ICE, 520, 23, angle, .65, 2);
    spot.position.set(0, height, z);
    spot.target.position.set(0, 0, z);
    group.add(spot, spot.target);
  }
  install(group, 'Overhead light shafts', cone, glow, STATIONS.map(z => [ICE, 0, height / 2, z, 1, 1, 1]));
  const halo = fade(new T.PlaneGeometry(1, 1, 8).rotateX(-Math.PI / 2), u => .26 * (1 - Math.abs(2 * u - 1)) ** 3);
  install(group, 'Amber guide spill', halo, glow, SIDES.map(side => [AMBER, side * 3.5, .01, 0, 1.2, 1, 44]));
}

export class HumanScaleHangarScene {
  constructor(scene, { reduced = false } = {}) {
    const group = this.group = new T.Group();
    group.name = 'Launch hangar';
    const metal = new T.MeshStandardMaterial({ metalness: .34, roughness: .53 });
    const paint = new T.MeshBasicMaterial({ toneMapped: false });
    const frame = [], lights = [], doors = [], box = new T.BoxGeometry();
    structure(frame, lights, doors, reduced);
    deck(group, metal, paint, reduced);
    lighting(group, frame, lights, reduced);
    install(group, 'Hangar structure', box, metal, frame);
    install(group, 'Personnel doors', box, metal, doors);
    install(group, 'Fixtures and signs', box, paint, lights);

    const positions = [[-5.2, 4.5], [5.5, -2], [-6, -9.5]];
    this.crew = positions.map(([x, z], i) => {
      const member = DonCharacterFactory.createCharacter({
        seated: false, reduced, suitColor: 0x2356a3, shirtColor: 0xd8e8f4,
        tieColor: AMBER, hairColor: [0x39251d, 0x231f23, 0x744932][i]
      });
      member.mesh.position.set(x, 0, z);
      member.mesh.rotation.y = Math.atan2(x, z);
      group.add(member.mesh);
      return member;
    });
    const shadow = fade(new T.CircleGeometry(1, reduced ? 10 : 24).rotateX(-Math.PI / 2),
      (u, v) => Math.max(0, .7 - 1.4 * Math.hypot(u - .5, v - .5)));
    const shade = new T.MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false });
    install(group, 'Crew contact shadows', shadow, shade, positions.map(([x, z]) => [0x050b11, x, .012, z, .47, 1, .35]));
    scene.add(group);
  }

  setVisible(visible) {
    this.group.visible = Boolean(visible);
  }
}
