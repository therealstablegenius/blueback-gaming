import * as THREE from '../ops0947/parent/dist-school-preview/casino-floor/three.module.js';
import {readFileSync} from 'node:fs';
const src=readFileSync(new URL('flight-workshop.js',import.meta.url),'utf8');
const parts=src.slice(src.indexOf('function material('),src.indexOf('function paintPanel('));
const addition="bar(panel,[-.15,-1.02,-1.675],[-.15,-1.02,-1.28],.028,silver);";
const doc={createElement(){return {getContext(){return {}}}}};
const make=(change)=>new Function('THREE','document', `let panel,yoke,lever,displayCtx,displayTexture,statusLamp,camera=new THREE.PerspectiveCamera();${change?parts.replace(' lever=new THREE.Group();', '\n '+addition+'\n lever=new THREE.Group();'):parts} makePanel();return {panel,yoke,lever,camera}`)(THREE,doc);
const as=[-.32,-.24,-.16,-.08,0,.08,.16,.24,.32], rs=[-.8,-.6,-.4,-.2,0,.2,.4,.6,.8];
const bounds=o=>new THREE.Box3().setFromObject(o,true);
let p=make(false), c=make(true);
const out={three:THREE.REVISION};
for(const [key,v] of Object.entries({parent:p,candidate:c})){
 let body=v.panel.children[0],hub=v.yoke.children.at(-1),shaft=key==='candidate'?v.panel.children[v.panel.children.indexOf(v.yoke)+1]:null;
 let minGap=Infinity,maxGap=-Infinity,neutral,contact=0,meshContact=0,clearance=Infinity;
 for(const pitch of as)for(const roll of rs){
  v.yoke.rotation.z=-roll*.48;v.yoke.rotation.x=-pitch*.65;v.camera.updateMatrixWorld(true);
  const b=bounds(body),h=bounds(hub),gap=h.min.z-b.max.z;minGap=Math.min(minGap,gap);maxGap=Math.max(maxGap,gap);
  if(pitch===0&&roll===0)neutral={panelMaxZ:b.max.z,hubMinZ:h.min.z,gap};
  if(shaft){
   const sa=bounds(shaft);if(sa.intersectsBox(h)&&sa.intersectsBox(b))meshContact++;
   let a=v.panel.localToWorld(new THREE.Vector3(-.15,-1.02,-1.675)), d=v.panel.localToWorld(new THREE.Vector3(-.15,-1.02,-1.28));
   const la=body.worldToLocal(a.clone()),ld=hub.worldToLocal(d.clone());
   const bodyClear=Math.min(1.35-Math.abs(la.x),.325-Math.abs(la.y),.115-Math.abs(la.z)),hubClear=Math.min(.085-Math.abs(ld.x),.06-Math.abs(ld.y),.08-Math.abs(ld.z));
   if(bodyClear>=.028-1e-8&&hubClear>=.028-1e-8)contact++;
   clearance=Math.min(clearance,bodyClear-.028,hubClear-.028);
  }
 }
 out[key]={samples:as.length*rs.length,minGap,maxGap,neutral,contact,meshContact,endpointSphereClearance:shaft?clearance:null,shaftBounds:shaft?{min:bounds(shaft).min.toArray(),max:bounds(shaft).max.toArray()}:null,childCount:v.panel.children.length,meshCount:(()=>{let n=0;v.panel.traverse(o=>n+=!!o.isMesh);return n})()};
}
console.log(JSON.stringify(out,null,2));
const shaft=c.panel.children[c.panel.children.indexOf(c.yoke)+1];
const geom=shaft.geometry;
const nodes=[];c.panel.traverse((o)=>{if(o.isMesh&&o!==shaft)nodes.push(o)});
let nearestHUD=Infinity,nearGrip=Infinity,unintended=[];
const screen=c.panel.children.find(o=>o.geometry?.type==='PlaneGeometry');
const aabbGap=(a,b)=>Math.hypot(Math.max(a.min.x-b.max.x,b.min.x-a.max.x,0),Math.max(a.min.y-b.max.y,b.min.y-a.max.y,0),Math.max(a.min.z-b.max.z,b.min.z-a.max.z,0));
for(const pitch of as)for(const roll of rs){
 c.yoke.rotation.z=-roll*.48;c.yoke.rotation.x=-pitch*.65;c.camera.updateMatrixWorld(true);
 const s=bounds(shaft);
 nearestHUD=Math.min(nearestHUD,aabbGap(s,bounds(screen)));
 for(const o of nodes){
  // Panel body, yoke crossbar and hub are intended joins.
  if(o===c.panel.children[0]||o===c.yoke.children[0]||o===c.yoke.children.at(-1))continue;
  if(s.intersectsBox(bounds(o)))unintended.push({type:o.geometry.type,panelIndex:c.panel.children.indexOf(o),yokeIndex:c.yoke.children.indexOf(o),pitch,roll});
  if(o.parent===c.yoke)nearGrip=Math.min(nearGrip,aabbGap(s,bounds(o)));
 }
}
console.log(JSON.stringify({minScreenAabbGap:nearestHUD,minGripAabbGap:nearGrip,unintendedAabbContacts:unintended,shaftRadius:geom.parameters.radiusTop,shaftLength:geom.parameters.height},null,2));
