// Source-handler replay with stub DOM/renderer/assets. Not a browser or an audio test.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const rel='axiom0-casino/floor/drag.js', sha='a631fe00aec7257c12c782eb3bc6ab8b3492cc2e';
const candidate=process.env.CANDIDATE_DIR||root, base=process.env.BASE_DIR;
const revisions=[base?fs.readFileSync(path.join(base,rel),'utf8'):execFileSync('git',['show',sha+':'+rel],{cwd:root,encoding:'utf8'}),fs.readFileSync(path.join(candidate,rel),'utf8')];
const THREE=await import(pathToFileURL(path.resolve(process.env.THREE_MODULE||path.join(candidate,'dist-casino/casino-floor/three.module.js'))));
const D=await import(pathToFileURL(path.join(candidate,'src/drag-core.mjs')));
const walk=fs.readFileSync(path.join(candidate,'axiom0-casino/floor/walk-kit.js'),'utf8');
const boxes=new Function('THREE',walk.slice(walk.indexOf('export function boxes('),walk.indexOf('export { THREE }')).replace('export function','function')+'\nreturn boxes;')(THREE);
class Elem {
 constructor(){this.hidden=true;this.value='';this.textContent='';this.style={};this.classList={toggle(){}};this.attrs={};this.children=[];this.ev={};}
 addEventListener(t,f){(this.ev[t]??=[]).push(f);}
 trigger(t,e={}){for(const f of this.ev[t]||[])f({preventDefault(){},...e});}
 setAttribute(k,v){this.attrs[k]=v;}
 replaceChildren(...a){this.children=a;}
 focus(){this.focused=true;}
}
function execute(src, mobile, two) {
 const elems=new Map(), e=id=>{if(!elems.has(id))elems.set(id,new Elem());return elems.get(id)};
 e('tree').children=Array.from({length:4},()=>new Elem);
 const events={}, saved={}, callbacks=[], window={}, doc={body:new Elem(),getElementById:e,createElement:()=>new Elem()}, noop=()=>{};
 let clock=0;
 class Renderer { constructor(){this.shadowMap={};this.domElement={width:0};} setPixelRatio(x){this.pr=x;} getPixelRatio(){return this.pr;} setSize(x){this.domElement.width=Math.floor(x*this.pr);} render(){} }
 class AudioContext { constructor(){this.destination={};} resume(){} createOscillator(){return {frequency:{value:0},connect:()=>{},start(){}}} createBiquadFilter(){return {frequency:{value:0},connect:x=>x}} createGain(){return {gain:{value:0},connect(){}}} }
 class Crowd { dress(){} dressed(){} place(){} placed(){} }
 class LiveLine { constructor(){} send(){throw Error('unexpected network call')} }
 const vehicle=()=>{let g=new THREE.Group();g.userData.L=4.6;return g;};
 const howard=()=>{let g=new THREE.Group();g.userData.howard={halo:{},aura:{},glow:{}};return g;};
 const T={...THREE,WebGLRenderer:Renderer}, math=Object.create(Math);math.random=()=>.5;
 const vars={THREE:T,D,boxes,board:()=>({g:{fillRect(){},fillText(){}},t:{}}),has3D:()=>true,LOW:mobile,STILL:mobile,place:noop,LiveLine,buildAero:vehicle,makeVehicle:vehicle,buildHoward:howard,animateHuman:noop,Crowd,document:doc,location:{search:'',origin:'http://local'},localStorage:{getItem:()=>null,setItem:(k,v)=>saved[k]=v},window,innerWidth:mobile?390:1280,innerHeight:mobile?844:900,devicePixelRatio:1,requestAnimationFrame:f=>callbacks.push(f),performance:{now:()=>clock},AudioContext,addEventListener:(t,f)=>(events[t]??=[]).push(f),Math:math};
 new Function(...Object.keys(vars),src.replace(/^import .*;$/gm,''))(...Object.values(vars));
 const tick=()=>{clock+=50;assert.equal(callbacks.length,1);callbacks.shift()(clock);};
 const press=(code)=>{for(const fn of events.keydown)fn({code,repeat:false,preventDefault(){},timeStamp:clock});};
 const go=()=>mobile?e('b-go').trigger('pointerdown',{timeStamp:clock}):press('Space');
 const boost=()=>mobile?e('b-burst').trigger('pointerdown',{timeStamp:clock}):press('KeyB');
 assert.equal(e('menu').hidden,false);assert.equal(e('pick').children.length,5);
 e(two?'two':'race').trigger('click');
 const r=window.Drag.race;assert.ok(r);assert.equal(e('dash').hidden,false);
 while(r.t<.1)tick();
 go();if(two)press('Enter');
 assert.ok(r.me.left>=0);
 let boosted=false, n=0;
 while(e('end').hidden&&n++<1000){
   if(r.me.rpm>.91&&r.me.gear<4&&r.me.gap===0)go();
   if(!boosted&&r.me.s>30){boost();boosted=true;}
   if(two&&r.you.rpm>.91&&r.you.gear<4&&r.you.gap===0)press('Enter');
   tick();
 }
 assert.equal(e('end').hidden,false);assert.ok(r.me.time>0);assert.ok(r.me.s>=D.QUARTER);assert.ok(boosted);
 const summary={meTime:r.me.time,meDistance:r.me.s,gear:r.me.gear,trap:r.me.trap,left:r.me.left,foeTime:r.you.time,result:e('end-t').textContent,stats:e('end-b').textContent,saved:JSON.parse(saved['bb-drag'])};
 e('back').trigger('click');assert.equal(e('menu').hidden,false);assert.equal(window.Drag.race,null);
 return summary;
}
for(const [label,mobile,two] of [['desktop ladder',false,false],['compact touch ladder',true,false],['desktop two-player keyboard',false,true]])test(label+' source-handler replay: paired baseline and candidate',()=>{
 const a=execute(revisions[0],mobile,two),b=execute(revisions[1],mobile,two);
 assert.deepEqual(a,b);console.log(label,JSON.stringify(a));
});
