// Original Blueback classroom evidence overlays; existing aircraft geometry is injected.
// No operational aircraft procedures, motion, clearances, flight or fault diagnosis.
export const REGIONS=Object.freeze([
 {id:'overview',label:'Whole aircraft',target:[0,1.2,0],direction:[-.85,.52,1],distance:15.8,note:'Observe the stationary generic high-wing exhibit. Choose an exterior region to compare fictional teaching tags.'},
 {id:'wing',label:'Wing exhibit',target:[2.75,2.15,.45],direction:[1,.55,.85],distance:6.8,anchor:[3.3,2.85,.65],sample:1,note:'Compare the raised dot pattern on the teaching tag beside the wing. The tag is separate from the aircraft and says nothing about its condition.'},
 {id:'tail',label:'Tail exhibit',target:[0,1.95,-3.8],direction:[1,.52,-1],distance:5.6,anchor:[.95,2.75,-4.15],sample:2,note:'Compare the raised dot pattern on the tail teaching tag. A matching label is only a matching example, not proof of safety.'},
 {id:'gear',label:'Wheel exhibit',target:[1.25,.55,.15],direction:[1,.25,.7],distance:4.4,anchor:[1.9,.90,.2],sample:1,note:'Compare the classroom tag beside the stationary wheel. Record what is shown, not what you infer about equipment.'},
 {id:'nose',label:'Nose exhibit',target:[0,1.35,3.25],direction:[-.8,.37,1],distance:5.3,anchor:[-1.20,1.85,3.45],sample:null,note:'One fictional sample has no tag. Missing evidence is not evidence of a matching condition. The propeller remains stationary.'}
].map(r=>Object.freeze({...r,target:Object.freeze(r.target),direction:Object.freeze(r.direction),...(r.anchor?{anchor:Object.freeze(r.anchor)}:{})})));
const get=id=>REGIONS.find(r=>r.id===id);
export function observation(id,mode){
 const r=get(id);
 if(!r||!['reference','sample'].includes(mode))return null;
 const dots=r.id==='overview'?null:mode==='reference'?2:r.sample;
 return {region:r.id,mode,dots,description:r.id==='overview'?'No tag selected.':dots===null?'Sample tag unavailable.':dots===1?'One raised dot on this fictional teaching tag.':'Two raised dots on this fictional teaching tag.'};
}
export function cameraPose(THREE,id,aspect){
 const r=get(id);if(!r||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid camera profile');
 const target=new THREE.Vector3(...r.target),d=new THREE.Vector3(...r.direction).normalize();
 const distance=r.distance*Math.max(1,1.40/aspect);
 return {target,position:target.clone().addScaledVector(d,distance)};
}
export const smoothStep=t=>{const n=Math.max(0,Math.min(1,t));return n*n*(3-2*n);};
export function createPreflightView(THREE,makePlane,{low=false}={}){
 const root=new THREE.Group();root.name='SimKit stationary high-wing classroom';
 const plane=makePlane('plane',0x2871ad,{detail:!low,shadow:false});root.add(plane);
 // The host instance is stationary; no normal game camera, wheel, prop or physics loop.
 plane.traverse(m=>{if(m.isInstancedMesh)m.onBeforeRender=()=>{};});
 const tag=new THREE.Group();tag.name='Fictional observation tag (not aircraft equipment)';root.add(tag);
 const ownedGeometry=new Set(),ownedMaterials=new Set();
 function material(color,roughness,metalness){const m=new THREE.MeshStandardMaterial({color,roughness,metalness});ownedMaterials.add(m);return m;}
 const frameMat=material(0x1a3545,.36,.25), insetMat=material(0x10202b,.65,.03), dotMat=material(0xffcc62,.30,.14), borderMat=material(0x9de4ea,.44,.16);
 function mesh(g,m,x,y,z){ownedGeometry.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);tag.add(o);return o;}
 mesh(new THREE.BoxGeometry(.82,.53,.055),frameMat,0,0,0);
 mesh(new THREE.BoxGeometry(.72,.43,.035),insetMat,0,0,.043);
 mesh(new THREE.BoxGeometry(.72,.035,.045),borderMat,0,.198,.055);
 const makeDot=x=>{const g=new THREE.CylinderGeometry(.081,.081,.045,low?12:24);g.rotateX(Math.PI/2);return mesh(g,dotMat,x,-.04,.077);};
 const dots=[makeDot(-.16),makeDot(.16)];
 let state={id:'overview',mode:'reference'},disposed=false;
 function set(id,mode){
  const v=observation(id,mode);if(!v||disposed)return false;
  const r=get(id);state={id,mode};tag.visible=v.dots!==null;
  if(r.anchor)tag.position.set(...r.anchor);
  dots.forEach((m,i)=>m.visible=v.dots!==null&&i<v.dots);
  return true;
 }
 function face(camera){if(tag.visible&&!disposed)tag.quaternion.copy(camera.quaternion);}
 function dispose(){
  if(disposed)return;disposed=true;
  plane.traverse(o=>{if(!o.isMesh)return;if(o.isInstancedMesh)o.dispose();
   o.geometry?.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])if(m&&!m.userData?.keep)m.dispose();
  });
  for(const g of ownedGeometry)g.dispose();for(const m of ownedMaterials)m.dispose();
  root.removeFromParent();root.clear();
 }
 set(state.id,state.mode);
 return {root,plane,tag,dots,set,face,dispose,get state(){return {...state};}};
}
