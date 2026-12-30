// Paired geometry and material signatures, using the exact built preview trees.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {environment as after} from '../../dist-school-preview/casino-floor/practice3d-models.js';
if(!process.env.SIMKIT_ASSET_DIR)throw Error('Set SIMKIT_ASSET_DIR to parent preview casino-floor directory');
const {environment:before}=await import(pathToFileURL(resolve(process.env.SIMKIT_ASSET_DIR,'practice3d-models.js')).href);
const signatures=(g)=>{const list=[];g.traverse(o=>list.push({type:o.type,name:o.name,position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray(),geometry:o.geometry?{type:o.geometry.type,parameters:o.geometry.parameters,attributes:Object.fromEntries(Object.entries(o.geometry.attributes).map(([k,v])=>[k,Array.from(v.array)]))}:null,material:o.material?{type:o.material.type,color:o.material.color?.getHex(),opacity:o.material.opacity,transparent:o.material.transparent,roughness:o.material.roughness,metalness:o.material.metalness,depthWrite:o.material.depthWrite}:null}));return list};
let results=[];
for(const room of ['airfield','road','harbor','energy','construction','zoo','city','court','salon','medical','finance','classroom']){const a=signatures(before(room)),b=signatures(after(room));assert.deepEqual(a,b);results.push({room,equivalent:true,objects:a.length});}
console.log(JSON.stringify(results,null,2));
