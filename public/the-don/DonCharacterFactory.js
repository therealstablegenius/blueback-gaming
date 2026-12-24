// Original flight crew. Metres, Y up, facing -Z. The origin is the cushion or the floor.
import * as T from '../casino-floor/three.module.js';

const HUMAN_HEIGHT = 1.82, SEATED_HEIGHT = .95;
const UP = new T.Vector3(0, 1, 0), DOWN = new T.Vector3(0, -1, 0);
const vec = (x, y, z) => new T.Vector3(x, y, z);
const shade = (color, factor) => new T.Color(color).multiplyScalar(factor);
const graphite = 0x17222d, rubber = 0x101923, alloy = 0x9ab2bd, porcelain = 0xe1e8e6;

// One indexed, vertex-coloured draw per rigid part. Temporary geometry never enters the scene.
class Batch {
  constructor(reduced) {
    this.sides = reduced ? 8 : 12;
    this.positions = [];
    this.normals = [];
    this.colors = [];
    this.indices = [];
  }

  add(geometry, color) {
    const offset = this.positions.length / 3;
    const {position, normal} = geometry.attributes;
    const tint = new T.Color(color);
    for (let i = 0; i < position.count; i++) {
      this.positions.push(position.getX(i), position.getY(i), position.getZ(i));
      this.normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      this.colors.push(tint.r, tint.g, tint.b);
    }
    for (const index of geometry.index.array) this.indices.push(offset + index);
  }

  oval(color, x, y, z, rx, ry, rz, roll = 0) {
    const g = new T.SphereGeometry(1, this.sides, this.sides / 2);
    this.add(g.scale(rx, ry, rz).rotateZ(roll).translate(x, y, z), color);
  }

  box(color, x, y, z, w, h, d, roll = 0, pitch = 0) {
    this.add(new T.BoxGeometry(w, h, d).rotateX(pitch).rotateZ(roll).translate(x, y, z), color);
  }

  webbing(color, points) {
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i];
      const middle = a.clone().lerp(b,.5), d = b.clone().sub(a);
      this.box(color,middle.x,middle.y,middle.z,.049,d.length()+.005,.023,
        -Math.atan2(d.x,d.y), Math.atan2(d.z,Math.hypot(d.x,d.y)));
    }
  }

  link(color, a, b, start, end = start) {
    const delta = b.clone().sub(a), center = a.clone().lerp(b, .5);
    const g = new T.CylinderGeometry(end, start, delta.length(), this.sides);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, delta.normalize()));
    this.add(g.translate(center.x, center.y, center.z), color);
  }

  // Horizontal cross-sections [height, half width, half depth, depth offset, lateral offset].
  profile(color, rows, warp, sides = this.sides * 2) {
    const points = [], triangles = [];
    for (const [row, [y, w, d, z = 0, x = 0]] of rows.entries()) {
      for (let i = 0; i < sides; i++) {
        const angle = 2 * Math.PI * i / sides, front = Math.cos(angle);
        points.push(x + w * Math.sin(angle), y + (warp?.(row, front) ?? 0), z - d * front);
        if (row) {
          const a = (row - 1) * sides + i, b = (row - 1) * sides + (i + 1) % sides;
          triangles.push(a, a + sides, b, b, a + sides, b + sides);
        }
      }
    }
    const top = (rows.length - 1) * sides;
    for (let i = 2; i < sides; i++) {
      triangles.push(0, i - 1, i, top, top + i, top + i - 1);
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    this.add(geometry, color);
  }

  attach(parent, name, roughness = .72) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geometry.setIndex(this.indices);
    const part = new T.Mesh(geometry, new T.MeshStandardMaterial({vertexColors:true, roughness}));
    part.name = name;
    part.castShadow = part.receiveShadow = true;
    parent.add(part);
    return part;
  }
}

// Head-local origin is the upper neck, 68 cm above the seat. The helmet is open at the face.
function makeHead(parent, {skin, hair, accent, reduced, seated}) {
  const head = new Batch(reduced), shadow = shade(skin, .56);
  head.profile(skin, [
    [.024,.029,.038,-.042], [.033,.045,.052,-.034], [.060,.065,.073,-.015],
    [.101,.078,.089,-.006], [.130,.079,.093,-.002], [.158,.081,.096,-.002],
    [.197,.076,.088], [.228,.052,.061], [.24,.018,.022]
  ]);
  for (const side of [-1, 1]) {
    const x = side * .032;
    head.oval(skin, side*.076,.111,.003,.015,.03,.019);
    head.oval(hair, side*.073,.139,-.031,.008,.04,.023);
    head.oval(shadow, x,.132,-.087,.021,.009,.009,side*.07);
    head.oval(0xe6ded2, x,.133,-.092,.016,.0058,.007,side*.07);
    head.oval(0x426060, x,.133,-.098,.006,.0058,.003);
    head.oval(0x131c25, x,.133,-.101,.0038,.0045,.002);
    if (!reduced) head.oval(0xffffff, x+.002,.135,-.103,.0013,.0013,.001);
    head.oval(hair, x,.147,-.092,.023,.0045,.005,side*.11);
    head.oval(shadow, side*.009,.095,-.107,.004,.002,.004);
  }
  head.profile(skin, [
    [.094,.014,.01,-.098], [.101,.014,.017,-.101], [.115,.009,.012,-.098],
    [.144,.007,.007,-.092]
  ], null, head.sides);
  head.oval(shadow, 0,.072,-.091,.024,.003,.004);
  head.oval(shade(skin,.82), 0,.066,-.09,.019,.004,.004);

  // Swept shell, visor stowed above the brow, padded radio cups and flexible boom microphone.
  const rim = (row, front) => Math.max(0, front) * [ .105,.096,.051,.008,0,0,0 ][row];
  head.profile(graphite, [[.058,.096,.117,.005],[.07,.103,.122,.004],[.136,.105,.123,.004]], rim);
  head.profile(seated ? porcelain : accent, [
    [.074,.102,.121,.004],[.091,.108,.126,.004],[.139,.112,.126,.004],
    [.201,.105,.119,.004],[.238,.083,.089,.004],[.261,.05,.053,.004],[.27,.006,.007,.004]
  ], rim);
  head.oval(0x142f46, 0,.201,-.083,.104,.041,.054);
  head.oval(0x477792, 0,.215,-.107,.078,.017,.029);
  head.oval(0xaccfd9, -.038,.217,-.131,.023,.002,.004,.11);
  for (const side of [-1,1]) {
    const cup = (a,b,r,c) => head.link(c,vec(side*a,.113,.006),vec(side*b,.113,.006),r);
    cup(.079,.115,.053,graphite);
    cup(.115,.122,.043,seated ? accent : porcelain);
    cup(.122,.125,.027,graphite);
    cup(.125,.127,.013,alloy);
    head.link(graphite,vec(side*.039,.024,-.035),vec(side*.095,.086,.002),.009);
  }
  head.link(graphite,vec(-.042,.024,-.035),vec(.042,.024,-.035),.009);
  head.link(graphite,vec(.12,.105,-.02),vec(.09,.072,-.092),.004);
  head.link(graphite,vec(.09,.072,-.092),vec(.03,.069,-.123),.004);
  head.oval(rubber, .024,.069,-.123,.018,.011,.01);
  const joint = head.attach(parent,'Head and flight helmet',.49);
  joint.position.set(0,.68,-.003);
  return joint;
}

function makeBody(body, {suit, shirt, accent, skin, seated}) {
  const panel = shade(suit,.63);
  body.profile(suit, [
    [0,.123,.08,.019],[.044,.172,.118,.012],[.13,.179,.134],
    [.229,.159,.12],[.32,.16,.119],[.476,.195,.14],
    [.553,.208,.132],[.613,.193,.11],[.648,.129,.078],[.655,.079,.074]
  ]);
  body.link(skin,vec(0,.615,0),vec(0,.75,0),.066,.056);
  body.profile(panel, [[.606,.111,.089],[.667,.092,.082],[.676,.083,.078]]);
  body.oval(shirt,0,.582,-.111,.081,.054,.019);
  body.box(alloy,0,.385,-.139,.008,.33,.008);
  body.box(accent,0,.58,-.133,.027,.03,.009,Math.PI/4);
  body.link(accent,vec(0,.571,-.135),vec(0,.489,-.143),.011,.017);
  body.profile(graphite, [[.174,.18,.139],[.23,.172,.13]]);
  body.box(alloy,0,.202,-.141,.08,.055,.018);
  body.box(graphite,0,.202,-.153,.052,.036,.008);
  body.box(accent,0,.202,-.159,.025,.012,.004);
  for (const s of [-1,1]) {
    // Harness/webbing follows the chest and wraps over the shoulder.
    const tape = seated ? graphite : accent;
    for (const z of [-1,1]) {
      body.webbing(tape,[
        vec(s*.035,.201,z*.141),vec(s*.085,.285,z*.108),vec(s*.111,.476,z*.124),
        vec(s*.125,.595,z*.1),vec(s*.125,.639,z*.055),vec(s*.125,.646,0)
      ]);
    }
    body.box(alloy,s*.111,.464,-.14,.056,.049,.012,-s*.12);
    body.box(graphite,s*.111,.464,-.149,.039,.021,.007,-s*.12);
    body.box(accent,s*.117,.527,-.129,.044,.015,.012,-s*.12,.2);
    body.box(panel,s*.124,.192,-.112,.071,.085,.044);
    body.box(graphite,s*.124,.213,-.138,.075,.025,.016);
  }
  if (!seated) {
    body.profile(accent, [[.283,.17,.132],[.332,.169,.133]]);
    body.profile(porcelain, [[.301,.171,.134],[.315,.171,.135]]);
  }
  body.box(graphite,.052,.421,-.144,.068,.036,.014);
  body.box(porcelain,.052,.422,-.153,.05,.008,.003);
}

function makeLeg(body, s, {seated, suit, accent}) {
  const pants = shade(suit,.74);
  const hip = vec(s*.091,.107,0);
  const knee = seated ? vec(s*.125,.122,-.45) : vec(s*.117,-.367,0);
  const ankle = seated ? vec(s*.13,-.273,-.587) : vec(s*.13,-.768,.014);
  const sole = seated ? -.37 : SEATED_HEIGHT - HUMAN_HEIGHT;
  body.link(pants,hip,knee,.099,.071);
  body.oval(pants,knee.x,knee.y,knee.z,.074,.076,.078);
  body.oval(graphite,knee.x,knee.y,knee.z-.053,.065,.074,.037);
  body.link(pants,knee,ankle,.072,.054);
  const cuff = t => knee.clone().lerp(ankle,t);
  body.link(graphite,cuff(.62),ankle,.069,.064);
  body.link(accent,cuff(.63),cuff(.674),.071);
  const x = ankle.x, z = ankle.z;
  body.oval(graphite,x,sole+.096,z,.064,.081,.07);
  body.profile(rubber,[
    [sole,.064,.138,z-.062,x],[sole+.025,.069,.143,z-.062,x],
    [sole+.068,.066,.139,z-.062,x],[sole+.095,.059,.089,z-.021,x]
  ],null,body.sides);
  if (!seated) {
    body.box(pants,s*.19,-.132,.004,.037,.143,.112);
    body.box(graphite,s*.208,-.092,.004,.014,.038,.115);
  }
}

const UPPER = .314, LOWER = .278;
function makeSleeve(batch, base, dir, {suit, accent}, forearm) {
  const length = forearm ? LOWER : UPPER;
  const at = d => base.clone().addScaledVector(dir,d);
  const color = forearm ? shade(suit,.77) : suit;
  batch.oval(color,base.x,base.y,base.z,forearm ? .061 : .079,forearm ? .064 : .08,forearm ? .064 : .083);
  batch.link(color,base,at(length),forearm ? .061 : .077,forearm ? .044 : .059);
  if (forearm) {
    batch.link(graphite,at(.219),at(.29),.055,.046);
    batch.link(accent,at(.223),at(.238),.056);
  } else {
    batch.link(accent,at(.099),at(.163),.076,.072);
    batch.link(porcelain,at(.119),at(.137),.076,.075);
  }
}

function makeControls(parent, reduced) {
  const grip = new Batch(reduced);
  grip.link(graphite,vec(0,0,0),vec(0,0,-.24),.025);
  grip.link(alloy,vec(0,0,-.04),vec(0,0,-.13),.027);
  grip.box(graphite,0,0,0,.097,.082,.055);
  grip.box(0x68d6dc,0,0,.029,.045,.022,.004);
  for (const s of [-1,1]) {
    const x = s*.145;
    grip.link(graphite,vec(0,-.012,0),vec(x,-.067,0),.025,.017);
    grip.link(rubber,vec(x,-.067,0),vec(x,.071,0),.018);
    grip.oval(0xb54828,x,.069,0,.015,.011,.015);
    grip.oval(graphite,x,0,.027,.045,.052,.054);
    grip.oval(rubber,x-s*.029,.028,.007,.019,.029,.031);
    if (!reduced) {
      for (let i=0; i<4; i++) grip.oval(graphite,x,.028-i*.019,-.013,.035,.011,.019);
    }
  }
  const wheel = grip.attach(parent,'Yoke and flight gloves',.55);
  wheel.position.set(0,.394,-.442);
  return wheel;
}

function makeArm(parent, s, clothes) {
  const shoulder = vec(s*.203,.59,0);
  const upper = new Batch(clothes.reduced), lower = new Batch(clothes.reduced);
  makeSleeve(upper,vec(0,0,0),DOWN,clothes,false);
  makeSleeve(lower,vec(0,0,0),DOWN,clothes,true);
  const side = s < 0 ? 'Left' : 'Right';
  const arm = upper.attach(parent,side+' upper arm'), fore = lower.attach(parent,side+' forearm');
  arm.position.copy(shoulder);
  const target = new T.Vector3(), axis = new T.Vector3(), bend = new T.Vector3();
  // Two-link inverse kinematics keeps the wrists on the moving yoke with constant limb lengths.
  return wheel => {
    target.set(s*.145,0,.059).applyQuaternion(wheel.quaternion).add(wheel.position);
    axis.subVectors(target,shoulder);
    const reach = axis.length();
    axis.normalize();
    const along = (UPPER*UPPER - LOWER*LOWER + reach*reach) / (2*reach);
    const offset = Math.sqrt(Math.max(0,UPPER*UPPER - along*along));
    bend.set(s*.24,-1,.2);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    fore.position.copy(shoulder).addScaledVector(axis,along).addScaledVector(bend,offset);
    arm.quaternion.setFromUnitVectors(DOWN,axis.subVectors(fore.position,shoulder).normalize());
    fore.quaternion.setFromUnitVectors(DOWN,axis.subVectors(target,fore.position).normalize());
  };
}

function createCharacter({
  seated = true, reduced = false, suitColor = seated ? 0x264a66 : 0x2166a1,
  shirtColor = porcelain, tieColor = 0xffad32, skinColor = 0xb97850, hairColor = 0x302627
} = {}) {
  const mesh = new T.Group(), pelvis = new T.Group();
  mesh.name = seated ? 'Flight crew • pilot' : 'Flight crew • ground';
  pelvis.name = 'Pelvis';
  pelvis.position.y = seated ? 0 : HUMAN_HEIGHT - SEATED_HEIGHT;
  mesh.add(pelvis);
  const clothes = {seated,reduced,suit:suitColor,shirt:shirtColor,accent:tieColor,skin:skinColor,hair:hairColor};
  const body = new Batch(reduced);
  makeBody(body,clothes);
  const head = makeHead(pelvis,clothes);
  const arms = [], wheel = seated ? makeControls(pelvis,reduced) : null;
  for (const s of [-1,1]) {
    makeLeg(body,s,clothes);
    if (seated) {
      arms.push(makeArm(pelvis,s,clothes));
    } else {
      // At rest, sleeves and gloves stay in the body batch for the ground crew.
      const shoulder = vec(s*.203,.59,0), upper = vec(s*.14,-1,.05).normalize();
      const elbow = shoulder.clone().addScaledVector(upper,UPPER);
      const lower = vec(-s*.055,-1,-.22).normalize();
      const hand = elbow.clone().addScaledVector(lower,LOWER+.055);
      makeSleeve(body,shoulder,upper,clothes,false);
      makeSleeve(body,elbow,lower,clothes,true);
      body.oval(graphite,hand.x,hand.y,hand.z,.037,.081,.049);
      body.oval(rubber,hand.x-s*.022,hand.y+.02,hand.z-.043,.02,.039,.021);
    }
  }
  body.attach(pelvis,'Flight suit and boots');

  function updateSteering(steer = 0, pitch = 0) {
    const bank = T.MathUtils.clamp(Number.isFinite(steer) ? steer : 0,-1,1);
    const pull = T.MathUtils.clamp(Number.isFinite(pitch) ? pitch : 0,-1,1);
    head.rotation.set(pull*.15,-bank*.36,-bank*.075,'YXZ');
    if (wheel) {
      wheel.rotation.z = -bank*.55;
      wheel.position.z = -.442 + pull*.045;
      for (const pose of arms) pose(wheel);
    }
  }
  updateSteering();
  return {mesh,updateSteering};
}

export const DonCharacterFactory = Object.freeze({HUMAN_HEIGHT,createCharacter});
