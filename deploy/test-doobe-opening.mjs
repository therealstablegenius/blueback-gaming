import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const src=readFileSync(process.env.STORY_ENGINE_SOURCE || 'axiom0-casino/floor/story-engine.js','utf8');
const start=src.indexOf('async function chapter(c, i) {');
const end=src.indexOf('/* ---------------- start ---------------- */',start);
assert.ok(start>=0 && end>start);
const chapterSource=src.slice(start,end);

async function exercise({id='doobeflunkin',i=0,heading='INT. CLASSROOM — MORNING',first=true,fail=false}={}){
  const trace=[], g={mode:null}, mode={walk:true}, elements=new Map();
  const $=id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id);};
  let attempts=0;
  const sandbox={g,config:{id},$,goal(){},meter(){},tilt:0,
    async setScene(text){trace.push(['scene',text]);if(fail && ++attempts===1)throw Error('fixture preparation fault');g.mode=mode;},
    async fade(fn){trace.push(['fade']);await fn();},
    async slug(text,opening=false){trace.push(['slug',text,g.mode===mode]);if(opening) trace.push(['opening-card']);},
    bring(who){trace.push(['bring',who]);},who:'',async talk(lines){trace.push(['talk',lines[0][1],g.mode===mode]);},
    console:{error(){trace.push(['fallback']);}}
  };
  const headingBeat={k:'place',text:heading}, line={k:'line',who:'TEACHER',text:'Keep learning.'};
  const chapter={level:i+1,act:'I',actTitle:'LEARN',title:'FIXTURE',beats:first?[headingBeat,line]:[{k:'title',text:'Prelude'},headingBeat,line]};
  await vm.runInNewContext(chapterSource+'\nchapter',sandbox)(chapter,i);
  return trace;
}

test('first indoor DooBeFlunkin set appears before the act heading; movement waits for original place beat',async()=>{
  assert.deepEqual(await exercise(),[
    ['scene','INT. CLASSROOM — MORNING'],['slug','ACT I — LEARN',false],['opening-card'],
    ['slug','INT. CLASSROOM — MORNING',true],['bring','TEACHER'],['talk','Keep learning.',true]
  ]);
});
test('other anthology title retains original fade and act order',async()=>{
  assert.deepEqual((await exercise({id:'alone'})).slice(0,4),[
    ['slug','ACT I — LEARN',false],['fade'],['scene','INT. CLASSROOM — MORNING'],['slug','INT. CLASSROOM — MORNING',true]
  ]);
});
test('subsequent level retains normal scene transition',async()=>{
  assert.deepEqual((await exercise({i:3})).slice(0,4),[
    ['slug','ACT I — LEARN',false],['fade'],['scene','INT. CLASSROOM — MORNING'],['slug','INT. CLASSROOM — MORNING',true]
  ]);
});
test('exterior / non-leading place is not prepared early',async()=>{
  assert.deepEqual((await exercise({heading:'EXT. GARDEN'})).slice(0,3),[['slug','ACT I — LEARN',false],['fade'],['scene','EXT. GARDEN']]);
  assert.deepEqual((await exercise({first:false})).slice(0,4),[['slug','ACT I — LEARN',false],['slug','Prelude',false],['fade'],['scene','INT. CLASSROOM — MORNING']]);
});
test('preparation failure falls back to original fade and still plays exact line',async()=>{
  const trace=await exercise({fail:true});assert.deepEqual(trace.slice(0,5),[['scene','INT. CLASSROOM — MORNING'],['fallback'],['slug','ACT I — LEARN',false],['fade'],['scene','INT. CLASSROOM — MORNING']]);assert.deepEqual(trace.at(-1),['talk','Keep learning.',true]);
});
// Execute the real slug() implementation with controlled time, including error cleanup.
test('opening card stays active for the authored wait in normal and reduced motion and cleans up on rejection',async()=>{
 const a=src.indexOf('async function slug('),b=src.indexOf('async function cueCard(',a);
 assert.ok(a>=0&&b>a);
 for(const STILL of [false,true]) for(const reject of [false,true]){
  const classes=new Set(['on']); const el={textContent:'',offsetWidth:100,classList:{add:n=>classes.add(n),remove:n=>classes.delete(n)}};
  let release,fail,delay;
  const pause=ms=>{delay=ms;return new Promise((yes,no)=>{release=yes;fail=no;});};
  const slug=vm.runInNewContext(src.slice(a,b)+'\nslug',{$:()=>el,STILL,pause});
  const p=slug('ACT I — LEARN',true);
  assert.equal(classes.has('doobe-opening'),true);assert.equal(classes.has('on'),false);
  assert.equal(el.textContent,'ACT I — LEARN');assert.equal(delay,STILL?0.5:2.2);
  if(reject){fail(Error('fixture'));await assert.rejects(p,/fixture/);}else{release();await p;}
  assert.equal(classes.has('doobe-opening'),false);
  assert.equal(classes.has('on'),false);
 }
});
