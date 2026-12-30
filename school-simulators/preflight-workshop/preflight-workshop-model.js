import {R,TARGET_R,WHEEL_R,HALF_TRACK,EMITTER,REFLECTOR_SIZE,REFLECTOR_Z,REFLECTOR_DEPTH,STATIONS,target,pose,emitter} from './preflight-workshop-core.js';
export function createWorkshop(THREE,makePlane){
 const root=new THREE.Group(),cart=new THREE.Group();root.add(cart);
 const mat=(color,metalness=.15,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const dark=mat(0x1d2930),steel=mat(0x889ba4,.75,.28),yellow=mat(0xdfa72a,.3,.42),rubber=mat(0x15191c,.01,.95),white=mat(0xe1e7dc,.15,.6),teal=mat(0x10a7b7,.4,.35);
 function box(parent,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);parent.add(o);return o}
 function cyl(parent,r,h,x,y,z,m,axis='y'){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),m);o.position.set(x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;parent.add(o);return o}
 const plane=makePlane('plane',0x2871ad,{detail:true,shadow:false});root.add(plane);
 plane.traverse(m=>{if(m.isInstancedMesh)m.onBeforeRender=()=>{}});
 box(cart,.97,.16,1.42,0,.29,0,dark);box(cart,.86,.25,1.25,0,.49,0,yellow);
 box(cart,.7,.07,1.1,0,.65,0,steel);box(cart,.22,.18,.24,0,.72,0,steel);
 const slide=new THREE.Group();cart.add(slide);box(slide,.13,1.85,.14,0,-.93,0,steel);
 // nested-looking mast with the moving head and piston; the shaft remains above the floor.
 const aim=new THREE.Group();slide.add(aim);
 const head=box(aim,.28,.18,.25,EMITTER-.14,0,0,teal);
 box(aim,.12,.035,.11,EMITTER-.17,.105,0,white);
 cyl(aim,.052,.045,EMITTER-.0225,0,0,white,'x');
 const wheels=[];
 for(const x of [-HALF_TRACK,HALF_TRACK]){
   const hub=new THREE.Group();hub.position.set(x,WHEEL_R,0);cart.add(hub);wheels.push(hub);
   cyl(hub,WHEEL_R,.13,0,0,0,rubber,'x');cyl(hub,.112,.145,0,0,0,steel,'x');
   for(let i=0;i<6;i++){const a=i*Math.PI/3;box(hub,.16,.025,.055,0,.094*Math.cos(a),.094*Math.sin(a),dark).rotation.x=a;}
 }
 // Two static rounded skids visibly support the indexed trainer, not simulated caster dynamics.
 for(const z of [-.55,.55]){box(cart,.38,.09,.11,0,.045,z,dark);}
 const ring=new THREE.Mesh(new THREE.RingGeometry(R-.035,R+.035,96),new THREE.MeshBasicMaterial({color:0x438e92,side:THREE.DoubleSide}));
 ring.rotation.x=-Math.PI/2;ring.position.y=.012;root.add(ring);
 const markers=[];
 for(const st of STATIONS){
   const t=target(st),g=new THREE.Group();g.position.set(t.x,0,t.z);g.rotation.y=st.index*Math.PI/12;root.add(g);
   box(g,.72,.06,.5,0,.03,0,dark);
   const postDepth=.055,boardDepth=.035;
   // The original post seats against the backing board rear, not in front of the finite reflector.
   box(g,postDepth,st.height,postDepth,0,st.height/2,-boardDepth-postDepth/2,steel);
   if(st.present){box(g,.42,.42,boardDepth,0,st.height,-boardDepth/2,white);box(g,.28,.28,.006,0,st.height,.003,teal);box(g,REFLECTOR_SIZE,REFLECTOR_SIZE,REFLECTOR_DEPTH,0,st.height,REFLECTOR_Z,white);}
   const a=st.index*Math.PI/12;markers.push(box(root,.65,.012,.65,R*Math.sin(a),.025,R*Math.cos(a),yellow));
 }
 const beamGeo=new THREE.BufferGeometry();beamGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));
 const beam=new THREE.Line(beamGeo,new THREE.LineBasicMaterial({color:0x52faff}));beam.frustumCulled=false;root.add(beam);
 function update(s){const p=pose(s);cart.position.set(p.x,0,p.z);cart.rotation.y=p.yaw;
   slide.position.y=p.height;aim.rotation.y=p.aim; // visible shaft length follows height while floor remains clear
   slide.children[0].scale.y=Math.max(.05,p.height-.65)/1.85;
   slide.children[0].position.y=-(p.height-.65)/2;
   wheels[0].rotation.x=p.outer;wheels[1].rotation.x=p.inner;
   beam.visible=s.result?.kind==='measured';
   if(beam.visible){const a=emitter(s),b=s.result.hit;const pos=beamGeo.attributes.position;pos.setXYZ(0,a.x,a.y,a.z);pos.setXYZ(1,b.x,b.y,b.z);pos.needsUpdate=true;}
   root.updateMatrixWorld(true);
 }
 function dispose(){const gs=new Set(),ms=new Set();root.traverse(o=>{if(o.geometry)gs.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:[o.material]))if(m&&!m.userData?.keep)ms.add(m);if(o.isInstancedMesh)o.dispose()});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.removeFromParent();}
 root.traverse(o=>{if(o.isMesh&&o!==ring){o.castShadow=true;o.receiveShadow=true;}});
 return {root,plane,cart,slide,aim,head,wheels,beam,markers,update,dispose};
}
