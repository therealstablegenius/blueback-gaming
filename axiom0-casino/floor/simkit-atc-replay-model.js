// Original abstract classroom board. All samples are invented and dimensionless.
// No operational rules, clearances, geographic locations, or external data.
export const LAST=6;
const amber=[[-19,-8],[-12,-8],[-5,-6],[2,-3],[8,1],[14,5],[19,9]];
const azure=[[18,10],[12,7],[6,4],[0,1],[-6,-2],[-12,-5],[-18,-8]];
export const SCENARIOS=Object.freeze([
 {id:'complete',label:'Complete record',description:'Compare the two fictional sample records.'},
 {id:'gap',label:'Missing samples',description:'Azure has no record at samples 3 and 4.'},
 {id:'conflict',label:'Disagreeing note',description:'At sample 4, a written note disagrees with the marker record.'}
]);
const clamp=t=>Math.min(LAST,Math.max(0,Number.isFinite(t)?t:0));
function sample(id,step,track){
 if(id==='gap'&&track==='azure'&&(step===2||step===3))return null;
 return [...(track==='amber'?amber:azure)[step]];
}
export function getFrame(id,t){
 if(!SCENARIOS.some(s=>s.id===id))throw new RangeError('unknown scene');
 const step=Math.round(clamp(t));
 return {step,amber:sample(id,step,'amber'),azure:sample(id,step,'azure'),
 note:id==='conflict'&&step===3?'Written note: Azure not recorded. Marker record: Azure present. Evidence disagrees.':null};
}
export function replayFrame(id,t,{reduced=false}={}){
 const value=clamp(t),a=getFrame(id,Math.floor(value)),b=getFrame(id,Math.ceil(value)),f=value-a.step;
 if(reduced||!f)return getFrame(id,Math.round(value));
 const lerp=(p,q)=>p&&q?p.map((n,i)=>n+(q[i]-n)*f):null;
 return {step:a.step,amber:lerp(a.amber,b.amber),azure:lerp(a.azure,b.azure),note:a.note};
}
export function history(id,t,track){
 const paths=[];let segment=[];
 for(let i=0;i<=Math.floor(clamp(t));i++){
  const p=getFrame(id,i)[track];
  if(p)segment.push(p);
  else if(segment.length){paths.push(segment);segment=[];}
 }
 if(segment.length)paths.push(segment);
 return paths;
}
export function cameraPose(THREE,view,aspect){
 if(!['overview','oblique'].includes(view)||!Number.isFinite(aspect)||aspect<=0)throw new RangeError('camera');
 const h=49*Math.max(1,1.4/aspect),w=h*aspect;
 return {left:-w/2,right:w/2,top:h/2,bottom:-h/2,position:new THREE.Vector3(...(view==='overview'?[0,60,0.01]:[34,45,40])),target:new THREE.Vector3(0,0,0)};
}
export function createReplayScene(THREE,solo,{low=false}={}){
 const root=new THREE.Group(), materials=new Set(), geometries=new Set();
 const mat=(c,roughness=.8,metalness=.1)=>{const m=new THREE.MeshStandardMaterial({color:c,roughness,metalness});materials.add(m);return m;};
 const mesh=(g,m,x=0,y=0,z=0)=>{geometries.add(g);const o=new THREE.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;};
 const board=mesh(new THREE.BoxGeometry(52,.35,38),mat(0x102c3b),0,-.2);board.receiveShadow=true;
 const border=mat(0x465b68),line=mat(0x294555);
 for(let x=-24;x<=24;x+=4)mesh(new THREE.BoxGeometry(.085,.025,36),line,x,.03);
 for(let z=-16;z<=16;z+=4)mesh(new THREE.BoxGeometry(50,.025,.085),line,0,.03,z);
 for(const z of [-19,19])mesh(new THREE.BoxGeometry(52,.14,.24),border,0,.03,z);
 for(const x of [-26,26])mesh(new THREE.BoxGeometry(.24,.14,38),border,x,.03);
 const models={},trails={},colors={amber:0xffb54b,azure:0x49d8ed};
 for(const track of ['amber','azure']){
  const group=new THREE.Group(),plane=solo('plane',colors[track],{detail:!low,shadow:false});
  plane.scale.setScalar(.48);plane.position.y=.14;plane.rotation.y=track==='amber'?Math.PI/2:-Math.PI/2;
  plane.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material))if(!m.userData.keep)materials.add(m);o.onBeforeRender=()=>{};o.castShadow=!low;}});
  const ringG=new THREE.RingGeometry(2.55,2.76,track==='amber'?4:32);geometries.add(ringG);
  const ringM=new THREE.MeshBasicMaterial({color:colors[track],side:THREE.DoubleSide});materials.add(ringM);
  const ring=new THREE.Mesh(ringG,ringM);ring.rotation.x=-Math.PI/2;ring.position.y=.07;
  group.add(ring,plane);root.add(group);models[track]=group;
  trails[track]=[];
  for(let i=0;i<LAST;i++){
   const g=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));geometries.add(g);
   const m=new THREE.LineBasicMaterial({color:colors[track],transparent:true,opacity:.65});materials.add(m);
   const path=new THREE.Line(g,m);path.frustumCulled=false;path.visible=false;root.add(path);trails[track].push(path);
  }
 }
 let disposed=false;
 function set(id,t,options){
  if(disposed)return null;
  const frame=replayFrame(id,t,options);
  for(const track of ['amber','azure']){
   const p=frame[track], model=models[track];model.visible=!!p;if(p)model.position.set(p[0],0,p[1]);
   const segments=history(id,t,track).flatMap(path=>path.slice(1).map((q,i)=>[path[i],q]));
   trails[track].forEach((o,i)=>{const seg=segments[i];o.visible=!!seg;if(seg){const a=o.geometry.attributes.position;a.setXYZ(0,seg[0][0],.1,seg[0][1]);a.setXYZ(1,seg[1][0],.1,seg[1][1]);a.needsUpdate=true;}});
  }
  return frame;
 }
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();}
 set('complete',0);return {root,models,trails,set,dispose};
}
