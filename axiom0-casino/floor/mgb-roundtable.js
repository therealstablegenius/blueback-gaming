/** Original fictional Magic Girl Black radio-panel furniture. Metres, static visual geometry.
 * No audio or interaction hooks; materials cached by quality, room owns each geometry.
 * Six equivalent places, as specified by Howard's Level 8 script.
 */
export const ROUND_TABLE = Object.freeze({ diameter:1.60, top:0.74, seatTop:0.46, seatWidth:0.46, seatDepth:0.46, chairRadius:1.13, centerZ:-1.35, seats:6 });
export const roundtableTier = (low, quality) => low ? 'mobile' : quality === 'high' ? 'high' : 'medium';
const TIERS = Object.freeze({ mobile:{n:32,round:16,bevel:1}, medium:{n:64,round:24,bevel:2}, high:{n:128,round:40,bevel:3} });
const cache = new WeakMap();
function textures(T,n,cloth){
  const color=new Uint8Array(n*n*4), normal=new Uint8Array(n*n*4), h=new Float32Array(n*n);
  const base=cloth?[65,82,91]:[126,84,53];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=y*n+x;
    const q=cloth?Math.sin(u*Math.PI*2*n/4)*Math.cos(v*Math.PI*2*n/4):Math.sin(2*Math.PI*(v*12+0.65*Math.sin(u*2*Math.PI)+0.19*Math.sin(u*6*Math.PI+v*2*Math.PI)));
    h[i]=q;for(let j=0;j<3;j++)color[i*4+j]=Math.max(0,Math.min(255,Math.round(base[j]+q*(cloth?9:14))));
    color[i*4+3]=255;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,a=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],b=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];
    const len=Math.hypot(a*.07,b*.07,1);
    normal.set([Math.round(127.5-127.5*a*.07/len),Math.round(127.5-127.5*b*.07/len),Math.round(127.5+127.5/len),255],i*4);
  }
  const make=(data,srgb)=>{const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.wrapS=t.wrapT=T.RepeatWrapping;t.needsUpdate=true;return t;};
  return {map:make(color,true),normalMap:make(normal,false)};
}
const materialSet=(T,tier)=>{
  if(!cache.has(T))cache.set(T,new Map());
  const byTier=cache.get(T);
  if(!byTier.has(tier)){
    const n=TIERS[tier].n, mat=(color,roughness,metalness,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
    byTier.set(tier,{wood:mat(0xffffff,.54,0,textures(T,n,false)),cloth:mat(0xffffff,.88,0,textures(T,n,true)),
      steel:mat(0x3c4043,.48,.28),rubber:mat(0x17181b,.9,0),grille:mat(0x343f46,.55,.48)});
  }
  return byTier.get(tier);
};
/** Unit cushion with physically rounded silhouette, not a downloaded model. */
function cushion(T,segments){
  const s=new T.Shape(),r=.075,l=-.5+r,u=.5-r;
  s.moveTo(l,-.5);s.lineTo(u,-.5);s.quadraticCurveTo(.5,-.5,.5,l);s.lineTo(.5,u);
  s.quadraticCurveTo(.5,.5,u,.5);s.lineTo(l,.5);s.quadraticCurveTo(-.5,.5,-.5,u);
  s.lineTo(-.5,l);s.quadraticCurveTo(-.5,-.5,l,-.5);
  const g=new T.ExtrudeGeometry(s,{depth:.86,bevelEnabled:true,bevelThickness:.07,bevelSize:.035,bevelSegments:segments,curveSegments:segments+1});
  g.translate(0,0,-.43);g.computeBoundingBox();
  const dimensions=g.boundingBox.getSize(new T.Vector3());
  g.scale(1/dimensions.x,1/dimensions.y,1/dimensions.z);
  // Local plane UVs: same deterministic fabric in both cushions; corners share the base material.
  const p=g.getAttribute('position'),uv=g.getAttribute('uv');for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)+.5,p.getY(i)+.5);
  return g;
}
export function buildMgbRoundtable(T,tier='medium'){
  if(!TIERS[tier])throw new RangeError('unknown roundtable tier');
  const m=materialSet(T,tier),{round,bevel}=TIERS[tier],group=new T.Group();group.name='mgb-roundtable';group.position.z=ROUND_TABLE.centerZ;
  group.userData={tier,seatCount:ROUND_TABLE.seats};const batches=new Map();
  const add=(key,shape,x,y,z,w,h,d,yaw=0,pitch=0)=>{
    const k=key+'-'+shape;
    if(!batches.has(k))batches.set(k,{key,shape,parts:[]});
    batches.get(k).parts.push({x,y,z,w,h,d,yaw,pitch});
  };
  // Weighted pedestal and top: physical surfaces meet at .70 m. No floating components.
  add('steel','round',0,.015,0,.84,.03,.84);
  add('steel','round',0,.355,0,.18,.65,.18);
  add('steel','round',0,.69,0,.38,.02,.38);
  add('wood','round',0,.72,0,ROUND_TABLE.diameter,.04,ROUND_TABLE.diameter);
  for(let i=0;i<ROUND_TABLE.seats;i++){
    const a=i*Math.PI/3+Math.PI/6, cx=Math.sin(a)*ROUND_TABLE.chairRadius,cz=Math.cos(a)*ROUND_TABLE.chairRadius;
    // Local +z points away from table, so backrest is outboard, every chair faces inward.
    const part=(key,shape,x,y,z,w,h,d,pitch=0)=>add(key,shape,cx+Math.cos(a)*x+Math.sin(a)*z,y,cz-Math.sin(a)*x+Math.cos(a)*z,w,h,d,a,pitch);
    part('cloth','cushion',0,.425,0,.46,.46,.07,Math.PI/2);
    part('steel','box',0,.382,0,.43,.016,.42);
    for(const x of [-.19,.19])for(const z of [-.19,.19]){
      part('steel','box',x,.198,z,.028,.364,.028);
      part('rubber','box',x,.008,z,.04,.016,.04);
    }
    for(const x of [-.18,.18])part('steel','box',x,.59,.205,.028,.42,.028);
    part('cloth','cushion',0,.73,.205,.44,.32,.07);
    // Six identical weighted microphone props. Decorative only, not usable microphones.
    const mx=Math.sin(a)*.54,mz=Math.cos(a)*.54;
    add('rubber','round',mx,.75,mz,.15,.02,.15);
    add('steel','round',mx,.84,mz,.026,.16,.026);
    add('grille','round',mx,.95,mz,.066,.06,.066);
  }
  const dummy=new T.Object3D();
  for(const [name,b] of batches){
    const geometry=b.shape==='box'?new T.BoxGeometry(1,1,1):b.shape==='round'?new T.CylinderGeometry(.5,.5,1,round):cushion(T,bevel);
    const mesh=new T.InstancedMesh(geometry,m[b.key],b.parts.length);mesh.name='mgb-'+name;
    b.parts.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.rotateX(p.pitch);dummy.scale.set(p.w,p.h,p.d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingBox();mesh.computeBoundingSphere();group.add(mesh);
  }
  return group;
}
