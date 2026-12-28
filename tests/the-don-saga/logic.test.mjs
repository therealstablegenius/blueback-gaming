import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../../public/the-don-saga',import.meta.url));
const src=fs.readFileSync(path.join(root,'engine.js'),'utf8');
const games=fs.readdirSync(root).filter(x=>fs.existsSync(path.join(root,x,'config.js')));
function harness(game){
 const els=new Map(),storage=new Map();
 let c={};
 function element(id=''){return {textContent:'',style:{},dataset:{},checked:id!=='reduceSetting',value:'35',hidden:false,disabled:false,addEventListener(){},replaceChildren(){this.children=[]},appendChild(b){(this.children??=[]).push(b)},append(...b){(this.children??=[]).push(...b)},setAttribute(){},getContext(){return ctx},setPointerCapture(){},classList:{toggle(){}}}}
 const gradient={addColorStop(){}},ctx=new Proxy({}, {get(_,k){if(k==='createImageData')return (w,h)=>({data:new Uint8ClampedArray(w*h*4)});if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>gradient;return ()=>{}},set(){return true}});
 const doc={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,element(id));return els.get(id)},createElement:()=>element(),querySelectorAll:()=>[]};
 c={console,document:doc,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},location:{search:'?audit=1',protocol:'http:',href:'http://localhost/'},performance:{now:()=>0},requestAnimationFrame(){},innerWidth:390,innerHeight:844,matchMedia:()=>({matches:true}),setTimeout:()=>1,clearTimeout(){},URLSearchParams,URL,Uint8ClampedArray,Float32Array,Math,JSON,Set,Map,Number,Boolean,Array,Error,window:null,addEventListener(){}};
 c.window=c;
 vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(root,game,'config.js'),'utf8'),c);vm.runInContext(src,c);
 return {a:c.__DON_SAGA_AUDIT__,game:c.DON_GAME,doc};
}
function bfs(m,x,y,tx,ty){let q=[[x,y]],prev=new Map([[x+','+y,null]]);for(let n=0;n<q.length;n++){let [i,j]=q[n];if(i===tx&&j===ty){let out=[],k=i+','+j;while(prev.get(k)){out.unshift(k.split(',').map(Number));k=prev.get(k)}return out}for(let [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){let u=i+dx,v=j+dy,k=u+','+v;if(m[v]?.[u]===0&&!prev.has(k)){prev.set(k,i+','+j);q.push([u,v])}}}throw Error('unreachable objective')}
let allTitles=new Set(),allIds=new Set(),allSound=new Set();
for(const slug of games)test(slug+' — thirteen sequences and real game logic',()=>{
 const {a,game,doc}=harness(slug),all=a.scenes();assert.equal(all.length,13);
 for(let i=0;i<13;i++){
  const scene=all[i];assert.ok(!allTitles.has(scene.title));allTitles.add(scene.title);assert.ok(!allIds.has(scene.route_id));allIds.add(scene.route_id);assert.ok(!allSound.has(scene.sound.seed));allSound.add(scene.sound.seed);
  a.enter(i);a.render();let attempts=0;
  while(a.get().scene===i&&!a.get().complete){
   assert.ok(++attempts<=5,slug+' '+i+' '+JSON.stringify(a.get().goalPoint));
   const st=a.get(),g=st.goalPoint;assert.ok(g);
   for(const [x,y] of bfs(st.map,Math.floor(st.x),Math.floor(st.y),Math.floor(g.x),Math.floor(g.y))){
    for(let n=0;n<3;n++){let v=a.get(),dx=x+.5-v.x,dy=y+.5-v.y,d=Math.hypot(dx,dy);if(d<.09)break;
     const crouch=g.require==='crouch',run=scene.mode==='chase',speed=(['swim','wade'].includes(scene.mode)?.72:1)*(scene.mode==='escort'?1.9:crouch?1.55:run?4.1:2.65);
     a.look(Math.atan2(dy,dx));a.drive(['w',...(crouch?['c']:[]),...(run?['shift']:[])],Math.max(.025,d/speed-.015));
     assert.ok(!a.get().paused,slug+' unexpected pause '+i+' '+scene.mode);
    }
   }
   if(g.require==='crouch')a.drive(['c'],.05);
   if(scene.mode==='listen')a.drive([],2.65);
   if(scene.mode==='repair'){a.use();a.use();}
   a.use();
   if(a.get().paused&&!a.get().complete){let good=game.data[i].choice?.good;let b=doc.getElementById('dialogButtons').children?.find(x=>x.textContent===good);assert.ok(b,slug+' unexpected modal '+i+' '+doc.getElementById('dialogTitle').textContent);b.onclick();}
  }
  if(i<12)assert.equal(a.get().scene,i+1);else assert.ok(a.get().complete);
 }
});
test('117 unique sequence identities and sound cue profiles',()=>{assert.equal(games.length,9);assert.equal(allTitles.size,117);assert.equal(allIds.size,117);assert.equal(allSound.size,117)});
