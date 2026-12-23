/** Original camera-space werewolf hand. Metres, +Y dorsal, -Z toward fingertips.
 * Two indexed surfaces shared between hands; no texture downloads or proprietary assets.
 * The overlapping lofts are a posed creature model, not a skinned or watertight character rig.
 */
export function createWolfHandAssets(THREE) {
  const buffer = () => ({ p: [], c: [], i: [], uv: [] });
  const fur = buffer(), horn = buffer();
  const coat = new THREE.Color(0x756550), knuckle = new THREE.Color(0xa18a70);
  const root = new THREE.Color(0x766353), tip = new THREE.Color(0xe8d6b4);
  // Orient each elliptical ring to the local centreline, preserving an outward-facing winding.
  const loft = (b, rings, sides, colour, detail = 0) => {
    const offset = b.p.length / 3;
    const pts = rings.map(r => new THREE.Vector3(...r.slice(0, 3)));
    const vertex = (p, c, u, v) => { b.p.push(p.x, p.y, p.z); b.c.push(c.r, c.g, c.b); b.uv.push(u,v); };
    for (let j = 0; j < rings.length; j++) {
      const t = pts[Math.min(j + 1, pts.length - 1)].clone().sub(pts[Math.max(0, j - 1)]).normalize();
      const u = new THREE.Vector3(1, 0, 0).addScaledVector(t, -t.x).normalize();
      const v = u.clone().cross(t).normalize();
      const [, , , rx, ry] = rings[j];
      for (let k = 0; k < sides; k++) {
        const a = 2 * Math.PI * k / sides;
        const irregular = 1 + detail * Math.sin(k * 3.1 + j * 1.8);
        const p = pts[j].clone().addScaledVector(u, Math.cos(a) * rx * irregular).addScaledVector(v, Math.sin(a) * ry * irregular);
        vertex(p, colour(j / (rings.length - 1), a, j, k), k / sides, j / (rings.length - 1));
      }
    }
    for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < sides; k++) {
      const a = offset + j * sides + k, d = offset + j * sides + (k + 1) % sides, n = a + sides, m = d + sides;
      b.i.push(a, n, m, a, m, d);
    }
    for (const last of [false, true]) {
      const j = last ? rings.length - 1 : 0, center = b.p.length / 3;
      vertex(pts[j], colour(last ? 1 : 0, 0, j, 0), 0.5, last ? 1 : 0);
      for (let k = 0; k < sides; k++) {
        const a = offset + j * sides + k, d = offset + j * sides + (k + 1) % sides;
        b.i.push(center, last ? d : a, last ? a : d);
      }
    }
  };
  const coatColor = (t, a, j, k) => coat.clone().lerp(knuckle, 0.20 + 0.22 * Math.max(0, Math.sin(a)) + 0.10 * Math.sin(j * 5.1 + k * 2.3));
  const nailColor = (t, a) => root.clone().lerp(tip, Math.pow(t, 0.82) * (0.77 + 0.15 * Math.max(0, Math.sin(a))));
  // Wrist, metacarpals and broad dorsal knuckle taper. Wrist continues below the camera.
  loft(fur, [
    [0.012,-0.042,0.245,0.048,0.045],
    [0,-0.024,0.115,0.063,0.053], [-0.006,-0.017,0.058,0.085,0.052],
    [0,-0.012,0.008,0.092,0.049], [0.005,-0.014,-0.026,0.080,0.036],
    [0.005,-0.018,-0.044,0.063,0.023]
  ], 10, coatColor, 0.035);
  // Four independently proportioned finger chains, each with a dorsal knuckle and flexed distal joint.
  const digits = [
    {x:-0.064, len:0.140, s:1.00, spread:-0.016},
    {x:-0.020, len:0.160, s:1.06, spread:-0.004},
    {x: 0.024, len:0.145, s:0.98, spread:0.008},
    {x: 0.065, len:0.115, s:0.82, spread:0.020}
  ];
  for (const {x,len,s,spread} of digits) {
    const endX=x+spread, endZ=-0.035-len;
    loft(fur, [
      [x,-0.010,0.015,0.025*s,0.033*s],
      [x,-0.002,-0.029,0.027*s,0.029*s],
      [x+spread*0.45,0.007,-0.035-len*0.32,0.023*s,0.025*s],
      [x+spread*0.78,0.004,-0.035-len*0.60,0.021*s,0.022*s],

      [endX,-0.020,endZ,0.013*s,0.013*s]
    ], 6, coatColor, 0.027);
    // Curved nonmetallic talon seated inside the distal skin, tapering to a point.
    loft(horn, [
      [endX,-0.010,endZ+0.018,0.015*s,0.013*s],
      [endX,-0.012,endZ-0.020*s,0.014*s,0.012*s],
      [endX+spread*0.10,-0.028,endZ-0.058*s,0.008*s,0.009*s],
      [endX+spread*0.16,-0.063,endZ-0.086*s,0.001,0.001]
    ], 6, nailColor);
  }
  // An inward, opposable thumb on each mirrored hand.
  loft(fur, [
    [-0.052,-0.033,0.078,0.031,0.031], [-0.083,-0.034,0.049,0.028,0.026],
    [-0.109,-0.036,0.002,0.022,0.022], [-0.122,-0.054,-0.039,0.018,0.016],
    [-0.121,-0.068,-0.064,0.013,0.013]
  ], 6, coatColor, 0.022);
  loft(horn, [
    [-0.119,-0.053,-0.043,0.015,0.012], [-0.125,-0.067,-0.068,0.013,0.012],
    [-0.125,-0.084,-0.089,0.009,0.009], [-0.117,-0.102,-0.101,0.004,0.004],
    [-0.108,-0.112,-0.100,0.001,0.001]
  ], 6, nailColor);
  const geometry = b => { const g = new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2)); g.setIndex(b.i); g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); return g; };
  // Tiny deterministic directional coat albedo. Long fine flecks follow the finger/wrist
  // axis; not a baked photograph, fur simulation or strand render. Mipmaps limit shimmer.
  const width=64,height=128,pixels=new Uint8Array(width*height*4);
  const hash=(x,y)=>{let n=Math.imul(x+17,374761393)^Math.imul(y+29,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const u=(x+Math.round(Math.sin(y*.11+x*.31)*1.3)+width)%width;
    const along=y/12, cell=Math.floor(along), f=along-cell;
    const fiber=hash(u,cell)*(1-f)+hash(u,cell+1)*f;
    const shade=Math.round(118+111*fiber+23*hash(x,y));
    pixels.set([shade,shade,shade,255],(y*width+x)*4);
  }
  const map=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return {
    fur: geometry(fur), horn: geometry(horn),
    furMaterial: new THREE.MeshStandardMaterial({vertexColors:true,map,metalness:0,roughness:0.88}),
    hornMaterial: new THREE.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:0.48})
  };
}
export function createWolfHand(THREE, assets, side) {
  const hand = new THREE.Group();
  hand.name = side < 0 ? 'wolf-hand-left' : 'wolf-hand-right';
  hand.position.set(side*0.34,-0.3,-0.62);
  for (const [g,m,name] of [[assets.fur,assets.furMaterial,'skin'],[assets.horn,assets.hornMaterial,'talons']]) {
    const mesh = new THREE.Mesh(g,m); mesh.name = name; mesh.scale.x = side; mesh.frustumCulled = false; hand.add(mesh);
  }
  return hand;
}
/** Camera-space framing only: keep both hands visible when the viewport becomes narrow.
 * Scale the model, not game movement or camera FOV; landscape retains the original pose.
 */
export function frameWolfHands(hands, aspect) {
  const fit = Math.min(1, Math.max(0.28, aspect));
  for (const hand of hands) {
    const s = hand.name === 'wolf-hand-left' ? -1 : 1;
    hand.position.x = s * 0.34 * fit;
    hand.scale.setScalar(Math.min(1, Math.max(0.55, 0.55 + 0.45 * fit)));
  }
}
