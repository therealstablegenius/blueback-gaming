// Original stylized geometry authored for THE DON. No scan, third-party likeness or voice asset.
// Articulated transform hierarchy with original PBR materials and weighted hero garments.
import * as T from '../casino-floor/three.module.js';
const mat=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const group=(parent,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g};
const pivot=(parent,x,y,z,weighted)=>{const g=weighted?new T.Bone():new T.Group();g.position.set(x,y,z);parent.add(g);return g};
const mesh=(parent,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o};
const ell=(parent,m,x,y,z,a,b,c,segments=16)=>{const o=mesh(parent,new T.SphereGeometry(1,segments,12),m,x,y,z);o.scale.set(a,b,c);return o};
const block=(parent,m,x,y,z,a,b,c)=>mesh(parent,new T.BoxGeometry(a,b,c),m,x,y,z);
const taper=(parent,m,x,y,z,top,bottom,h)=>mesh(parent,new T.CylinderGeometry(top,bottom,h,12),m,x,y,z);
// Localized continuous surface poses complement the existing feature transforms.
const SKIN_POSES=Object.freeze(['warm','concern','resolve','attention']);
const bump=(x,y,cx,cy,rx,ry)=>Math.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
// Redistribute the Don's spherical samples toward the central face. Preserve
// the rear/temple support and use the same indexed, deformable head surface
// rather than stacking separate nose primitives on top of that surface.
function remapSpan(t,a,b,c,d){
  return t<a?t*c/a:t>b?d+(t-b)*(1-d)/(1-b):c+(t-a)*(d-c)/(b-a);
}
function nasalRelief(x,y){
  // Local original sculpt: a tapered bridge, continuous tip and two alae,
  // with small underside depressions, not separate nostril discs.
  return .035*bump(x,y,0,.055,.031,.10)
    +.063*bump(x,y,0,-.036,.040,.035)
    +.029*bump(Math.abs(x),y,.043,-.050,.023,.025)
    -.016*bump(Math.abs(x),y,.034,-.073,.015,.011);
}
// Original civilian profile: a softer bridge, broad rounded tip and lateral
// alae with underside depressions. Integrated into the existing skin; no
// separate spheres or pigmented floating nostril geometry.
function civilianNasalRelief(x,y){
  return .029*bump(x,y,0,.054,.036,.094)
    +.063*bump(x,y,0,-.032,.046,.037)
    +.034*bump(Math.abs(x),y,.047,-.049,.026,.026)
    -.015*bump(Math.abs(x),y,.037,-.076,.018,.013);
}
// Refine only triangles that intersect the small anterior nasal patch.
// Shared midpoint indices and conforming edge splits keep the existing
// scalp outside the patch exactly in place (including hair and ear roots).
// No new draw, skin material, morph target or per-frame computation.
function refineCivilianNose(geo){
  const positions=Array.from(geo.attributes.position.array),uv=Array.from(geo.attributes.uv.array);
  let triangles=Array.from(geo.index.array);
  const key=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const axis=(v,j)=>positions[v*3+j];
  for(let pass=0;pass<2;pass++){
    const mids=new Map();
    function split(a,b){
      const k=key(a,b);if(mids.has(k))return;
      const v=positions.length/3;
      for(let j=0;j<3;j++)positions.push((axis(a,j)+axis(b,j))*.5);
      for(let j=0;j<2;j++)uv.push((uv[a*2+j]+uv[b*2+j])*.5);
      mids.set(k,v);
    }
    for(let i=0;i<triangles.length;i+=3){
      const [a,b,c]=triangles.slice(i,i+3),vs=[a,b,c];
      const xs=vs.map(v=>axis(v,0)),ys=vs.map(v=>axis(v,1)+.02);
      if(vs.every(v=>axis(v,2)>.14)&&Math.min(...xs)<.105&&Math.max(...xs)>-.105&&
        Math.min(...ys)<.13&&Math.max(...ys)>-.12){split(a,b);split(b,c);split(c,a);}
    }
    const next=[];
    for(let i=0;i<triangles.length;i+=3){
      let [a,b,c]=triangles.slice(i,i+3);
      let ab=mids.get(key(a,b)),bc=mids.get(key(b,c)),ca=mids.get(key(c,a));
      const count=[ab,bc,ca].filter(v=>v!==undefined).length;
      if(!count){next.push(a,b,c);continue;}
      if(count===3){next.push(a,ab,ca,ab,b,bc,ca,bc,c,ab,bc,ca);continue;}
      // Rotate the triangle so the one-edge case starts at AB, or the
      // two-edge case has consecutive splits AB and BC; preserve winding.
      while(ab===undefined||(count===2&&bc===undefined)){
        [a,b,c]=[b,c,a];[ab,bc,ca]=[bc,ca,ab];
      }
      if(count===1)next.push(a,ab,c,ab,b,c);
      else next.push(a,ab,c,ab,bc,c,ab,b,bc);
    }
    triangles=next;
  }
  const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
  for(let i=0;i<positions.length;i+=3){
    const x=positions[i],y=positions[i+1]+.02,z=positions[i+2];
    if(z<=.14)continue;
    // Local taper pins the unmodified perimeter and surrounding features.
    const edge=(1-smooth(.085,.12,Math.abs(x)))*smooth(-.135,-.105,y)*(1-smooth(.115,.16,y));
    positions[i+2]+=edge*civilianNasalRelief(x,y);
  }
  const result=new T.BufferGeometry();
  result.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  result.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  result.setIndex(triangles);result.computeVertexNormals();
  return result;
}
// Subtle nasolabial relief, following the cheek from the outer nose toward
// the mouth corner. The trough and adjacent cheek volume are sculpted into
// the same indexed skin, not drawn as a raised dark capsule.
function cheekRelief(x,y,depth=.009){
  const t=(y+.153)/.116;
  if(t<=0||t>=1)return 0;
  const arc=Math.sin(Math.PI*t)**2,center=.124-.052*t;
  const dx=Math.abs(x)-center;
  return arc*(.005*Math.exp(-(((dx-.030)/.031)**2))-depth*Math.exp(-((dx/.019)**2)));
}
function sculptHead(parent,skin,don,civilian){
  // Keep the partner and civilian scalp base tessellation unchanged.
  const width=don?64:civilian?32:48,height=don?44:civilian?24:32;
  let geo=new T.SphereGeometry(1,width,height),p=geo.attributes.position;
  for(let i=0;i<p.count;i++){
    let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    if(don){
      const phi=2*Math.PI*remapSpan((i%(width+1))/width,9/64,27/64,.195,.305);
      const theta=Math.PI*remapSpan(Math.floor(i/(width+1))/height,11/44,33/44,.36,.63);
      x=-Math.cos(phi)*Math.sin(theta);y=Math.cos(theta);z=Math.sin(phi)*Math.sin(theta);
    }
    // Fuller lower cheeks, a narrower temple, and a flattened chin; original stylized anatomy.
    const cheek=don?1+.095*Math.exp(-((y+.28)**2)/.15):1;
    const jaw=1-.13*Math.max(0,-y-.25);
    const chin=Math.max(-.94,y);
    const sx=x*.275*cheek*jaw,sy=chin*.34,sz=z*.247*(1+.045*Math.max(0,-y));
    const relief=don&&z>0?(nasalRelief(sx,sy+.02)+cheekRelief(sx,sy+.02))*Math.min(1,z/.6)**2:0;
    p.setXYZ(i,sx,sy,sz+relief);
  }
  if(civilian){const base=geo;geo=refineCivilianNose(base);base.dispose();}
  else geo.computeVertexNormals();
  if(!civilian){
    geo.morphAttributes.position=[];geo.morphAttributes.normal=[];
    for(const name of SKIN_POSES){
      // Absolute morphs keep the base surface and normals immutable. The back
      // and neck are pinned; only the anterior face is allowed to deform.
      const target=new T.BufferGeometry(),v=p.clone();
      target.setIndex(geo.index);target.setAttribute('position',v);
      for(let i=0;i<v.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const front=Math.max(0,Math.min(1,(z-.075)/.115))**2;
        const cheek=bump(Math.abs(x),y,.155,-.025,.082,.104)*front;
        const brow=bump(Math.abs(x),y,.100,.135,.085,.063)*front;
        const chin=bump(x,y,0,-.228,.13,.069)*front;
        const side=Math.sign(x);
        let dx=0,dy=0,dz=0;
        if(name==='warm'){dx=side*.008*cheek;dy=.019*cheek+.003*brow;dz=.012*cheek;}
        if(name==='concern'){dy=-.010*cheek+.014*brow;dz=-.007*cheek+.005*brow;}
        if(name==='resolve'){dx=-side*.005*cheek;dy=-.010*brow+.006*chin;dz=.006*chin;}
        if(name==='attention'){dy=.012*brow+.004*cheek;dz=.004*brow;}
        // A modest additional crease at a warm or concerned expression is
        // carried by the existing position/normal morph, with no extra draw.
        if(don&&(name==='warm'||name==='concern')){
          const depth=name==='warm'?.013:.011;
          dz+=(cheekRelief(x,y+.02,depth)-cheekRelief(x,y+.02))*front;
        }
        v.setXYZ(i,x+dx,y+dy,z+dz);
      }
      target.computeVertexNormals();
      v.name=name;
      const n=target.attributes.normal;n.name=name;
      geo.morphAttributes.position.push(v);geo.morphAttributes.normal.push(n);
    }
    // The deformation extents are bounded by the morph target AABB. Three
    // includes all four absolute pose bounds in its culling volume.
    geo.computeBoundingBox();geo.computeBoundingSphere();
  }
  return mesh(parent,geo,skin,0,.02,0);
}
// Don-only iris and pupil: low-profile indexed surfaces bound to the existing
// sclera, rather than nested ellipsoids that protrude like beads. Original
// radial vertex coloration adds a limbal ring without a texture or new draw.
const IRIS_SAMPLES=32;
const SCLERA_X=.059,SCLERA_Y=.021,SCLERA_Z=.013;
function buildDonEyeDisk(gaze,material,radius,rings,name,palette=null){
  const g=new T.BufferGeometry(),xy=[],indices=[],colors=[];
  for(let row=0;row<rings.length;row++){
    const r=rings[row],count=r===0?1:IRIS_SAMPLES;
    for(let i=0;i<count;i++){
      const a=i*2*Math.PI/IRIS_SAMPLES;xy.push(r*Math.cos(a),r*Math.sin(a));
      if(palette){
        const c=new T.Color(palette[row]);
        const fiber=.92+.12*Math.sin(a*13+row*.3)+.06*Math.cos(a*23-row*.55);
        c.multiplyScalar(fiber);colors.push(c.r,c.g,c.b);
      }
    }
  }
  if(rings[0]===0){
    for(let i=0;i<IRIS_SAMPLES;i++)indices.push(0,1+i,1+(i+1)%IRIS_SAMPLES);
  }else for(let row=0;row<rings.length-1;row++){
    for(let i=0;i<IRIS_SAMPLES;i++){
      const a=row*IRIS_SAMPLES+i,b=row*IRIS_SAMPLES+(i+1)%IRIS_SAMPLES;
      const c=a+IRIS_SAMPLES,d=b+IRIS_SAMPLES;
      indices.push(a,c,d,a,d,b);
    }
  }
  const pos=new T.Float32BufferAttribute(new Float32Array(xy.length/2*3),3);
  pos.setUsage(T.DynamicDrawUsage);
  g.setAttribute('position',pos);g.setIndex(indices);
  if(palette)g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const disk=mesh(gaze,g,material);disk.name=name;
  disk.scale.set(radius,radius,1);disk.userData={xy,lift:palette ? .00065 : .0011};
  // All surface points track the sclera. The two layers share an overlapping
  // circular edge; the small pupil offset prevents coplanar z fighting.
  updateDonEyeDisk(disk,0,0);return disk;
}
function updateDonEyeDisk(disk,offset,depthOffset){
  const {xy,lift}=disk.userData,p=disk.geometry.attributes.position,r=disk.scale.x;
  for(let i=0;i<p.count;i++){
    const x=xy[i*2],y=xy[i*2+1];
    const z=SCLERA_Z*Math.sqrt(Math.max(0,1-((offset+x*r)/SCLERA_X)**2-((y*r)/SCLERA_Y)**2));
    p.setXYZ(i,x,y,z-depthOffset+lift);
  }
  p.needsUpdate=true;disk.geometry.computeVertexNormals();
  disk.geometry.computeBoundingBox();disk.geometry.computeBoundingSphere();
}
function buildDonIris(gaze,dark){
  const irisMat=mat(0xffffff,.37);irisMat.vertexColors=true;
  buildDonEyeDisk(gaze,irisMat,.018,[.49,.60,.74,.91,1],'don-iris-surface',
    [0x52635f,0x7e9a9c,0x668891,0x506c76,0x30474f]);
  const pupilMat=dark.clone();pupilMat.color.setHex(0x11191d);pupilMat.roughness=.36;
  buildDonEyeDisk(gaze,pupilMat,.0094,[0,1],'don-pupil-surface');
  gaze.userData.donEyeOffset=0;
}
function updateDonIris(gaze){
  if(gaze.userData.donEyeOffset===gaze.position.x)return;
  gaze.userData.donEyeOffset=gaze.position.x;
  for(const disk of gaze.children)updateDonEyeDisk(disk,gaze.position.x,gaze.position.z);
}
// Don-only eyelid surfaces: the outer edge is buried in the original
// sculpt, while the inner edge tracks the existing expressive eye aperture.
// No detached socket disc or floating capsule over the upper eyelid.
const LID_SAMPLES=17;
function donFaceFront(x,y){
  const v=(y-.02)/.34,cheek=1+.095*Math.exp(-((v+.28)**2)/.15),jaw=1-.13*Math.max(0,-v-.25);
  return .247*(1+.045*Math.max(0,-v))*Math.sqrt(Math.max(0,1-v*v-(x/(.275*cheek*jaw))**2));
}
function buildDonLids(eye,skin){
  const lids=[];
  for(const sign of [1,-1]){
    const geo=new T.BufferGeometry(),positions=new T.Float32BufferAttribute(new Float32Array(LID_SAMPLES*3*3),3);
    positions.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',positions);
    const indices=[];
    for(let row=0;row<2;row++)for(let i=0;i<LID_SAMPLES-1;i++){
      const a=row*LID_SAMPLES+i,b=a+1,c=a+LID_SAMPLES,d=c+1;
      if(sign>0)indices.push(a,b,c,b,d,c);else indices.push(a,c,b,b,c,d);
    }
    geo.setIndex(indices);
    const lid=mesh(eye,geo,skin);lid.name=sign>0?'don-upper-lid':'don-lower-lid';lid.frustumCulled=false;
    // Convert the outer rim from head space to eye space, including the
    // eye's outward-facing orientation. The overlap accommodates skin morphs.
    const outer=[],rot=eye.rotation.y,cos=Math.cos(rot),sin=Math.sin(rot);
    for(let i=0;i<LID_SAMPLES;i++){
      const t=2*i/(LID_SAMPLES-1)-1,arc=Math.sqrt(Math.max(0,1-t*t));
      const x=eye.position.x+.079*t,y=eye.position.y+sign*(sign>0?.048:.044)*arc;
      const z=donFaceFront(x,y)-.013;
      const dx=x-eye.position.x,dz=z-eye.position.z;
      outer.push([cos*dx-sin*dz,y-eye.position.y,sin*dx+cos*dz]);
    }
    lids.push({lid,sign,outer});
  }
  updateDonLids(lids,1);return lids;
}
function updateDonLids(lids,aperture){
  if(lids.aperture===aperture)return;
  lids.aperture=aperture;
  for(const {lid,sign,outer} of lids){
    const p=lid.geometry.attributes.position;
    for(let i=0;i<LID_SAMPLES;i++){
      const t=2*i/(LID_SAMPLES-1)-1,arc=Math.sqrt(Math.max(0,1-t*t));
      const x=.058*t,y=sign*.020*arc*aperture,z=.020+.004*arc;
      const [ox,oy,oz]=outer[i];
      p.setXYZ(i,x,y,z);
      p.setXYZ(i+LID_SAMPLES,(x+ox)*.5,(y+oy)*.5,(z+oz)*.5+.004*arc);
      p.setXYZ(i+2*LID_SAMPLES,ox,oy,oz);
    }
    p.needsUpdate=true;lid.geometry.computeVertexNormals();
    // The lid covers a small, known local volume. Bounds may be reused by
    // inspection and ray queries; recompute after the expressive aperture.
    lid.geometry.computeBoundingBox();lid.geometry.computeBoundingSphere();
  }
}
// Original title-local tapered brow surface. Sample the actual indexed head,
// including its blended facial morphs, instead of rotating a raised capsule
// through the air above the forehead. The tracked transform remains the
// existing silent facial-expression control.
const BROW_COLUMNS=17,BROW_ROWS=5;
function frontSampler(skin,side,minX,maxX,minY,maxY,capacity){
  const g=skin.geometry,p=g.attributes.position,indices=g.index.array,poses=g.morphAttributes.position??[];
  const tris=[],ids=new Set(),xyz=new Float64Array(p.count*3);
  // The full supported expression envelope stays within this anterior patch.
  // Filter once; retain vertex IDs so each frame blends only that patch.
  for(let i=0;i<indices.length;i+=3){
    const t=[indices[i],indices[i+1],indices[i+2]];
    const xs=t.map(j=>side*p.getX(j)),ys=t.map(j=>p.getY(j)+skin.position.y);
    if(Math.max(...xs)<minX||Math.min(...xs)>maxX||Math.max(...ys)<minY||Math.min(...ys)>maxY||
        t.some(j=>p.getZ(j)<=0))continue;
    tris.push(t);for(const j of t)ids.add(j);
  }
  const cached=new Int32Array(capacity).fill(-1);
  let staticReady=false;
  function blend(){
    if(!poses.length&&staticReady)return;
    staticReady=true;
    for(const j of ids){
      const i=j*3,x=p.getX(j),y=p.getY(j),z=p.getZ(j);
      let bx=x,by=y,bz=z;
      for(let k=0;k<poses.length;k++){
        const w=skin.morphTargetInfluences[k];if(!w)continue;
        const a=poses[k];bx+=(a.getX(j)-x)*w;by+=(a.getY(j)-y)*w;bz+=(a.getZ(j)-z)*w;
      }
      xyz[i]=bx;xyz[i+1]=by+skin.position.y;xyz[i+2]=bz;
    }
  }
  function depthAt(t,x,y){
    const a=t[0]*3,b=t[1]*3,c=t[2]*3,ax=xyz[a],ay=xyz[a+1];
    const bx=xyz[b]-ax,by=xyz[b+1]-ay,cx=xyz[c]-ax,cy=xyz[c+1]-ay;
    const det=bx*cy-by*cx;if(Math.abs(det)<1e-10)return null;
    const u=((x-ax)*cy-(y-ay)*cx)/det,v=(bx*(y-ay)-by*(x-ax))/det;
    return u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7?xyz[a+2] + u*(xyz[b+2]-xyz[a+2])+v*(xyz[c+2]-xyz[a+2]):null;
  }
  function depth(x,y,i){
    const previous=cached[i];
    if(previous>=0){const z=depthAt(tris[previous],x,y);if(z!==null)return z;}
    for(let j=0;j<tris.length;j++){
      const z=depthAt(tris[j],x,y);if(z!==null){cached[i]=j;return z;}
    }
    // Conservative fallback outside the authored patch. Tuck the feature
    // into the baseline skin rather than producing floating geometry.
    return donFaceFront(x,y)-.012;
  }
  return {blend,depth};
}
function buildDonBrow(head,skin,hair,side,civilian=false){
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(new Float32Array(BROW_COLUMNS*BROW_ROWS*3),3),indices=[];
  p.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);
  for(let row=0;row<BROW_ROWS-1;row++)for(let i=0;i<BROW_COLUMNS-1;i++){
    const a=row*BROW_COLUMNS+i,b=a+1,c=a+BROW_COLUMNS,d=c+1;
    indices.push(a,b,c,b,d,c);
  }
  g.setIndex(indices);
  const m=hair.clone();if(!civilian)m.color.multiplyScalar(.78);m.roughness=.88;
  const brow=mesh(head,g,m,side*.107,.16,.218);brow.name=civilian?'civilian-attached-brow':'don-attached-brow';
  brow.rotation.z=side*.085;brow.frustumCulled=false;
  brow.userData={side,civilian,sampler:frontSampler(skin,side,-.01,.205,.083,.25,BROW_COLUMNS*BROW_ROWS),last:null};
  updateDonBrow(brow,skin);return brow;
}
function updateDonBrow(brow,skin){
  const d=brow.userData,p=brow.geometry.attributes.position,{side,sampler}=d;
  const state=[brow.position.y,brow.rotation.z,...(skin.morphTargetInfluences??[])];
  if(d.last&&state.every((v,i)=>Math.abs(v-d.last[i])<1e-6))return;
  d.last=state;sampler.blend();
  const cos=Math.cos(brow.rotation.z),sin=Math.sin(brow.rotation.z);
  for(let row=0;row<BROW_ROWS;row++)for(let i=0;i<BROW_COLUMNS;i++){
    const t=2*i/(BROW_COLUMNS-1)-1,v=2*row/(BROW_ROWS-1)-1;
    const taper=Math.sqrt(Math.max(0,1-t*t)),width=.001+(d.civilian?.010:.012)*taper*(1-.21*side*t);
    const x=(d.civilian?.071:.074)*t,y=(d.civilian?.008:.006)*(1-t*t)+v*width;
    const hx=brow.position.x+cos*x-sin*y,hy=brow.position.y+sin*x+cos*y;
    const j=row*BROW_COLUMNS+i;
    const lift=-.0018+(d.civilian?.0075:.0085)*taper*(1-v*v);
    p.setXYZ(j,x,y,sampler.depth(hx,hy,j)+lift-brow.position.z);
  }
  p.needsUpdate=true;brow.geometry.computeVertexNormals();
  brow.geometry.computeBoundingBox();brow.geometry.computeBoundingSphere();
}
// Original stylized lip surfaces use the same real facial triangle sampler as
// the brows. Three attached relief meshes replace five raised ellipsoids.
// The dark seam is an expression accent, not an open oral cavity or viseme rig.
const MOUTH_COLUMNS=25,LIP_ROWS=5,SEAM_ROWS=3;
function mouthRibbon(head,material,rows,descending,name){
  const g=new T.BufferGeometry(),p=new T.Float32BufferAttribute(new Float32Array(MOUTH_COLUMNS*rows*3),3),indices=[];
  p.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);
  for(let r=0;r<rows-1;r++)for(let i=0;i<MOUTH_COLUMNS-1;i++){
    const a=r*MOUTH_COLUMNS+i,b=a+1,c=a+MOUTH_COLUMNS,d=c+1;
    if(descending)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
  }
  g.setIndex(indices);
  const ribbon=mesh(head,g,material);ribbon.name=name;ribbon.frustumCulled=false;
  return ribbon;
}
function buildDonMouth(head,skin,lip,dark,civilian=false){
  const upper=lip.clone(),lower=lip.clone(),seam=dark.clone();
  upper.color.lerp(skin.material.color,.30);
  lower.color.lerp(skin.material.color,.40);
  seam.color.setHex(civilian?0x624139:0x694b43);seam.roughness=.9;
  const prefix=civilian?'civilian':'don';
  const upperLip=mouthRibbon(head,upper,LIP_ROWS,true,`${prefix}-upper-lip`);
  const lowerLip=mouthRibbon(head,lower,LIP_ROWS,false,`${prefix}-lower-lip`);
  const mouth=mouthRibbon(head,seam,SEAM_ROWS,false,`${prefix}-mouth-seam`);
  upperLip.scale.x=lowerLip.scale.x=.073;mouth.scale.set(.068,.004,1);
  // Keep the existing corner positions as expression controls, without
  // independent visible geometry at either end of the seam.
  const corners=[-1,1].map(side=>group(head,side*.06,-.132,.225));
  const state={upperLip,lowerLip,mouth,corners,civilian,
    sampler:frontSampler(skin,1,-.13,.13,-.22,-.085,MOUTH_COLUMNS*(2*LIP_ROWS+SEAM_ROWS)),last:null};
  updateDonMouth(state,skin);return state;
}
function updateDonMouth(d,skin){
  const {upperLip,lowerLip,mouth,corners,sampler}=d;
  const state=[upperLip.scale.x,lowerLip.scale.x,mouth.scale.x,mouth.scale.y,corners[0].position.y,...(skin.morphTargetInfluences??[])];
  if(d.last&&state.every((v,i)=>Math.abs(v-d.last[i])<1e-6))return;
  d.last=state;sampler.blend();
  const corner=corners[0].position.y;
  const midline=t=>-.145+(corner+.145)*t*t;
  for(const [part,sign,rows,offset] of [[upperLip,1,LIP_ROWS,0],[lowerLip,-1,LIP_ROWS,LIP_ROWS*MOUTH_COLUMNS],[mouth,0,SEAM_ROWS,2*LIP_ROWS*MOUTH_COLUMNS]]){
    const p=part.geometry.attributes.position;
    for(let r=0;r<rows;r++)for(let i=0;i<MOUTH_COLUMNS;i++){
      const t=2*i/(MOUTH_COLUMNS-1)-1,v=r/(rows-1),arc=Math.sqrt(Math.max(0,1-t*t));
      const taper=.035+.965*arc,x=t*part.scale.x;
      const yCenter=midline(t*part.scale.x/upperLip.scale.x);
      let y,lift;
      if(sign){
        const thickness=(sign>0?(d.civilian?.013:.015):(d.civilian?.016:.018))*taper;
        // A subtle paired peak in the upper contour, fuller lower lip.
        const cup=sign>0?.0035*Math.exp(-(((Math.abs(t)-.27)/.18)**2))*arc:0;
        const inner=(mouth.scale.y*.67)*arc;
        y=yCenter+sign*(inner+(1-v)*(thickness+cup));
        lift=(-.0018*(1-v)+.0014*v)+(d.civilian?.0064:.0076)*Math.sin(v*Math.PI)*taper;
      }else{
        y=yCenter+(2*v-1)*mouth.scale.y*arc;
        lift=.003*arc-.0007;
      }
      const k=r*MOUTH_COLUMNS+i;
      p.setXYZ(k,t,y/part.scale.y,sampler.depth(x,y,offset+k)+lift);
    }
    p.needsUpdate=true;part.geometry.computeVertexNormals();
    part.geometry.computeBoundingBox();part.geometry.computeBoundingSphere();
  }
}
// A single indexed, weighted garment spans each joint. The existing gameplay
// joint pivots are the bones, not a second animation system. Extra joint rings
// distribute the bend over fabric instead of exposing a rigid ball and seam.
// Each ring is [distance down the limb, radius X, radius Z]; the slight asymmetric
// surface relief is authored cloth geometry, not texture sampling or cloth physics.
const TROUSER_RINGS=Object.freeze([[0,.149,.151],[.12,.151,.149],[.28,.137,.139],[.36,.132,.135],[.405,.128,.132],[.46,.134,.14],[.515,.124,.132],[.56,.124,.125],[.68,.115,.118],[.79,.108,.11],[.85,.105,.108]]);
const SLEEVE_RINGS=Object.freeze([[-.085,.04,.05],[-.035,.11,.117],[.03,.132,.134],[.12,.119,.121],[.25,.109,.112],[.30,.106,.109],[.33,.103,.105],[.36,.107,.109],[.39,.101,.104],[.42,.098,.100],[.52,.093,.096],[.64,.088,.090],[.69,.086,.088]]);
const DON_SHOULDER_INSET=Object.freeze({[-.085]:.24,[-.035]:.135,[.03]:.035});
function weightedGarment(parent,upper,lower,rings,joint,blend,base,lowerColor,name,tailoredSide=0){
  const count=16,positions=[],indices=[],skinIndices=[],skinWeights=[],colors=[];
  for(const [distance,rx,rz] of rings){
    // On the Don's suit, the upper sleeve extends inward beneath the chest,
    // instead of ending in an exposed cap outside the torso. Its three
    // proximal rings roll from the padded shoulder into the existing sleeve.
    // Still bound to the shoulder bone: no independent floating shoulder pad.
    const inset=tailoredSide*(DON_SHOULDER_INSET[distance]||0);
    const t=Math.max(0,Math.min(1,(distance-joint+blend)/(2*blend))),weight=t*t*(3-2*t);
    for(let i=0;i<count;i++){
      const a=2*Math.PI*i/count;
      const fold=1+.024*Math.cos(3*a+distance*18)*Math.sin(Math.PI*t);
      positions.push(rx*Math.cos(a)*fold-inset,-distance,rz*Math.sin(a)*fold);
      skinIndices.push(0,1,0,0);skinWeights.push(1-weight,weight,0,0);
      if(lowerColor){
        const color=base.color.clone().lerp(lowerColor,weight);
        colors.push(color.r,color.g,color.b);
      }
    }
  }
  for(let row=0;row<rings.length-1;row++)for(let i=0;i<count;i++){
    const a=row*count+i,b=row*count+(i+1)%count,c=a+count,d=b+count;
    indices.push(a,b,c,b,d,c);
  }
  // Close the cuff and upper end without extra disconnected mesh parts.
  const end=(rings.length-1)*count;
  for(let i=1;i<count-1;i++){indices.push(0,i+1,i,end,end+i,end+i+1)}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));
  geo.setIndex(indices);geo.computeVertexNormals();
  let material=base;
  if(lowerColor){
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    material=base.clone();material.color.setHex(0xffffff);material.vertexColors=true;
  }
  const garment=new T.SkinnedMesh(geo,material);
  garment.name=name;garment.position.copy(upper.position);garment.castShadow=garment.receiveShadow=true;
  // Only four garment meshes per hero; do not cull from a stale rest-pose AABB.
  garment.frustumCulled=false;parent.add(garment);
  return {garment,bones:[upper,lower]};
}
// Original 5-digit hand: one weighted PBR mesh per hero wrist, with softly
// transitioning knuckles. Palm and digit shells overlap at their roots; this
// is procedural geometry, not a scanned or anatomically validated hand.
function buildHand(wrist,skin,side){
  const palm=pivot(wrist,0,0,0,true),bones=[palm],digits=[];
  const positions=[],indices=[],skinIndices=[],skinWeights=[],N=10;
  function shell(rings,origin,angle,weights){
    const base=positions.length/3,c=Math.cos(angle),s=Math.sin(angle);
    for(const [distance,rx,rz] of rings){
      const [a,b,t]=weights(distance);
      for(let i=0;i<N;i++){
        const theta=2*Math.PI*i/N,x=rx*Math.cos(theta),y=-distance;
        positions.push(origin[0]+c*x-s*y,origin[1]+s*x+c*y,origin[2]+rz*Math.sin(theta));
        skinIndices.push(a,b,0,0);skinWeights.push(1-t,t,0,0);
      }
    }
    for(let row=0;row<rings.length-1;row++)for(let i=0;i<N;i++){
      const a=base+row*N+i,b=base+row*N+(i+1)%N,c=a+N,d=b+N;
      indices.push(a,b,c,b,d,c);
    }
    const end=base+(rings.length-1)*N;
    for(let i=1;i<N-1;i++)indices.push(base,base+i+1,base+i,end,end+i,end+i+1);
  }
  shell([[0,.057,.051],[.031,.077,.061],[.073,.082,.057],[.110,.075,.046],[.137,.063,.031],[.145,.025,.017]],[0,0,.009],0,()=>[0,0,0]);
  const digitSpecs=[
    // From inner index finger across the palm to the little finger.
    [-.054,-.122,.008,.110,.020,-.085],
    [-.017,-.130,.010,.122,.020,-.023],
    [.021,-.129,.008,.113,.019,.030],
    [.056,-.119,.003,.090,.017,.115],
    [-.064,-.042,.028,.090,.024,-.69]
  ];
  for(const [x,y,z,length,r,spread] of digitSpecs){
    const origin=[side*x,y,z],angle=side*spread,joint=length*.54;
    const baseBone=pivot(palm,...origin,true);baseBone.rotation.z=angle;
    const middle=pivot(baseBone,0,-joint,0,true),a=bones.length,b=a+1;
    bones.push(baseBone,middle);digits.push({base:baseBone,middle,spread:angle});
    const blend=length*.18;
    shell([[-.016,r*.74,r*.72],[0,r,r*.91],[joint-blend,r*.94,r*.85],[joint,r*.90,r*.82],[joint+blend,r*.82,r*.75],[length*.91,r*.69,r*.69],[length,r*.23,r*.23]],origin,angle,d=>{
      // A small overlap in the palm is attached to the palm bone. Each
      // flexion joint then blends smoothly into the next phalanx.
      if(d<0)return [0,a,.35];
      const t=Math.max(0,Math.min(1,(d-joint+blend)/(2*blend)));
      return [a,b,t*t*(3-2*t)];
    });
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndices,4));
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(skinWeights,4));
  geo.setIndex(indices);geo.computeVertexNormals();
  const hand=new T.SkinnedMesh(geo,skin);
  hand.name='articulated-hand';hand.castShadow=hand.receiveShadow=true;hand.frustumCulled=false;
  wrist.add(hand);
  return {hand,bones,digits,curl:0,gesture:0};
}
// Original relaxed civilian hand: closed palm and five tapered, gently
// flexed digit shells. Static local shape follows the existing animated wrist;
// avoid additional bones or skinned actors for crowds. Mirrors the thumb
// towards the body, as in the existing articulated hero hand.
function buildCivilianHand(wrist,skin,side){
  const positions=[],indices=[],N=8;
  // y descends down the hand. Positive z curves the fingers toward the palm.
  function shell(rings){
    const base=positions.length/3;
    for(const [x,y,z,rx,rz] of rings)for(let i=0;i<N;i++){
      const a=2*Math.PI*i/N;
      positions.push(side*x+rx*Math.cos(a),y,z+rz*Math.sin(a));
    }
    for(let row=0;row<rings.length-1;row++)for(let i=0;i<N;i++){
      const a=base+row*N+i,b=base+row*N+(i+1)%N,c=a+N,d=b+N;
      indices.push(a,b,c,b,d,c);
    }
    const end=base+(rings.length-1)*N;
    for(let i=1;i<N-1;i++)indices.push(base,base+i+1,base+i,end,end+i,end+i+1);
  }
  shell([[0,.012,.009,.048,.043],[0,-.027,.009,.070,.053],
    [0,-.074,.009,.078,.049],[0,-.119,.012,.069,.035],
    [0,-.139,.017,.045,.020]]);
  // Index, middle, ring, little; slightly stagger their knuckle lines
  // and tip lengths. The inner thumb joins the palm before tapering.
  for(const [x,y,length,r,spread] of [
    [-.052,-.115,.102,.020,-.012],[-.016,-.123,.114,.020,-.002],
    [.021,-.120,.105,.019,.004],[.054,-.111,.085,.017,.013]
  ]){
    shell([[x,y+.014,.011,r*.82,r*.76],[x,y,.014,r,r*.91],
      [x+spread*.4,y-length*.48,.030,r*.9,r*.82],
      [x+spread,y-length*.87,.051,r*.72,r*.69],
      [x+spread,y-length,.056,r*.27,r*.27]]);
  }
  shell([[-.052,-.038,.028,.024,.022],[-.073,-.059,.043,.026,.023],
    [-.090,-.083,.057,.023,.021],[-.094,-.109,.066,.018,.017],
    [-.090,-.123,.073,.007,.007]]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const hand=mesh(wrist,geo,skin);
  hand.name='civilian-relaxed-hand';
  return hand;
}
// Local chest-space front of the jacket, including its existing chest volume.
// All dress panels follow this surface rather than placing boxes on the torso.
function jacketFront(x,y){
  const surface=(rx,ry,rz,cy,cz)=>{
    const cross=1-(x/rx)**2-((y-cy)/ry)**2;
    return cross>=0?cz+rz*Math.sqrt(cross):0;
  };
  return Math.max(surface(.39,.51,.245,.39,0),surface(.338,.35,.19,.39,.075));
}
// Indexed, tessellated fabric strips: rows [y,left,right,lift]. Intermediate
// samples follow the curved chest so the collar, lapels and tie do not float.
// The variable lift represents a small authored fold, not cloth physics.
function suitPanel(parent,material,name,rows,depth=jacketFront){
  const columns=8,positions=[],indices=[];
  // Sample between authored rows too: the chest is curved in both axes.
  const samples=rows.flatMap((row,i)=>i===rows.length-1?[row]:[row,row.map((v,j)=>(v+rows[i+1][j])*.5)]);
  for(const [y,left,right,lift] of samples){
    for(let i=0;i<=columns;i++){
      const u=i/columns,x=left+(right-left)*u;
      positions.push(x,y,depth(x,y)+lift+.002*Math.sin(Math.PI*u));
    }
  }
  const stride=columns+1;
  for(let row=0;row<samples.length-1;row++)for(let i=0;i<columns;i++){
    const a=row*stride+i,b=a+1,c=a+stride,d=c+1;
    indices.push(a,c,b,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setIndex(indices);g.computeVertexNormals();
  const panel=mesh(parent,g,material);panel.name=name;return panel;
}
function buildSuitFront(chest,cloth,white,tie){
  // Narrow white shirt V under a gently rolled, single-breasted jacket.
  suitPanel(chest,white,'suit-shirt',[
    [.852,-.104,.104,.007],[.81,-.151,.151,.007],[.74,-.133,.133,.007],
    [.66,-.099,.099,.007],[.57,-.067,.067,.007],[.48,-.032,.032,.007],[.39,-.012,.012,.007]
  ]);
  // Open the collar band at the throat: the folded points cover the ends.
  // The former solid white cylinder read as an oversized separate neck ring.
  const band=mesh(chest,new T.CylinderGeometry(.125,.139,.078,32,2,true,.62,Math.PI*2-1.24),white,0,.884,0);
  band.name='suit-collar-band';
  const lapel=cloth.clone();lapel.color.multiplyScalar(1.23);lapel.roughness=.81;
  const mirrored=(r,side)=>r.map(([y,lo,hi,lift])=>[y,side===1?lo:-hi,side===1?hi:-lo,lift]);
  const collarFront=(x,y)=>{
    const r=.132-.027*Math.max(0,Math.min(1,(y-.845)/.15));
    const neckline=Math.sqrt(Math.max(0,r*r-x*x))*Math.max(0,Math.min(1,(y-.75)/.095));
    return Math.max(jacketFront(x,y),neckline);
  };
  for(const side of [-1,1]){
    suitPanel(chest,lapel,'suit-lapel-'+side,mirrored([
      [.842,.101,.151,.013],[.79,.13,.24,.017],[.735,.105,.245,.023],
      [.68,.085,.194,.019],[.60,.062,.146,.017],[.51,.035,.096,.013],[.43,.020,.025,.008]
    ],side));
    suitPanel(chest,white,'suit-collar-point-'+side,mirrored([
      [.906,.035,.107,.014],[.865,.037,.131,.017],[.814,.048,.146,.022],
      [.767,.072,.126,.021],[.725,.094,.100,.013]
    ],side),collarFront);
  }
  // Layer the tapered four-in-hand knot and pointed blade on the chest; no
  // diamond-shaped box or straight cylinder projecting off the shirt front.
  suitPanel(chest,tie,'suit-tie-blade',[
    [.748,-.022,.022,.021],[.68,-.025,.025,.018],[.60,-.033,.033,.018],
    [.52,-.041,.041,.018],[.45,-.045,.045,.018],[.398,-.026,.026,.017],[.372,-.002,.002,.015]
  ]);
  const knot=tie.clone();knot.color.multiplyScalar(.86);
  suitPanel(chest,knot,'suit-tie-knot',[
    [.799,-.029,.029,.025],[.782,-.041,.041,.029],[.75,-.031,.031,.033],[.724,-.019,.019,.028]
  ]);
}
// Original stylized auricle, based on general anatomical landmarks (helix,
// antihelix, concha, tragus, lobule). A single closed skin surface per ear
// replaces the two intersecting ellipsoids. The medial rim intersects the
// existing head; no moving parts, texture, separate dark insert or new material.
function buildDonEar(head,skin,side,civilian=false){
  // The civilian uses its own slightly narrower pinna proportions and a
  // lower segment count; the existing Don profile remains exactly the same.
  const segments=civilian?24:32,positions=[],indices=[];
  function point(r,angle,depth){
    const nx=r*Math.cos(angle),ny=r*Math.sin(angle);
    // A gently swept outline, a narrower lower lobule and asymmetric width
    // keep the ear within the existing stylized head's scale envelope.
    const width=nx>=0?(civilian?.033:.036):(civilian?.073:.082);
    const u=nx*width*(1-.22*Math.max(0,-ny))+.009*ny;
    const y=-.004+ny*(civilian?.088:.093);
    // Rotate the relief outward to face the three-quarter inspection view.
    // Keep the medial part beneath the skin rather than a detached cup.
    const d=civilian?depth*.92:depth;
    const x=(civilian?.273:.280)+.819152*u+.573576*d;
    const z=(civilian?-.020:-.018)-.573576*u+.819152*d;
    positions.push(side*x,y,z);
  }
  const front=[0,.20,.40,.58,.73,.86,.94,1],frontDepth=[.012,.012,.027,.039,.024,.049,.031,.007];
  // Vertices share all seams. Reverse exactly once on the mirrored ear.
  const tri=(a,b,c)=>{if(side>0)indices.push(a,b,c);else indices.push(a,c,b)};
  point(0,0,frontDepth[0]);let previous=0;
  for(let k=1;k<front.length;k++){
    const start=positions.length/3,r=front[k];
    for(let i=0;i<segments;i++){
      const a=i/segments*Math.PI*2,nx=r*Math.cos(a),ny=r*Math.sin(a);
      // Sculpt the anterior tragus and softer inferior lobule into the same
      // surface. Lower cartilage relief toward the attached medial margin.
      const tragus=.025*bump(nx,ny,-.45,-.20,.19,.21);
      const lobule=.013*bump(nx,ny,.05,-.72,.47,.23);
      const rimFade=(1-r)**.5;
      point(r,a,frontDepth[k]+(tragus+lobule)*rimFade);
    }
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments;
      if(k===1)tri(0,start+i,start+j);
      else{tri(previous+i,start+i,start+j);tri(previous+i,start+j,previous+j);}
    }
    previous=start;
  }
  // Back of the pinna tapers continuously to the attachment. All radial
  // rings are welded to the same outer boundary; no coincident caps.
  for(const [r,d] of [[.92,-.014],[.72,-.034],[.35,-.046]]){
    const start=positions.length/3;
    for(let i=0;i<segments;i++)point(r,i/segments*Math.PI*2,d);
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments;
      tri(previous+i,start+i,previous+j);tri(previous+j,start+i,start+j);
    }
    previous=start;
  }
  const cap=positions.length/3;point(0,0,-.047);
  for(let i=0;i<segments;i++)tri(previous+i,cap,previous+(i+1)%segments);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const ear=mesh(head,geo,skin);ear.name=(civilian?'civilian-ear-':'don-ear-')+(side<0?'left':'right');
  return ear;
}
// Original swept stylized hairstyle. The same skull proportions as sculptHead
// anchor a single indexed cap; the hairline is buried under the skin rather
// than relying on disconnected side ellipsoids and tube-shaped locks.
function buildDonHair(head,hair,hairLight){
  const columns=64,rings=16,positions=[],colors=[],indices=[];
  const c=new T.Color(),P=Math.PI;
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
  const sample=(phi,r)=>{
    const front=(1+Math.cos(phi))*.5,side=Math.abs(Math.sin(phi));
    // Slightly asymmetric front sweep, higher temples and a lower nape.
    const a=Math.acos(Math.cos(phi));
    const temple=.13*Math.exp(-(((a-1.20)/.19)**2))-.095*Math.exp(-(((a-1.60)/.19)**2));
    const edge=1.58-.72*front+.11*side**8+temple+.085*Math.sin(phi)*front**3;
    const theta=edge*r,x=Math.sin(phi)*Math.sin(theta),y=Math.cos(theta),z=Math.cos(phi)*Math.sin(theta);
    const cheek=1+.095*Math.exp(-((y+.28)**2)/.15),jaw=1-.13*Math.max(0,-y-.25);
    const sx=x*.275*cheek*jaw,sy=Math.max(-.94,y)*.34,sz=z*.247*(1+.045*Math.max(0,-y));
    const relief=z>0?(nasalRelief(sx,sy+.02)+cheekRelief(sx,sy+.02))*Math.min(1,z/.6)**2:0;
    // Continuous shallow combed relief; fade it at the pole and rooted rim.
    // Use an oblique spatial comb direction rather than radial stripes at
    // the crown. A raised, asymmetric front sweep preserves the authored style.
    const wave=Math.cos(74*(sz+.30*sx)+18*(sy-.25)+1.6*Math.sin(8*sx));
    const fade=smooth(r/.24)*smooth((1-r)/.18);
    const root=smooth((1-r)/.22);
    const quiff=.024*front**3*Math.exp(-(((r-.53)/.23)**2))*(.80+.20*Math.sin(phi));
    const thickness=(.014+.023*Math.max(0,y)**2+quiff+.004*wave*fade)*root-.006*(1-root);
    const nx=x/.275,ny=y/.34,nz=z/.247,n=Math.hypot(nx,ny,nz);
    positions.push(sx+thickness*nx/n,sy+.02+thickness*ny/n,sz+relief+thickness*nz/n);
    // Vertex color only; no external texture, alpha sorting, or extra draw.
    c.copy(hair.color).lerp(hairLight.color,.19+.14*wave*fade+.09*(1-r))
      .multiplyScalar(.82+.18*root+.05*wave*fade);
    colors.push(c.r,c.g,c.b);
  };
  sample(0,0);
  const at=(r,j)=>1+(r-1)*columns+((j+columns)%columns);
  for(let r=1;r<=rings;r++){
    for(let j=0;j<columns;j++)sample(2*P*j/columns,r/rings);
    for(let j=0;j<columns;j++){
      if(r===1)indices.push(0,at(r,j),at(r,j+1));
      else indices.push(at(r-1,j),at(r,j),at(r,j+1),at(r-1,j),at(r,j+1),at(r-1,j+1));
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const material=hair.clone();material.color.set(0xffffff);material.vertexColors=true;material.roughness=.78;
  const cap=mesh(head,geo,material);cap.name='don-swept-hair';
  cap.userData={columns,rings};
  return cap;
}
// Don-only original neck contour. The lower ring is inside the jacket,
// and the upper ring follows the existing head pivot. A small, continuous
// bilateral relief suggests the two lateral muscle paths without stacked
// primitives or a literal anatomical scan. All coordinates are arena units.
const NECK_RINGS=Object.freeze([
  [.820,.106,.087,-.004,0],
  [.845,.128,.125,-.002,0],
  [.884,.124,.119,-.003,.035],
  [.923,.117,.113,-.004,.14],
  [.950,.104,.091,-.007,.38],
  [.975,.101,.085,-.008,.65],
  [.995,.092,.078,-.009,1]
]);
function buildDonNeck(chest,head,skin){
  const segments=24,rest=[],weights=[],indices=[];
  for(const [row,[y,rx,rz,cz,w]] of NECK_RINGS.entries()){
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments,sin=Math.sin(a),cos=Math.cos(a);
      // Modest anterior throat and paired diagonal relief, fading into both roots.
      const t=row/(NECK_RINGS.length-1),fade=Math.sin(Math.PI*t)**2;
      const line=Math.exp(-(((Math.abs(a-Math.PI)-(.31+.58*t))/.21)**2));
      const lift=fade*(.004*line+.003*Math.max(0,-cos)**12);
      rest.push((rx+lift)*sin,y,cz-(rz+lift)*cos);weights.push(w);
    }
  }
  // Shared ring boundaries and welded caps; the endpoints are buried.
  for(let r=0;r<NECK_RINGS.length-1;r++)for(let i=0;i<segments;i++){
    const a=r*segments+i,b=r*segments+(i+1)%segments,c=a+segments,d=b+segments;
    indices.push(a,c,b,b,c,d);
  }
  for(const [row,reverse] of [[0,false],[NECK_RINGS.length-1,true]]){
    const cap=rest.length/3,[y,,,cz,w]=NECK_RINGS[row];rest.push(0,y,cz);weights.push(w);
    for(let i=0;i<segments;i++){
      const a=row*segments+i,b=row*segments+(i+1)%segments;
      if(reverse)indices.push(cap,b,a);else indices.push(cap,a,b);
    }
  }
  const geo=new T.BufferGeometry(),p=new T.Float32BufferAttribute(rest,3);
  p.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',p);geo.setIndex(indices);
  const neck=mesh(chest,geo,skin);neck.name='don-supported-neck';
  neck.userData={segments,rings:NECK_RINGS.length,rest:new Float32Array(rest),weights:new Float32Array(weights),
    last:new T.Quaternion(),scratch:new T.Vector3(),initialized:false};
  updateDonNeck(neck,head);return neck;
}
function updateDonNeck(neck,head){
  const d=neck.userData,p=neck.geometry.attributes.position,q=head.quaternion;
  if(d.initialized&&d.last.equals(q))return;
  d.last.copy(q);d.initialized=true;
  for(let i=0;i<p.count;i++){
    const j=i*3,x=d.rest[j],y=d.rest[j+1],z=d.rest[j+2],w=d.weights[i];
    const v=d.scratch.set(x-head.position.x,y-head.position.y,z-head.position.z).applyQuaternion(q).add(head.position);
    p.setXYZ(i,x+(v.x-x)*w,y+(v.y-y)*w,z+(v.z-z)*w);
  }
  p.needsUpdate=true;neck.geometry.computeVertexNormals();
  neck.geometry.computeBoundingBox();neck.geometry.computeBoundingSphere();
}
// Original dress-shoe silhouette for the fictional Don. All dimensions are
// authored arena units (not a measured likeness or a metric scan). A planar
// sole, tapered heel and raised ankle root replace the round boot ellipsoid.
const DON_SHOE_RINGS=Object.freeze([
  [-.140,.104,-.128,.226,.64],
  [-.130,.110,-.135,.234,.70],
  [-.111,.109,-.133,.231,.76],
  [-.104,.106,-.130,.226,.98],
  [-.069,.102,-.127,.220,1.04],
  [-.031,.093,-.112,.174,1.10],
  [.015,.082,-.081,.087,1.06],
  [.034,.077,-.071,.071,.97]
]);
// Original coalition field boot and civilian low shoe. Both preserve the
// existing -0.140 ankle-local standing datum, but their flat rubber soles
// replace the old point-contact ellipsoids. No new collision or map geometry.
// The field boot has a higher, wider cuff; the civilian shoe is shorter/lower.
const COALITION_BOOT_RINGS=Object.freeze([
  [-.140,.124,-.148,.269,.58],
  [-.126,.133,-.154,.280,.66],
  [-.102,.131,-.150,.275,.74],
  [-.091,.128,-.147,.269,.98],
  [-.057,.119,-.133,.241,1.05],
  [.013,.109,-.101,.125,1.00],
  [.055,.102,-.091,.093,.94]
]);
const CIVILIAN_SHOE_RINGS=Object.freeze([
  [-.140,.111,-.127,.250,.58],
  [-.127,.119,-.134,.259,.70],
  [-.107,.117,-.130,.255,.78],
  [-.097,.114,-.127,.250,1.00],
  [-.062,.105,-.117,.218,1.06],
  [-.012,.090,-.091,.118,1.02],
  [.031,.080,-.072,.075,.95]
]);
// The minimum vertical projection of a rigid surface lies on the convex
// hull in its local YZ plane. Build this small support profile only once,
// so per-frame gait and recovery use actual shoe geometry without raycasts.
function shoeSupportHull(vertices){
  const points=[];
  for(let i=0;i<vertices.length;i+=3)points.push([vertices[i+1],vertices[i+2]]);
  points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const chain=items=>{
    const out=[];
    for(const p of items){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}
    out.pop();return out;
  };
  return new Float32Array(chain(points).concat(chain(points.reverse())).flat());
}
function buildProfileShoe(ankle,boot,side,rings,segments,name,roughness){
  const positions=[],colors=[],indices=[],color=new T.Color();
  const put=(x,y,z,tone)=>{
    positions.push(x,y,z);
    color.copy(boot.color).multiplyScalar(tone);colors.push(color.r,color.g,color.b);
  };
  for(const [y,width,back,front,tone] of rings){
    for(let i=0;i<segments;i++){
      const a=2*Math.PI*i/segments,cos=Math.cos(a),sin=Math.sin(a);
      const squircle=v=>Math.sign(v)*Math.abs(v)**.80;
      const z=(front+back)*.5+(front-back)*.5*squircle(cos);
      const taper=.86+.14*(cos+1)*.5;
      const medial=-side*.010*Math.max(0,cos);
      put(width*taper*squircle(sin)+medial,y,z,tone);
    }
  }
  const last=rings.length-1;
  for(let row=0;row<last;row++)for(let i=0;i<segments;i++){
    const a=row*segments+i,b=row*segments+(i+1)%segments,c=a+segments,d=b+segments;
    indices.push(a,b,c,b,d,c);
  }
  for(const [row,top] of [[0,false],[last,true]]){
    const [y,,back,front,tone]=rings[row],cap=positions.length/3;
    put(0,y,(back+front)*.5,tone);
    for(let i=0;i<segments;i++){
      const a=row*segments+i,b=row*segments+(i+1)%segments;
      if(top)indices.push(cap,a,b);else indices.push(cap,b,a);
    }
  }
  const g=new T.BufferGeometry();
  const p=new T.Float32BufferAttribute(positions,3);
  g.setAttribute('position',p);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const m=boot.clone();m.color.set(0xffffff);m.vertexColors=true;m.roughness=roughness;
  const shoe=mesh(ankle,g,m);shoe.name=name+(side<0?'-left':'-right');
  const support=shoeSupportHull(p.array);
  return {shoe,support};
}
function buildDonShoe(ankle,boot,side){
  return buildProfileShoe(ankle,boot,side,DON_SHOE_RINGS,32,'don-shoe',.66);
}
// Original civilian shirt: keep the prior arena-scale chest silhouette, but
// sculpt its forward volume into one cloth surface rather than layering an
// armored oval over an ordinary shirt. Local extra samples resolve a subtle
// center placket without a texture, additional mesh or per-frame work.
function buildCivilianShirt(chest,cloth){
  const width=32,height=12,geo=new T.SphereGeometry(1,width,height);
  const p=geo.attributes.position,colors=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),radial=Math.sqrt(Math.max(0,1-y*y));
    const phi=2*Math.PI*remapSpan((i%(width+1))/width,6/32,10/32,.235,.265);
    const x=-Math.cos(phi)*radial,z=Math.sin(phi)*radial;
    const front=Math.max(0,z),volume=.245*z+.020*front*front*(1-y*y);
    p.setXYZ(i,.39*x,.51*y,volume);
    const placket=front>.1 ? .15*Math.exp(-((x/.042)**2))*Math.max(0,1-y*y) : 0;
    const tone=1-placket;
    colors.set([tone,tone,tone],i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const fabric=cloth.clone();fabric.vertexColors=true;
  const shirt=mesh(chest,geo,fabric,0,.39,0);
  shirt.name='civilian-tailored-shirt';
  return shirt;
}
// Original close-cropped civilian hair, sampled against the civilian scalp.
// Keep the forehead above the brows, follow the temples and lower nape, and
// bury the final rim just inside the skin so it cannot float above the head.
// No additional meshes/textures, animation work, or real-person reference.
function buildCivilianHair(head,hair){
  const segments=32,rings=6,positions=[0,.375,0],colors=[1,1,1],indices=[];
  for(let row=1;row<=rings;row++){
    const t=row/rings;
    for(let i=0;i<segments;i++){
      const phi=2*Math.PI*i/segments,front=Math.sin(phi);
      const limit=1.39-.44*front; // .95 at forehead, 1.83 at nape
      const theta=t*limit,y=Math.cos(theta),radial=Math.sin(theta);
      const x=-Math.cos(phi)*radial,z=front*radial;
      const jaw=1-.13*Math.max(0,-y-.25);
      // Match sculptHead's civilian scalp (including the local +.02 Y).
      const shell=row===rings?-.008:.015-.004*t;
      positions.push(x*(.275*jaw+shell),.02+Math.max(-.94,y)*.34+y*shell,
        z*(.247*(1+.045*Math.max(0,-y))+shell));
      // Low-amplitude procedural cloth-free hair value variation; no scan.
      const tone=.96+.04*Math.cos(phi*7+row*.85)*Math.sin(t*Math.PI/2);
      colors.push(tone,tone,tone);
    }
  }
  for(let i=0;i<segments;i++)indices.push(0,1+i,1+(i+1)%segments);
  for(let row=0;row<rings-1;row++)for(let i=0;i<segments;i++){
    const a=1+row*segments+i,b=1+row*segments+(i+1)%segments,c=a+segments,d=b+segments;
    indices.push(a,c,b,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  const material=hair.clone();material.vertexColors=true;material.roughness=.83;
  const cap=mesh(head,g,material);cap.name='civilian-scalp-hair';
  return cap;
}
export function buildCharacterRig(don=false,civilian=false,civilianSlot=0){
  // Only existing survivor markers opt into these authored pose phases.
  // No randomness, per-frame allocation, new geometry, or change to core motion.
  const slot=civilian&&Number.isSafeInteger(civilianSlot)&&civilianSlot>=0?civilianSlot:0;
  const stridePhase=(slot*2.399963229728653)%(2*Math.PI);
  const blinkOffset=(slot*1.05)%4.2;
  const root=new T.Group(),body=group(root),chest=group(body,0,1.0,0);
  // Normalize the visual silhouette to the prior standing height while reducing
  // the oversized prototype head. Root position and arena-unit gameplay are unchanged.
  body.scale.setScalar(1.125);
  const cloth=mat(civilian?0xb08e65:don?0x273343:0x4d5549,.88),armor=mat(don?0x354552:0x41483d,.73),pants=mat(don?0x253442:0x383c35,.88),boot=mat(0x1b2226,.62),skin=mat(don?0xe1b18d:0xb98b70,.73),skinShadow=mat(don?0xd19c80:0xaa8068,.82),hair=mat(don?0xc7a16b:0x332d27,.68),hairLight=mat(don?0xe4c58b:0x4a3e35,.72),white=mat(0xe8e7dd,.64),dark=mat(0x212b2d,.44),tie=mat(0x9d2933,.76),lip=mat(don?0xb97668:0x935d54,.72);
  if(civilian)buildCivilianShirt(chest,cloth);
  else{
    const torso=ell(chest,cloth,0,.39,0,.39,.51,.224,20);torso.scale.z=.245;
    ell(chest,don?cloth:armor,0,.39,.075,.338,.35,.19);
  }
  block(chest,boot,0,.0,.01,.61,.15,.43);
  if(!don)taper(chest,skin,0,.92,0,.105,.132,.15);
  if(don)buildSuitFront(chest,cloth,white,tie);
  const head=group(chest,0,1.10,0);head.scale.set(.60,.58,.60);
  const headSkin=sculptHead(head,skin,don,civilian);
  const donNeck=don?buildDonNeck(chest,head,skin):null;
  for(const side of [-1,1]){if(don)buildDonEar(head,skin,side);else if(civilian)buildDonEar(head,skin,side,true);else{ell(head,skin,side*.266,-.004,-.015,.064,.093,.046);ell(head,skinShadow,side*.281,-.004,.015,.026,.052,.018);}}
  // Both the Don and civilian have original continuous skin profiles.
  // Preserve the coalition partner's existing nose geometry.
  if(!don&&!civilian){
    const bridge=ell(head,skin,0,.047,.239,.055,.112,.057);bridge.rotation.x=-.15;
    ell(head,skin,0,-.028,.267,.058,.042,.058);
    for(const side of [-1,1])ell(head,skinShadow,side*.036,-.056,.273,.018,.009,.012);
  }
  const eyes=[],brows=[];
  for(const side of [-1,1]){
    const eye=group(head,side*.107,.104,don ? .205 : .213);
    if(don)eye.rotation.y=side*.24;
    else ell(eye,skinShadow,0,0,.002,.074,.035,.019);
    const opening=group(eye,0,0,.019);
    ell(opening,white,0,0,0,.059,.021,.013);
    // Keep iris and pupil on the same gaze carrier, separate from the eyelids.
    // Other characters retain the original geometry and eye depth.
    const gaze=group(opening);
    if(don)buildDonIris(gaze,dark);
    else{
      ell(gaze,mat(0x584637,.43),0,0,.011,.018,.018,.006);
      ell(gaze,dark,0,0,.016,.009,.012,.003);
    }
    // The Don has attached deforming lids; the other rigs keep their original cover.
    const lids=don?buildDonLids(eye,skin):null;
    const lid=lids?null:ell(eye,skin,0,.023,.018,.064,.012,.015);
    const brow=don||civilian?buildDonBrow(head,headSkin,civilian?hairLight:hair,side,civilian):ell(head,hairLight,side*.107,.16,.218,.074,.015,.022);
    brow.rotation.z=side*.085;eyes.push({opening,lid,lids,gaze});brows.push(brow);
  }
  const jaw=group(head,0,-.145,.209);
  const donMouth=don?buildDonMouth(head,headSkin,lip,dark):null;
  // Civilian mouths follow their own static skin, with no recorded-energy input.
  const civilianMouth=civilian&&!don?buildDonMouth(head,headSkin,lip,dark,true):null;
  const mouthRig=donMouth??civilianMouth;
  const upperLip=mouthRig?.upperLip??ell(head,lip,0,-.131,.229,.073,.014,.018);
  const mouth=mouthRig?.mouth??ell(jaw,dark,0,-.003,.021,.068,.004,.011);
  const lowerLip=mouthRig?.lowerLip??ell(jaw,lip,0,-.013,.023,.073,.013,.017);
  const corners=mouthRig?.corners??[-1,1].map(side=>ell(head,lip,side*.06,-.132,.225,.018,.009,.009));
  if(don)buildDonHair(head,hair,hairLight);
  else if(!civilian){ell(head,armor,0,.225,-.04,.295,.17,.253);ell(head,armor,0,.175,.127,.28,.042,.18)}
  else buildCivilianHair(head,hair);
  const legs=[],arms=[],garments=[],hands=[];
  for(const side of [-1,1]){
    const hip=pivot(body,side*.205,1,0,!civilian);
    const knee=pivot(hip,0,-.46,0,!civilian);
    if(civilian){
      taper(hip,pants,0,-.23,0,.151,.127,.46);
      ell(knee,pants,0,0,0,.133,.13,.138);
      taper(knee,pants,0,-.19,0,.123,.108,.38);
    }else garments.push(weightedGarment(body,hip,knee,TROUSER_RINGS,.46,.12,pants,null,'trouser'));
    const ankle=group(knee,0,-.39,0);
    const footwear=don?buildDonShoe(ankle,boot,side):buildProfileShoe(ankle,boot,side,
      civilian?CIVILIAN_SHOE_RINGS:COALITION_BOOT_RINGS,24,civilian?'civilian-shoe':'coalition-boot',civilian ? .78 : .82);
    legs.push({hip,knee,ankle,shoeSupport:footwear.support});
    const shoulder=pivot(chest,side*.42,.72,0,!civilian);
    const elbow=pivot(shoulder,0,-.36,0,!civilian);
    if(civilian){
      ell(shoulder,cloth,0,-.045,0,.132,.143,.134);
      taper(shoulder,cloth,0,-.18,0,.118,.105,.36);
      ell(elbow,cloth,0,0,0,.104,.105,.105);
      taper(elbow,cloth,0,-.165,0,.092,.087,.33);
    }else garments.push(weightedGarment(chest,shoulder,elbow,SLEEVE_RINGS,.36,.11,cloth,armor.color,'sleeve',don?side:0));
    const wrist=group(elbow,0,-.33,0);
    if(civilian){
      buildCivilianHand(wrist,skin,side);
    }else hands.push(buildHand(wrist,skin,side));
    arms.push({shoulder,elbow,wrist});
  }
  if(!civilian){
    // Existing fictional pulse-emitter silhouette, attached to the hand rather than floating at the waist.
    const tool=group(arms[1].wrist,0,-.07,.095);
    block(tool,mat(0x343e40,.38,.65),0,0,.12,.16,.17,.46);
    block(tool,new T.MeshStandardMaterial({color:0x6bdde6,emissive:0x3baabb,emissiveIntensity:1}),0,0,.36,.08,.08,.06);
  }
  // Bind after the full, scaled hierarchy is placed in its rest pose.
  root.updateMatrixWorld(true);
  for(const {garment,bones} of garments)garment.bind(new T.Skeleton(bones));
  for(const {hand,bones} of hands)hand.bind(new T.Skeleton(bones));
  root.userData={don,civilian,hands,body,chest,head,headSkin,donNeck,garments:garments.map(g=>g.garment),eyes,brows,jaw,mouth,upperLip,lowerLip,corners,donMouth,civilianMouth,expression:{...MOODS.neutral},mood:'neutral',legs,arms,phase:stridePhase,clock:0,blinkOffset,gazeX:0,pace:0,hurt:0,recoveryBlend:0,placed:false,lastX:0,lastZ:0};
  return root;
}
// Authored silent expressions for fictional dialogue, not voice imitation or measured lip-sync.
const MOODS=Object.freeze({
  neutral:Object.freeze({brow:0,tilt:0,eye:0,lip:0,corner:0}),
  warm:Object.freeze({brow:.011,tilt:-.05,eye:-.08,lip:.18,corner:.014}),
  concern:Object.freeze({brow:.022,tilt:-.24,eye:.09,lip:-.12,corner:-.009}),
  resolve:Object.freeze({brow:-.013,tilt:.13,eye:-.16,lip:-.08,corner:0}),
  attention:Object.freeze({brow:.017,tilt:-.08,eye:.10,lip:0,corner:.003})
});
export function dialogueMood(context){
  if(['humor','humor-callback','trust','progress','ready'].includes(context))return 'warm';
  if(['wounded','injured','distant','low'].includes(context))return 'concern';
  if(['spirit','chapter','opening'].includes(context))return 'resolve';
  if(['checkin','memory'].includes(context))return 'attention';
  return 'neutral';
}
const smooth=(a,b,dt,rate)=>a+(b-a)*(1-Math.exp(-Math.max(0,dt)*rate));
// The recovery animation is an authored supported crouch, not a medical or physical injury model.
const RECOVERY_LEGS=[[-1.34,.88,.46],[.10,1.70,-1.56]];
const RECOVERY_ARMS=[[-.66,-.19,-.83,.12],[-.38,.14,-.74,.10]];
const lerp=(a,b,w)=>a+(b-a)*w;
function footBottom(leg){
  // Project the actual boot ellipsoid (center and radii from buildCharacterRig)
  // onto vertical Y using the three joint rotations. This conservative support
  // prevents a sinking boot as the authored pose blends in and out.
  const h=leg.hip.rotation.x,hk=h+leg.knee.rotation.x,a=hk+leg.ankle.rotation.x;
  const ankleY=1-.46*Math.cos(h)-.39*Math.cos(hk),c=Math.cos(a),s=Math.sin(a);
  if(leg.shoeSupport){
    let floor=Infinity;
    const hull=leg.shoeSupport;
    for(let i=0;i<hull.length;i+=2)floor=Math.min(floor,hull[i]*c-hull[i+1]*s);
    return ankleY+floor;
  }
  return ankleY-.06*c-.063*s-Math.hypot(.08*c,.231*s);
}
function blendRecovery(u,w){
  if(w<=0)return;
  for(let i=0;i<2;i++){
    const l=u.legs[i],a=u.arms[i],target=RECOVERY_LEGS[i],upper=RECOVERY_ARMS[i];
    l.hip.rotation.x=lerp(l.hip.rotation.x,target[0],w);
    l.knee.rotation.x=lerp(l.knee.rotation.x,target[1],w);
    l.ankle.rotation.x=lerp(l.ankle.rotation.x,target[2],w);
    a.shoulder.rotation.x=lerp(a.shoulder.rotation.x,upper[0],w);
    a.shoulder.rotation.z=lerp(a.shoulder.rotation.z,upper[1],w);
    a.elbow.rotation.x=lerp(a.elbow.rotation.x,upper[2],w);
    a.wrist.rotation.x=lerp(a.wrist.rotation.x,upper[3],w);
  }
  u.chest.rotation.x=lerp(u.chest.rotation.x,.40,w);
  u.chest.rotation.z*=1-w;
  u.head.rotation.x=lerp(u.head.rotation.x,.38,w);
  u.head.rotation.y*=1-w;
  // Keep the lowest boot at or just above the flat arena floor. Body scaling
  // is applied to the support projection, never to the simulation root.
  const support=.008-u.body.scale.y*Math.min(...u.legs.map(footBottom));
  u.body.position.y=Math.max(support,lerp(u.body.position.y,support,w));
}
export function updateCharacterRig(root,p,dt,instant=false,checkIn=null,dialogueContext=null,companion=false,speechHeading=null,speechLevel=0){
  const u=root.userData;
  dt=Number.isFinite(dt)?Math.max(0,Math.min(.08,dt)):0;
  const speed=u.placed&&dt>0?Math.hypot(p.x-u.lastX,p.z-u.lastZ)/dt:0;
  u.placed=true;u.lastX=p.x;u.lastZ=p.z;root.position.set(p.x,0,p.z);
  u.pace=instant?0:smooth(u.pace,Math.min(1,speed/7),dt,10);
  // A nearby automatic fictional line also addresses the listener. Use the
  // same shortest-path look rig, without creating a manual check-in or nod.
  // Actual motion and an unsettled gait always take precedence.
  const speaking=!instant&&!checkIn&&companion&&!u.civilian&&p.hp>=35&&
    speed<.1&&u.pace<.15&&Number.isFinite(speechHeading);
  const attention=checkIn|| (speaking?{heading:speechHeading}:null);
  // Shortest-path heading blend avoids a 360-degree snap when crossing ±PI.
  const heading=attention?.heading??p.heading??root.rotation.y;
  const delta=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y));
  // A stationary speaking hero previously pivoted at over 20 rad/s and
  // snapped back even faster when the line ended. Bound the presentation
  // turn in both directions, independently of frame rate. Actual travel
  // retains its existing responsive path-heading blend and scene placement
  // remains immediate. The value is an authored animation limit, not a
  // measurement of a real person's movement.
  const stationaryHero=!u.civilian&&(companion||!!checkIn)&&speed<.1&&u.pace<.15;
  const turn=smooth(0,delta,dt,attention?8:13),maxTurn=4.2*dt;
  root.rotation.y=instant?heading:root.rotation.y+(stationaryHero?Math.max(-maxTurn,Math.min(maxTurn,turn)):turn);
  u.hurt=instant?0:smooth(u.hurt,p.hp<35?1:0,dt,7);
  const recoveryTarget=companion&&!u.civilian&&p.hp<=0?1:0;
  u.recoveryBlend=instant?recoveryTarget:smooth(u.recoveryBlend,recoveryTarget,dt,7);
  if(recoveryTarget===0&&u.recoveryBlend<.0001)u.recoveryBlend=0;
  u.checkIn=!!checkIn;
  // Physical injury has priority over a conversational expression; only the speaking
  // actor receives a dialogue context. Blend targets without touching simulation state.
  u.mood=p.hp<35?'concern':dialogueMood(dialogueContext);
  const faceTarget=MOODS[u.mood],face=u.expression;
  for(const k of Object.keys(face))face[k]=instant?faceTarget[k]:smooth(face[k],faceTarget[k],dt,9);
  const skinWeights=u.headSkin.morphTargetInfluences;
  if(skinWeights)for(let i=0;i<SKIN_POSES.length;i++){
    const target=SKIN_POSES[i]===u.mood?1:0;
    skinWeights[i]=instant?target:smooth(skinWeights[i],target,dt,9);
  }
  const anticipate=attention?Math.max(-.52,Math.min(.52,delta))*(1-u.pace):0;
  const nodProgress=checkIn?Math.max(0,Math.min(1,(checkIn.elapsed-.25)/.65)):0;
  const nod=Math.sin(Math.PI*nodProgress)*.18*(1-u.pace);
  u.clock+=dt;u.phase+=dt*(2+8*u.pace);
  const step=u.pace,breath=Math.sin(u.clock*2.1)*.009;
  u.body.position.y=breath+Math.abs(Math.sin(u.phase))*.036*step;
  u.chest.rotation.x=.07*step+.08*u.hurt;
  u.chest.rotation.z=Math.sin(u.phase)*.025*step;
  u.head.rotation.x=smooth(u.head.rotation.x,-.08*u.hurt+Math.sin(u.clock*1.25)*.019+nod,dt,16);
  u.head.rotation.y=smooth(u.head.rotation.y,Math.sin(u.clock*.84)*.065*(1-step)+anticipate,dt,16);
  // The speaking hero first tracks the listener with the eyes, then lets
  // the existing torso and head turn close the angle. This is a presentation
  // pose only, not an AI perception or movement change. Limit the offset so
  // the iris stays well inside the .059-unit half-width of the sclera.
  const gazeAngle=attention?Math.atan2(Math.sin(attention.heading-root.rotation.y-u.head.rotation.y),Math.cos(attention.heading-root.rotation.y-u.head.rotation.y)):0;
  const gazeTarget=attention&&!u.civilian&&p.hp>=35
    ? .022*Math.max(-1,Math.min(1,gazeAngle/.50))*(1-step):0;
  u.gazeX=instant?0:smooth(u.gazeX,gazeTarget,dt,22);
  // Offset the partner's blink phase so the two heroes no longer blink in
  // lockstep. The existing survivor IDs also stagger their own blinks.
  // The hero timing and the first (or only) survivor's timing are unchanged.
  const cycle=(u.clock+(u.civilian?u.blinkOffset:u.don?0:1.37))%4.2,blink=Math.max(0,1-Math.abs(cycle-3.92)/.11);
  for(let i=0;i<2;i++){
    const wave=Math.sin(u.phase+i*Math.PI),leg=u.legs[i],arm=u.arms[i];
    leg.hip.rotation.x=wave*.54*step;
    // Segment pivots produce an actual bent knee, counterbalanced by ankle flexion.
    leg.knee.rotation.x=Math.max(0,-wave)*.76*step;
    leg.ankle.rotation.x=-leg.hip.rotation.x*.35-leg.knee.rotation.x*.35;
    // The flatter sole needs a small swing-side toe lift to preserve clearance.
    // This affects only the Don shoe and never changes the actor root or speed.
    if(u.don)leg.ankle.rotation.x-=.10*Math.max(0,-wave)*step;
    arm.shoulder.rotation.x=-wave*.31*step-.1-u.hurt*.07;
    arm.shoulder.rotation.z=(i?1:-1)*(.09+.04*step);
    arm.elbow.rotation.x=-.16-Math.max(0,wave)*.37*step;
    arm.wrist.rotation.x=.07*Math.sin(u.phase+i*Math.PI)*step;
    const hand=u.hands[i];
    if(hand){
      // The unoccupied hand makes a short, open acknowledgement during a
      // stationary check-in. Keep the existing prop-side wrist and all input
      // unchanged; injury and locomotion take precedence over acknowledgement.
      const elapsed=checkIn?.elapsed??0;
      const envelope=Math.sin(Math.PI*Math.max(0,Math.min(1,elapsed/1.55)));
      const gesture=i===0&&checkIn&&p.hp>=35?envelope*(1-step):0;
      hand.gesture=instant?0:smooth(hand.gesture,gesture,dt,12);
      const curl=i===1?.72:.21+.27*step+.26*u.hurt-.17*hand.gesture;
      hand.curl=instant?curl:smooth(hand.curl,curl,dt,13);
      if(i===0){
        arm.elbow.rotation.x-=.60*hand.gesture;
        arm.shoulder.rotation.x-=.19*hand.gesture;
        arm.wrist.rotation.x+=.15*hand.gesture;
      }
      for(const [j,digit] of hand.digits.entries()){
        const thumb=j===4,variation=1+j*.065;
        digit.base.rotation.x=-hand.curl*variation*(thumb?.56:1);
        digit.middle.rotation.x=-hand.curl*variation*(thumb?.50:.78);
        digit.base.rotation.z=digit.spread*(1+.25*hand.gesture);
      }
    }
    const gaze=u.eyes[i].gaze;
    gaze.position.x=u.gazeX;
    // Follow the shallow ellipsoid's surface instead of floating the iris above it.
    gaze.position.z=.013*(Math.sqrt(1-(u.gazeX/.059)**2)-1);
    if(u.don)updateDonIris(gaze);
    u.eyes[i].opening.scale.y=Math.max(u.eyes[i].lids ? .006 : .045,(1+face.eye-u.hurt*.22)*(1-blink*(u.eyes[i].lids ? .999 : .96)));
    if(u.eyes[i].lids)updateDonLids(u.eyes[i].lids,u.eyes[i].opening.scale.y);
    else u.eyes[i].lid.position.y=.023-blink*.017;
    u.brows[i].position.y=.16+face.brow;
    u.brows[i].rotation.z=(i?1:-1)*(.085+.18*u.hurt+face.tilt);
    if(u.don||u.civilian)updateDonBrow(u.brows[i],u.headSkin);
    u.corners[i].position.y=-.132+face.corner;
    u.corners[i].position.x=(i?1:-1)*.06*(1+face.lip);
  }
  // Measured energy from the current local recording opens the existing lip
  // seam only for the healthy fictional Don companion. No invented phonemes.
  const articulation=!instant&&companion&&u.don&&!u.civilian&&p.hp>=35&&Number.isFinite(speechLevel)
    ?Math.max(0,Math.min(1,speechLevel)):0;
  u.jaw.rotation.x=.027*u.hurt;u.mouth.scale.y=.004*(1+.8*u.hurt)+.010*articulation;
  u.upperLip.scale.x=.073*(1+face.lip);u.lowerLip.scale.x=.073*(1+face.lip);
  u.mouth.scale.x=.068*(1+face.lip);
  if(u.donMouth)updateDonMouth(u.donMouth,u.headSkin);
  else if(u.civilianMouth)updateDonMouth(u.civilianMouth,u.headSkin);
  // The leg swing previously lifted both boot soles while the body bobbed
  // upward, producing a floating stride. Reuse the existing analytical boot
  // projection to keep the lower boot near the flat floor while moving.
  // Blend out with locomotion so idle breathing/standing scale is preserved.
  // Recovery already has its own support projection for its blended pose.
  if(u.recoveryBlend===0){
    const support=.008-u.body.scale.y*Math.min(...u.legs.map(footBottom));
    const grounding=Math.min(1,u.pace/.18);
    u.body.position.y=Math.max(support,lerp(u.body.position.y,support,grounding));
  }
  blendRecovery(u,u.recoveryBlend);
  if(u.donNeck)updateDonNeck(u.donNeck,u.head);
  return root;
}
// Freeze only the transient recorded-energy contribution when playback pauses.
// Keep the existing silent expression, pose, injury response and skin morphs.
export function clearRecordedArticulation(root){
  const u=root?.userData;
  if(!u?.donMouth)return false;
  const silent=.004*(1+.8*u.hurt);
  if(Math.abs(u.mouth.scale.y-silent)<1e-6)return false;
  u.mouth.scale.y=silent;
  updateDonMouth(u.donMouth,u.headSkin);
  return true;
}
export function rigSnapshot(root){
  const u=root.userData;
  return {don:u.don,hands:u.hands.map(h=>({digits:h.digits.length,vertices:h.hand.geometry.attributes.position.count,curl:+h.curl.toFixed(4),gesture:+h.gesture.toFixed(4),tipFlex:h.digits.map(d=>+d.middle.rotation.x.toFixed(4))})),garmentMeshes:u.garments.length,garmentVertices:u.garments.reduce((sum,g)=>sum+g.geometry.attributes.position.count,0),pace:+u.pace.toFixed(3),heading:+root.rotation.y.toFixed(3),hips:u.legs.map(l=>+l.hip.rotation.x.toFixed(3)),knees:u.legs.map(l=>+l.knee.rotation.x.toFixed(3)),elbows:u.arms.map(a=>+a.elbow.rotation.x.toFixed(3)),blink:+u.eyes[0].opening.scale.y.toFixed(3),gazeX:+u.gazeX.toFixed(4),hurt:+u.hurt.toFixed(3),recoveryBlend:+u.recoveryBlend.toFixed(4),bodyY:+u.body.position.y.toFixed(4),checkIn:!!u.checkIn,mood:u.mood,skinPose:u.headSkin.morphTargetInfluences?Object.fromEntries(SKIN_POSES.map((name,i)=>[name,+u.headSkin.morphTargetInfluences[i].toFixed(4)])):null,expression:{browY:+u.brows[0].position.y.toFixed(4),browTilt:+u.brows[0].rotation.z.toFixed(4),mouthWidth:+u.upperLip.scale.x.toFixed(4),mouthAperture:+u.mouth.scale.y.toFixed(4),cornerY:+u.corners[0].position.y.toFixed(4)},headPitch:+u.head.rotation.x.toFixed(3)};
}

