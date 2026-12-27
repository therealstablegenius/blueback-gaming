import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,writeFile,copyFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// The floor's browser ESM lives below an older CommonJS package boundary.
// Match the existing call-manager suite's disposable ESM sandbox; never change production modules.
const moduleDir=await mkdtemp(join(tmpdir(),'blueback-kc-safety-fallback-'));
try{
  await writeFile(join(moduleDir,'package.json'),JSON.stringify({type:'module'}));
  for(const name of ['public-safety-fallback','public-safety-manager','kc-living-core','kc-municipal-justice'])
    await copyFile(new URL('./axiom0-casino/floor/'+name+'.js',import.meta.url),join(moduleDir,name+'.js'));
}catch(err){await rm(moduleDir,{recursive:true,force:true});throw err;}
test.after(()=>rm(moduleDir,{recursive:true,force:true}));
const {mountPublicSafetyFallback}=await import(pathToFileURL(join(moduleDir,'public-safety-fallback.js')).href);
const {PUBLIC_SAFETY_SOURCES}=await import(pathToFileURL(join(moduleDir,'public-safety-manager.js')).href);

class Element extends EventTarget {
  constructor(){super();this.dataset={};this.children=[];this.disabled=false;this.open=false;this.textContent='';this.attrs={};}
  append(...nodes){this.children.push(...nodes);}
  replaceChildren(){this.children=[];}
  setAttribute(k,v){this.attrs[k]=v;}
  showModal(){this.open=true;}
  click(){if(!this.disabled)this.dispatchEvent(new Event('click'));}
}
function fixture(){
  const dialog=new Element(),launcher=new Element();
  const parts=Object.fromEntries(['sources','queue','status','read','advance','auto','reset','map-status'].map(k=>[k,new Element()]));
  const services=['POLICE','FIRE','EMS'].map(service=>{const b=new Element();b.dataset.safetyService=service;return b;});
  dialog.querySelector=sel=>parts[sel.match(/^\[data-safety-(.+)\]$/)?.[1]]??null;
  dialog.querySelectorAll=sel=>sel==='[data-safety-service]'?services:[];
  const doc={getElementById:id=>id==='public-safety'?dialog:id==='public-safety-btn'?launcher:null,createElement:()=>new Element()};
  return {doc,dialog,launcher,parts,services};
}

test('renderer-independent fallback mounts one manual queue for all three services, with explicit SIM and no auto',()=>{
  const f=fixture(),previous=globalThis.document;
  globalThis.document=f.doc;
  try{
    let current=480;const manager=mountPublicSafetyFallback(f.doc,{clock:()=>current});
    assert.equal(f.dialog.dataset.safetyMode,'manual');
    assert.equal(f.parts.auto.disabled,true);
    assert.match(f.parts['map-status'].textContent,/No vehicle animation or automatic SIM calls/);
    assert.equal(mountPublicSafetyFallback(f.doc),null);
    f.launcher.click();assert.equal(f.dialog.open,true);
    // Assert ordered complete catalog contents, not a fixed source count: a
    // separately reviewed catalog may gain link-only historical references.
    assert.deepEqual(f.parts.sources.children.map(li=>[li.children[0].textContent,li.children[0].href]),
                     PUBLIC_SAFETY_SOURCES.map(s=>[s.label,s.url]));
    for(const service of f.services)service.click();
    assert.deepEqual(manager.snapshot().map(c=>c.source),['SIM','SIM','SIM']);
    assert.deepEqual(manager.snapshot().map(c=>c.asset),['police','fire','ambulance']);
    // Browser fixtures must assert the actual SIM-numeric ID and separate service field.
    for(const [i,call] of manager.snapshot().entries()){
      const id='SIM-'+String(i+1).padStart(3,'0');
      assert.equal(call.id,id);
      assert.ok(f.parts.queue.children[i].textContent.startsWith(id+' · '+call.service+' · '));
    }
    assert.ok(manager.snapshot().every(c=>c.unit&&c.crew.length));
    const assigned=manager.snapshot().map(c=>c.unit);
    current=1200;
    assert.equal(manager.clock(),480); // fallback stays on the frozen exercise shift
    f.parts.auto.click();assert.equal(manager.auto,false);
    for(let i=0;i<6;i++)f.parts.advance.click();
    assert.ok(manager.snapshot().every(c=>c.status==='COMPLETE_SIM'));
    assert.deepEqual(manager.snapshot().map(c=>c.unit),assigned);
    f.parts.reset.click();assert.equal(manager.snapshot().length,0);
  }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('normal map retains exclusive ownership; fallback creates no queue or controls',()=>{
  const f=fixture();f.dialog.dataset.safetyMode='world';let attempts=0;
  assert.equal(mountPublicSafetyFallback(f.doc,{connect:()=>{attempts++;}}),null);
  assert.equal(attempts,0);assert.equal(f.parts.auto.disabled,false);
});
test('missing panel or fallback controls fail closed',()=>{
  assert.equal(mountPublicSafetyFallback({getElementById:()=>null}),null);
  const f=fixture();f.dialog.querySelector=()=>null;
  assert.equal(mountPublicSafetyFallback(f.doc,{connect:()=>assert.fail('must not mount')}),null);
});
test('independent module included in HTML and build and regular renderer marks ownership',()=>{
  const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
  const html=read('./axiom0-casino/floor/kc-3d.html');
  assert.match(html,/<script type="module" src="\.\/public-safety-fallback\.js"><\/script>/);
  assert.match(html,/data-safety-map-status/);
  assert.match(read('./axiom0-casino/floor/kc-3d.js'),/dataset\.safetyMode='world'/);
  assert.match(read('./deploy/build-casino.mjs'),/'public-safety-fallback\.js'/);
});
