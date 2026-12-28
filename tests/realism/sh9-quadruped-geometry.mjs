// Scoped native ESM replay of the exact paired source (not a WebGL/browser test).
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const base='aa9c7e71be082f25d4fd9b4d5ada5dd909249f4c',root='public/slaughterhouse9/';
const threePath=pathToFileURL(resolve('public/no-one-can-hear-you-scream/vendor/three.module.js')).href;
const T=await import(threePath);
assert.equal(T.REVISION,'170');
const sourceURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const old=execFileSync('git',['show',base+':'+root+'cave-kit.js'],{encoding:'utf8'});
const candidate=readFileSync(root+'cave-kit.js','utf8');
const asModule=s=>sourceURL(s.replace("'/casino-floor/three.module.js'",JSON.stringify(threePath)));
const urls=[asModule(old),asModule(candidate)];
const kits=await Promise.all(urls.map(u=>import(u)));
const modules=new Map();
for(const id of [2,3,5]){
  const path=root+'act-'+id+'.js', source=readFileSync(path,'utf8');
  assert.equal(source,execFileSync('git',['show',base+':'+path],{encoding:'utf8'}));
  for(let j=0;j<2;j++)modules.set(id+':'+j,(await import(sourceURL(source.replace("'./cave-kit.js'",JSON.stringify(urls[j]))))).default);
}
const load=(id,kit)=>modules.get(id+':'+kits.indexOf(kit));
const paired=function(T, before, after, actLoad){
  let assertions=0;const check=(v,msg)=>{assertions++;if(!v)throw Error(msg)};
  const equal=(a,b,msg)=>check(JSON.stringify(a)===JSON.stringify(b),msg);
  const vec=new T.Vector3();
  function range(root){let min=Infinity,max=-Infinity,tris=0,meshes=0;root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;
    for(let i=0;i<a.count;i++){vec.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);min=Math.min(min,vec.y);max=Math.max(max,vec.y)}
    tris+=(o.geometry.index?.count??a.count)/3;meshes++;
  });return {min,max,tris,meshes}}
  const near=(a,b,tol=1e-6)=>Math.abs(a-b)<=tol;
  function legGroups(root){return root.children.filter(x=>x.isGroup&&x.position.y===.81)}
  const output=[];
  for(const {id,tiger,scale,yaw} of [{id:2,tiger:false,scale:1.3,yaw:0},{id:3,tiger:true,scale:1.27,yaw:1.25},{id:5,tiger:true,scale:1.19,yaw:Math.PI}]){
    const ka=before.cavern(id),kb=after.cavern(id);
    const a=before.animal(ka,tiger),b=after.animal(kb,tiger);
    for(const x of [a,b]){x.root.scale.setScalar(scale);x.root.rotation.y=yaw;x.root.position.set(2.1,0,-4.2)}
    const al=legGroups(a.root),bl=legGroups(b.root);
    check(al.length===4&&bl.length===4,"four legs");
    const r={act:id,scale,yaw,stanceSamples:0,beforeContact:0,afterContact:0,beforeMaxAbsStanceError:0,afterMaxAbsStanceError:0,beforeMaxPenetration:0,afterMaxPenetration:0,afterMaxSwingLift:0,beforeMaxAllFeetGap:0,afterMaxAllFeetGap:0,afterMaxFootTilt:0,beforeGeometry:null,afterGeometry:null};
    for(let s=0;s<720;s++){
      const phase=s*Math.PI*2/720;a.pose(phase);b.pose(phase);a.root.updateMatrixWorld(true);b.root.updateMatrixWorld(true);
      equal(a.root.position.toArray(),b.root.position.toArray(),"root path");
      equal(a.root.rotation.toArray(),b.root.rotation.toArray(),"root yaw");
      equal(a.root.scale.toArray(),b.root.scale.toArray(),"scale");
      equal(a.root.children[0].position.toArray(),b.root.children[0].position.toArray(),"body bob");
      equal(a.root.children[0].children[0].rotation.toArray(),b.root.children[0].children[0].rotation.toArray(),"head animation");
      const aY=[],bY=[];
      for(let j=0;j<4;j++){
        const p=phase+(j===0||j===3?0:Math.PI),lift=.12*Math.max(0,-Math.cos(p))**2*scale;
        const aa=range(al[j]),bb=range(bl[j]);aY.push(aa.min);bY.push(bb.min);
        r.beforeMaxPenetration=Math.max(r.beforeMaxPenetration,-aa.min);r.afterMaxPenetration=Math.max(r.afterMaxPenetration,-bb.min);
        const knee=bl[j].children.find(o=>o.isGroup),foot=knee.children.find(o=>o.isGroup);
        const footRange=range(foot),up=new T.Vector3(0,1,0).applyQuaternion(foot.getWorldQuaternion(new T.Quaternion()));
        r.afterMaxFootTilt=Math.max(r.afterMaxFootTilt,up.angleTo(new T.Vector3(0,1,0)));
        check(near(bb.min,lift),"all limb vertices clear floor/support");
        check(near(footRange.min,lift),"sole target");
        check(near(footRange.min,bb.min),"sole lowest contact");
        check(up.distanceTo(new T.Vector3(0,1,0))<1e-6,"level sole");
        equal(al[j].position.toArray(),bl[j].position.toArray(),"same hip mount");
        check(near(bl[j].getWorldPosition(new T.Vector3()).distanceTo(knee.getWorldPosition(new T.Vector3())),.43*scale),"rigid upper link");
        check(near(knee.getWorldPosition(new T.Vector3()).distanceTo(foot.getWorldPosition(new T.Vector3())),.41*scale),"rigid lower link");
        check(near(foot.getWorldPosition(new T.Vector3()).z,(()=>{const local=new T.Vector3(bl[j].position.x,0,bl[j].position.z+.04*Math.sign(bl[j].position.z)-.27*Math.sin(p));return a.root.localToWorld(local).z})()),"stride position");
        if(Math.cos(p)>=-1e-12){r.stanceSamples++;if(Math.abs(aa.min)<=.005)r.beforeContact++;if(Math.abs(bb.min)<=.005)r.afterContact++;r.beforeMaxAbsStanceError=Math.max(r.beforeMaxAbsStanceError,Math.abs(aa.min));r.afterMaxAbsStanceError=Math.max(r.afterMaxAbsStanceError,Math.abs(bb.min))}
        else r.afterMaxSwingLift=Math.max(r.afterMaxSwingLift,bb.min);
      }
      const am=Math.min(...aY),bm=Math.min(...bY);r.beforeMaxAllFeetGap=Math.max(r.beforeMaxAllFeetGap,am);r.afterMaxAllFeetGap=Math.max(r.afterMaxAllFeetGap,bm);
      check(Math.abs(bm)<1e-6,"at least one pair on floor");
    }
    // Budget and support are independent of pose; include existing shadow, strips, head and body.
    r.beforeGeometry=range(a.root);r.afterGeometry=range(b.root);
    check(r.beforeGeometry.tris===r.afterGeometry.tris,"triangle parity");
    check(r.afterGeometry.meshes-r.beforeGeometry.meshes===8,"bounded visual mesh growth");
    check(r.beforeContact<r.stanceSamples&&r.afterContact===r.stanceSamples,"before fails and after succeeds");
    ka.dispose();kb.dispose();output.push(r);
  }
  // Exercise the real act modules and compare status, cover, root path, camera and scene lifecycle.
  // Renderer records actual Three scene/camera, not pixels, WebGL, browser input or frame time.
  let ticks=0,draws=0;const statuses=[];
  for(const id of [2,3,5])for(const hz of [30,60,120])for(const touch of [false,true]){
    const frames=[null,null];
    const modules=[before,after].map((kit,i)=>actLoad(id,kit).create({render(scene,camera){frames[i]={scene,camera}}}));
    const dt=1/hz,sec=id===2?15:id===3?18:25;
    for(let j=0;j<sec*hz;j++){
      const t=j*dt,step=Math.floor(t*4),controls={left:step%7===0,right:step%7===4,action:step%5!==0,
        pressLeft:j%Math.max(1,Math.floor(hz*.7))===0&&step%3===0,pressAction:j%Math.max(1,Math.floor(hz*.7))===0&&step%3===1,pressRight:j%Math.max(1,Math.floor(hz*.7))===0&&step%3===2};
      for(const m of modules)m.step(dt,{...controls});ticks++;
      equal(modules[0].status(),modules[1].status(),"real act status parity");
      if(j===hz*3||j===hz*7)equal(modules[0].cover(),modules[1].cover(),"cover parity");
      if(j%Math.max(1,Math.floor(hz/5))===0){
        for(const m of modules)m.draw(touch?390/844:1280/720,.2);draws++;
        for(const f of frames)check(f?.scene?.isScene&&f?.camera?.isPerspectiveCamera,"render callback");
        equal(frames[0].camera.position.toArray(),frames[1].camera.position.toArray(),"camera");
        equal(frames[0].camera.projectionMatrix.toArray(),frames[1].camera.projectionMatrix.toArray(),"projection");
        const roots=frames.map(f=>f.scene.children.find(o=>o.isGroup&&legGroups(o).length===4));
        check(roots.every(Boolean),"animal root in real act");
        equal(roots[0].position.toArray(),roots[1].position.toArray(),"act root location");
        equal(roots[0].rotation.toArray(),roots[1].rotation.toArray(),"act root orientation");
        equal(roots[0].visible,roots[1].visible,"act visibility");
      }
    }
    statuses.push({id,hz,touch,final:modules[1].status().result});
    for(const m of modules)m.dispose();
    for(const f of frames)check(f.scene.children.length===0,"scene cleared");
  }
  return {assertions,ticks,draws,output,statuses};
};
const wins=function(T,before,after,actLoad){
  const results=[]; let asserts=0;
  const ck=(v,m)=>{asserts++;if(!v)throw Error(m)};
  for(const id of [2,3,5])for(const hz of [30,60,120]){
    const dt=1/hz, games=[before,after].map(k=>actLoad(id,k).create({render(){}}));
    let ticks=0,limit=hz*80;
    for(;ticks<limit;ticks++){
      const s=games[0].status();if(s.result)break;
      let controls={};
      if(id===2){
        const target=['LEFT','CENTER','RIGHT'].indexOf(s.message.split(' • ')[0]);
        controls={action:true,pressLeft:target!==-1&&target<s.lane,pressRight:target!==-1&&target>s.lane};
      }else if(id===3){
        const m=s.message.match(/^REPEAT • (\d+)\/(\d+)/);
        if(m){
          const target=[[1,0],[2,0,1],[0,1,2,1],[1,2,2,0,1]][Math.round(s.progress*4)]?.[Number(m[1])];
          controls={pressLeft:target===0,pressAction:target===1,pressRight:target===2};
        }
      }else{
        controls={left:s.message.startsWith('GO LEFT'),right:s.message.startsWith('GO RIGHT'),action:s.message.startsWith('RUN')||s.message.startsWith('FINISH')};
      }
      for(const g of games)g.step(dt,{...controls});
      ck(JSON.stringify(games[0].status())===JSON.stringify(games[1].status()),'winning path status parity');
      if(ticks%hz===0)for(const g of games)g.draw(16/9,.2);
    }
    const final=games[1].status();
    ck(final.result==='won',`act ${id} @${hz}: ${JSON.stringify(final)}`);
    for(const g of games)g.dispose();
    results.push({id,hz,ticks,result:final.result,metric:final.metric});
  }
  return {assertions:asserts,results}
};
const results=paired(T,...kits,load),success=wins(T,...kits,load);
console.log(JSON.stringify({results,success},null,2));
