import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import * as Three from '../../../in-the-margin/game/js/three.module.js';

const BASE='431c794f44fe5ab4d6d27e8305659617b5eae9fe';
const PATH='axiom0-casino/floor/prison-werewolf.js';
const base=process.env.BASELINE_SOURCE ? readFileSync(process.env.BASELINE_SOURCE,'utf8') : execFileSync('git',['show',BASE+':'+PATH],{encoding:'utf8'});
const candidate=readFileSync(PATH,'utf8');
const drac=readFileSync('axiom0-casino/floor/afro-drac.js','utf8');
const html=readFileSync('axiom0-casino/floor/prison-werewolf.html','utf8');
const output=process.env.EVIDENCE_DIR;
assert.equal(Three.REVISION,'170');
const EPS=0.00001;
const codes=[...html.matchAll(/data-code="([^"]+)"/g)].map(m=>m[1]);

// CPU integration fixture: actual game and Three scene construction, mocked DOM,
// renderer and event delivery. No browser, GPU, audio or input latency claim.
function fixture(source,profile){
  const events=()=>({listeners:new Map(),addEventListener(k,f){if(!this.listeners.has(k))this.listeners.set(k,[]);this.listeners.get(k).push(f);},emit(k,e={}){for(const f of this.listeners.get(k)||[])f({preventDefault(){},target:{closest:()=>null},...e});}});
  const el=()=>({...events(),style:{},attrs:{},clientWidth:profile.coarse?390:960,clientHeight:profile.coarse?844:600,setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},append(){},getContext(){return{fillRect(){},strokeRect(){},fillText(){}}},setPointerCapture(){}});
  const buttons=Object.fromEntries(codes.map(code=>[code,{...el(),dataset:{code}}]));
  const elements=new Map();
  const document={...events(),hidden:false,getElementById(id){if(!elements.has(id))elements.set(id,el());return elements.get(id)},createElement:()=>el(),querySelectorAll:()=>Object.values(buttons)};
  const evt=events();let reloads=0;
  class StubRenderer{constructor(){this.domElement=el();this.shadowMap={};this.ratio=1}setPixelRatio(x){this.ratio=x}getPixelRatio(){return this.ratio}setSize(w,h){this.domElement.width=Math.floor(w*this.ratio);this.domElement.height=Math.floor(h*this.ratio)}render(){}}
  const THREE={...Three,WebGLRenderer:StubRenderer};
  let seed=123456;
  const math=Object.create(Math);math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const createAfroDrac=new Function('THREE','Math',drac.replace(/^import .*?;\n/m,'').replace('export function','function')+'\nreturn createAfroDrac;')(THREE,math);
  const window={},parts=[];
  const sourceInstrumented='let __fixture=0;\n'+source.replace(/^import .*?;\n/gm,'')
    .replace('const wx=cx-sign*2.05,wz=zc+2.15;','const wx=cx-sign*2.05,wz=zc+2.15; __fixture=id;')
    .replace('  cellPlaque(id,fx+sign*.20','  __fixture=0; cellPlaque(id,fx+sign*.20')
    .replace('normalMatrix.getNormalMatrix(dummy.matrix);','normalMatrix.getNormalMatrix(dummy.matrix); witness(__fixture,section,mat,geo,dummy.matrix);')
    .replace('\nflush();','\nconst staticBatchCount=batches.size; flush();');
  const witness=(id,zone,mat,geo,matrix)=>{
    const mesh=new Three.Mesh(geo,mat);
    mesh.matrixAutoUpdate=false;mesh.matrix.copy(matrix);mesh.updateMatrixWorld(true);
    const bounds=new Three.Box3().setFromObject(mesh,true);
    parts.push({id,zone,mat,mesh,bounds,tris:(geo.index?.count||geo.attributes.position.count)/3});
  };
  const f=new Function('THREE','createAfroDrac','document','window','location','matchMedia','devicePixelRatio','ResizeObserver','addEventListener','requestAnimationFrame','Math','witness',
    sourceInstrumented+'\nreturn {scene,camera,keys,staticBatchCount,shattered,sched};');
  const state=f(THREE,createAfroDrac,document,window,{search:profile.query,reload(){reloads++}},q=>({matches:q.includes('pointer')?profile.coarse:q.includes('reduced')?true:false}),1,class{observe(){}},evt.addEventListener.bind(evt),()=>{},math,witness);
  return {...state,parts,game:window.PW,evt,buttons,document,reloads:()=>reloads};
}
const profiles=[{name:'high',query:'?quality=high',coarse:false},{name:'default',query:'',coarse:false},{name:'touch-low',query:'?quality=low',coarse:true}];
const pairs=profiles.map(p=>({p,b:fixture(base,p),a:fixture(candidate,p)}));
function top(parts,x,z){
  const ray=new Three.Raycaster(new Three.Vector3(x,1.32,z),new Three.Vector3(0,-1,0));
  return ray.intersectObjects(parts.map(p=>p.mesh),false)[0]?.point.y;
}
function overlaps(a,b,tol=EPS){return ['x','y','z'].every(k=>Math.min(a.max[k],b.max[k])-Math.max(a.min[k],b.min[k])>=-tol);}
const close=(a,b)=>Math.abs(a-b)<EPS;
function inspect(f){
  const result={cells:[],architectureTriangles:f.parts.reduce((s,p)=>s+p.tris,0),fixtureTriangles:f.parts.filter(p=>p.id).reduce((s,p)=>s+p.tris,0),staticBatches:f.staticBatchCount};
  for(const cell of f.game.cells){
    const sign=cell.side==='left'?1:-1,wx=cell.inside.x-sign*2.05,wz=cell.inside.z+2.15,sz=cell.inside.z+.95;
    const own=f.parts.filter(p=>p.id===cell.id);
    assert.ok(own.length>0);
    const byBounds=(pred)=>own.filter(p=>pred(p.bounds));
    const sink=byBounds(b=>b.max.y<.98&&b.max.y>.70);
    const shelf=byBounds(b=>b.max.y>1.33&&Math.abs((b.max.z+b.min.z)/2-sz)<.65);
    // 12 bowl interior and four rim points, sampled from actual Three triangle ray intersections.
    const interior=[];for(const dx of [.02,.09,.17])for(const dz of [-.23,-.14,.14,.23])interior.push(top(sink,wx+sign*dx,wz+dz));
    const rims=[top(sink,wx+sign*.30,wz),top(sink,wx-sign*.29,wz+.22),top(sink,wx+sign*.095,wz+.36),top(sink,wx+sign*.095,wz-.36)];
    // Wall layers are actual authored room geometry, not an assumed plane.
    const wall=f.parts.filter(p=>!p.id&&p.zone==='hall'&&sign*(p.bounds.min.x+p.bounds.max.x)/2 < -13.60&&p.bounds.min.z<wz&&p.bounds.max.z>wz);
    const wallAtSink=wall.filter(p=>p.bounds.min.y<=.83&&p.bounds.max.y>=.83);
    const wallAtShelf=wall.filter(p=>p.bounds.min.y<=1.38&&p.bounds.max.y>=1.38);
    const wallFace=(list)=>sign===1?Math.max(...list.map(p=>p.bounds.max.x)):Math.min(...list.map(p=>p.bounds.min.x));
    const rear=(list)=>sign===1?Math.min(...list.map(p=>p.bounds.min.x)):Math.max(...list.map(p=>p.bounds.max.x));
    const sinkGap=sign*(rear(sink)-wallFace(wallAtSink)),shelfGap=sign*(rear(shelf)-wallFace(wallAtShelf));
    // Count backing zones that both touch the rear ledge/shelf and actually intersect wall material.
    const sinkBack=sink.filter(p=>wallAtSink.some(w=>overlaps(p.bounds,w.bounds)));
    const shelfBack=shelf.filter(p=>wallAtShelf.some(w=>overlaps(p.bounds,w.bounds)));
    const supported=list=>list.filter(p=>own.some(o=>o!==p&&overlaps(o.bounds,p.bounds)&&!wall.some(w=>overlaps(o.bounds,w.bounds)))).length;
    const faucet=byBounds(b=>b.min.y>.92&&b.min.y<1.0&&b.max.y<1.27&&b.max.y>1.21&&b.max.x-b.min.x<.075);
    assert.equal(faucet.length,1);
    const fixtureTop=top(sink,wx-sign*.27,wz);
    const faucetGap=faucet[0].bounds.min.y-fixtureTop;
    result.cells.push({id:cell.id,interior,rims,sinkGap,shelfGap,backing:supported(sinkBack),shelfSupports:supported(shelfBack),faucetGap});
  }
  return result;
}
const metrics=pairs.map(({p,b,a})=>({profile:p.name,before:inspect(b),after:inspect(a)}));
test('source scope: only the sanitary fixture block changes, all code outside it byte-identical',()=>{
  const clean=s=>s.replace(/(  const wx=cx-sign\*2\.05,wz=zc\+2\.15;\n)[\s\S]*?(  cellPlaque\(id,fx\+sign\*\.20)/,'$1$2');
  assert.notEqual(candidate,base);assert.equal(clean(candidate),clean(base));
});
test('all six basins per tier: raised insert replaced with 190 mm recessed bowl and retained 945 mm rim',()=>{
  for(const {before,after} of metrics)for(let i=0;i<6;i++){
    const b=before.cells[i],a=after.cells[i];
    assert.ok(b.interior.every(y=>close(y,.975)));assert.ok(b.rims.every(y=>close(y,.945)));
    assert.ok(a.interior.every(y=>close(y,.755)));assert.ok(a.rims.every(y=>close(y,.945)));
    assert.ok(close(a.rims[0]-a.interior[0],.19));
  }
});
test('all six mirrored wash stations per tier: wall backing, two shelf supports and faucet contact',()=>{
  for(const {before,after} of metrics)for(let i=0;i<6;i++){
    const b=before.cells[i],a=after.cells[i];
    assert.ok(b.sinkGap>.20&&b.shelfGap>.30&&b.faucetGap>.03);
    assert.ok(a.sinkGap<=-0.009&&a.shelfGap<=-0.009&&Math.abs(a.faucetGap)<EPS);
    assert.equal(a.backing,1);assert.equal(a.shelfSupports,2);
  }
});
test('quality and geometry budgets: same static batch counts, existing materials, bounded new triangles',()=>{
  for(let k=0;k<metrics.length;k++){
    const {before,after}=metrics[k],{b,a}=pairs[k];
    assert.equal(after.staticBatches,before.staticBatches);
    assert.equal(new Set(b.parts.map(p=>p.mat)).size,new Set(a.parts.map(p=>p.mat)).size);
    const increase=after.architectureTriangles-before.architectureTriangles;
    assert.equal(increase,after.fixtureTriangles-before.fixtureTriangles);
    assert.ok(increase>0&&increase<=2400);
    assert.ok(a.parts.every(p=>p.mesh.geometry.attributes.position.array.every(Number.isFinite)));
  }
});
function play(f,touch){
  const {game:g,evt,buttons,keys}=f;
  assert.equal(g.cells.length,6);assert.equal(g.pl.form,'human');
  const key=(code)=>{evt.emit('keydown',{code});evt.emit('keyup',{code})};
  const move=()=>{if(touch)buttons.KeyW.emit('pointerdown',{pointerId:1,pointerType:'touch',isPrimary:true});else evt.emit('keydown',{code:'KeyW'});};
  const cancel=()=>{if(touch)buttons.KeyW.emit('pointercancel',{pointerId:1});else evt.emit('blur');};
  const toggle=(code)=>touch?buttons[code].emit('click'):key(code);
  const tick=(n)=>{for(let i=0;i<n;i++)g.step(.05);};
  const start=g.playerGroup.position.z;
  move();tick(10);cancel();assert.ok(!keys.KeyW);const end=g.playerGroup.position.z;tick(4);assert.equal(g.playerGroup.position.z,end);assert.ok(close(start-end,2.5));
  toggle('KeyQ');assert.equal(g.pl.form,'wolf');toggle('KeyQ');assert.equal(g.pl.form,'human');
  toggle('KeyV');assert.equal(g.pl.form,'drac');if(touch){buttons.Space.emit('pointerdown',{pointerId:2,pointerType:'touch',isPrimary:true});buttons.Space.emit('pointerup',{pointerId:2});}else key('Space');tick(4);assert.ok(g.pl.y>0);
  tick(80);assert.equal(g.pl.y,0);toggle('KeyV');assert.equal(g.pl.form,'human');
  toggle('KeyC');assert.equal(g.pl.crouch,true);toggle('KeyC');assert.equal(g.pl.crouch,false);
  assert.equal(g.escaped,0);assert.ok(g.cells.every(c=>c.locked&&!c.smashed));
  toggle('KeyY');assert.equal(f.reloads(),1);
  return {movement:start-end,forms:g.pl.form,crouch:g.pl.crouch,escaped:g.escaped,reloads:f.reloads()};
}
test('paired actual source CPU gameplay: keyboard, emulated pointer events, forms, jump, cancel, reset',()=>{
  for(const {p,b,a} of pairs)assert.deepEqual(play(b,p.coarse),play(a,p.coarse));
});
if(output){
  mkdirSync(output,{recursive:true});writeFileSync(resolve(output,'metrics.json'),JSON.stringify(metrics,null,2)+'\n');
  // Actual primitive vertices + transforms from the game's batch path, for a
  // paired offline diagnostic. Exclude other room details and security elements.
  const views={};
  for(const {p,b,a} of pairs)for(const [name,f] of [['baseline',b],['candidate',a]]){
    const cell=f.game.cells[0],wx=cell.inside.x-2.05,wz=cell.inside.z+2.15;
    const parts=f.parts.filter(q=>q.id===cell.id||(!q.id&&q.zone==='hall'&&q.bounds.max.x<-13.5&&q.bounds.min.z<wz&&q.bounds.max.z>wz&&q.bounds.max.y>1.4&&q.bounds.min.y<1));
    views[p.name+'-'+name]=parts.map(q=>{
      const mesh=q.mesh,g=mesh.geometry,idx=g.index,pos=g.attributes.position,tri=[];
      // Use translated local coordinates for diagnostics; clip long walls in plotting.
      for(let j=0;j<(idx?.count||pos.count);j+=3)for(let k=0;k<3;k++){
        const v=new Three.Vector3().fromBufferAttribute(pos,idx?idx.getX(j+k):j+k).applyMatrix4(mesh.matrixWorld);
        tri.push([v.x-wx,v.y,v.z-wz]);
      }
      const data=q.mat.map?.image?.data;
      const rgb=data?Array.from({length:3},(_,c)=>{
        let sum=0,n=0;for(let j=0;j<data.length;j+=4*997){sum+=data[j+c];n++;}return Math.round(sum/n);
      }):q.mat.color?Array.from(q.mat.color.getHexString().match(/../g),v=>parseInt(v,16)):[170,170,170];
      return {geometry:tri,rgb,textured:!!q.mat.map,metalness:q.mat.metalness??0,fixture:!!q.id};
    });
  }
  writeFileSync(resolve(output,'geometry.json'),JSON.stringify(views));
}
