import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {sceneLightFraction} from './eclipse.mjs';

// This is a state-machine unit witness with deliberately fake DOM and GL.
// Actual graphics and synthetic loss are separately gated in browser.mjs.
test('context-loss fallback keeps numerical controls and restores render counters',async()=>{
 const elements=Object.fromEntries(['stage','fallback','geometry','before','after','reading'].map(id=>[id,element()]));
 elements.geometry.value='5.739';elements.fallback.hidden=true;
 elements.stage.clientWidth=20;elements.stage.clientHeight=10;
 function element(){return {hidden:false,handlers:{},style:{},attributes:{},textContent:'',value:'',
  addEventListener(name,cb){this.handlers[name]=cb},setAttribute(name,v){this.attributes[name]=v},prepend(){}}}
 const canvas=element();let lost=false,renders=0,pixels=0,prevented=false;
 const gl={RGBA:1,UNSIGNED_BYTE:2,isContextLost:()=>lost,readPixels(...args){assert.equal(lost,false);pixels++;args.at(-1).fill(25)}};
 class Renderer{constructor(){this.domElement=canvas;this.info={render:{calls:14,triangles:348}}}setPixelRatio(){}setSize(){}render(){assert.equal(lost,false);renders++}getContext(){return gl}}
 class Obj{constructor(){this.position={set(){}};this.rotation={};this.matrixWorld={toArray:()=>[1]};this.projectionMatrix={toArray:()=>[1]}}add(){}lookAt(){}updateProjectionMatrix(){}}
 const T={WebGLRenderer:Renderer,Scene:Obj,Color:Obj,PerspectiveCamera:Obj,MeshStandardMaterial:Obj,Group:Obj,Mesh:Obj,BoxGeometry:Obj,CylinderGeometry:Obj,DirectionalLight:Obj,AmbientLight:Obj,REVISION:'170'};
 const window={};let onFrame=null;
 const source=(await readFile(new URL('./fixture.mjs',import.meta.url),'utf8')).replace(/^import .*;\n/gm,'');
 runInNewContext(source,{T,sceneLightFraction,document:{getElementById:id=>elements[id]},location:{search:'?tier=high'},URLSearchParams,window,ResizeObserver:class{observe(){}},requestAnimationFrame:cb=>{onFrame=cb}});
 assert.equal(window.orbitLightFixture.webgl,true);assert.equal(renders,1);assert.equal(pixels,1);
 elements.after.handlers.click();const first=window.orbitLightFixture;
 assert.ok(first.fraction>.49&&first.fraction<.51);assert.equal(renders,2);
 lost=true;canvas.handlers.webglcontextlost({preventDefault(){prevented=true}});
 assert.ok(prevented);assert.equal(window.orbitLightFixture.graphics,'lost');assert.equal(window.orbitLightFixture.webgl,false);
 assert.equal(elements.fallback.hidden,false);assert.equal(canvas.hidden,true);assert.equal(canvas.style.display,'none');assert.equal(renders,2);assert.equal(pixels,2);
 assert.equal(window.orbitLightFixture.fraction,first.fraction);assert.ok(!Object.hasOwn(window.orbitLightFixture,'meanLuma'));
 elements.geometry.value='0';elements.geometry.handlers.change();assert.equal(window.orbitLightFixture.fraction,0);assert.equal(renders,2);
 lost=false;canvas.handlers.webglcontextrestored();assert.equal(typeof onFrame,'function');onFrame();
 assert.equal(window.orbitLightFixture.graphics,'ready');assert.equal(window.orbitLightFixture.webgl,true);assert.equal(window.orbitLightFixture.mode,'attenuated');assert.equal(window.orbitLightFixture.light,0);
 assert.equal(renders,3);assert.equal(pixels,3);assert.equal(canvas.hidden,false);assert.equal(canvas.style.display,'block');assert.equal(elements.fallback.hidden,true);
 assert.equal(window.orbitLightFixture.triangles,348);assert.equal(window.orbitLightFixture.calls,14);
});
