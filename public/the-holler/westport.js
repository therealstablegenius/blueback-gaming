/* Westport route from Blueback's OSM-derived map asset. Distances are projected
 * in local metres; buildings are authored scenery, not mapped footprints. */
import * as T from './vendor/three.module.js';
import * as A from './art.js';
import {buildWestportLamps} from './westport-lamp.js';
import {westportData} from './assets/kc-westport-map.js';
const V=A.V;
const ORIGIN=[-94.5909,39.0528], DEG=111319.49, LON=DEG*Math.cos(ORIGIN[1]*Math.PI/180);
export const project=([lon,lat])=>V((lon-ORIGIN[0])*LON,0,-(lat-ORIGIN[1])*DEG);
const line=westportData.holler_route.route.map(project);
const lengths=[0];for(let i=1;i<line.length;i++)lengths.push(lengths.at(-1)+line[i].distanceTo(line[i-1]));
export const totalLength=lengths.at(-1);
export const routeStations=Object.freeze([.25,.48,.73,.98].map(v=>totalLength*v));
export function routeAt(s){
 s=T.MathUtils.clamp(s,0,totalLength);let i=1;while(i<lengths.length-1&&lengths[i]<s)i++;
 const a=line[i-1],b=line[i],d=lengths[i]-lengths[i-1],u=d>0?(s-lengths[i-1])/d:0;
 let point=a.clone().lerp(b,u);
 let before=routePointOnly(Math.max(0,s-2.4)),after=routePointOnly(Math.min(totalLength,s+4.6)),dir=after.sub(before).normalize();
 return {point,dir,heading:Math.atan2(dir.x,-dir.z),distance:s};
}
function routePointOnly(s){let i=1;while(i<lengths.length-1&&lengths[i]<s)i++;return line[i-1].clone().lerp(line[i],(s-lengths[i-1])/Math.max(.001,lengths[i]-lengths[i-1]))}
const ways=westportData.ways.map(w=>({...w,p:w.line.map(project)}));
function nearestToLine(p,poly){let best=Infinity;for(let i=1;i<poly.length;i++){let a=poly[i-1],b=poly[i],d=b.clone().sub(a),t=T.MathUtils.clamp(p.clone().sub(a).dot(d)/Math.max(.01,d.lengthSq()),0,1);best=Math.min(best,p.distanceTo(a.clone().addScaledVector(d,t)))}return best}
function withinBounds(w){return w.p.some(p=>Math.abs(p.x)<155&&Math.abs(p.z)<160)}
const nearby=ways.filter(withinBounds);
function roadWidth(w){return ['primary','secondary','tertiary','trunk'].includes(w.kind)?9.4:w.kind==='service'?3.6:6.4}
function ribbon(root,mat,points,width,offset=0,y=.01){
 const p=[],uv=[],ind=[];let dist=0;
 for(let i=0;i<points.length;i++){const a=points[i],d=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize(),n=V(-d.z,0,d.x);if(i)dist+=a.distanceTo(points[i-1]);for(let side of [-1,1]){let b=a.clone().addScaledVector(n,offset+side*width*.5);p.push(b.x,y,b.z);uv.push(side===-1?0:1,dist/10)}if(i>0){let j=i*2;ind.push(j-2,j-1,j,j-1,j+1,j)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();const mesh=new T.Mesh(g,mat);mesh.receiveShadow=true;root.add(mesh);return mesh
}
export function buildWestport(root,m,r,flames,light){
 // Roof and building windows use simple material instancing via shared meshes.
 let base=new T.MeshStandardMaterial({color:0x28302a,roughness:.9});A.box(root,base,0,-.22,0,410,.38,420);
 for(const w of nearby){const width=roadWidth(w);ribbon(root,m.caveFloor,w.p,width+2.8,0,.005);ribbon(root,m.road,w.p,width,0,.016)}
 // Route indicator follows actual centerline, not a fabricated straight corridor.
 const routeMaterial=new T.MeshBasicMaterial({color:0x9bb9a6,transparent:true,opacity:.35,depthWrite:false});
 for(let d=3;d<totalLength;d+=9){const s=routeAt(d),a=A.box(root,routeMaterial,s.point.x,.044,s.point.z,.12,.018,2.6);a.rotation.y=s.heading*-1}
 const facades=new Set(), placed=[];
 const signage=['WESTPORT','LATE NIGHT','DINER','RECORDS','COFFEE','ROOMS','PARKING','OPEN','MARKET'];
 for(let d=12;d<totalLength-8;d+=13){let s=routeAt(d),right=V(-s.dir.z,0,s.dir.x);for(let side of [-1,1]){
  const c=s.point.clone().addScaledVector(right,side*(11.5+r()*2.5));
  // Never place a facade on another real mapped street or over another facade.
  if(nearby.some(w=>nearestToLine(c,w.p)<roadWidth(w)*.5+4.4)||placed.some(a=>a.distanceTo(c)<10))continue;
  placed.push(c);const g=A.group(root,c.x,0,c.z);g.rotation.y=-s.heading+(side===1?Math.PI/2:-Math.PI/2);
  const h=4.6+r()*5.2,ww=7.3+r()*2.3,depth=7.6;A.box(g,m.brick,0,h/2,0,ww,h,depth);A.box(g,m.black,0,h+.18,0,ww+.2,.36,depth+.2);A.box(g,m.iron,0,2.65,depth*.5+.12,ww, .28,.23);
  for(let i=0;i<3;i++){A.box(g,m.glass,(i-1)*ww*.27,1.3,depth*.5+.045,ww*.22,2.1,.07);if(i!==1)A.box(g,(i===0&&d%3!==0)?m.cyan:m.white,(i-1)*ww*.27,2.32,depth*.5+.092,ww*.17,.045,.04)}
  if(h>5.6)for(let i=0;i<3;i++){A.box(g,m.glass,(i-1)*ww*.27,h-.9,depth*.5+.085,ww*.17,1.0,.045)}
  let sign=A.sign(g,m,signage[(Math.floor(d/13)+side+signage.length)%signage.length],0,3.05,depth*.5+.19,Math.min(ww*.74,3.6),.62);sign.position.y=3.1;
 }}
 const lamps=[];for(let d=8;d<totalLength;d+=21){const s=routeAt(d),n=V(-s.dir.z,0,s.dir.x),side=Math.floor(d/21)%2?1:-1,p=s.point.clone().addScaledVector(n,side*5.5);lamps.push({x:p.x,z:p.z,heading:s.heading,side,lit:d<135})}
 buildWestportLamps(root,lamps,light,typeof matchMedia==='function'&&matchMedia('(pointer:coarse)').matches);
 // Authentic street names assigned to the exact source intersections.
 for(const [d,label]of [[5,'WESTPORT ROAD'],[97,'BROADWAY BLVD'],[Math.max(0,totalLength-68),'ARCHIBALD AVE'],[totalLength-2,'PENNSYLVANIA AVE']]){
  const q=routeAt(d),p=q.point.clone().addScaledVector(V(-q.dir.z,0,q.dir.x),5.1);const sign=A.sign(root,m,label,p.x,2.3,p.z,2.8,.58);sign.rotation.y=-q.heading;
 }
 // Low silhouettes of the surrounding city, not represented as surveyed building footprints.
 for(let i=0;i<26;i++){let a=r()*Math.PI*2,x=Math.sin(a)*172,z=Math.cos(a)*178,h=5+r()*19;A.box(root,m.black,x,h*.5,z,7+r()*8,h,7+r()*7)}
 return {distance:0,lateral:0,routeLength:totalLength,checkpointDistances:routeStations,bounds:{x:180,zmin:-180,zmax:180},start:routeAt(0),credit:westportData.credit,source:westportData.source};
}
