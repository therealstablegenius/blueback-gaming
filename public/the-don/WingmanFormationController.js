import * as T from '../casino-floor/three.module.js';
import { DonCharacterFactory } from './DonCharacterFactory.js';

const FORWARD = new T.Vector3(0, 0, -1);
const ROLL_AXIS = new T.Vector3(0, 0, 1);
const { clamp } = T.MathUtils;
const sides = [-1, 1];
const steel = 0x8193a5, rubber = 0x101827, black = 0x060d16;
const opaque = { vertexColors: true, side: T.DoubleSide };
const arc = (steps, f) => Array.from({length: steps + 1}, (_,i) => f(Math.PI*i/steps));

// Batch the static airframe by finish. Each patch shares normals internally,
// leaving a sharp crease where two panels meet. No external models or maps.
function surface(name, material) {
  const positions = [], colors = [], indices = [];
  const tint = new T.Color();
  function grid(color, rows, closed = false) {
    const first = positions.length / 3, width = rows[0].length;
    tint.setHex(color);
    for (const row of rows) for (const p of row) {
      positions.push(...p);
      colors.push(tint.r, tint.g, tint.b);
    }
    for (let i = 1; i < rows.length; i++) {
      for (let j = 0; j < width - (closed ? 0 : 1); j++) {
        const a = first + (i - 1) * width;
        const b = a + j, c = a + (j + 1) % width;
        indices.push(b, c, b + width, c, c + width, b + width);
      }
    }
  }
  function box(color, x, y, z, w, h, d) {
    const rings = [-1, 1].map(k => [
      [x-w/2, y-h/2, z+k*d/2], [x+w/2, y-h/2, z+k*d/2],
      [x+w/2, y+h/2, z+k*d/2], [x-w/2, y+h/2, z+k*d/2]
    ]);
    for (const [a,b,c,e] of rings) grid(color, [[a,b],[e,c]]);
    for (let i = 0; i < 4; i++) grid(color, rings.map(r => [r[i], r[(i+1)%4]]));
  }
  function finish(root) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const part = new T.Mesh(g, material);
    part.name = name;
    if (material.isMeshStandardMaterial && !material.transparent) part.castShadow = part.receiveShadow = true;
    root.add(part);
    return part;
  }
  return { grid, box, finish };
}

function addCockpit(mesh, reduced, trim, dark) {
  const body = surface('Cabin', new T.MeshStandardMaterial({
    ...opaque, roughness: .62, metalness: .17
  }));
  const light = surface('Dash lights', new T.MeshBasicMaterial({...opaque, toneMapped:false}));
  const glass = surface('Panoramic canopy', new T.MeshStandardMaterial({
    ...opaque, roughness: .16, metalness: .13, transparent: true,
    opacity: .21, depthWrite: false, forceSinglePass: true
  }));
  const {grid,box} = body;
  // Canopy shares its lower rail with the hull. The aft arch sits behind
  // the helmet so the forward sight line stays clear from the inside.
  const bubble = [
    [-3.3,.395,.46,.08], [-3.07,.42,.475,.36], [-2.6,.449,.5,.73],
    [-2.18,.484,.5,.935], [-1.6,.509,.5,1.01], [-1.35,.522,.505,.99],
    [-1.28,.526,.506,.963], [-.92,.546,.512,.735], [-.48,.57,.52,.115]
  ].map(([z,w,h,r]) => arc(reduced ? 8 : 20, a => [w*Math.cos(a),h+r*Math.sin(a),z]));
  glass.grid(0x71d3f3,bubble.slice(0,6));
  grid(steel,bubble.slice(5,7));
  glass.grid(0x71d3f3,bubble.slice(6));
  box(rubber,0,-.06,-1.86,.83,.08,2.52);
  box(rubber,0,.36,-1.7,.52,.12,.51);
  box(rubber,0,.745,-1.47,.5,.78,.104);
  box(dark,0,1.137,-1.46,.31,.24,.128);
  box(rubber,0,.54,-2.55,.81,.712,.48);
  box(dark,0,.902,-2.54,.825,.054,.525);
  box(black,0,.814,-2.301,.101,.1,.04);
  for (const s of sides) {
    box(dark,s*.376,.367,-1.95,.12,.245,.95);
    box(black,s*.221,.785,-2.302,.25,.172,.02);
    light.box(0x4cbbcc,s*.221,.785,-2.289,.213,.133,.009);
    if (!reduced) for (let i = 0; i < 4; i++) {
      box(rubber,s*.221,.746+.026*i,-2.282,.196,.012,.007);
      light.box(i===1 ? trim : 0x8ae2eb,s*.374,.493,-1.97-.074*i,.068,.014,.026);
    }
  }

  body.finish(mesh);
  light.finish(mesh);
  glass.finish(mesh);
}

// All stations are in metres. The two variants share the same full-size
// cockpit. Only the nose, tail and wing stations change with the variant.
export function createFlightCraft({ player = false, reduced = false } = {}) {
  const { mesh, pilot } = crewModule(player,reduced);
  addFlightBody(mesh,player,reduced);
  return { mesh, pilot };
}

function crewModule(player,reduced) {
  const mesh = new T.Group();
  mesh.name = player ? 'Flight leader · cobalt' : 'Formation lead · graphite';
  const trim = player ? 0xc9eeff : 0xffb327;
  addCockpit(mesh,reduced,trim,player ? 0x132e59 : 0x202a38);
  const pilot = DonCharacterFactory.createCharacter({ seated:true, reduced, tieColor:trim });
  pilot.mesh.position.set(0,.42,-1.7);
  mesh.add(pilot.mesh);
  mesh.userData.cockpitEye = new T.Vector3(0,1.233,-1.806);
  return { mesh, pilot };
}

function addFlightBody(mesh,player,reduced) {
  const length = player ? 10.5 : 11, span = player ? 8.2 : 8.4;
  const end = length / 2, tip = span / 2;
  const paint = player ? 0x235ab3 : 0x384453;
  const panel = player ? 0x387bd0 : 0x526274;
  const dark = player ? 0x132e59 : 0x202a38;
  const trim = player ? 0xc9eeff : 0xffb327;
  const stripe = player ? 0x55c8ff : 0xe98212;
  const body = surface('Airframe', new T.MeshStandardMaterial({
    ...opaque, roughness: .43, metalness: .38
  }));
  const light = surface('Running lights and cores', new T.MeshBasicMaterial({
    ...opaque, toneMapped: false
  }));
  const { grid, box } = body;

  // Rounded lower hull with an open cockpit well between the two sills.
  // Stations are [z, half beam, sill height, keel depth].
  const hull = [
    [-end,.018,.02,.02], [-4.84,.26,.14,.23], [-4.15,.44,.29,.39],
    [-3.3,.59,.46,.51], [-2.6,.67,.5,.58], [-1.6,.76,.5,.66],
    [-.48,.85,.52,.71], [.7,.92,.61,.67], [2.1,.86,.52,.55],
    [3.5,.62,.32,.42], [end-.62,.29,.14,.23], [end,.047,.04,.06]
  ];
  const lower = ([z,w,h,d]) => [
    [-.67*w,h,z], [-.88*w,.75*h,z], [-w,.22*h,z], [-.94*w,-.52*d,z],
    [-.65*w,-.89*d,z], [0,-d,z], [.65*w,-.89*d,z], [.94*w,-.52*d,z],
    [w,.22*h,z], [.88*w,.75*h,z], [.67*w,h,z]
  ];
  const crown = ([z,w,h]) => arc(reduced ? 4 : 10, a =>
    [.67*w*Math.cos(a), h+.135*w*Math.sin(a), z]);
  grid(paint, hull.map(lower));
  grid(panel, hull.slice(0,4).map(crown));
  grid(paint, hull.slice(6).map(crown));
  for (const [z,w,h,d] of [hull[0],hull.at(-1)]) box(steel,0,(h-d)/2,z-Math.sign(z)*.01,1.35*w,h+d,.02);
  for (const s of sides) {
    const stripeRows = hull.map(([z,w,h]) => [
      [s*.893*w,h*.74,z], [s*.933*w,h*.57,z]
    ]);
    grid(trim, stripeRows);
    const sill = hull.slice(3,7).map(([z,w,h]) => [s*.67*w,h,z]);
    grid(rubber, sill.map(([x,y,z]) => [[x,y,z],[x,-.07,z]]));
    grid(trim, sill.map(([x,y,z]) => [[x,y+.005,z],[x-s*.055,y+.015,z]]));
  }

  // Each foil is a tapered, cambered section swept along a sparsely sampled
  // span. The chord bands follow the airfoil, including the underside.
  function foil(s, stations, vertical = false) {
    // [distance from centre, elevation, leading z, trailing z, half thickness]
    const chord = reduced ? [0,.1,.32,.76,1] : [0,.06,.09,.3,.74,.76,.96,1];
    const bands = reduced ? [dark,panel,paint,dark] : [dark,trim,panel,paint,rubber,dark,steel];
    const point = ([x,y,a,b,r], t, face) => {
      const h = face*r*(.14 + .86*Math.sin(Math.PI*Math.pow(t,.68)));
      return [s*(vertical ? x+h : x), vertical ? y : y+h, a+(b-a)*t];
    };
    for (let i = 1; i < stations.length; i++) {
      const pair = [stations[i-1],stations[i]];
      const cap = i===stations.length-1, accent = i===stations.length-3;
      for (const face of sides) for (let k = 1; k < chord.length; k++) {
        const color = cap ? dark : accent ? trim : i===stations.length-2 ? stripe : bands[k-1];
        grid(color, pair.map(p => [point(p,chord[k-1],face),point(p,chord[k],face)]));
      }
    }
    for (const t of [0,1]) grid(dark, stations.map(p => sides.map(f => point(p,t,f))));
    grid(trim, sides.map(f => chord.map(t => point(stations.at(-1),t,f))));
  }
  const count = reduced ? 10 : 24;
  const circle = (x,y,z,r,h=r) => Array.from({length:count}, (_,i) => {
    const a = i*2*Math.PI/count;
    return [x + r*Math.cos(a), y + h*Math.sin(a), z];
  });
  for (const s of sides) {
    foil(s, [
      [.51,.04,-2.43,3.33,.245], [1.52,.025,-.8,3.12,.173],
      [2.5,.084,.37,2.96,.115], [tip-.71,.18,1.42,2.85,.086],
      [tip-.59,.197,1.54,2.84,.082], [tip-.33,.237,1.83,2.81,.072],
      [tip,.29,2.23,2.76,.046]
    ]);
    foil(s, [
      [.28,.02,2.56,end-.15,.145], [1.29,.04,3.19,end-.05,.094],
      [1.91,.125,3.79,end-.12,.063], [2.01,.144,3.89,end-.14,.06],
      [2.16,.164,4.04,end-.16,.054], [2.47,.21,4.37,end-.23,.043]
    ]);
    foil(s, [
      [.94,.24,1.61,end-.97,.13], [1.16,.92,2.5,end-.97,.1],
      [1.434,1.67,3.38,end-.93,.064], [1.46,1.74,3.46,end-.926,.061],
      [1.514,1.89,3.63,end-.92,.053], [1.55,1.99,3.75,end-.914,.047]
    ], true);
    light.box(s<0 ? 0xff4038 : 0x2bffc2,s*(tip-.055),.292,2.55,.105,.094,.29);
    light.box(0xffefd3,s*1.544,1.988,end-1.08,.092,.06,.16);

    // Blended intake shoulders, segmented exhaust shrouds and recessed cores.
    const ring = (z,r,h=r) => circle(s*.985,-.047,z,r,h);
    grid(paint, [ring(-1.04,.377,.338),ring(-.58,.49,.444),ring(.61,.573,.532),
      ring(2.31,.538),ring(end-1.45,.475)],true);
    grid(steel,[ring(-1.04,.377,.338),ring(-1.09,.329,.298)],true);
    grid(black,[ring(-1.09,.329,.298),ring(-.84,.002)],true);
    grid(dark,[ring(end-1.45,.475),ring(end-1.17,.487)],true);
    grid(trim,[ring(end-1.17,.487),ring(end-1.08,.49)],true);
    grid(steel,[ring(end-1.08,.49),ring(end-.88,.47)],true);
    grid(rubber,[ring(end-.88,.47),ring(end-.55,.412)],true);
    grid(steel,[ring(end-.55,.412),ring(end-.55,.367)],true);
    grid(black,[ring(end-.55,.367),ring(end-.83,.341)],true);
    light.grid(0x3cbeff,[ring(end-.76,.345),ring(end-.785,.268)],true);
    light.grid(0xc0fbff,[ring(end-.785,.268),ring(end-.9,.002)],true);
    if (!reduced) {
      for (let i = 0; i < count; i += 2) {
        const strip = [ring(end-.88,.472),ring(end-.56,.418)];
        grid(0x495765,strip.map(row => row.slice(i,i+2)));
      }
      for (let i=0; i<5; i++) {
        box(rubber,s*.985,.445,.36+.16*i,.372,.085,.09);
        box(steel,s*.985,.486,.32+.16*i,.379,.03,.026);
      }
    }
  }

  // Low dorsal fairing behind the pilot and a flush tail beacon.
  for (const s of sides) {
    const spine = [[-.56,.26,.675],[.5,.27,.827],[2.13,.21,.702],[3.52,.105,.44],[end-.5,.042,.19]];
    grid(panel,spine.map(([z,w,h]) => [[s*w,h-.205,z],[s*.59*w,h-.017,z]]));
    grid(trim,spine.map(([z,w,h]) => [[s*.59*w,h-.017,z],[0,h,z]]));
  }
  light.box(0xff5946,0,.829,.52,.12,.064,.215);
  body.finish(mesh);
  light.finish(mesh);
}

export class WingmanFormationController {
  constructor(scene, { reduced = false, reducedMotion = false } = {}) {
    const { mesh, pilot } = createFlightCraft({ reduced });
    this.craftGroup = mesh;
    this.pilot = pilot;
    this.reducedMotion = reducedMotion;
    this.time = 0;
    this._position = new T.Vector3();
    this._offset = new T.Vector3();
    this._direction = new T.Vector3();
    this._scale = new T.Vector3();
    this._attitude = new T.Quaternion();
    this._inverse = new T.Quaternion();
    this._turn = new T.Quaternion();
    this._bank = new T.Quaternion();
    this._relative = new T.Quaternion();
    scene.add(mesh);
    this.setEnabled(false);
  }

  setEnabled(enabled) {
    this.active = Boolean(enabled);
    this.craftGroup.visible = this.active;
    if (!this.active) {
      this.time = 0;
      this._placed = false;
    }
  }

  update(playerCraft, nextCheckpointPos, dt = .016) {
    if (!this.active || !playerCraft) return;
    const elapsed = Number.isFinite(dt) ? clamp(dt,0,.1) : 0;
    this.time += elapsed;
    const sway = this.reducedMotion ? 0 : Math.sin(this.time*.67);
    const lift = this.reducedMotion ? 0 : Math.sin(this.time*.94);
    const lead = this.craftGroup;
    const p = this._position, q = this._attitude;
    playerCraft.updateWorldMatrix(true,false);
    playerCraft.matrixWorld.decompose(p,q,this._scale);
    q.normalize();

    // Keep translation locked to the player's world frame, ignoring model
    // scale. This also handles respawns and shifts of the world origin.
    this._offset.set(6.5+1.2*sway,1.8+.65*lift,-14).applyQuaternion(q);
    lead.position.copy(p).add(this._offset);
    const aim = this._direction.copy(FORWARD);
    if (nextCheckpointPos) {
      aim.subVectors(nextCheckpointPos,lead.position).applyQuaternion(this._inverse.copy(q).invert());
      const ahead = -aim.z;
      if (ahead>0 && Number.isFinite(aim.lengthSq())) {
        const weight = .36*Math.min(ahead/24,1);
        aim.normalize().lerp(FORWARD,1-weight).normalize();
      } else aim.copy(FORWARD);
    }
    // Smooth only the relative aim. Reconstruct bank from an absolute angle
    // so a long cruise never accumulates roll or falls behind the player.
    this._turn.setFromUnitVectors(FORWARD,aim)
      .multiply(this._bank.setFromAxisAngle(ROLL_AXIS,.065*sway));
    this._relative.slerp(this._turn,this._placed ? 1-Math.exp(-6*elapsed) : 1);
    this._placed = true;
    lead.quaternion.multiplyQuaternions(q,this._relative);
    if (lead.parent) {
      lead.parent.worldToLocal(lead.position);
      lead.quaternion.premultiply(lead.parent.getWorldQuaternion(this._inverse).invert());
    }
    this.pilot.updateSteering(clamp(aim.x*3-.15*sway,-1,1),clamp(aim.y*3,-1,1));
  }
}

// Shared cockpit rail stations let the pilot and eye point stay fixed through
// a domain change. The two alternative shells have different hull sections.
function vehicleHull(root, sub, reduced) {
  const body = surface(sub ? 'Pressure hull' : 'Rover chassis',
    new T.MeshStandardMaterial({...opaque,roughness:.42,metalness:.38}));
  const light = surface('Marker lights',new T.MeshBasicMaterial({...opaque,toneMapped:false}));
  const {grid,box} = body;
  const blue = 0x2765c0, panel = 0x4487dc, trim = 0xc5efff, dark = 0x172b43;
  // z, outer radius, rail height, keel depth, inner half width
  const rows = sub ? [
    [-4.8,.04,.03,.04,.02],[-4.5,.59,.25,.52,.21],[-3.95,.88,.38,.86,.34],
    [-3.3,1.01,.46,.97,.395],[-2.6,1.08,.5,1.02,.449],[-1.6,1.13,.5,1.08,.509],
    [-.48,1.17,.52,1.1,.57],[.36,1.14,.76,1.08,.5],[1.66,1.04,.73,.96,.45],
    [2.95,.78,.58,.72,.32],[3.94,.43,.32,.44,.19],[4.32,.22,.14,.24,.1]
  ] : [
    [-4,.89,.055,.42,.27],[-3.85,1.12,.31,.57,.34],[-3.6,1.21,.41,.69,.38],
    [-3.3,1.23,.46,.7,.395],[-2.6,1.25,.5,.7,.449],[-1.6,1.25,.5,.7,.509],
    [-.48,1.25,.52,.7,.57],[.26,1.23,.72,.7,.66],[2.86,1.2,.74,.7,.67],
    [3.72,1.17,.54,.65,.65],[4,1.075,.28,.43,.55]
  ];
  const section = ([z,w,h,d,r]) => {
    const half = sub ?
      [[r,h],[w*.75,h*.86],[w*.94,h*.47],[w,0],[w*.94,-d*.42],[w*.73,-d*.76],[w*.425,-d*.95]] :
      [[r,h],[w*.73,h-.035],[w*.96,h-.17],[w,h-.3],[w,-d*.68],[w*.84,-d]];
    return [...half, [0,-d], ...half.slice().reverse().map(([x,y])=>[-x,y])].map(([x,y])=>[x,y,z]);
  };
  const roof = ([z,w,h,d,r]) => arc(reduced ? 6 : 12,a => [r*Math.cos(a),h+.2*r*Math.sin(a),z]);
  const hull = rows.map(section);
  if (sub) grid(blue,hull);
  else for (let i=1; i<hull[0].length; i++) {
    const band = Math.min(i,hull[0].length-i);
    grid([null,panel,blue,trim,dark,rubber,dark][band], hull.map(row=>[row[i-1],row[i]]));
  }
  grid(panel,rows.slice(0,4).map(roof));
  grid(blue,rows.slice(6).map(roof));
  for (const station of [rows[0],rows.at(-1)]) {
    const edge = section(station);
    grid(dark,[edge,edge.map(([x,y,z])=>[0,0,z])],true);
  }
  for (const s of sides) {
    const rail = rows.slice(3,7).map(([z,w,h,d,r])=>[s*r,h,z]);
    grid(rubber,rail.map(([x,y,z])=>[[x,y,z],[x,-.08,z]]));
    grid(trim,rail.map(([x,y,z])=>[[x,y+.01,z],[x-s*.045,y+.015,z]]));
  }
  if (sub) {
    // A flared duct surrounds the rotor. Rear fins brace the duct and a
    // second pair of swept dive planes flank the observer's seat.
    const ring = (z,r) => polar(reduced ? 16 : 36,(c,s)=>[r*c,r*s-.04,z]);
    grid(dark,[ring(4.19,.713),ring(4.28,.755),ring(4.72,.757)],true);
    grid(trim,[ring(4.72,.757),ring(4.8,.723),ring(4.8,.673)],true);
    grid(steel,[ring(4.8,.673),ring(4.23,.656),ring(4.19,.713)],true);
    function plane(axis,sign,a,b,z,width) {
      const point = (r,y,d) => axis==='x' ? [sign*r,y-.04,d] : [y,sign*r-.04,d];
      const strip = t => {
        const r=a+(b-a)*t, f=z+.52*t, back=z+width-.12*t, h=.105-.057*t;
        return [point(r,0,f),point(r,h,f+.16),point(r,h*.5,back-.12),
          point(r,0,back),point(r,-h*.65,back-.12),point(r,-h,f+.16)];
      };
      grid(blue,[strip(0),strip(.77)],true);
      grid(trim,[strip(.77),strip(.84)],true);
      grid(dark,[strip(.84),strip(1)],true);
      const [p,q,r,u,v,w]=strip(1);
      grid(steel,[[p,q,r],[w,v,u]]);
    }
    for (const s of sides) {
      plane('x',s,.85,2.1,-2.35,1.47);
      plane('x',s,.21,1.41,3.13,1.31);
      plane('y',s,.21,1.22,3.13,1.31);
      grid(trim,rows.map(([z,w,h])=>[[s*.956*w,.4*h,z],[s*.984*w,.17*h,z]]));
      box(dark,s*.52,.07,-4.445,.31,.23,.27);
      light.box(0xc3fbff,s*.52,.07,-4.58,.24,.132,.022);
      light.box(0x78eeff,s*2.079,-.04,-1.45,.04,.065,.31);
      if (!reduced) for (let i=0;i<6;i++) box(dark,s*1.096,.068,.48+.16*i,.081,.31,.079);
    }
    box(dark,0,.893,.55,.47,.097,1.05);
    box(steel,0,.985,.62,.286,.145,.69);
    light.box(0x67f1ee,0,1.06,.62,.199,.043,.37);
  } else {
    // Armoured corners, side running boards and a louvred thermal deck.
    for (const s of sides) {
      box(dark,s*1.49,.363,0,.837,.097,6.86);
      box(blue,s*1.533,.407,0,.878,.151,6.62);
      box(trim,s*1.896,.495,0,.105,.049,6.51);
      box(dark,s*1.94,.397,0,.125,.147,6.63);
      for (const z of [-3.49,3.49]) {
        box(rubber,s*1.087,-.06,z,1.48,.53,.304);
        box(blue,s*1.12,.216,z,1.405,.232,.28);
        light.box(z<0 ? 0xd4fbff : 0xff4124,s*1.448,.116,z+Math.sign(z)*.154,.516,.099,.045);
      }
      for (const z of [-2.53,0,2.53]) {
        box(steel,s*1.2,-.53,z,.78,.21,.24);
        box(dark,s*1.499,.528,z,.513,.11,1.51);
        for (let j=-1;j<=1;j++) box(steel,s*1.495,.597,z+.39*j,.39,.035,.084);
      }
      box(steel,s*.57,-.35,3.92,.2,.126,.144);
      light.box(0xff5327,s*.695,.084,4.007,.414,.073,.026);
      light.box(0xb6ebff,s*.564,-.153,-4.006,.452,.072,.026);
      box(0xffac2a,s*.687,.783,1.7,.081,.091,2.75);
    }
    box(rubber,0,.89,1.74,1.12,.137,2.23);
    for (let i=0;i<(reduced?6:12);i++) box(steel,0,.967,.781+i*(reduced?.34:.17),.952,.072,.098);
    box(dark,0,.965,.299,.83,.223,.26);
    light.box(0xb4f4ff,0,.97,.166,.719,.094,.034);
  }
  body.finish(root);
  light.finish(root);
}

function polar(count,point) {
  return Array.from({length:count}, (_,i)=>{
    const a = i*2*Math.PI/count;
    return point(Math.cos(a),Math.sin(a));
  });
}

function sternRotor(sub,reduced) {
  const rotor = surface('Ducted propeller',new T.MeshStandardMaterial({
    ...opaque,roughness:.32,metalness:.59
  }));
  const ring = (z,r) => polar(reduced?10:20,(c,s)=>[r*c,r*s,z]);
  rotor.grid(steel,[ring(-.32,.145),ring(.08,.2),ring(.163,.133),ring(.19,.003)],true);
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    const blade = [[.12,0,.22],[.37,.21,.294],[.568,.51,.2],[.632,.63,.06]];
    rotor.grid(0xe4ae52,blade.map(([r,twist,w])=>sides.map(k=>{
      const b=a+twist+k*w;
      return [r*Math.cos(b),r*Math.sin(b),k*.089*(1.1-r)];
    })));
  }
  const part=rotor.finish(sub);
  part.position.set(0,-.04,4.505);
  return part;
}

const TIRE_RADIUS = .82;
function roverWheels(ground,reduced) {
  // Six independently rotating hubs share one tyre geometry and material.
  const tire = surface('All-terrain wheel',new T.MeshStandardMaterial({
    ...opaque,roughness:.69,metalness:.14
  }));
  const n = reduced ? 16 : 32;
  const ring = (x,r) => polar(n,(c,s)=>[x,c*r,s*r]);
  tire.grid(0x192129,[ring(-.295,.379),ring(-.301,.674),ring(-.21,.784),
    ring(.21,.784),ring(.301,.674),ring(.295,.379)],true);
  tire.grid(steel,[ring(.295,.543),ring(.317,.502),ring(.316,.442)],true);
  tire.grid(0x17293b,[ring(.316,.442),ring(.295,.333),ring(.296,.01)],true);
  tire.grid(0x3376cf,[ring(.296,.233),ring(.358,.203),ring(.358,.02)],true);
  tire.grid(steel,[ring(.358,.131),ring(.377,.11),ring(.377,.002)],true);
  for (let i=0;i<n;i++) {
    const a = i*2*Math.PI/n;
    const ridge = (x,r,b) => [x,r*Math.cos(a+b),r*Math.sin(a+b)];
    for (const side of sides) {
      const edge = (x,b) => [
        ridge(x,.76,b),ridge(x,TIRE_RADIUS,b),ridge(x,TIRE_RADIUS,b+3.9/n),ridge(x,.76,b+3.9/n)
      ];
      const outer=edge(side*.248,2.04/n);
      tire.grid(0x29343f,[edge(side*.009,0),outer]);
      tire.grid(0x29343f,[[outer[0],outer[1]],[outer[3],outer[2]]]);
    }
    if (i%(n/8)===0) {
      tire.grid(steel,[[ridge(.34,.195,-.251),ridge(.34,.195,.251)],
        [ridge(.332,.468,-.102),ridge(.332,.468,.102)]]);
    }
  }
  const wheel = tire.finish(ground), wheels = [];
  for (const z of [-2.53,0,2.53]) for (const side of sides) {
    const instance = wheels.length ? wheel.clone() : wheel;
    instance.scale.x = side;
    instance.position.set(side*1.665,TIRE_RADIUS-1.35,z);
    instance.rotation.order = 'YXZ';
    if (wheels.length) ground.add(instance);
    wheels.push(instance);
  }
  // The tread blocks are discrete. Set the axle height from the lowest
  // actual tread corner so there is no air gap at any wheel angle.
  const corners = [];
  const points = wheel.geometry.attributes.position;
  for (let i=0; i<points.count; i++) {
    const y=points.getY(i), z=points.getZ(i);
    if (points.getX(i)>0 && Math.hypot(y,z)>TIRE_RADIUS-.0001) corners.push(y,z);
  }
  function roll(distance, turn) {
    const angle = (wheel.rotation.x-distance/TIRE_RADIUS)%(2*Math.PI);
    const c=Math.cos(angle), s=Math.sin(angle);
    let bottom = 0;
    for (let i=0;i<corners.length;i+=2) bottom=Math.min(bottom,corners[i]*c-corners[i+1]*s);
    for (const part of wheels) {
      part.position.y = -1.35-bottom;
      part.rotation.x = angle;
      part.rotation.y = part.position.z<0 ? -turn*.29 : 0;
    }
  }
  return roll;
}

export function createTransformingCraft({ reduced = false } = {}) {
  const { mesh, pilot } = crewModule(true,reduced);
  const air = new T.Group(), ground = new T.Group(), sub = new T.Group();
  air.name = 'Air'; ground.name = 'Ground'; sub.name = 'Submersible';
  addFlightBody(air,true,reduced);
  vehicleHull(ground,false,reduced);
  vehicleHull(sub,true,reduced);
  const rotor = sternRotor(sub,reduced), roll = roverWheels(ground,reduced);
  mesh.add(air,ground,sub);

  function setDomain(domain) {
    ground.visible = domain === 'ground';
    sub.visible = domain === 'sub';
    air.visible = !ground.visible && !sub.visible;
    mesh.userData.domain = air.visible ? 'air' : domain;
  }
  function update(dt = .016, speed = 0, steer = 0, pitch = 0) {
    const distance = Number.isFinite(dt*speed) ? dt*speed : 0;
    const turn = clamp(Number.isFinite(steer) ? steer : 0,-1,1);
    if (sub.visible) rotor.rotation.z = (rotor.rotation.z+distance*1.67)%(2*Math.PI);
    if (ground.visible) roll(distance,turn);
    pilot.updateSteering(turn,pitch);
  }
  setDomain('air');
  return {mesh,pilot,setDomain,update};
}
