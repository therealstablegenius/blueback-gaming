import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(process.argv[2]||'.');
registerHooks({resolve(spec,ctx,next){
  if(spec.startsWith('/casino-floor/')){
    const variant=ctx.parentURL.includes('/candidate/')?'candidate':'baseline';
    return next(pathToFileURL(path.join(root,variant,spec.slice(1))).href,ctx);
  }
  return next(spec,ctx);
}});
const versions=await Promise.all(['baseline','candidate'].map(async v=>({
  T:await import(pathToFileURL(path.join(root,v,'casino-floor/three.module.js'))),
  ...await import(pathToFileURL(path.join(root,v,'slaughterhouse9/infected.js'))),
  ...await import(pathToFileURL(path.join(root,v,'slaughterhouse9/fight.js')))
})));
const numTriangles=g=>(g.index?.count??g.attributes.position.count)/3;
const round=x=>+x.toFixed(6);
function rigInfo(ver,kind,index){
  const {T,studio,infected}=ver,scene=new T.Scene(),kit=studio(scene),capture=[];
  const lump=kit.lump;
  kit.lump=(...args)=>{
    const mesh=lump(...args);
    if(args[0]===scene.children[0]?.children[0])capture.push(mesh);
    return mesh;
  };
  const rig=infected(kit,kind,index);
  // Body part list, saved before batch removed the original child meshes.
  const body=rig.root.children[0];
  let draws=0,triangles=0; const surfaces=[];
  rig.root.traverse(o=>{if(o.isMesh){
    draws++; const g=o.geometry; triangles+=numTriangles(g);
    const count=g.index?.count??g.attributes.position.count;
    // Preserve every pre-existing triangle's local position, normal, and colour.
    const material=o.material.color?.toArray()??[];
    for(let i=0;i<count;i+=3){
      const values=[];
      for(let j=0;j<3;j++){
        const v=g.index?g.index.getX(i+j):i+j;
        for(const key of ['position','normal','color']){
          const attr=g.attributes[key];
          if(attr)values.push(attr.getX(v),attr.getY(v),attr.getZ(v));
        }
      }
      surfaces.push(JSON.stringify([o.parent.type,o.position.toArray(),o.rotation.toArray(),o.scale.toArray(),material,values]));
    }
  }});
  const bodyBounds=new T.Box3();
  for(const m of body.children)if(m.isMesh){m.geometry.computeBoundingBox();bodyBounds.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrix))}
  const torso=capture[0];
  const feathers=capture.slice(1).filter(o=>o.position.z<-.55&&o.position.y===-.025);
  const hitBounds=(m,x,z)=>{
    m.updateMatrix();m.matrixWorld.copy(m.matrix);
    const original=m.material; m.material=new T.MeshBasicMaterial({side:T.DoubleSide});
    const hit=new T.Raycaster(new T.Vector3(x,2,z),new T.Vector3(0,-1,0)).intersectObject(m);
    m.material.dispose();m.material=original;
    return hit.length?[Math.min(...hit.map(h=>h.point.y)),Math.max(...hit.map(h=>h.point.y))]:null;
  };
  let contacts=[];
  for(const f of feathers){
    let n=0,maxOverlap=0;
    for(let ix=-19;ix<=19;ix++)for(let iz=0;iz<26;iz++){
      const x=ix*.01,z=-.25-iz*.01,a=hitBounds(torso,x,z),b=hitBounds(f,x,z);
      if(a&&b){const overlap=Math.min(a[1],b[1])-Math.max(a[0],b[0]);if(overlap>.0001){n++;maxOverlap=Math.max(maxOverlap,overlap)}}
    }
    contacts.push({samples:n,maxDepth:round(maxOverlap)});
  }
  const poses=[];
  for(let i=0;i<72;i++){
    const death=i<48?-1:(i-48)*.045;
    const height=rig.pose(i/24,12-i*.1,death,i%3*.28);
    const value=o=>[...o.position.toArray(),...o.rotation.toArray().slice(0,3),...o.scale.toArray()].map(round);
    poses.push({height:round(height),root:value(rig.root),joints:rig.root.children.filter(o=>o.isGroup).map(value),
      bodyJoints:body.children.filter(o=>o.isGroup).map(value)});
  }
  kit.dispose();
  return {draws,triangles,featherCount:feathers.length,contacts,bodyMinZ:round(bodyBounds.min.z),bodyMaxX:round(bodyBounds.max.x),poses,surfaces};
}
const samples=[];
for(const kind of ['Crow','Walker','Goat','Tiger']){
  const [a,b]=versions.map(v=>rigInfo(v,kind,1));
  assert.deepEqual(a.poses,b.poses,kind+' pose');
  assert.equal(a.draws,b.draws);
  const retained=new Map();for(const t of b.surfaces)retained.set(t,(retained.get(t)||0)+1);
  for(const t of a.surfaces){const count=retained.get(t)||0;assert.ok(count,kind+' original triangle');retained.set(t,count-1)}
  assert.equal([...retained.values()].reduce((x,y)=>x+y,0),b.triangles-a.triangles);
  if(kind==='Crow'){
    assert.equal(a.featherCount,0);
    assert.equal(b.featherCount,5);
    assert.ok(b.contacts.every(x=>x.samples>0&&x.maxDepth>.005),JSON.stringify(b.contacts));
    assert.equal(b.triangles-a.triangles,180);
    assert.ok(b.bodyMinZ<a.bodyMinZ-.3);
  }else assert.deepEqual(a,b,kind+' unchanged');
  const strip=({poses,surfaces,...rest})=>rest;
  samples.push({kind,before:strip(a),after:strip(b),identicalPoseSamples:a.poses.length,retainedOriginalTriangles:a.triangles});
}
let updates=0,renders=0,acts=[];
for(let act=1;act<=8;act++){
  const pair=versions.map(v=>v.createFight({render(){renders++}},act));
  const inputs=[{pressLeft:true},{pressAction:true},{pressRight:true},{pressBlade:true},{pressRight:true},{pressAction:true},{pressLeft:true},{pressBlade:true},{}];
  for(let tick=0;tick<720;tick++){
    const c=tick%17===0?inputs[Math.floor(tick/17)%inputs.length]:{};
    pair.forEach(g=>g.step(1/60,c));
    assert.deepEqual(pair[0].status(),pair[1].status(),'act '+act+' tick '+tick);
    if(tick%60===0)pair.forEach(g=>g.draw(tick%120?390/844:1280/800,.25));
    updates++;
  }
  acts.push({act,status:pair[1].status()});
  pair.forEach(g=>g.dispose());
}
console.log(JSON.stringify({rigs:samples,identicalStateUpdates:updates,renderCallbacks:renders,acts},null,2));
