// Original stationary fictional classroom exhibit, not a real engine or procedure.
export const ZONES=Object.freeze([
 {id:'shell',label:'Outer housing',note:'Describe the surface and mark what is uncertain.'},
 {id:'front',label:'Front display',note:'Compare the visible shape with the fictional classroom record.'},
 {id:'core',label:'Core display',note:'Separate what you can see from what you infer.'},
 {id:'record',label:'Record plate',note:'Check whether the sample label matches the record before drawing a conclusion.'}
]);
export function engineWorkshopView(THREE,{low=false}={}){
 const root=new THREE.Group();root.name='Fictional indexed teaching exhibit';
 const fan=new THREE.Group(),core=new THREE.Group();fan.name='Fan spool';core.name='Core spool';root.add(fan,core);
 const gs=new Set(),ms=new Set(),regions=new Map(ZONES.map(z=>[z.id,[]]));
 const mat=(color,metalness,roughness)=>{const m=new THREE.MeshStandardMaterial({color,metalness,roughness});ms.add(m);return m;};
 const nickel=mat(0xadb9c6,.91,.31),steel=mat(0x55616a,.84,.48),dark=mat(0x243138,.76,.49),silver=mat(0xdce3e7,.82,.25),copper=mat(0x9f6d43,.72,.45),blue=mat(0x176b89,.38,.5),rubber=mat(0x1e252b,.05,.84),paint=mat(0xa6bec2,.15,.44),plate=mat(0x122a3c,.42,.45);
 const selected=mat(0x29d6e0,.35,.42);selected.emissive.setHex(0x123d47);
 const own=g=>{gs.add(g);return g;};
 const tag=(m,z)=>{if(z){m.userData.zone=z;m.userData.original=m.material;regions.get(z).push(m);}return m;};
 const mesh=(g,m,x,y,z,zone)=>{const o=tag(new THREE.Mesh(own(g),m),zone);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;root.add(o);return o;};
 const N=low?24:48;
 const axial=(g,m,x,y,z,zone)=>{const o=mesh(g,m,x,y,z,zone);o.rotation.z=-Math.PI/2;return o;};
 const ring=(x,r,t,m,zone)=>{const o=mesh(new THREE.TorusGeometry(r,t,low?6:10,N),m,x,0,0,zone);o.rotation.y=Math.PI/2;return o;};
 // Partial shell with classroom cutaway opening. Artistic units.
 axial(new THREE.CylinderGeometry(.88,.77,2.65,N,1,true,1.30,Math.PI*1.33),paint,0,0,0,'shell');
 axial(new THREE.CylinderGeometry(.70,.47,.88,N,1,true,1.30,Math.PI*1.33),steel,1.61,0,0,'shell');
 ring(-1.35,.79,.085,nickel,'shell');ring(-.96,.85,.048,steel,'shell');ring(.60,.83,.045,steel,'shell');ring(1.30,.72,.065,nickel,'shell');ring(2.04,.47,.038,steel,'shell');
 axial(new THREE.CylinderGeometry(.69,.69,.13,N),dark,-1.28,0,0,'front');
 const nose=axial(new THREE.ConeGeometry(.19,.30,N),silver,-1.43,0,0,'front');nose.rotation.z=Math.PI/2;fan.add(nose);
 const bladeGeo=own(new THREE.BoxGeometry(.10,.46,.075)),dummy=new THREE.Object3D();
 const blades=tag(new THREE.InstancedMesh(bladeGeo,nickel,low?12:20),'front');
 for(let i=0;i<blades.count;i++){const a=i/blades.count*Math.PI*2;dummy.position.set(-1.39,.42*Math.cos(a),.42*Math.sin(a));dummy.rotation.set(a+.20,0,.27);dummy.updateMatrix();blades.setMatrixAt(i,dummy.matrix);}
 blades.instanceMatrix.needsUpdate=true;blades.computeBoundingSphere();blades.castShadow=true;fan.add(blades);
 core.add(axial(new THREE.CylinderGeometry(.38,.24,2.54,N),steel,.18,0,0,'core'));
 for(let i=0;i<5;i++){const x=-.77+i*.38;core.add(axial(new THREE.CylinderGeometry(.49-i*.035,.49-i*.035,.12,N),i%2?nickel:copper,x,0,0,'core'));core.add(ring(x,.49-i*.035,.026,silver,'core'));}
 axial(new THREE.CylinderGeometry(.45,.26,.50,N),dark,1.62,0,0,'core');
 // Original orange/pale-blue teachable witness tabs on independently rotating spools.
 const amber=mat(0xf6ad39,.22,.42),cyan=mat(0x4de3ee,.2,.38),white=mat(0xf6f4e5,.08,.65);
 amber.emissive.setHex(0xb76a10);amber.emissiveIntensity=.45;cyan.emissive.setHex(0x008b9c);cyan.emissiveIntensity=.65;
 fan.add(mesh(new THREE.BoxGeometry(.10,.16,.075),amber,-1.50,.56,0));
 for(const x of [-.77,-.01,.75])core.add(mesh(new THREE.BoxGeometry(.20,.15,.065),cyan,x,0,.50-((x+.77)/.38)*.035));
 const fanZero=mesh(new THREE.BoxGeometry(.12,.14,.045),white,-1.53,.79,0);
 const coreZero=mesh(new THREE.BoxGeometry(.13,.11,.055),white,-.01,0,.77);
 fanZero.name='Fixed fan reference';coreZero.name='Fixed core reference';
 // Independently indexed comparison dial, mounted outside the fictional shell.
 const gauge=new THREE.Group();gauge.name='Fixed comparison dial';gauge.position.set(1.31,1.04,.81);root.add(gauge);
 const onGauge=(g,material,x,y,z)=>{const o=mesh(g,material,x,y,z);gauge.add(o);return o;};
 const support=mesh(new THREE.BoxGeometry(.13,.32,.13),steel,1.31,.73,.66);support.rotation.x=.73;
 const mounting=onGauge(new THREE.BoxGeometry(.17,.15,.26),steel,0,-.24,-.09);
 mounting.name='Dial mounting bracket';
 const body=onGauge(new THREE.CylinderGeometry(.305,.305,.09,N),steel,0,0,0);body.rotation.x=Math.PI/2;
 const face=onGauge(new THREE.CylinderGeometry(.278,.278,.012,N),plate,0,0,.047);face.rotation.x=Math.PI/2;
 onGauge(new THREE.TorusGeometry(.285,.013,low?6:10,N),silver,0,0,.052);
 // 24 fixed index detents; larger marks each quarter-turn, one instanced draw.
 const ticks=new THREE.InstancedMesh(own(new THREE.BoxGeometry(.012,.025,.008)),white,24);
 const td=new THREE.Object3D();
 for(let k=0;k<24;k++){const a=k*Math.PI/12;td.position.set(.257*Math.sin(a),.257*Math.cos(a),.059);td.rotation.z=-a;td.scale.set(k%6===0?1.6:1,k%6===0?1.5:1,1);td.updateMatrix();ticks.setMatrixAt(k,td.matrix);}
 ticks.instanceMatrix.needsUpdate=true;ticks.computeBoundingSphere();gauge.add(ticks);
 // Two nonoverlapping concentric needles: cyan OUTER (core witness), amber INNER (synthetic reading).
 const coreDial=new THREE.Group(),indicatorDial=new THREE.Group();
 coreDial.name='Core witness dial needle';indicatorDial.name='Independent synthetic indicator needle';gauge.add(coreDial,indicatorDial);
 const outer=onGauge(new THREE.BoxGeometry(.023,.072,.016),cyan,0,.201,.067);coreDial.add(outer);
 const inner=onGauge(new THREE.BoxGeometry(.040,.082,.018),amber,0,.105,.067);indicatorDial.add(inner);
 const cap=onGauge(new THREE.SphereGeometry(.027,low?8:12,8),silver,0,0,.071);cap.scale.z=.45;
 // Stylized nonfunctional lines; no machinery or servicing simulation.
 for(let i=0;i<3;i++){const z=.40+i*.12;const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(-.72,.37,z),new THREE.Vector3(-.25,.42,z+.04),new THREE.Vector3(.54,.34,z),new THREE.Vector3(1.04,.20,z-.06)]);mesh(new THREE.TubeGeometry(curve,low?12:24,.025,low?5:8,false),i===1?copper:steel,0,0,0,'core');}
 const flange=own(new THREE.CylinderGeometry(.038,.038,.07,6)),bolts=new THREE.InstancedMesh(flange,silver,low?12:24);bolts.castShadow=true;
 for(let i=0;i<bolts.count;i++){const a=i/bolts.count*Math.PI*2;dummy.position.set(-1.43,.79*Math.cos(a),.79*Math.sin(a));dummy.rotation.set(0,0,Math.PI/2);dummy.updateMatrix();bolts.setMatrixAt(i,dummy.matrix);}bolts.instanceMatrix.needsUpdate=true;bolts.computeBoundingSphere();root.add(bolts);
 mesh(new THREE.BoxGeometry(.49,.24,.035),plate,.68,.45,.75,'record').rotation.x=-.30;
 mesh(new THREE.BoxGeometry(.31,.045,.043),silver,.68,.50,.76,'record').rotation.x=-.30;
 mesh(new THREE.BoxGeometry(.21,.028,.043),silver,.64,.40,.74,'record').rotation.x=-.30;
 // Fictional wheeled display stand; not a real service tool.
 for(const z of [-.49,.49]){mesh(new THREE.BoxGeometry(3.44,.13,.14),blue,.21,-1.10,z);for(const x of [-1.18,1.49]){mesh(new THREE.BoxGeometry(.12,.37,.13),blue,x,-.89,z);const w=mesh(new THREE.CylinderGeometry(.13,.13,.09,low?12:24),rubber,x,-1.22,z);w.rotation.x=Math.PI/2;}}
 for(const x of [-1.18,1.49])mesh(new THREE.BoxGeometry(.14,.13,1.12),blue,x,-1.10,0);
 let active=null,disposed=false;
 function select(id){if(disposed)return false;if(id!==null&&!regions.has(id))return false;for(const list of regions.values())for(const m of list)m.material=m.userData.original;active=id;if(id)for(const m of regions.get(id))m.material=selected;return true;}
 function dispose(){if(disposed)return;disposed=true;root.removeFromParent();for(const g of gs)g.dispose();for(const m of ms)m.dispose();root.clear();}
 function setAngles(f,c,i){if(disposed||![f,c,i].every(Number.isFinite))return false;fan.rotation.x=f;core.rotation.x=c;coreDial.rotation.z=-c;indicatorDial.rotation.z=-i;return true;}
 return {root,fan,core,fanZero,coreZero,gauge,coreDial,indicatorDial,outer,inner,ticks,setAngles,select,dispose,get active(){return active;},get disposed(){return disposed;}};
}
