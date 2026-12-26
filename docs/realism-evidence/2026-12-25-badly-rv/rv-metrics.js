// Executed in the actual source page, with the same native Three modules.
async () => {
 const {W}=Badly; const {THREE,LOW,STILL}=await import('./walk-kit.js');
 const N=await import('./noir-models.js');
 const hero=W.scene.children.flatMap(x=>x.children).find(x=>x.userData.roll&&x.userData.lamp);
 if(!hero) throw Error('no preview coach');
 const main=hero.children.find(x=>x.geometry?.type==='ExtrudeGeometry');
 const model=main.material instanceof Array ? N.chaseRV({lit:false}) : N.rv({lit:false});
 model.updateMatrixWorld(true);
 const body=model.children.find(x=>x.geometry?.type==='ExtrudeGeometry');
 const radii=[-2.7,2.1]; let rays=0,occupied=0;
 const rc=new THREE.Raycaster(), direction=new THREE.Vector3(-1,0,0);
 // Points conservatively within nominal 0.42m wheel envelope, raised
 // sufficiently to be in the coach flank rather than below its sill.
 for(const z of radii) for(let iy=0;iy<=13;iy++) for(let j=-20;j<=20;j++){
   const y=.56+iy*.02,dz=j*.02;
   if(Math.hypot(y-.42,dz)>.39)continue;
   for(const side of [-1,1]){
    rc.set(new THREE.Vector3(2*side,y,z+dz),direction.clone().multiplyScalar(side));
    rays++;
    if(rc.intersectObject(body).some(h=>Math.abs(h.point.x)>.8))occupied++;
   }
 }
 const wheels=model.children.filter(x=>x.isGroup&&Math.abs(x.position.y-.42)<1e-7);
 const wheelFloor=wheels.map(x=>new THREE.Box3().setFromObject(x).min.y);
 const before=wheels.map(x=>x.rotation.x);model.userData.roll(.42);const rotation=wheels.map((x,i)=>x.rotation.x-before[i]);
 const bbox=new THREE.Box3().setFromObject(model);let meshes=0,triangles=0,bytes=0;const textures=new Set();
 model.traverse(x=>{if(!x.isMesh)return;meshes++;const g=x.geometry;triangles+=(g.index?.count||g.attributes.position.count)/3;bytes+=Object.values(g.attributes).reduce((s,a)=>s+a.array.byteLength,0)+(g.index?.array.byteLength||0);for(const m of [x.material].flat())if(m)for(const k of ['map','roughnessMap'])if(m[k])textures.add(m[k]);});
 // Actual preview environment, matching vehicle-local camera and original lighting.
 W.hold=true;
 const camera=new THREE.PerspectiveCamera(LOW?54:48,innerWidth/innerHeight,.08,760);
 hero.updateMatrixWorld(true);
 camera.position.copy(hero.localToWorld(new THREE.Vector3(LOW?13:9.5,2.5,LOW?7:5.5)));
 camera.lookAt(hero.localToWorld(new THREE.Vector3(0,1.5,0)));
 W.renderer.render(W.scene,camera);
 const previewRender={...W.renderer.info.render};
 const image=W.renderer.domElement.toDataURL('image/jpeg',.85);
 W.hold=false;
 return {metric:{LOW,STILL,occupied,rays,meshes,triangles,bytes,wheelFloor,rotation,axles:wheels.map(w=>w.position.toArray()),bbox:[bbox.min.toArray(),bbox.max.toArray()],textures:[...textures].map(t=>({width:t.image.width,height:t.image.height,colorSpace:t.colorSpace})),lights:[model.userData.lamp.intensity,model.userData.lamp.distance,model.userData.lamp.angle],previewRender},image};
}
