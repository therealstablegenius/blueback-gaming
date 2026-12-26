// Original light civil aircraft scenery; no asset imports, feeds, collision or player control hooks.
import * as THREE from './three.module.js';
import { AerospaceNPCWorld, fictionalRoutes, angleDelta } from './npc-aerospace-core.js';

export class KCAirNPCs {
  constructor(scene, anchor, {low=false}={}) {
    this.scene=scene; this.anchor={x:anchor.x,z:anchor.z};this.count=low?1:3;
    this.enabled=false;this.group=null;this.world=null;this.parts=[];
    this.pose=new THREE.Matrix4();this.local=new THREE.Matrix4();this.out=new THREE.Matrix4();
    this.position=new THREE.Vector3();this.rotation=new THREE.Quaternion();this.euler=new THREE.Euler(0,0,0,'YXZ');
    this.unit=new THREE.Vector3(1,1,1);
  }
  setEnabled(on) {
    if(!!on===this.enabled)return;
    this.enabled=!!on;
    if(!on){
      if(this.group)this.scene.remove(this.group);
      for(const {mesh} of this.parts){mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();}
      this.group=null;this.world=null;this.parts=[];return;
    }
    this.world=new AerospaceNPCWorld(fictionalRoutes(this.anchor,this.count));
    this.group=new THREE.Group();this.group.name='Fictional civil air traffic';this.group.visible=false;this.scene.add(this.group);
    // Each repeated component has its own shared PBR material and one instanced draw call.
    const mat=(color,roughness=.42,metalness=.2)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
    const part=(geometry,material,x,y,z,rx=0,ry=0,rz=0)=>{
      const mesh=new THREE.InstancedMesh(geometry,material,this.count);
      mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const o=new THREE.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();
      this.parts.push({mesh,local:o.matrix.clone()});this.group.add(mesh);
    };
    const oval=(x,y,z)=>{const g=new THREE.SphereGeometry(1,16,10);g.scale(x,y,z);return g;};
    part(oval(.76,.82,5.5),mat(0xe9edf1),0,0,0);
    // Tapered main wing (13m span) and tail: original planform with thin extrusion.
    function foil(points,depth){
      const s=new THREE.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,-z):s.moveTo(x,-z));s.closePath();
      const g=new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false});g.rotateX(-Math.PI/2);return g;
    }
    part(foil([[-6.5,.3],[-.65,-1.65],[.65,-1.65],[6.5,.3],[6.5,1.1],[.65,1.05],[-.65,1.05],[-6.5,1.1]],.14),mat(0xc5ced5),0,-.15,0);
    part(foil([[-2.2,.1],[-.3,-.8],[.3,-.8],[2.2,.1],[2.2,.6],[-2.2,.6]],.11),mat(0xc5ced5),0,.15,3.8);
    const v=new THREE.Shape();v.moveTo(0,0);v.lineTo(-1.3,1.65);v.lineTo(-.54,1.65);v.lineTo(.65,0);v.closePath();
    part(new THREE.ExtrudeGeometry(v,{depth:.12,bevelEnabled:false}),mat(0x436880),.06,.1,4.25,0,Math.PI/2,0);
    part(oval(.63,.39,1.25),mat(0x1e3546,.17,.35),0,.62,-2.45);
    part(oval(.41,.12,2.5),mat(0x244f70),0,-.72,.25);
    const glow=color=>new THREE.MeshBasicMaterial({color});
    part(oval(.13,.10,.15),glow(0xff5050),-6.4,.08,.65);
    part(oval(.13,.10,.15),glow(0x49e89c),6.4,.08,.65);
    part(oval(.12,.11,.12),glow(0xffffff),0,.2,5.4);
    this.draw();
  }
  draw(){
    const alpha=this.world.alpha,lerp=THREE.MathUtils.lerp;
    this.world.aircraft.forEach((a,i)=>{
      const p=a.previous, heading=p.heading+angleDelta(p.heading,a.heading)*alpha;
      this.position.set(lerp(p.x,a.x,alpha),lerp(p.y,a.y,alpha),lerp(p.z,a.z,alpha));
      this.euler.set(lerp(p.pitch,a.pitch,alpha),-heading,-lerp(p.bank,a.bank,alpha),'YXZ');
      this.rotation.setFromEuler(this.euler);this.pose.compose(this.position,this.rotation,this.unit);
      for(const {mesh,local} of this.parts){this.out.multiplyMatrices(this.pose,local);mesh.setMatrixAt(i,this.out);}
    });
    for(const {mesh} of this.parts)mesh.instanceMatrix.needsUpdate=true;
  }
  update(dt,visible){
    if(!this.enabled)return;
    this.group.visible=!!visible;
    if(!visible)return;
    this.world.advance(dt);this.draw();
  }
}
