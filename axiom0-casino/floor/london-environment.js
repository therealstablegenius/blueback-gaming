/** Original Blueback London kit. Optional visual layer, no collision, rules or gameplay state changes. */
import * as THREE from './three.module.js';
import { GLTFLoader } from './gltf.js';
const ROOT = new URL('./london3d/', import.meta.url);
const M = new THREE.Matrix4();
const ids = ['georgian_terrace','stone_civic_house','victorian_shopfront'];
const materialId = { brick:'georgian_bay', stone:'limestone_bay', glass:'limestone_bay' };
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const textureCache = new Map();

export async function installLondonEnvironment(atlas, { low=false, wet=false }={}) {
  const size=low?256:512, manager=new THREE.LoadingManager();
  manager.setURLModifier(url => url.replace(/-512\.jpg$/, '-'+size+'.jpg'));
  const loader=new GLTFLoader(manager), textures=new THREE.TextureLoader(manager);
  const group=new THREE.Group(); group.name='london-original-environment';
  group.userData={quality:low?'low':'high', status:'loading', models:0, buildings:0};
  const models=new Map(), emissive=new Set(), swaps=[];
  const tex=(id,kind)=>{
    const url=new URL('textures/'+id+'-'+kind+'-'+size+'.jpg',ROOT).href;
    if(!textureCache.has(url))textureCache.set(url,textures.loadAsync(url).then(t=>{
      t.colorSpace=kind==='basecolor'||kind==='emissive'?THREE.SRGBColorSpace:THREE.NoColorSpace;
      t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=low?2:4;return t;
    }).catch(()=>{textureCache.delete(url);return null;}));
    return textureCache.get(url);
  };
  const load=(id,lod)=>{
    const key=id+'_lod'+lod;
    if(!models.has(key))models.set(key,(async()=>{
      if(typeof DecompressionStream==='undefined')return null;
      const res=await fetch(new URL('models/'+key+'.glb.gz',ROOT),{signal:AbortSignal.timeout(18000)});
      if(!res.ok||!res.body)throw Error('Missing '+key);
      const raw=await res.arrayBuffer();
      const buffer=new Uint8Array(raw)[0]===0x1f?await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():raw;
      const result=await loader.parseAsync(buffer,new URL('models/',ROOT).href);
      const model=result.scene;model.name=key;model.updateMatrixWorld(true);
      model.traverse(o=>{if(o.isMesh){
        o.castShadow=false;o.receiveShadow=true;
        if(o.material.emissiveMap||o.material.emissive?.getHex()>0)emissive.add(o.material);
        if(low){o.material.normalMap=null;o.material.needsUpdate=true;}
      }});
      group.userData.models++;
      return {model,box:new THREE.Box3().setFromObject(model)};
    })().catch(err=>{console.warn('[London environment]',key,err.message);return null;}));
    return models.get(key);
  };
  async function surface(id,mat,repeat,roughness,normal) {
    const [color,r,n]=await Promise.all([tex(id,'basecolor'),tex(id,'roughness'),low?null:tex(id,'normal')]);
    if(!color||!r)return;
    const tiled=t=>{const c=t.clone();c.repeat.set(repeat,repeat);c.needsUpdate=true;return c;};
    // Use the existing authored UVs for the street. Other cities retain the shared kit shader.
    const mapped=new THREE.MeshStandardMaterial({map:tiled(color),roughnessMap:tiled(r),roughness,metalness:0});
    if(n){mapped.normalMap=tiled(n);mapped.normalScale.setScalar(normal);}
    for(const o of atlas.worldGroup.children)if(o.isMesh&&o.material===mat){
      if(id==='granite_setts'){
        const a=o.geometry.attributes.uv,p=o.geometry.attributes.position;
        for(let i=0;i<a.count;i++)a.setXY(i,p.getX(i)/2,p.getZ(i)/2);
        a.needsUpdate=true;
      }
      o.material=mapped;
    }
  }
  const facadeMaterials=new Map();
  async function facade(id){
    if(!facadeMaterials.has(id))facadeMaterials.set(id,(async()=>{
      const [base,glow]=await Promise.all([tex(id,'basecolor'),tex(id,'emissive')]);
      if(!base||!glow)return null;
      const mat=new THREE.MeshLambertMaterial({map:base,emissive:0xffffff,emissiveMap:glow,emissiveIntensity:.45});
      // The authored atlas is a six-metre, three-storey bay. A fixed UV
      // repeat stretches windows into giant panes on taller/wider blocks.
      // Derive whole-bay repeats from each existing instance's metric scale.
      // Vertex-only: same geometry, textures, material model and draw batches.
      mat.onBeforeCompile=shader=>{
        shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
          #ifdef USE_INSTANCING
          if (abs(normal.y)<0.5) {
            float facadeWidth=abs(normal.x)>0.5 ? length(instanceMatrix[2].xyz) : length(instanceMatrix[0].xyz);
            float facadeHeight=length(instanceMatrix[1].xyz);
            vec2 bays=max(vec2(1.0),floor(vec2(facadeWidth/6.0,facadeHeight/10.2)+0.5));
            #ifdef USE_MAP
            vMapUv *= bays;
            #endif
            #ifdef USE_EMISSIVEMAP
            vEmissiveMapUv *= bays;
            #endif
          }
          #endif`);
      };
      mat.customProgramCacheKey=()=> 'london-facade-metric-bays-v1';
      emissive.add(mat);return mat;
    })());
    return facadeMaterials.get(id);
  }
  const home=atlas._waypoints[0].worldPos;
  // Map assets load incrementally. No base material is removed until its replacement exists.
  await Promise.all([surface('rain_dark_asphalt',atlas.mats.asphalt,4,wet ? .65 : 1,.6),surface('granite_setts',atlas.mats.sidewalk,1,1,.65),
    ...(atlas.londonBlockBatches||[]).map(async batch=>{
      const mat=await facade(materialId[batch.key]);if(!mat)return;
      // UV-only modification on cloned geometry: no window patterns on roof/ground.
      const g=batch.mesh.geometry.clone(),a=g.attributes.uv,n=g.attributes.normal;
      for(let i=0;i<a.count;i++){
        if(Math.abs(n.getY(i))>.5)a.setXY(i,.02,.02);
      }
      a.needsUpdate=true;batch.mesh.geometry=g;batch.mesh.material=mat;
    })]);
  atlas.worldGroup.add(group);
  // Select a limited number of existing blocks near Covent Garden; keep their exact physics AABBs.
  // Original OSM polygons are never replaced by these approximate modules.
  const nearby=(atlas.londonBlockBatches||[]).flatMap(batch=>batch.list.map((b,i)=>({b,i,batch})))
    .filter(x=>x.b.h>=7&&x.b.h<=20&&distance(x.b,home)<180)
    .sort((a,b)=>distance(a.b,home)-distance(b.b,home)).slice(0,3);
  function normalize(asset,b,front=0,detail=null) {
    const node=new THREE.Group();node.position.set(b.x,0,b.z);node.rotation.y=front;
    const rows=front%Math.PI===0?b.w:b.d, depth=front%Math.PI===0?b.d:b.w;
    const count=3, w=rows/count;
    for(let j=0;j<count;j++){
      const source=j===1&&detail?detail:asset;
      const bb=source.box, dd=bb.getSize(new THREE.Vector3()),cc=bb.getCenter(new THREE.Vector3());
      const child=source.model.clone(true);
      child.scale.set(w/dd.x,b.h/dd.y,depth/dd.z);
      child.position.set((j-(count-1)/2)*w-cc.x*child.scale.x,-bb.min.y*child.scale.y,-cc.z*child.scale.z);
      node.add(child);
    }
    return node;
  }
  const chooseFront=b=>Math.abs(home.z-b.z)>=Math.abs(home.x-b.x)?(home.z>b.z?0:Math.PI):(home.x>b.x?Math.PI/2:-Math.PI/2);
  // Start with the baked LOD1 modules; high-detail clamped to one near block on high quality.
  for(let j=0;j<nearby.length;j++){
    const {b,i,batch}=nearby[j],id=ids[j],far=await load(id,1);if(!far)continue;
    const front=chooseFront(b),node=normalize(far,b,front);
    // Preserve the original AABB occupied by the visible building instead of adding a new obstruction.
    node.name='london-block-'+id;
    batch.mesh.getMatrixAt(i,M);
    const original=M.clone();
    M.makeScale(0,0,0);M.setPosition(b.x,0,b.z);batch.mesh.setMatrixAt(i,M);batch.mesh.instanceMatrix.needsUpdate=true;
    group.add(node);swaps.push({b,id,front,node,far,near:null,active:false,loading:false,original});group.userData.buildings++;
  }
  // Existing sidewalks: original world geometry and path remain; only fit one 6 m kerb section on each side near spawn.
  // The visual road module sits within existing road/sidewalk and its top is bounded by original curb height.
  const road=atlas.roadSegments.filter(r=>r.arterial&&Math.hypot(r.x2-r.x1,r.z2-r.z1)>18)
    .map(r=>{const dx=r.x2-r.x1,dz=r.z2-r.z1,len=Math.hypot(dx,dz),t=Math.max(8/len,Math.min(1-8/len,((home.x-r.x1)*dx+(home.z-r.z1)*dz)/(len*len)));
      return{r,x:r.x1+t*dx,z:r.z1+t*dz,dx:dx/len,dz:dz/len};})
    .sort((a,b)=>distance(a,home)-distance(b,home))[0];
  // These are decorative, non-colliding props placed at the outer walkway edge, away from the central travel lane.
  if(road&&distance(road,home)<200){
    const {r,x,z,dx,dz}=road,px=-dz,pz=dx,angle=Math.atan2(-dz,dx);
    const at=(along,off)=>({x:x+dx*along+px*off,z:z+dz*along+pz*off});
    for(const [id,along,off,yaw] of [
      ['cast_iron_lantern',-7,r.width/2+2.7,angle],
      ['oak_park_bench',0,r.width/2+2.7,angle+Math.PI],
      ['iron_railing_3m',5,r.width/2+2.85,angle],
      ['cast_iron_bollard',9,r.width/2+2.85,angle],
      ['wet_street_kerb_module',-1,-r.width/2,angle+Math.PI]
    ]){
      const p=at(along,off);
      const a=await load(id,low?1:0);if(!a)continue;
      const prop=a.model.clone(true);
      prop.name='london-prop-'+id;prop.rotation.y=yaw;prop.position.set(p.x,id==='wet_street_kerb_module'?-.02:.16,p.z);
      if(id==='wet_street_kerb_module')prop.scale.y=.5;
      group.add(prop);
    }
  }
  group.userData.status='ready';
  let last=-Infinity;
  const tick=(camera, night)=>{
    for(const m of emissive)m.emissiveIntensity=(m.emissiveMap ? .65 : 1.2)*night;
    if(low||performance.now()-last<400)return;last=performance.now();
    const closest=swaps.slice().sort((a,b)=>distance(a.b,camera.position)-distance(b.b,camera.position))[0];
    for(const s of swaps){
      const want=s===closest&&distance(s.b,camera.position)<60;
      if(want&&!s.near&&!s.loading){
        s.loading=true;load(s.id,0).then(asset=>{s.near=asset;s.loading=false;if(!asset)s.loading=true;});
      }
      if(want&&s.near&&!s.active){const n=normalize(s.far,s.b,s.front,s.near);n.name=s.node.name+'-hero';group.remove(s.node);group.add(n);s.node=n;s.active=true;}
      if(!want&&s.active){const n=normalize(s.far,s.b,s.front);n.name='london-block-'+s.id;group.remove(s.node);group.add(n);s.node=n;s.active=false;}
    }
  };
  return {group,tick};
}
