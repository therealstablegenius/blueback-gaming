import * as THREE from '../../vendor/three.module.js';
// Visuals are an original procedural synthetic anatomy display and fictional
// observation machine. The machine never makes physical contact with the actor.
export class SurgicalView {
 constructor(host){
  this.host=host;this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x08141a);
  this.camera=new THREE.PerspectiveCamera(43,1,.1,40);this.camera.position.set(4.7,7.7,7.5);this.camera.lookAt(0,.8,0);
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'low-power'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));this.renderer.outputColorSpace=THREE.SRGBColorSpace;host.append(this.renderer.domElement);
  this.scene.add(new THREE.HemisphereLight(0xc7f5ff,0x162029,2.2));let lamp=new THREE.DirectionalLight(0xdafaff,2.6);lamp.position.set(2,8,3);this.scene.add(lamp);
  this.patient=new THREE.Group();this.lab=new THREE.Group();this.scene.add(this.patient,this.lab);
  this.materials={steel:this.mat(0x485d65,.45,.65),dark:this.mat(0x132832),cloth:this.mat(0x43616a),skin:this.mat(0xa77d64),glow:new THREE.MeshBasicMaterial({color:0x56edcd}),amber:new THREE.MeshBasicMaterial({color:0xffa455})};
  this.mesh(new THREE.BoxGeometry(3.4,.25,5.8),this.materials.steel,0,.48,0);
  for(const x of [-1.3,1.3])for(const z of [-2.4,2.4])this.mesh(new THREE.BoxGeometry(.22,.65,.22),this.materials.steel,x,.1,z);
  this.mesh(new THREE.BoxGeometry(3.1,.2,5.5),this.materials.dark,0,.66,0);
  const capsule=(r,h,x,y,z,m,parent)=>{const a=this.mesh(new THREE.CapsuleGeometry(r,h,5,16),m,x,y,z,parent);a.rotation.x=Math.PI/2;return a;};
  capsule(.55,1.22,0,1,-.5,this.materials.cloth,this.patient);
  const head=this.mesh(new THREE.SphereGeometry(.39,24,20),this.materials.skin,0,1,-2,this.patient);head.scale.set(.85,.76,1.1);
  for(const x of [-.77,.77]){capsule(.17,1.2,x,1,-.72,this.materials.cloth,this.patient);capsule(.24,1.45,x*.47,.95,1.52,this.materials.cloth,this.patient);}
  // Broad fictional restraints, no actionable construction or fastening details.
  for(const z of [-.85,1.3])this.mesh(new THREE.BoxGeometry(1.84,.09,.34),this.materials.steel,0,1.35,z,this.patient);
  const pad=this.mesh(new THREE.BoxGeometry(2.5,.24,3.1),this.mat(0x38616b),0,.97,0,this.lab);pad.rotation.y=0;
  for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){const a=this.mesh(new THREE.BoxGeometry(.62,.04,.62),this.mat(0x68939c),x*.78,1.12,z*.94,this.lab);a.material.wireframe=true;}
  this.guide=this.ring(0x51eac9,this.lab);this.probeRing=this.ring(0xffa455,this.lab,.22);this.probeRing.position.y=1.19;
  this.machine=new THREE.Group();this.scene.add(this.machine);
  this.mesh(new THREE.CylinderGeometry(.18,.24,3.7,12),this.materials.steel,2.15,1.9,-1.4,this.machine);
  this.arm=this.mesh(new THREE.BoxGeometry(1.8,.19,.26),this.materials.steel,1.27,3.65,-1.4,this.machine);
  this.head=this.mesh(new THREE.CylinderGeometry(.27,.32,.36,16),this.materials.steel,.42,3.4,-1.4,this.machine);
  this.indicator=this.mesh(new THREE.SphereGeometry(.15,12,10),this.materials.amber,.42,3.13,-1.4,this.machine);
  // Room lamp, floor, and glass observation wall.
  this.mesh(new THREE.PlaneGeometry(22,22),this.mat(0x172b31),0,-.28,0).rotation.x=-Math.PI/2;
  this.mesh(new THREE.BoxGeometry(7,3.6,.1),this.mat(0x28444b),0,1.5,-4);
  for(let x=-3;x<=3;x+=1.5)this.mesh(new THREE.BoxGeometry(.07,3.5,.12),this.materials.steel,x,1.5,-3.9);
  this.resize();
 }
 mat(c,r=.7,m=.1){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});}
 mesh(g,m,x,y,z,parent=this.scene){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;}
 ring(c,p,r=.3){const o=this.mesh(new THREE.TorusGeometry(r,.04,8,36),new THREE.MeshBasicMaterial({color:c}),0,1.18,0,p);o.rotation.x=Math.PI/2;return o;}
 resize(){let w=Math.max(240,this.host.clientWidth),h=Math.max(190,this.host.clientHeight);if(w===this.w&&h===this.h)return;this.w=w;this.h=h;this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h);}
 draw(s,p){this.resize();const isLab=s.mode==='lab';this.patient.visible=!isLab;this.lab.visible=isLab;
  this.machine.visible=!isLab;this.indicator.material.color.setHex(s.pressure>50?0xff6659:0xffa455);this.head.position.y=3.4-s.pressure*.006;this.indicator.position.y=this.head.position.y-.27;
  this.guide.visible=!!p;if(p)this.guide.position.set(p.x*.78,1.18,p.z*.94);this.probeRing.position.set(s.x*.78,1.21,s.z*.94);
  this.renderer.render(this.scene,this.camera);
 }
 dispose(){let m=new Set(),g=new Set();this.scene.traverse(o=>{if(o.material)m.add(o.material);if(o.geometry)g.add(o.geometry);});g.forEach(x=>x.dispose());m.forEach(x=>x.dispose());this.renderer.dispose();this.renderer.forceContextLoss();this.renderer.domElement.remove();}
}
