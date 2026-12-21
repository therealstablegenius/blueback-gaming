/**
 * Blueback original articulated character surfaces. Metre-scale clothing and anatomy,
 * ring-loft topology, sculpted face contours and joint-dependent locomotion.
 * Replace attributes on existing meshes, not their object/geometry allocations:
 * independent of gameplay random sequence, no extra downloaded assets/materials.
 */
import * as THREE from './three.module.js';

const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp;
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const meshOf = group => group.children.find(o=>o.isMesh);
const gauss=(x,c,r)=>Math.exp(-Math.pow((x-c)/r,2));
const mix=(a,b,t)=>a+(b-a)*t;

/* rings: [height, half-width, half-depth, depth centre]. Custom surface detail
 * in model space; colour multipliers are linear. No new geometry UUIDs. */
function sculpt(mesh, rings, seg, opt={}) {
  if (!mesh) return;
  const p=[], c=[], uv=[], ix=[];
  for(let i=0;i<rings.length;i++){
    const [y,rx,rz,z0=0]=rings[i];
    for(let j=0;j<=seg;j++){
      const a=j/seg*TAU, sx=Math.sin(a), cz=Math.cos(a), v=i/(rings.length-1);
      const stretch=opt.power||1;
      let x=rx*Math.sign(sx)*Math.pow(Math.abs(sx),stretch), z=z0+rz*Math.sign(cz)*Math.pow(Math.abs(cz),stretch);
      const d=opt.detail?.(a,y,x,z,v)||[0,0,1,1,1];
      x+=d[0]; z+=d[1]; p.push(x,y,z); c.push(d[2],d[3],d[4]);uv.push(j/seg,v);
      if(i&&j){const k=i*(seg+1)+j;ix.push(k-seg-2,k-seg-1,k-1,k-seg-1,k,k-1);}
    }
  }
  // Cap the loft. Near-zero endpoint profiles avoid sharp shading fans.
  const bottom=p.length/3, top=bottom+1;
  p.push(0,rings[0][0],rings[0][3]||0,0,rings.at(-1)[0],rings.at(-1)[3]||0);
  c.push(1,1,1,1,1,1);uv.push(.5,0,.5,1);
  const last=(rings.length-1)*(seg+1);
  for(let j=0;j<seg;j++){ix.push(bottom,j+1,j,top,last+j,last+j+1);}
  const g=mesh.geometry;
  for(const key of Object.keys(g.attributes))g.deleteAttribute(key);
  g.clearGroups();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);
  g.computeVertexNormals();
  // Seam is duplicated for UVs; weld its normals for continuous shading.
  const n=g.attributes.normal;
  for(let i=0;i<rings.length;i++){const a=i*(seg+1),b=a+seg;let x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),len=Math.hypot(x,y,z)||1;n.setXYZ(a,x/len,y/len,z/len);n.setXYZ(b,x/len,y/len,z/len);}
  g.computeBoundingBox();g.computeBoundingSphere();mesh.material.vertexColors=true;mesh.material.needsUpdate=true;
  mesh.position.set(0,0,0);mesh.scale.set(1,1,1);mesh.rotation.set(0,0,0);
  mesh.castShadow=opt.shadow!==false;mesh.receiveShadow=false;
}
const scaled=(rings,s,b=1)=>rings.map(([y,x,z,o=0])=>[y*s,x*s*b,z*s,o*s]);
function fabric(freq,depth,seam=true){return(a,y,x,z,v)=>{
  const fold=Math.sin(v*freq+Math.sin(a*2.0)*1.5)*Math.sin(a*3+.8)*depth*Math.sin(v*Math.PI);
  const edge=seam?gauss(Math.abs(Math.sin(a)),1,.055):0;
  const grain=1+.035*Math.sin(a*11+v*48)+.03*Math.sin(v*25+a*4)-edge*.12;
  return [Math.sin(a)*fold,Math.cos(a)*fold,grain,grain,grain];
};}
function faceShape(a,y,x,z,v){
  const front=Math.max(0,Math.cos(a))**6, ab=Math.abs(x);
  const nose=gauss(ab,0,.022)*gauss(v,.45,.13)*front*.017;
  const sockets=gauss(ab,.039,.021)*gauss(v,.60,.085)*front*-.012;
  const cheek=gauss(ab,.057,.032)*gauss(v,.42,.16)*front*.011;
  const lip=gauss(ab,0,.034)*gauss(v,.26,.045)*front*.005;
  const brow=gauss(ab,.039,.031)*gauss(v,.68,.034)*front;
  const shade=1.07-.10*gauss(v,.12,.19)-.12*brow-.06*gauss(v,.61,.045)*front;
  const mouth=gauss(v,.255,.023)*gauss(ab,0,.035)*front;
  return [0,nose+sockets+cheek+lip,shade*(1-.12*mouth),shade*(1-.31*mouth),shade*(1-.28*mouth)];
}
/** Preserve rig pivots/contracts and legacy allocation count; enhance only opted-in experiences. */
export function detailHuman(root, opts, {low=false}={}) {
  const r=root.userData.rig,s=r.s,b=r.bulk, seg=low?16:26;
  const torso=meshOf(r.chestJ), belly=meshOf(r.spine), hip=meshOf(r.hips);
  if(!torso||!belly||!hip)return root;
  r.detailed=true;
  // Tapered jacket with continuous waist, chest and shoulder slope. Back yoke
  // and front opening shaded into the mesh instead of floating decoration.
  const jacket=[[ -.34,.145,.092,-.007],[-.30,.166,.103,-.006],[-.20,.162,.107,0],[-.11,.158,.109,0],[0,.177,.115,0],[.09,.191,.121,.004],[.19,.205,.118,0],[.245,.198,.106,0],[.278,.159,.096,0],[.30,.082,.073,0],[.325,.055,.053,0]];
  sculpt(torso,scaled(jacket,s,b),seg,{power:.72,detail:(a,y,x,z,v)=>{
    const f=fabric(14,.003*s)(a,y,x,z,v);
    const front=Math.cos(a)>.6,lapel=front&&Math.abs(x)<(.027+.06*s*Math.max(0,v-.5)), hem=v<.1?.78:1;
    const seam=gauss(Math.abs(x),.08*s,.009*s)*gauss(v,.68,.045);
    const q=hem*(lapel?.51:1)*(1-.13*seam);f[2]*=q;f[3]*=q;f[4]*=q;return f;
  }});
  belly.visible=false;
  // A single pelvis shell intersects the waist and upper trouser legs.
  sculpt(hip,scaled([[-.15,.12,.078,-.016],[-.11,.17,.105,-.018],[-.04,.183,.113,-.005],[.04,.172,.107,0],[.10,.149,.089,0]],s,b),seg,{power:.8,detail:fabric(12,.003*s)});
  // Face: compact skull profile, integrated jaw/cheekbone/brow. Preserve Howard
  // photo/mole when face=true; his other rig surfaces receive the same treatment.
  const headMeshes=r.head.children.filter(o=>o.isMesh), skull=headMeshes[0];
  if(!opts.face&&skull){
    sculpt(skull,scaled([[ -.009,.035,.044,.010],[.013,.057,.070,.019],[.042,.078,.078,.013],[.065,.088,.091,.004],[.09,.091,.102,-.005],[.113,.095,.100,-.011],[.138,.092,.104,-.011],[.165,.083,.094,-.013],[.193,.063,.071,-.015],[.211,.027,.038,-.012],[.218,.003,.006,-.010]],s),low?20:32,{detail:(a,y,x,z,v)=>faceShape(a,y/s,x/s,z/s,v).map((q,i)=>i<2?q*s:q)});
    // Jaw is integrated into loft. Legacy ears remain, repositioned and scaled.
    headMeshes[1].visible=false;
    for(const ear of headMeshes.slice(2,4)){ear.position.y=.092*s;ear.position.z=-.013*s;ear.scale.set(.58,1.25,.80);ear.material.vertexColors=true;}
    const nose=headMeshes[4];
    if(nose){sculpt(nose,scaled([[.062,.011,.012,.087],[.071,.018,.014,.099],[.088,.014,.018,.111],[.102,.011,.014,.106],[.125,.005,.006,.097]],s),12,{shadow:false});}
    // Small eye whites with iris on the actual eye surface. The old pupil
    // spheres are reused; frontal eyes sit within the brow, not on stilts.
    for(const eye of headMeshes.slice(5,7)){
      const x=eye.position.x;eye.material.color.setHex(0xffffff);
      sculpt(eye,scaled([[-.005,.014,.005],[0,.017,.009],[.005,.013,.005]],s),16,{shadow:false,detail:(a,y,xx,zz)=>{const iris=Math.cos(a)>.62&&Math.abs(xx)<.008*s;return [0,0,...(iris?[.045,.024,.014]:[.63,.59,.51])]}});
      eye.position.set(x,.116*s,.085*s);
    }
    const hair=opts.hair&&headMeshes[7];
    if(hair){
      const long=opts.style==='bob';
      sculpt(hair,scaled([[.105,.095,.101,-.019],[.135,.101,.108,-.014],[.165,.096,.103,-.014],[.193,.076,.082,-.015],[.217,.036,.044,-.016],[.226,.005,.007,-.015]],s),seg,{detail:(a,y,x,z,v)=>{
        const front=Math.max(0,Math.cos(a)), grain=.82+.12*Math.sin(a*23+v*17)+.06*Math.sin(a*11-v*33);
        // Hairline recedes at the temples; long style extends only toward back.
        const back=long?Math.max(0,-Math.cos(a))*(1-v)*.012*s:0;
        return [Math.sin(a)*back,-back,(.95+.05*front)*grain,grain,grain];
      }});
    }
  }
  // Collar and neck; shoulder pivot kept in its original metric position.
  r.neck.position.y=.276*s;r.head.position.y=.071*s;
  const neck=meshOf(r.neck);
  if(neck)sculpt(neck,scaled([[-.014,.055,.057],[.008,.053,.052],[.043,.048,.047],[.076,.047,.046]],s,Math.sqrt(b)),seg);
  for(const A of r.arms){
    const upper=A.sh.children.filter(o=>o.isMesh), delt=upper[0], arm=upper[1], fore=meshOf(A.elbow), hand=A.elbow.children.filter(o=>o.isMesh).at(-1);
    if(delt)delt.visible=false;
    A.sh.position.x=A.side*(.181*b+.016)*s; A.sh.position.y=.245*s; // less disconnected shoulder
    sculpt(arm,scaled([[-.313,.041,.043],[-.28,.047,.048],[-.22,.053,.050],[-.15,.063,.057],[-.075,.069,.061],[.002,.065,.060],[.028,.053,.050],[.055,.022,.024]],s,b),seg,{detail:fabric(15,.0025*s)});
    arm.children.forEach(o=>o.visible=false);
    sculpt(fore,scaled([[-.278,.032,.032],[-.235,.036,.036],[-.18,.041,.044],[-.10,.047,.046],[-.03,.046,.048],[.02,.043,.044]],s,b),seg,{detail:fabric(16,.002*s)});
    fore.children.forEach(o=>o.visible=false);
    sculpt(hand,scaled([[-.361,.018,.011],[-.341,.028,.019,-.002],[-.310,.034,.020,0],[-.276,.026,.021,0],[-.259,.021,.021]],s),12,{detail:(a,y,x,z,v)=>{const thumb=gauss(v,.53,.24)*gauss(Math.sin(a),-A.side,.25)*.011*s;return [-A.side*thumb,0,.96,.94,.93]}});
  }
  for(const L of r.legs){
    const thigh=meshOf(L.hip),shin=meshOf(L.knee),shoe=meshOf(L.ankle);
    sculpt(thigh,scaled([[-.464,.058,.055,.003],[-.41,.063,.060,.005],[-.32,.068,.069,0],[-.25,.079,.082,.002],[-.13,.09,.092,-.005],[-.05,.094,.092,-.006],[.036,.085,.08,-.005]],s,b),seg,{detail:fabric(15,.003*s)});
    thigh.children.forEach(o=>o.visible=false);
    sculpt(shin,scaled([[-.46,.041,.043],[-.405,.047,.048],[-.34,.047,.049,-.007],[-.25,.055,.055,-.004],[-.15,.066,.064,-.008],[-.06,.059,.059,-.004],[.025,.058,.055,.003]],s,b),seg,{detail:fabric(18,.003*s)});
    shin.children.forEach(o=>o.visible=false);
    sculpt(shoe,scaled([[-.057,.060,.137,.060],[-.044,.064,.14,.060],[-.025,.063,.136,.058],[.00,.057,.12,.05],[.025,.052,.094,.027],[.055,.043,.048,-.002]],s),seg,{power:.66,detail:(a,y,x,z,v)=>{const sole=v<.39?.40:1;const lace=Math.cos(a)>.75&&v>.55?.72:1;return [0,0,sole*lace,sole*lace,sole*lace]}});
  }
  if(opts.extra==='bag'){
    const bag=r.hips.children.filter(o=>o.isMesh)[1];
    if(bag){const old=bag.position.clone();sculpt(bag,scaled([[-.103,.11,.037],[-.085,.128,.052],[.06,.128,.052],[.087,.112,.046],[.102,.093,.033]],s),16,{power:.48,detail:(a,y,x,z,v)=>{let q=v>.78?.8:.94;return [0,0,q,q,q]}});bag.position.copy(old);}
  }
  return root;
}

/** Distance-based gait, smooth touchdown/swing with a two-segment leg solve.
 * Changes the visual joints alone; game velocity, input/physics and hit tests
 * remain in the original controller. */
export function animateDetailed(root,dt,speed,stress=0,opts={}){
  const r=root.userData.rig,s=r.s;
  const walk=clamp(speed/2.3,0,1), run=clamp((speed-2.3)/6,0,1), idle=speed<.14;
  const f=idle?0:mix(.7,1.9,walk*.4+run*.6);
  r.phase+=dt*f*TAU;r.breath+=dt*(1.5+run*1.3+stress);
  const p=r.phase, a=1-Math.exp(-dt*15), swing=idle?0:(.17+.30*run)*walk;
  const bob=idle?0:Math.abs(Math.sin(p))*.021*walk;
  const hipY=(.967-.045*walk-.025*run+bob)*s;
  r.hips.position.y=mix(r.hips.position.y,hipY,a);
  const stance=mix(.62,.45,run);
  r.legs.forEach((L,i)=>{
    const phase=((p/TAU+i*.5)%1+1)%1;let z=0,lift=0;
    if(phase<stance)z=mix(swing,-swing,phase/stance);
    else{const t=(phase-stance)/(1-stance);z=mix(-swing,swing,smooth(0,1,t));lift=Math.sin(Math.PI*t)*(.09+.15*run)*walk;}
    const l1=.44*s,l2=.45*s, dy=Math.max(.2,r.hips.position.y-.02*s-(.07+lift)*s), dz=z*s;
    const d=clamp(Math.hypot(dy,dz),.15,l1+l2-.001);
    const knee=Math.PI-Math.acos(clamp((l1*l1+l2*l2-d*d)/(2*l1*l2),-1,1));
    const hip=-Math.atan2(dz,dy)-Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));
    L.hip.rotation.x=mix(L.hip.rotation.x,hip,a);L.knee.rotation.x=mix(L.knee.rotation.x,knee,a);
    L.ankle.rotation.x=mix(L.ankle.rotation.x,-hip-knee+(lift>0?.10*Math.sin(phase*TAU):0),a);
  });
  r.arms.forEach((A,i)=>{
    const q=Math.cos(p+i*Math.PI),target=idle?.04:q*(.36+.38*run)*walk;
    A.sh.rotation.x=mix(A.sh.rotation.x,target,a);A.sh.rotation.z=mix(A.sh.rotation.z,A.side*(.055+.04*run),a);
    A.elbow.rotation.x=mix(A.elbow.rotation.x,-(.16+walk*.40+run*.55),a);
  });
  r.hips.rotation.y=Math.sin(p)*.07*walk;r.hips.rotation.z=Math.cos(p)*.022*walk;
  r.spine.rotation.x=.045*walk+.15*run+stress*.08+(opts.stumble||0)*.38;
  r.chestJ.rotation.y=-Math.sin(p)*.105*walk;
  r.chestJ.scale.set(1,1+Math.sin(r.breath)*.005,1+Math.sin(r.breath)*.016);
  const want=opts.lookBack?1.0*(Math.sin(r.breath*.6)>.55?1:0):0;
  r.glance=mix(r.glance,want,1-Math.exp(-dt*8));r.neck.rotation.y=r.glance;r.neck.rotation.x=-.10*run;
}
