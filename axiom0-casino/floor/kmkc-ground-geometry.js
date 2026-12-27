// Explicit source-backed static geometry contract; no invented airport footprints.
// This is entertainment scenery, never an operational map.
import * as THREE from './three.module.js';
const bounded=(x,min,max)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const inside=p=>Array.isArray(p)&&p.length===2&&bounded(p[0],-94.63,-94.56)&&bounded(p[1],39.10,39.15);
export function validateGroundPack(data){
  if(data?.airport!=='KMKC'||data?.type!=='FeatureCollection'||!Array.isArray(data.features)||data.features.length>500)throw Error('Invalid KMKC source pack');
  if(data.status==='NOT_CONFIGURED'&&data.features.length===0)return [];
  if(data.status!=='REVIEWED'||!data.provenance?.source||!/^https:\/\//.test(data.provenance.source)||!data.provenance.license||!/^\d{4}-\d{2}-\d{2}$/.test(data.provenance.reviewDate??''))throw Error('Missing review or provenance');
  const ids=new Set();
  return data.features.map(f=>{
    const p=f?.properties,g=f?.geometry;
    if(f.type!=='Feature'||typeof f.id!=='string'||!f.id||ids.has(f.id)||!['taxiway','apron','hangar'].includes(p?.kind)||!bounded(p?.elevationM,200,260)||g?.type!=='Polygon'||g.coordinates?.length!==1)throw Error('Invalid ground feature');
    const ring=g.coordinates[0];if(!Array.isArray(ring)||ring.length<4||ring.length>1000||!ring.every(inside)||ring[0][0]!==ring.at(-1)[0]||ring[0][1]!==ring.at(-1)[1])throw Error('Bad or out-of-scope geometry');
    let a=0;const origin=ring[0];for(let i=1;i<ring.length;i++){const u=ring[i-1],v=ring[i];a+=(u[0]-origin[0])*(v[1]-origin[1])-(v[0]-origin[0])*(u[1]-origin[1]);}
    if(Math.abs(a)<1e-12)throw Error('Degenerate geometry');
    ids.add(f.id);
    return {id:f.id,kind:p.kind,elevationM:p.elevationM,ring};
  });
}
export function renderGroundPack(scene,geo,base,data){
  const records=validateGroundPack(data), group=new THREE.Group();
  group.name='KMKC independently reviewed ground scenery (not navigation)';
  for(const r of records){
    const pts=r.ring.slice(0,-1).map(([lon,lat])=>geo.toMeters(lat,lon));
    const y=r.elevationM-base+.18;
    if(r.kind==='hangar'){
      // Existing city building layer owns building volume: use a footprint outline to avoid duplicates.
      const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(p.x,y,p.z)));
      const line=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:0x8ca6b9}));line.name='Reviewed hangar footprint';group.add(line);
    }else{
      const shape=new THREE.Shape(pts.map(p=>new THREE.Vector2(p.x,-p.z)));
      const g=new THREE.ShapeGeometry(shape);g.rotateX(-Math.PI/2);
      const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x55595c,roughness:.93,side:THREE.DoubleSide}));
      m.position.y=y;m.name='Reviewed '+r.kind;group.add(m);
    }
  }
  scene.add(group);return {group,counts:{taxiway:records.filter(r=>r.kind==='taxiway').length,apron:records.filter(r=>r.kind==='apron').length,hangar:records.filter(r=>r.kind==='hangar').length}};
}
export async function loadGroundPack(scene,geo,base,fetcher=fetch){
  const res=await fetcher(new URL('./kmkc-ground-data.json',import.meta.url),{signal:AbortSignal.timeout(7000)});
  if(!res.ok)throw Error('ground pack unavailable');
  const raw=await res.text();if(raw.length>2e6)throw Error('oversize ground pack');
  return renderGroundPack(scene,geo,base,JSON.parse(raw));
}
