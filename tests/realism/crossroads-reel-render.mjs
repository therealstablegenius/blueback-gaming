// Native CPU triangle-projection evidence (not the game renderer; no FPS).
// Run from candidate root: node tests/realism/crossroads-reel-render.mjs
import * as T from 'three';
import {writeFileSync,mkdirSync} from 'node:fs';
import {buildStudioReel} from '../../axiom0-casino/floor/crossroads-console.js';
const dir='docs/realism-evidence/2027-01-02-crossroads-reel/render';
mkdirSync(dir,{recursive:true});
const W=780,H=610, light=new T.Vector3(.3,.9,.4).normalize(), v=new T.Vector3();
const before=new T.Group();
const old=new T.Mesh(new T.BoxGeometry(.5,.35,.3),new T.MeshStandardMaterial({color:0x2a2a2a,roughness:.5,metalness:.3}));
old.position.set(-3.6,1,-2.6);before.add(old);
const after=new T.Group();const {reel,support}=buildStudioReel(T,'medium');after.add(support,reel);
for(const [view,pos,aim,fov] of [
 ['stand',[-2.8,1.45,-.95],[-3.6,.6,-2.6],43],
 ['detail',[-3.3,1.17,-1.75],[-3.6,.99,-2.6],28]
]){
 const camera=new T.PerspectiveCamera(fov,W/H,.05,50);camera.position.set(...pos);camera.lookAt(...aim);camera.updateMatrixWorld(true);
 function project(p){const q=p.clone().project(camera);return [(q.x+1)*W/2,(1-q.y)*H/2];}
 const line=(a,b)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="#59636a" opacity=".4"/>';
 for(const [label,root] of [['before',before],['after',after]]){
  root.updateMatrixWorld(true);const tris=[];
  root.traverse(mesh=>{
   if(!mesh.isMesh)return;const pos=mesh.geometry.attributes.position,idx=mesh.geometry.index.array;
   const matrix=new T.Matrix4(),local=new T.Matrix4();
   for(let n=0;n<(mesh.isInstancedMesh?mesh.count:1);n++){
    if(mesh.isInstancedMesh){mesh.getMatrixAt(n,local);matrix.multiplyMatrices(mesh.matrixWorld,local);}
    else matrix.copy(mesh.matrixWorld);
    for(let i=0;i<idx.length;i+=3){
     const p=Array.from(idx.slice(i,i+3),k=>new T.Vector3().fromBufferAttribute(pos,k).applyMatrix4(matrix));
     const mid=p[0].clone().add(p[1]).add(p[2]).divideScalar(3),norm=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
     if(norm.dot(camera.position.clone().sub(mid))<=0)continue;
     const color=mesh.material.color.clone().multiplyScalar(.40+.78*Math.max(0,norm.dot(light)));
     const hex=color.getHexString();
     const point=p.map(project).map(q=>q.map(x=>x.toFixed(2)).join(',')).join(' ');
     tris.push([mid.clone().applyMatrix4(camera.matrixWorldInverse).z,'<polygon points="'+point+'" fill="#'+hex+'" stroke="#'+hex+'" stroke-width=".35"/>']);
    }
   }
  });
  tris.sort((a,b)=>a[0]-b[0]);
  const grid=[];
  for(let i=-5;i<=5;i++) {
   grid.push(line(project(new T.Vector3(-3.6+i*.2,0,-3.7)),project(new T.Vector3(-3.6+i*.2,0,-1.5))));
   grid.push(line(project(new T.Vector3(-4.6,0,-2.6+i*.2)),project(new T.Vector3(-2.6,0,-2.6+i*.2))));
  }
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#18222c"/>'+grid.join('')+tris.map(x=>x[1]).join('')+'<text x="22" y="32" font-family="sans-serif" font-size="16" fill="#e8eaed">'+(label==='before'?'PARENT · unsupported placeholder':'CANDIDATE · reel and stand')+'</text><text x="22" y="54" font-family="sans-serif" font-size="12" fill="#abbac9">Fixed camera '+view+' · CPU geometry diagnostic, not gameplay</text></svg>';
  writeFileSync(dir+'/'+view+'-'+label+'.svg',svg);
 }
}
