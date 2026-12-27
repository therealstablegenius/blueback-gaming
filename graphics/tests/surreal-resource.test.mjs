import test from 'node:test';import assert from 'node:assert/strict';
import * as THREE from 'three';
import {AxiomHyperEngine} from '../AxiomHyperEngine.js';
import {SurrealRigBank} from '../SurrealRigBank.js';
test('actual shared HyperEngine tracks game assets without disposing shared renderer',()=>{
 let rendererDisposed=0,externalDisposed=0;
 const engine=new AxiomHyperEngine({}, {camera:{},renderer:{dispose(){rendererDisposed++;}},scene:new THREE.Scene(),controls:{}});
 const ext={dispose(){externalDisposed++;}};engine.trackResource(ext);
 const bank=new SurrealRigBank(engine);bank.createSilhouetteRig();bank.createLimestoneMirror();bank.createThresholdFrame();bank.createDissolvePlane();bank.update(.04);
 assert.equal(engine.trackedResourceCount,bank.diagnostics.resources+1);assert.ok(engine.hasResource(ext));
 bank.dispose();assert.equal(engine.trackedResourceCount,1);assert.equal(externalDisposed,0);
 engine.dispose();assert.equal(engine.trackedResourceCount,0);assert.equal(externalDisposed,1);assert.equal(rendererDisposed,0);
});
