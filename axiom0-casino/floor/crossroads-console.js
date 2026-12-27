/** Original fictional Crossroads Radio console. Coordinates are metres, not a replica of any commercial mixing desk.
 * Decorative controls only; the original story owns the channel LEDs, sound and objectives. */
export const CHANNELS = 16;
export const consoleTier = (low, requested) => low ? 'mobile' : requested === 'high' ? 'high' : 'medium';
const SEGMENTS = { mobile: 8, medium: 12, high: 20 };
export function buildStudioConsole(THREE, tier = 'medium') {
  const segments = SEGMENTS[tier];
  if (!segments) throw new RangeError('Unknown console quality tier');
  const group = new THREE.Group();
  group.name = 'Crossroads studio console';
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const body = mat(0x23272b, .58, .38), inset = mat(0x111214, .88), caps = mat(0xa5abae, .38, .25);
  const knob = mat(0x353c43, .76), tick = mat(0x9ca7ac, .83);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, .12, .7), body);
  deck.position.set(0, .96, -1.2); group.add(deck);
  // All controls start at or immediately above the deck's 1.02m upper face.
  function batch(name, geom, material, placements) {
    const mesh = new THREE.InstancedMesh(geom, material, placements.length);
    mesh.name = name;
    const obj = new THREE.Object3D();
    placements.forEach(([x,y,z], i) => {
      obj.position.set(x,y,z); obj.updateMatrix(); mesh.setMatrixAt(i, obj.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.computeBoundingBox(); mesh.computeBoundingSphere();
    group.add(mesh); return mesh;
  }
  const slots = [], faders = [], knobs = [], marks = [], indicators = [];
  for (let i = 0; i < CHANNELS; i++) {
    const x = -1 + i * .133;
    slots.push([x, 1.021, -.955]);
    faders.push([x, 1.031, -.955 + ((i * 7 % 11) - 5) * .009]);
    for (const z of [-1.24,-1.38,-1.51]) {
      knobs.push([x, 1.032, z]); indicators.push([x, 1.045, z-.009]);
    }
    // The markings are geometry, so no externally sourced or loaded textures.
    for (let j = 0; j < 5; j++) marks.push([x+.026,1.021,-1.013+j*.029]);
  }
  batch('Fader tracks', new THREE.BoxGeometry(.016,.002,.144), inset, slots);
  batch('Fader caps', new THREE.BoxGeometry(.045,.018,.033), caps, faders);
  batch('Rotary knobs', new THREE.CylinderGeometry(.021,.025,.024,segments), knob, knobs);
  batch('Knob indicator marks',new THREE.BoxGeometry(.005,.002,.013),tick,indicators);
  batch('Fader scale marks',new THREE.BoxGeometry(.012,.002,.004),tick,marks);
  return group;
}
