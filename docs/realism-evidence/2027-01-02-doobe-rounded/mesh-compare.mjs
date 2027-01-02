// CPU projection of the actual indexed/non-indexed Three.js meshes, not a WebGL screenshot.
// Usage: node mesh-compare.mjs /absolute/baseline /absolute/candidate output-dir
import {pathToFileURL} from 'node:url';
import {resolve,join} from 'node:path';
import {mkdirSync,writeFileSync} from 'node:fs';
const [before,after,out]=process.argv.slice(2).map(p=>resolve(p));
mkdirSync(out,{recursive:true});
const floor='axiom0-casino/floor';
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
for(const [name,root] of [['before',before],['after',after]]){
  const THREE=await import(pathToFileURL(join(root,floor,'three.module.js')));
  const {makeDoobeCafeteria}=await import(pathToFileURL(join(root,floor,'doobe-cafeteria.js')));
  for(const [tier,low] of [['standard',false],['mobile',true]]){
    const group=makeDoobeCafeteria({low});
    const target=new THREE.Vector3(-3.78,.721,-2.62);
    const camera=new THREE.OrthographicCamera(-.16,.16,.12,-.12,.01,100);
    camera.position.set(-3.47,1.05,-2.31);camera.lookAt(target);
    camera.updateMatrixWorld();
    const colors={edge:'#51483d',laminate:'#e8d7b2'};
    const faces=[];
    for(const batch of group.children.filter(m=>m.isInstancedMesh&&/(edge|laminate)$/.test(m.name))){
      const kind=batch.name.split('-').at(-1),g=batch.geometry,m=new THREE.Matrix4();
      batch.getMatrixAt(0,m);
      const p=g.attributes.position,idx=g.index,normal=g.attributes.normal;
      for(let k=0;k<(idx?.count??p.count);k+=3){
        const inds=[0,1,2].map(j=>idx?idx.getX(k+j):k+j);
        const points=inds.map(i=>new THREE.Vector3().fromBufferAttribute(p,i).applyMatrix4(m));
        const face=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0])).normalize();
        if(face.dot(camera.position.clone().sub(points[0]))<=0)continue;
        const avg=points.reduce((s,v)=>s+v.clone().applyMatrix4(camera.matrixWorldInverse).z,0)/3;
        const poly=points.map(v=>{v.project(camera);return [((v.x+1)*400).toFixed(2),((1-v.y)*300).toFixed(2)].join(',')}).join(' ');
        const dark=face.y>.9?1:.76+.12*Math.max(0,face.x)+.08*Math.max(0,face.z);
        const col=colors[kind].slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*dark).toString(16).padStart(2,'0')).join('');
        faces.push({avg,poly,col:'#'+col,layer:kind==='edge'?0:1,top:face.y>.9?1:0});
      }
    }
    // This camera is above the two concentric, nonintersecting layers.
    // Render the lower edge before the upper laminate; a centroid-depth sort
    // alone would incorrectly overdraw the thin laminate with large cap triangles.
    faces.sort((a,b)=>a.layer-b.layer||a.top-b.top||a.avg-b.avg);
    const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" width="800" height="600"><rect width="800" height="600" fill="#d9e3e5"/><g>${faces.map(f=>`<polygon points="${f.poly}" fill="${f.col}" stroke="${f.col}" stroke-width=".35"/>`).join('')}</g><rect x="18" y="18" width="380" height="58" rx="7" fill="#fff" opacity=".95"/><text x="32" y="43" font-size="22" font-family="sans-serif" fill="#172830">${name==='before'?'Parent · square corners':'Candidate · rounded corners'}</text><text x="32" y="64" font-size="15" font-family="sans-serif" fill="#485761">CPU mesh projection · ${tier}</text></svg>`;
    writeFileSync(join(out,`${name}-${tier}.svg`),svg);
  }
}
