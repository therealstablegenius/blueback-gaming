// Run from checkout root after copying exact parent files under ./original
// and the locked Three 0.170.0 browser build beside them (see README).
import * as THREE from '../../../original/axiom0-casino/floor/three.module.js';
import {CityLife} from '../../../original/axiom0-casino/floor/city-life.js';
const roles=[{role:'adult',age:35},{role:'grandparent',age:75},{role:'child',age:8}];
const scene=new THREE.Scene(), road={x1:-200,z1:0,x2:200,z2:0,width:8};
const life=new CityLife(scene,{roadSegments:[road]},{apartments:2});
const w=life._spawn({family:'Fixture',household:'H1',people:roles,pets:[]},0,0);
Object.assign(w.userData,{t:.4,dir:1,speed:1.4,phase:0});life.walkers=[w];life.hour=18;life.target=1;life.snap={};
life._place(w);
let min=Infinity,max=-Infinity,failures=0;
for(let k=0;k<480;k++){
 life.update(1/120,w.position.x,w.position.z,18);scene.updateMatrixWorld(true);
 for(const f of w.children){const y=new THREE.Box3().setFromObject(f,true).min.y;min=Math.min(min,y);max=Math.max(max,y);if(y>.001)failures++;}
}
const orient=new THREE.Vector3(1,0,0).transformDirection(w.matrixWorld);
console.log(JSON.stringify({bodyClearanceSamples:1440,failures,min,max,headingDot:orient.dot(new THREE.Vector3(1,0,0)),meshesPerHuman:w.children[0].children.length,feet:0},null,2));
