/** Gulf Fleet visual models. All profiles, colours and ripple data are original.
 * This is a stylised maritime backdrop, never the playable board or a ship-location proxy.
 */
export const FLEET_HORIZON = 0xd9ad87;
export const FLEET_SUN = [-40, 18, -60];

// Broad waves remain geometry; a small periodic slope map supplies sub-mesh ripples.
// Encode x/z slopes in red/green data (not a photograph, not an sRGB colour texture).
export function fleetRipplePixels(size = 128) {
  const out = new Uint8Array(size * size * 4);
  const waves = [[3, 7, 0.36, 0.1], [8, -4, 0.26, 1.7], [13, 11, 0.16, 2.2], [23, -17, 0.11, 0.9]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let dx = 0, dz = 0;
    for (const [a,b,v,phase] of waves) {
      const d = Math.cos(2 * Math.PI * (a*x + b*y)/size + phase) * v / Math.hypot(a,b);
      dx += d*a; dz += d*b;
    }
    const i = (y*size+x)*4;
    out[i] = Math.round(127.5 + dx*127.5); out[i+1] = Math.round(127.5 + dz*127.5);
    out[i+2] = 128; out[i+3] = 255;
  }
  return out;
}
export function createFleetOcean(T, time, compact) {
  const sky = new T.Mesh(new T.SphereGeometry(340, 20, 12), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    uniforms: { horizon:{value:new T.Color(FLEET_HORIZON)}, apex:{value:new T.Color(0x365d85)}, sun:{value:new T.Vector3(...FLEET_SUN).normalize()} },
    vertexShader: 'varying vec3 d; void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
      varying vec3 d; uniform vec3 horizon,apex,sun;
      void main(){
        vec3 v=normalize(d);float h=smoothstep(0.,.62,max(v.y,0.));
        vec3 c=mix(horizon,apex,h);float s=max(dot(v,sun),0.);
        c+=vec3(.33,.16,.05)*pow(s,12.)+vec3(.8,.48,.19)*pow(s,260.);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.name = 'fleet-dusk-sky'; sky.renderOrder = 10; // draw after opaque water/ships to avoid shading occluded sky
  sky.frustumCulled = false;
  const ripple = new T.DataTexture(fleetRipplePixels(),128,128,T.RGBAFormat);
  ripple.wrapS=ripple.wrapT=T.RepeatWrapping; ripple.minFilter=T.LinearMipmapLinearFilter; ripple.magFilter=T.LinearFilter; ripple.generateMipmaps=true; ripple.needsUpdate=true;
  const water = new T.Mesh(new T.PlaneGeometry(500,500,compact?28:48,compact?28:48),new T.ShaderMaterial({
    uniforms:{time, ripple:{value:ripple}, horizon:{value:new T.Color(FLEET_HORIZON)}, deep:{value:new T.Color(0x164c59)}, apex:{value:new T.Color(0x365d85)}, sun:{value:new T.Vector3(...FLEET_SUN).normalize()}},
    vertexShader:`
      uniform float time; varying vec3 world; varying vec2 slope;
      void main(){
        vec2 p=position.xy;float a=dot(p,vec2(.085,.092))+time*.70;
        float b=dot(p,vec2(-.126,.054))-time*.92;float c=dot(p,vec2(.035,.182))+time*.65;
        vec3 v=position;v.z=.54*sin(a)+.31*sin(b)+.12*sin(c);
        slope=.54*cos(a)*vec2(.085,.092)+.31*cos(b)*vec2(-.126,.054)+.12*cos(c)*vec2(.035,.182);
        world=(modelMatrix*vec4(v,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform float time;uniform sampler2D ripple;uniform vec3 horizon,deep,apex,sun;
      varying vec3 world;varying vec2 slope;
      void main(){
        vec3 eye=cameraPosition-world;float dist=length(eye);vec3 v=eye/max(dist,.001);
        vec2 detail=texture2D(ripple,world.xz*.035+vec2(time*.009,-time*.013)).rg*2.-1.;
        detail*=.19*(1.-smoothstep(90.,210.,dist));
        vec3 n=normalize(vec3(-slope.x+detail.x,1.,slope.y+detail.y));
        float nv=max(dot(n,v),0.);float q=1.-nv;float f=.020+.980*q*q*q*q*q;
        vec3 reflected=reflect(-v,n);vec3 sky=mix(horizon,apex,smoothstep(0.,.62,max(reflected.y,0.)));
        float g=max(dot(reflected,sun),0.);
        // Repeated squaring is a bounded, inexpensive approximation of a narrow glint.
        float g2=g*g,g4=g2*g2,g8=g4*g4,g16=g8*g8,g32=g16*g16;
        float gloss=g32*g32*g8;
        vec3 c=mix(deep,sky,f)+vec3(1.,.57,.24)*gloss*.65;
        c=mix(c,horizon,smoothstep(90.,255.,dist)*.92);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2; water.name='fleet-ocean';
  return {sky,water};
}

/** A shared, indexed cruise liner model: tapered hull sections, deck volumes, bridge
 * windows, lifeboats, railings and funnel. X=longitudinal (bow +X), Y=up, Z=beam.
 * Original approximate proportions, not a replica or a specific real vessel.
 */
export function createFleetLinerGeometry(T) {
  const positions=[],colors=[],indices=[];
  const colorCache=new Map();
  const vert=(p,key)=>{let c=colorCache.get(key);if(!c){c=new T.Color(key);colorCache.set(key,c);} const i=positions.length/3;positions.push(...p);colors.push(c.r,c.g,c.b);return i;};
  const quad=(a,b,c,d,col)=>{const v=[a,b,c,d].map(p=>vert(p,col));indices.push(v[0],v[1],v[2],v[0],v[2],v[3]);};
  const poly=(pts,col)=>{const ids=pts.map(p=>vert(p,col));for(let i=1;i<ids.length-1;i++)indices.push(ids[0],ids[i],ids[i+1]);};
  // Outline clockwise viewed from bow; strips point outwards along each section.
  const stations=[[-13.1,1.2,.5],[-10.4,2.1,.04],[-6,2.45,-.22],[4.5,2.45,-.22],[9.2,2.1,.0],[12.4,1.2,.37],[14,.12,.85]];
  const ring=([x,b,y])=>[[x,-.64+y,0],[x,-.38+y,-b*.63],[x,.66+y,-b*.94],[x,3.12+y,-b],[x,3.24+y,b],[x,.66+y,b*.94],[x,-.38+y,b*.63]];
  const rings=stations.map(ring);
  const stripe=[0x7b3930,0x98483b,0x17394c,0xe1d6c5,0x17394c,0x98483b,0x7b3930];
  for(let j=0;j<rings.length-1;j++)for(let k=0;k<7;k++){
    const n=(k+1)%7;quad(rings[j][k],rings[j][n],rings[j+1][n],rings[j+1][k],stripe[k]);
  }
  poly(rings[0].slice().reverse(),0x26394a);poly(rings.at(-1),0x1e384b);
  // Deckhouses with tapered bow/stern corners, visible multiple levels.
  function deck(x0,x1,y0,y1,b0,b1,col,roof=0xc8b9a7,zOffset=0,supportBase=y0,supportBeam=b0){
    // counter-clockwise footprint when seen from above (right-handed, +Y).
    const c0=Math.min(.55,(x1-x0)*.24),c1=Math.min(.65,(x1-x0)*.24);
    const r=(y,b)=>[[x0+c0,y,-b],[x0,y,-b*.65],[x0,y,b*.65],[x0+c0,y,b],[x1-c1,y,b],[x1,y,b*.54],[x1,y,-b*.54],[x1-c1,y,-b]].map(([x,y,z])=>[x,y,z+zOffset]);
    const lo=r(y0,b0), hi=r(y1,b1);
    for(let j=0;j<lo.length;j++){const k=(j+1)%lo.length;quad(lo[j],lo[k],hi[k],hi[j],col);}
    // Continue the original wall footprint down into its supporting deck.
    // Retain the authored upper wall, window positions and roof unchanged.
    const base=supportBase<y0?r(supportBase,supportBeam):lo;
    if(base!==lo)for(let j=0;j<lo.length;j++){const k=(j+1)%lo.length;quad(base[j],base[k],lo[k],lo[j],col);}
    poly(hi,roof);poly(base.slice().reverse(),col);
  }
  const tiers=[[-10.9,10.6,3.36,4.37,2.03],[-9.6,9.2,4.46,5.43,1.91],[-8.1,8.4,5.52,6.45,1.71],[-6.9,6.9,6.54,7.42,1.48]];
  for(let j=0;j<tiers.length;j++){
    const [a,b,y0,y1,w]=tiers[j];
    // First tier seats below the lowest hull deck edge (3.12 - .22).
    // Upper tiers seat 15 mm into the prior roof in model-space metres.
    const support=(j===0?2.90:tiers[j-1][3])-.015;
    // Taper the first skirt inboard at its base toward the narrower hull ends.
    deck(a,b,y0,y1,w,w*.99,0xe6e0d1,0xc8b9a7,0,support,j===0?1.72:w);
    // Physical inset-looking glazing, separated with cream pilasters, warm cabin variation.
    for(const side of [-1,1]){
      const z=y=>side*(w*(1-.01*(y-y0)/(y1-y0))+.014);
      for(let x=a+.9,i=0;x<b-1.;x+=.82,i++){
        const c=(i+j)%5===0?0xc2a479:0x30525f;
        const pts=[[x,y0+.35,z(y0+.35)],[x+.54,y0+.35,z(y0+.35)],[x+.54,y0+.79,z(y0+.79)],[x,y0+.79,z(y0+.79)]];
        quad(...(side>0?pts:pts.reverse()),c);
      }
      // thin edge of the upper promenade (same batched mesh).
      const z2=side*(w+.055);const railing=[[a+.8,y1+.05,z2],[b-.8,y1+.05,z2],[b-.8,y1+.13,z2],[a+.8,y1+.13,z2]];
      quad(...(side>0?railing:railing.reverse()),0xa7b0ad);
    }
  }
  // Bridge cabin and forward bridge glazing.
  deck(3,7.3,7.47,8.27,1.28,1.05,0xe9e2d6,0xc8b9a7,0,tiers.at(-1)[3]-.015);
  for(const side of [-1,1]){
    const z=y=>side*(1.28-.23*(y-7.47)/.8+.016);
    const pts=[[3.7,7.84,z(7.84)],[6.65,7.84,z(7.84)],[6.65,8.13,z(8.13)],[3.7,8.13,z(8.13)]];
    quad(...(side>0?pts:pts.reverse()),0x2e4a56);
    for(let i=0;i<4;i++){
      const a=-8+i*2.1;
      deck(a,-6.55+i*2.1,4.49,4.89,.21,.17,0xc56b37,0xe9d9bd,side*2.08);
      // Original decorative cradles: the existing eight boat props had a
      // 0.12 model-unit air gap above the promenade. Two inboard feet per
      // prop seat on its roof and taper outward into the boat underside.
      // Same indexed liner mesh/material and same original boat silhouette.
      for(const x of [a+.50,a+1.00]){
        const ring=(y,z0,z1)=>{
          const mn=Math.min(side*z0,side*z1),mx=Math.max(side*z0,side*z1);
          return [[x-.06,y,mn],[x-.06,y,mx],[x+.06,y,mx],[x+.06,y,mn]];
        };
        const lo=ring(4.355,1.935,2.00),hi=ring(4.505,1.99,2.18);
        for(let j=0;j<4;j++){const k=(j+1)%4;quad(lo[j],lo[k],hi[k],hi[j],0x889493);}
        poly(hi,0x889493);poly(lo.slice().reverse(),0x889493);
      }
    }
  }
  // Funnel, dark cap and communications mast — rings share the batched buffer.
  const cylinder=(x,z,y0,y1,r0,r1,col,n=12)=>{
    const r=(y,r)=>Array.from({length:n},(_,i)=>[x+Math.cos(-i*2*Math.PI/n)*r,y,z+Math.sin(-i*2*Math.PI/n)*r]);
    const lo=r(y0,r0),hi=r(y1,r1);
    for(let i=0;i<n;i++){const j=(i+1)%n;quad(lo[i],lo[j],hi[j],hi[i],col);}
    poly(hi,col);poly(lo.slice().reverse(),col);
  };
  cylinder(-4.7,0,7.38,9.45,.68,.49,0xc68a41);cylinder(-4.7,0,9.45,9.74,.49,.47,0x25343c);
  cylinder(4.2,0,8.22,9.73,.07,.04,0xb8b5a7,8);
  deck(3.9,4.6,9.58,9.69,.58,.58,0xddd4c6);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function createFleetLiners(T, compact) {
  const geometry=createFleetLinerGeometry(T);
  const material=compact?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,metalness:0,roughness:.66});
  return [[-34,-62,.5,1.25],[30,-88,-.7,1.5],[6,-130,.2,1.7]].map(([x,z,yaw,k])=>{
    const g=new T.Group();g.name='fleet-liner';g.add(new T.Mesh(geometry,material));g.position.set(x,-.6,z);g.rotation.y=yaw;g.scale.setScalar(k);return g;
  });
}
