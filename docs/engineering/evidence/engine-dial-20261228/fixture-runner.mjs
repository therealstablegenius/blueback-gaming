// Synthetic evidence runner only, not native Three or browser validation.
import {readFileSync} from 'node:fs';

function run(core,model,tests,page,handler,{geometry=true}={}){
 const normalized=s=>JSON.stringify(s), fail=m=>{throw Error(m)}, check=(c,m)=>{if(!c)fail(m||'assertion failed')},assert=Object.assign(check,{equal:(a,b)=>{if(!(Object.is(a,b)||a===b))fail('not equal: '+String(a)+' vs '+String(b))},deepEqual:(a,b)=>check(normalized(a)===normalized(b),JSON.stringify({a,b})),throws:f=>{let hit=false;try{f()}catch{hit=true}check(hit,'no throw')}});
 class V{constructor(x=0,y=0,z=0){this.set(x,y,z)}set(x,y,z){Object.assign(this,{x,y,z});return this}clone(){return new V(this.x,this.y,this.z)}distanceTo(v){return Math.hypot(this.x-v.x,this.y-v.y,this.z-v.z)}}
 function rotate(v,r,inverse=false){const rx=a=>{const y=v.y,z=v.z;v.y=y*Math.cos(a)-z*Math.sin(a);v.z=y*Math.sin(a)+z*Math.cos(a)},ry=a=>{const x=v.x,z=v.z;v.x=x*Math.cos(a)+z*Math.sin(a);v.z=-x*Math.sin(a)+z*Math.cos(a)},rz=a=>{const x=v.x,y=v.y;v.x=x*Math.cos(a)-y*Math.sin(a);v.y=x*Math.sin(a)+y*Math.cos(a)};if(inverse){rz(-r.z);ry(-r.y);rx(-r.x)}else{rx(r.x);ry(r.y);rz(r.z)}return v}
 class O{constructor(){this.children=[];this.position=new V();this.rotation=new V();this.scale=new V(1,1,1);this.userData={}}add(...items){for(const o of items){o.removeFromParent();o.parent=this;this.children.push(o)}return this}removeFromParent(){if(this.parent){this.parent.children=this.parent.children.filter(o=>o!==this);this.parent=null}}clear(){for(const o of [...this.children])o.removeFromParent()}updateMatrix(){this.matrix={p:this.position.clone(),r:this.rotation.clone(),s:this.scale.clone()}}getWorldPosition(v){v.set(0,0,0);for(let o=this;o;o=o.parent){v.set(v.x*o.scale.x,v.y*o.scale.y,v.z*o.scale.z);rotate(v,o.rotation);v.set(v.x+o.position.x,v.y+o.position.y,v.z+o.position.z)}return v}worldToLocal(v){let p=[];for(let o=this;o;o=o.parent)p.unshift(o);for(const o of p){v.set(v.x-o.position.x,v.y-o.position.y,v.z-o.position.z);rotate(v,o.rotation,true);v.set(v.x/o.scale.x,v.y/o.scale.y,v.z/o.scale.z)}return v}}
 class Mesh extends O{constructor(g,m){super();this.geometry=g;this.material=m}}
 class Inst extends Mesh{constructor(g,m,count){super(g,m);this.count=count;this.isInstancedMesh=true;this.instanceMatrix={};this.matrices=[]}setMatrixAt(i,m){this.matrices[i]=m}computeBoundingSphere(){}}
 class G{constructor(...args){this.args=args}dispose(){}}
 class Mat{constructor(o){Object.assign(this,o);this.emissive={setHex(){}}}dispose(){}}
 const THREE={Group:O,Object3D:O,Vector3:V,Mesh,InstancedMesh:Inst,MeshStandardMaterial:Mat,TorusGeometry:G,CylinderGeometry:G,ConeGeometry:G,BoxGeometry:G,TubeGeometry:G,CatmullRomCurve3:G,SphereGeometry:G};
 const results=[];const test=(name,f)=>{if(!geometry&&/Three/.test(name))return;try{f();results.push({name,pass:true})}catch(e){results.push({name,pass:false,error:String(e.message)})}};
 const clean=s=>s.replace(/\bexport\s+(?=(function|const))/g,'').replace(/^import .*$/gm,'');
 // Execute original synchronous callback bodies, not Node or real Three.
 const body=clean(core)+'\n'+clean(model)+'\n'+clean(tests)+'\n'+clean(handler).replace(/const source=readFileSync[^\n]+/,'const source=page;');
 try{new Function('assert','test','THREE','page',body)(assert,test,THREE,page)}catch(e){results.push({name:'runner compile',pass:false,error:String(e)})}
 return results;
}
const get=n=>readFileSync('school-simulators/engine-workshop/'+n,'utf8');
const result=run(get('engine-workshop-core.js'),get('engine-workshop-model.js'),get('engine-workshop.test.mjs'),get('engine-workshop.js'),get('engine-workshop-handlers.test.mjs'));
console.log(JSON.stringify({scope:'synthetic exact callback bodies; geometry stub, NOT actual Three',result},null,2));
if(result.some(x=>!x.pass))process.exitCode=1;
