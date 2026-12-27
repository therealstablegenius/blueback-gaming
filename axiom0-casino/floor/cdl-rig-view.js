import * as THREE from './three.module.js';
import {buildTractor,buildTrailer} from './i70-fleet.js';
import {rigLayout} from './cdl-training-core.js';

// Adapt the existing Blueback fleet triangles, not a replacement truck or remote model.
const paints={blue:0x1b4778,red:0xa93038,white:0xd6dce5};
const wheelTire=0x15191d,steel=0x788799,frameColor=0x27333d;
function geomAsset(data,paint,filter=()=>true,mapZ=z=>z){
 const p=[],n=[],c=[],color=new THREE.Color(paint);
 for(let k=0;k<data.position.length;k+=9){
  const z=(data.position[k+2]+data.position[k+5]+data.position[k+8])/3,y=(data.position[k+1]+data.position[k+4]+data.position[k+7])/3;
  if(!filter(z,y,k,data))continue;
  for(let j=k;j<k+9;j+=3){const tint=data.kind[j]||0;p.push(data.position[j],data.position[j+1],mapZ(data.position[j+2]));n.push(...data.normal.slice(j,j+3));c.push(data.color[j]*(tint?color.r:1),data.color[j+1]*(tint?color.g:1),data.color[j+2]*(tint?color.b:1));}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g;
}
function asset(data,paint,filter,mapZ){return new THREE.Mesh(geomAsset(data,paint,filter,mapZ),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.53,metalness:.18,side:THREE.DoubleSide}));}
function material(color,metalness=.12){return new THREE.MeshStandardMaterial({color,roughness:.48,metalness});}
function box(g,x,y,z,w,h,l,color){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),material(color));m.position.set(x,y,z);g.add(m);return m;}
function cylinder(g,x,y,z,r,l,color,axis='y'){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,l,20),material(color,.38));if(axis==='x')m.rotation.z=Math.PI/2;if(axis==='z')m.rotation.x=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
function tube(g,points,color,r=.035){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(curve,18,r,8,false),material(color));g.add(m);return m;}
function ring(g,x,y,z,r,t,color){const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,10,24),material(color,.28));m.rotation.y=Math.PI/2;m.position.set(x,y,z);g.add(m);return m;}
function axle(g,z){cylinder(g,0,.50,z,.10,2.05,steel,'x');for(const x of [-.98,.98]){cylinder(g,x,.50,z,.50,.38,wheelTire,'x');cylinder(g,x*1.15,.50,z,.29,.10,steel,'x');}}
function addHitch(g,z){box(g,0,1.03,z,.45,.21,.32,steel);ring(g,0,1.01,z-.18,.15,.045,steel).rotation.y=0;}
function addLight(g,x,z,fault){const lamp=box(g,x,1.03,z,.22,.12,.065,fault?0x3c2427:0xe73e47);if(!fault){lamp.material.emissive.setHex(0xf73b41);lamp.material.emissiveIntensity=.7;}return lamp;}
function paintOf(v){return paints[v]||paints.blue;}
export function buildInspectionRig(kind,paint='blue',faults=[]){
 const spec=rigLayout(kind),root=new THREE.Group(),fault=new Set(faults.filter(c=>c.fault).map(c=>c.component)),p=paintOf(paint);
 const body=buildTractor(true);const sections=[];
 // Separate the hood from the original Blueback mesh using the front body
 // landmarks, excluding axle-associated triangles; hinge is a teaching approximation.
 const hoodTest=(z,y,k,d)=>z>=6.54&&y>.72&&!d.axle[(k/3)*2];
 root.add(asset(body,p,(...a)=>!hoodTest(...a)));
 const hood=new THREE.Group();hood.position.set(0,.78,7.81);
 const hoodMesh=asset(body,p,hoodTest);hoodMesh.position.set(0,-.78,-7.81);hood.add(hoodMesh);root.add(hood);
 // Original school-only inspection detail layers. Not representations of OEM parts.
 const engine=new THREE.Group();root.add(engine);
 box(engine,0,1.08,7.12,1.25,.72,1.1,frameColor);box(engine,0,1.63,7.06,.72,.36,.92,0x596471);box(engine,0,1.18,7.74,1.25,.85,.12,steel);
 box(engine,-.55,1.58,7.38,.3,.35,.3,0xc9dae2);box(engine,.55,1.54,7.30,.27,.23,.3,0xd9be55);
 for(const x of [-.4,.4])cylinder(engine,x,1.42,7.58,.14,.10,steel,'z');
 const belt=[[-.4,1.55,7.65],[.4,1.55,7.65],[.49,1.42,7.65],[.4,1.28,7.65],[-.4,1.28,7.65],[-.49,1.42,7.65],[-.4,1.55,7.65]];
 if(fault.has('belt')){tube(engine,belt.slice(0,3),wheelTire,.04);tube(engine,belt.slice(4),wheelTire,.04);}else tube(engine,belt,wheelTire,.04);
 tube(engine,[[-.5,1.6,7.25],[-.65,1.85,7.42],[-.5,1.5,7.7]],0x283d51,.055);
 for(const x of [-1.22,1.22])for(let j=0;j<10;j++){if(fault.has('lug')&&x<0&&j===2)continue;const a=j*Math.PI/5;cylinder(root,x*1.065,.5+.19*Math.cos(a),6.98+.19*Math.sin(a),.035,.07,0xc5cfd9,'x');}
 for(const z of [6.98,3.05,1.98])for(const x of [-.65,.65]){box(root,x,.82,z,.12,.085,.9,steel);cylinder(root,x,.62,z+.23,.13,.21,frameColor,'x');tube(root,[[x,.65,z+.2],[x,.97,z+.04],[x,.97,z-.28]],0x824e45,.025);}
 cylinder(root,0,1.12,2.75,.54,.14,steel);box(root,0,1.2,2.75,.12,.06,.28,frameColor);
 // Source trailer dimensions are adapted by scaling only the middle section,
 // keeping the tire and rear hardware geometry unscaled.
 const tractorChildren=root.children.slice();
 for(const tr of spec.trailers){
  const start=root.children.length;const map=z=>z<=-3.6?tr.rear+(z+6.85):z>=2.05?tr.front+(z-3.3):tr.rear+3.25+(z+3.6)*(tr.length-4.5)/5.65;
  root.add(asset(buildTrailer('box',true),p,undefined,map));
  for(const x of [-.72,.72])box(root,x,.66,tr.front-2.8,.11,.87,.13,steel);
  const z=tr.rear+.72;box(root,0,.37,z,2.2,.10,.11,steel);
  // Supplemental visible lamp overlay; separate from factory asset geometry.
  if(tr.n===spec.trailers.length){for(const x of [-.92,.92])addLight(root,x,tr.rear-.11,fault.has('lamp')&&x<0);}
  if(tr.n<spec.trailers.length)addHitch(root,tr.rear-.14);
  for(let z2=tr.rear+.35;z2<tr.front-.25;z2+=.7){for(const x of [-1.286,1.286])box(root,x,1.14,z2,.024,.065,.34,Math.round((z2-tr.rear)/.7)%2?0xe1e6e8:0xb93135);}
  sections.push({kind:'trailer',n:tr.n,pivot:tr.rear+1.75,children:root.children.slice(start)});
 }
 // Blueback fleet assets are supplemented with original dolly geometry and
 // independent parts so the multiple-trailer configuration actually exists in 3D.
 for(const d of spec.dollies){
  const start=root.children.length;const z=d.axle;box(root,0,.85,z,1.36,.22,1.3,frameColor);axle(root,z);cylinder(root,0,1.12,d.plate,.49,.15,steel);
  tube(root,[[-.55,.96,z+.5],[0,1.03,d.hitch],[.55,.96,z+.5]],0xc28e38,.07);
  cylinder(root,0,.75,z+.4,.15,.55,steel,'x');box(root,-.75,.94,z+.2,.08,.07,.23,0xd9ad2f);
  for(const x of [-.35,.35]){const end=fault.has('chain'+d.n)&&x<0?d.hitch-.55:d.hitch; tube(root,[[x,.91,z+.3],[x*.45,.59,(z+end)/2],[x,.98,end]],0xa5a8ad,.025);}
  tube(root,[[-.22,1.06,d.hitch],[-.42,.92,d.nextFront+.7],[-.21,1.17,d.nextFront]],0x396d9e,.04);
  tube(root,[[.22,1.06,d.hitch],[.42,.92,d.nextFront+.7],[.21,1.17,d.nextFront]],0xa84143,.04);
  sections.push({kind:'dolly',n:d.n,pivot:d.axle,children:root.children.slice(start)});
 }
 const startLines=root.children.length;const first=spec.trailers[0];
 for(const [x,color] of [[-.25,0x2968a0],[.25,0xbd4548]]){const disconnected=fault.has('hose')&&x<0;tube(root,[[x,1.76,3.68],[x*2,1.38,3.47],[x,disconnected?1.04:1.65,disconnected?3.53:first.front+.01]],color,.05);}
 const bounds=new THREE.Box3().setFromObject(root),size=bounds.getSize(new THREE.Vector3());
 root.userData={layout:spec,L:size.z,W:size.x,H:size.y,hood,engine,hoodOpen:false,sections:[{kind:'tractor',n:0,pivot:2.5,children:[...tractorChildren,...root.children.slice(startLines)]},...sections]};engine.visible=false;return root;
}
export function setHood(rig,open){if(!rig)return;rig.userData.hoodOpen=Boolean(open);rig.userData.hood.rotation.x=open?1.02:0;rig.userData.engine.visible=Boolean(open);}
export function disposeInspectionRig(rig){rig?.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();});}
export function stationRegion(step,layout){
 const base={overview:[0,1.8,layout.center,layout.length*.92+4],cab:[-1.25,2.5,5.7,5.5],front:[0,1.8,8.1,6],hood:[-1.12,1.6,7.15,5.3],steer:[-1.26,.62,6.98,4.7],drive:[-1.24,.68,2.5,5.4],side:[-1.25,1.45,4.5,5.3],couple:[-1.25,1.35,3,5.5]};
 if(step.zone==='dolly'){const d=layout.dollies[(step.dolly||1)-1];return [-1.22,.98,d.axle+.55,5];}
 const t=layout.trailers[(step.trailer||1)-1]||layout.trailers[0];
 return base[step.zone]||({landing:[-1.25,.87,t.front-2.8,5.3],trailer:[-1.32,2.2,(t.front+t.rear)/2,Math.min(13,t.length*.7+3)],'trailer-axle':[-1.26,.65,t.rear+1.65,5.4],rear:[0,1.65,t.rear-.23,6]}[step.zone])||base.overview;
}

export function articulateInspectionRig(rig){const sorted=rig.userData.sections.slice().sort((a,b)=>(a.kind==='tractor'?0:a.n*2+(a.kind==='dolly'?1:0))-(b.kind==='tractor'?0:b.n*2+(b.kind==='dolly'?1:0)));return sorted.map(part=>{const g=new THREE.Group();rig.add(g);for(const m of part.children){g.add(m);m.position.z-=part.pivot;}g.position.z=part.pivot;return g;});}

// Reusable Blueback vocational dump-body adapter. Existing fleet cab, wheels and paint
// remain source-backed; added dump chassis, hoist, tailgate and payload are originals.
export function buildDumpRig({faults=false,paint=0x82775a}={}){
 const g=new THREE.Group(),raw=buildTractor(true),rearWheel=(z,y,k,d)=>z<3.65&&d.axle[k/3*2]>0;
 g.add(asset(raw,paint,(...a)=>!rearWheel(...a)),asset(raw,paint,rearWheel,z=>z-3.85));
 for(const x of [-.49,.49])box(g,x,.82,1.8,.14,.31,10.4,frameColor);
 for(const z of [-.8,-1.87]){cylinder(g,0,.5,z,.1,2.08,steel,'x');for(const x of [-.72,.72]){box(g,x,.81,z,.12,.10,1.0,steel);cylinder(g,x,.63,z+.18,.14,.23,frameColor,'x');}}
 box(g,0,1.03,-3.4,2.45,.25,.25,frameColor);
 for(const x of [-1.18,1.18]){box(g,x,1.08,-1.25,.18,.10,3.25,steel);tube(g,[[x*.68,.74,-.5],[x*.85,.9,-1.4],[x*.91,.65,-1.87]],0x59675f,.035);}
 const bed=new THREE.Group();bed.position.set(0,1.22,-3.4);g.add(bed);
 const bedPaint=paint;box(bed,0,.12,3.12,2.6,.23,6.27,bedPaint);
 for(const x of [-1.24,1.24]){box(bed,x,.80,3.12,.13,1.37,6.27,bedPaint);for(let z=.36;z<6;z+=1.04)box(bed,x*1.045,.79,z,.10,1.34,.13,0x5c624e);}
 box(bed,0,1,6.18,2.7,1.78,.18,bedPaint);box(bed,0,1.86,5.97,2.78,.16,.60,bedPaint);
 const tail=new THREE.Group();tail.position.set(0,1.45,.04);bed.add(tail);box(tail,0,-.61,0,2.66,1.35,.18,bedPaint);for(const x of [-1.06,1.06]){box(tail,x,-.58,-.13,.13,1.05,.10,steel);if(!faults||x>0)cylinder(tail,x,-1.08,-.16,.055,.16,steel,'x');}
 const load=new THREE.Group();bed.add(load);const cargo=box(load,0,.50,3.05,2.23,.68,5.64,0x8a6a43);
 for(let j=0;j<17;j++){const z=.55+(j%6)*.9,x=((j*7)%13)/13*1.7-.85;const mound=new THREE.Mesh(new THREE.DodecahedronGeometry(.32+(j%3)*.13,0),material(j%2?0x91764d:0x706040));mound.position.set(x,.82,z);mound.scale.set(1.15,.58,1.2);load.add(mound);}
 const ramBase=new THREE.Vector3(0,1.02,1.40),ram=new THREE.Group();g.add(ram);const ramOuter=cylinder(ram,0,0,0,.17,1,frameColor),ramInner=cylinder(ram,0,0,0,.092,1,steel);
 const hose=tube(g,[[-.3,1.01,1.5],[-.75,.75,1],[-.62,1.21,.6],[-.3,1.18,1.38]],0x1e2723,.042);
 if(faults){for(let k=0;k<5;k++){const m=new THREE.Mesh(new THREE.SphereGeometry(.07,8,8),material(0x503329));m.scale.y=.21;m.position.set(-.55+k*.08,.045,.83-k*.09);g.add(m);}}
 for(const x of [-.9,.9]){const m=box(g,x,1.08,-3.52,.21,.14,.075,0xc54e41);m.material.emissive.setHex(0x7d170d);}
 g.userData={bed,tail,load,cargo,ram,ramBase,ramOuter,ramInner,bodyUp:false};setDumpView(g,{bed:0,payload:1,gate:false});return g;
}
export function setDumpView(rig,state){
 const {bed,tail,load,ram,ramBase,ramOuter,ramInner}=rig.userData;const angle=Number(state.bed)||0;
 bed.rotation.x=-angle;tail.rotation.x=state.gate ? .75 : 0;load.visible=state.payload>.001;load.scale.y=Math.max(.02,state.payload||0);
 const end=new THREE.Vector3(0,.19,4.55).applyAxisAngle(new THREE.Vector3(1,0,0),-angle).add(bed.position),delta=end.clone().sub(ramBase),length=delta.length();
 ram.position.copy(ramBase);ram.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());ramOuter.position.y=Math.min(length,.95)/2;ramOuter.scale.y=Math.min(length,.95);ramInner.position.y=(length+.6)/2;ramInner.scale.y=Math.max(.08,length-.6);rig.userData.bodyUp=angle>.01;
}

