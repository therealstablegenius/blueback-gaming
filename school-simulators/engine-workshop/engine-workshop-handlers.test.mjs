import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {initialState,step,setFault,reading,angles,comparison,dialAngles} from './engine-workshop-core.js';
const source=readFileSync(new URL('./engine-workshop.js',import.meta.url),'utf8');
function fixture(){
 const elements=new Map(),spools=[];
 function element(id){
  if(!elements.has(id))elements.set(id,{id,value:'',textContent:'',disabled:false,hidden:false,handlers:{},dataset:{},addEventListener(type,fn){this.handlers[type]=fn;},setAttribute(k,v){this[k]=v;}});
  return elements.get(id);
 }
 for(const spool of ['fan','core'])for(const dir of [-1,1]){const b=element(spool+dir);b.dataset={spool,dir:String(dir)};spools.push(b);}
 const doc={getElementById:element,querySelectorAll:()=>spools};
 const head=source.slice(0,source.indexOf('const audio=')).replace(/^import .*;\n/gm,'');
 const unavailable=source.slice(source.indexOf('function unavailable('),source.indexOf('function environment('));
 assert(head.includes('function index(')&&unavailable.includes('enable(false)'));
 const run=new Function('document','initialState','step','setFault','reading','angles','comparison','dialAngles',head+'\n'+unavailable+`
 let lost=false,rendered=null,count=0;
 draw=(proposed=s)=>{if(lost)return false;rendered=JSON.stringify(proposed);count++;return true;};
 // Synthetic context visibility: mirrors the renderer's isContextLost check.
 if(typeof graphicsAvailable!=='undefined')graphicsAvailable=()=>!lost;
 enable(true);update();draw(s);
 return {lose:()=>{lost=true;},restore:()=>{lost=false;enable(true);update();draw(s);},state:()=>JSON.parse(JSON.stringify(s)),rendered:()=>JSON.parse(rendered),count:()=>count};
 `);
 const api=run(doc,initialState,step,setFault,reading,angles,comparison,dialAngles);
 return {...api,element,click:id=>element(id).handlers.click(),key:(code,repeat=false)=>element('view').handlers.keydown({code,repeat,preventDefault(){}})};
}
for(const op of ['core1','fault','reset','key'])test('context already lost before event blocks '+op,()=>{
 const f=fixture();f.click('core1');const prior=f.state(),count=f.count();assert.equal(prior.core,1);
 f.lose();if(op==='key')f.key('KeyL');else f.click(op);
 assert.deepEqual(f.state(),prior);assert.deepEqual(f.rendered(),prior);assert.equal(f.count(),count);
 assert(f.element('fault').disabled);assert(f.element('reset').disabled);assert(f.element('camera').disabled);
 assert.equal(f.element('core').value,'15°');assert.equal(f.element('indicator').value,'15°');
 f.restore();f.click('core1');assert.equal(f.state().core,2);assert.deepEqual(f.rendered(),f.state());
});
test('healthy indexed and fault commands preserve core and use signed text across wrap',()=>{
 const f=fixture();f.key('KeyJ');f.key('KeyJ',true);assert.equal(f.state().core,23);
 f.click('fault');assert.equal(f.element('core').value,'345°');assert.equal(f.element('indicator').value,'15°');
 assert(f.element('comparison').textContent.includes('+30°'));assert.deepEqual(f.rendered(),f.state());
 f.click('fault');assert.equal(f.element('indicator').value,'345°');f.click('reset');assert.deepEqual(f.state(),initialState());
});
