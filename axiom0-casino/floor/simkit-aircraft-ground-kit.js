// SimKit fixed-wing classroom equipment only. References the original motor-pool.js
// solo('plane') mesh; no OEM model, aircraft operating procedure, or live-tracking input.
export const CLASSROOM_WHEELS = Object.freeze([
  Object.freeze({name:'left-main',x:-1.24,y:.21,z:.1,r:.21,width:.15}),
  Object.freeze({name:'right-main',x:1.24,y:.21,z:.1,r:.21,width:.15}),
  Object.freeze({name:'nose',x:0,y:.19,z:3.1,r:.19,width:.13}),
]);
const finite = n => typeof n==='number'&&Number.isFinite(n);
// Tangent to the simplified circular tire in the yz plane, with a 2mm display gap.
// This is a visual fit to Blueback's mesh, not an equipment sizing specification.
export function visualChockProfile(radius) {
  if(!finite(radius)||radius<.1||radius>.5)throw new RangeError('invalid visual radius');
  const y=radius*.32,z=Math.sqrt(2*radius*y-y*y);
  const slope=(radius-y)/z,base=z-slope*y+.002;
  const height=radius*.52,top=base+slope*height;
  return {base,top,height,outer:top+radius*.44};
}
// THREE is injected by the host to preserve a single renderer/library instance.
// All visible meshes are stationary; no collision, force, controls, audio, or telemetry.
export function createClassroomGroundKit(THREE) {
  const root=new THREE.Group();root.name='SimKit fictional classroom ground equipment';
  root.visible=false;
  const geometries=new Set(),materials=new Set(),chocks=[];
  const makeMat=options=>{const m=new THREE.MeshStandardMaterial(options);materials.add(m);return m;};
  const rubber=makeMat({color:0x282c30,roughness:.94,metalness:0});
  const cap=makeMat({color:0xf9b536,roughness:.66,metalness:.05});
  const handle=makeMat({color:0x656b71,roughness:.38,metalness:.75});
  function mesh(geo,mat,parent,x,y,z){
    geometries.add(geo);const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
  }
  function wedge(w,p){
    const h=w/2, a=[[-h,0,p.base],[-h,p.height,p.top],[-h,p.height,p.outer],[-h,0,p.outer],[h,0,p.base],[h,p.height,p.top],[h,p.height,p.outer],[h,0,p.outer]];
    const tri=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(tri.flatMap(t=>t.flatMap(i=>a[i])),3));g.computeVertexNormals();g.computeBoundingBox();return g;
  }
  for(const w of CLASSROOM_WHEELS){
    const p=visualChockProfile(w.r),width=w.width+.065;
    const g=wedge(width,p),end=new THREE.BoxGeometry(width*.78,.012,.014),
      grip=new THREE.BoxGeometry(width*.38,.018,.035);
    for(const sign of [-1,1]){
      const pivot=new THREE.Group();pivot.name=w.name+(sign<0?'-aft':'-fore');pivot.position.set(w.x,0,w.z);pivot.rotation.y=sign<0?Math.PI:0;root.add(pivot);
      mesh(g,rubber,pivot,0,0,0);
      mesh(end,cap,pivot,0,p.height+.006,p.outer-.025);
      mesh(grip,handle,pivot,0,p.height+.009,p.outer-.059);
      chocks.push(pivot);
    }
  }
  let disposed=false;
  return {
    object:root,
    setClassroomActive(active){if(!disposed)root.visible=active===true;},
    dispose(){if(disposed)return;disposed=true;root.removeFromParent();root.clear();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();},
  };
}
