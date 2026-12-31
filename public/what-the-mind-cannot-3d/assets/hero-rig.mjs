/* Reuse Blueback's original low-polygon skinned human asset, with new walk/idle/strike motion. */
import * as T from '../vendor/three.module.js';
import body from './blueback-narrator-body.mjs';
const names=['hips','spine','chest','neck','head','upperArmL','foreArmL','handL','upperArmR','foreArmR','handR','upperLegL','lowerLegL','footL','upperLegR','lowerLegR','footR'];
const parents={spine:'hips',chest:'spine',neck:'chest',head:'neck',upperArmL:'chest',foreArmL:'upperArmL',handL:'foreArmL',upperArmR:'chest',foreArmR:'upperArmR',handR:'foreArmR',upperLegL:'hips',lowerLegL:'upperLegL',footL:'lowerLegL',upperLegR:'hips',lowerLegR:'upperLegR',footR:'lowerLegR'};
let geometry;
export function narrator(parent){
 if(!geometry){const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,v=new DataView(bytes(body.v)),n=v.byteLength/18,positions=new Float32Array(n*3),normal=new Float32Array(n*3),color=new Float32Array(n*3),skinIndex=new Uint8Array(n*4),weight=new Float32Array(n*4);
 for(let i=0;i<n;i++){const o=i*18;for(let j=0;j<3;j++){positions[i*3+j]=v.getInt16(o+j*2,true)/12000;normal[i*3+j]=v.getInt8(o+6+j)/127;color[i*3+j]=(v.getUint8(o+9+j)/255)**2;skinIndex[i*4+j]=v.getUint8(o+12+j)}// Art direction: convert the captain's uniform to the Narrator's dark coat, preserving skin and denim.
 if(positions[i*3+1]>.82&&positions[i*3+1]<1.61&&color[i*3]>color[i*3+2]*1.6&&color[i*3+1]>color[i*3+2]*1.1){const l=color[i*3]*.21+color[i*3+1]*.71+color[i*3+2]*.08;color[i*3]=l*.15;color[i*3+1]=l*.19;color[i*3+2]=l*.18;}
 let a=v.getUint8(o+15)/255,b=Math.min(1-a,v.getUint8(o+16)/255);weight.set([a,b,1-a-b,0],i*4)}
 geometry=new T.BufferGeometry();for(const [key,arr,size] of [['position',positions,3],['normal',normal,3],['color',color,3],['skinIndex',skinIndex,4],['skinWeight',weight,4]])geometry.setAttribute(key,new T.BufferAttribute(arr,size));geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(body.i)),1));geometry.computeBoundingSphere()}
 const g=new T.Group(),b={},J={};parent.add(g);for(const n of names){b[n]=new T.Bone();b[n].name=n;J[n]=new T.Vector3(...body.joints[n]);b[n].position.copy(J[n]);if(parents[n]){b[n].position.sub(J[parents[n]]);b[parents[n]].add(b[n])}}
 const mesh=new T.SkinnedMesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.72,metalness:.04}));mesh.name='Ezra — original Blueback anatomical rig';mesh.add(b.hips);g.add(mesh);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.bind(new T.Skeleton(names.map(n=>b[n]),names.map(n=>new T.Matrix4().makeTranslation(-J[n].x,-J[n].y,-J[n].z))),new T.Matrix4());
 return {g,mesh,animate(t,speed,strike=0){const swing=Math.sin(t*7)*Math.min(speed,1.45);b.upperArmL.rotation.x=swing*.44;b.upperArmR.rotation.x=-swing*.44-strike*1.5;b.foreArmR.rotation.x=-strike*.44;b.upperLegL.rotation.x=-swing*.41;b.upperLegR.rotation.x=swing*.41;b.lowerLegL.rotation.x=Math.max(0,swing)*.52;b.lowerLegR.rotation.x=Math.max(0,-swing)*.52;b.hips.position.y=J.hips.y+.018*Math.sin(t*14)*speed;b.chest.rotation.x=speed*.055}}
}
export function narratorGeometry(){return geometry}
