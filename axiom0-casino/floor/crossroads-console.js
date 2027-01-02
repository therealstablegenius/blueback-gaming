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

// Original fictional 7-inch open-reel tape and its small floor-supported
// storage stand. No recording, product likeness or imported media. Keep the
// collectable and the permanent support separate: the story hides only reel.
export const REEL_DIMENSIONS = Object.freeze({
  radius: .0889, tapeWidth: .00635, flange: .002, centerY: 1,
  x: -3.6, z: -2.6, standWidth: .5, standDepth: .3
});
const REEL_SEGMENTS = Object.freeze({ mobile: 12, medium: 20, high: 32 });
export function buildStudioReel(THREE, tier = 'medium') {
  const n = REEL_SEGMENTS[tier];
  if (!n) throw new RangeError('Unknown reel quality tier');
  const d = REEL_DIMENSIONS, top = d.centerY - d.radius, half = d.tapeWidth/2 + d.flange;
  const reel = new THREE.Group(), support = new THREE.Group();
  reel.name = 'Crossroads unlabeled reel'; support.name = 'Crossroads reel stand';
  reel.position.set(d.x,d.centerY,d.z); support.position.set(d.x,0,d.z);
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const plastic = mat(0x85898a,.48), oxide = mat(0x4d2921,.74);
  const wood = mat(0x3e2b21,.68), steel = mat(0x35383b,.47,.62);
  function annulus(name, inner, outer, width, z, material) {
    // Solid closed radial profile with a real central opening; axis +Z.
    const a = width/2;
    const points = [[inner,-a],[outer,-a],[outer,a],[inner,a],[inner,-a]]
      .map(([x,y])=>new THREE.Vector2(x,y));
    const geo = new THREE.LatheGeometry(points,n); geo.rotateX(Math.PI/2);
    const mesh = new THREE.Mesh(geo,material); mesh.name=name; mesh.position.z=z; reel.add(mesh);
  }
  const hubOuter=.032, rimInner=.0775;
  annulus('Reel hub',.012,hubOuter,2*half,0,plastic);
  annulus('Wound magnetic tape',hubOuter,.0765,d.tapeWidth,0,oxide);
  const flangeZ = d.tapeWidth/2+d.flange/2;
  annulus('Front flange',rimInner,d.radius,d.flange,flangeZ,plastic);
  annulus('Back flange',rimInner,d.radius,d.flange,-flangeZ,plastic);
  // Three radial spokes in each flange; overlap the solid hub/rim a little.
  // Inset their faces by 0.2 mm to avoid coplanar overlap with the annuli.
  const spokeLength=rimInner-hubOuter+.004, spokeRadius=(rimInner+hubOuter)/2;
  const spoke=new THREE.InstancedMesh(new THREE.BoxGeometry(spokeLength,.018,d.flange*.8),plastic,6);
  spoke.name='Flange spokes';
  const obj=new THREE.Object3D();
  let i=0;
  for(const z of [-flangeZ,flangeZ])for(let s=0;s<3;s++){
    const a=s*Math.PI*2/3;obj.position.set(spokeRadius*Math.cos(a),spokeRadius*Math.sin(a),z);
    obj.rotation.set(0,0,a);obj.updateMatrix();spoke.setMatrixAt(i++,obj.matrix);
  }
  spoke.instanceMatrix.needsUpdate=true;spoke.computeBoundingBox();spoke.computeBoundingSphere();reel.add(spoke);

  const deckThickness=.028, deckBottom=top-deckThickness;
  const deck=new THREE.Mesh(new THREE.BoxGeometry(d.standWidth,deckThickness,d.standDepth),wood);
  deck.name='Reel stand deck'; deck.position.y=top-deckThickness/2;support.add(deck);
  function boxes(name, size, placements, material) {
    const batch=new THREE.InstancedMesh(new THREE.BoxGeometry(...size),material,placements.length);
    batch.name=name;const o=new THREE.Object3D();placements.forEach(([x,y,z],i)=>{
      o.position.set(x,y,z);o.updateMatrix();batch.setMatrixAt(i,o.matrix);
    });
    batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();support.add(batch);
  }
  boxes('Stand legs',[.034,deckBottom,.034],
    [-.22,.22].flatMap(x=>[-.12,.12].map(z=>[x,deckBottom/2,z])),steel);
  // Two guide rails support the vertical reel against tipping while leaving
  // 0.4 mm clearance on either flange. Its bottom actually seats on the deck.
  const railDepth=.010, clearance=.0004, railHeight=.022;
  boxes('Reel guide rails',[.11,railHeight,railDepth],
    [-1,1].map(s=>[0,top+railHeight/2,s*(half+clearance+railDepth/2)]),wood);
  return {reel,support};
}
