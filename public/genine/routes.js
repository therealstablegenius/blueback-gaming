import {SOURCE_ROADS} from './routes-data.js';
import {CHAPTERS} from './catalog.js';
const rad=Math.PI/180, E=111195;
const mag=(x,z)=>Math.hypot(x,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cityFor=(series,chapter)=>[1,5].includes(series)?'kc':[2,3,6].includes(series)?'stl':chapter%2===1?'kc':'stl';
const cityName=city=>city==='kc'?'Kansas City, Missouri':'St. Louis, Missouri';
const NAME_KEY=n=>n.trim().toUpperCase().replace(/\s+/g,' ');
const assignment=new Map();
for(const city of ['kc','stl']){
 const chapters=CHAPTERS.filter(c=>cityFor(c.series,c.chapter)===city);
 const all=SOURCE_ROADS[city];
 for(let i=0;i<chapters.length;i++)assignment.set(chapters[i].id,[i]);
 // Every remaining named street is an alternate on one chapter, never an unreachable catalog entry.
 for(let i=chapters.length;i<all.length;i++)assignment.get(chapters[i-chapters.length].id).push(i);
}
export const TOTAL_STREETS=SOURCE_ROADS.kc.length+SOURCE_ROADS.stl.length;
export function routeOptions(chapter){
 const city=cityFor(chapter.series,chapter.chapter),indices=assignment.get(chapter.id)??[];
 return indices.map((index,i)=>{
   const [sourceId,street]=SOURCE_ROADS[city][index];
   return Object.freeze({city,cityName:cityName(city),street,sourceId,routeNumber:i+1,key:city+':'+NAME_KEY(street),chapterId:chapter.id});
 });
}
export function allRoutes(city=null){return CHAPTERS.flatMap(routeOptions).filter(r=>!city||r.city===city);}
const routeKeys=new Set(allRoutes().map(r=>r.key));
export const isRouteKey=k=>routeKeys.has(k);
export function routeFor(chapter,desired,number=1){
 const city=cityFor(chapter.series,chapter.chapter),all=SOURCE_ROADS[city],indices=assignment.get(chapter.id);
 const choice=Number.isInteger(number)&&number>=1&&number<=indices.length?number:1;
 const [sourceId,street,coords]=all[indices[choice-1]];
 const [lon0,lat0]=coords[0],lonM=E*Math.cos(lat0*rad);
 const xy=coords.map(([lon,lat])=>({x:(lon-lon0)*lonM,z:(lat-lat0)*E,lon,lat}));
 const points=[{...xy[0],s:0}];
 for(let i=1;i<xy.length;i++){let prev=points.at(-1),p=xy[i],d=mag(p.x-prev.x,p.z-prev.z);if(d>.05)points.push({...p,s:prev.s+d});}
 const total=points.at(-1).s,margin=total<300?30:50,length=Math.floor(Math.min(desired,total-margin));
 if(length<180)throw Error('Source centerline too short '+sourceId);
 const offset=Math.min(Math.max(margin/2,(total-length)*(.1+((chapter.id*13)%7)*.105)),total-length-margin/3);
 function locate(d){d=clamp(d,0,total);let i=1;while(i<points.length-1&&points[i].s<d)i++;const a=points[i-1],b=points[i],f=(d-a.s)/(b.s-a.s);return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,lon:a.lon+(b.lon-a.lon)*f,lat:a.lat+(b.lat-a.lat)*f};}
 const origin=locate(offset),after=locate(offset+2);const heading=Math.atan2(after.x-origin.x,after.z-origin.z),cos=Math.cos(heading),sin=Math.sin(heading);
 const rot=p=>({x:(p.x-origin.x)*cos-(p.z-origin.z)*sin,z:(p.x-origin.x)*sin+(p.z-origin.z)*cos});
 function sample(s,lane=0){
   const d=clamp(offset+s,0,total),p=locate(d),a=rot(locate(d-2)),b=rot(locate(d+2)),v=rot(p);
   const dx=b.x-a.x,dz=b.z-a.z,n=mag(dx,dz)||1;
   const sideX=lane*dz/n,sideZ=-lane*dx/n;
   // Invert the route rotation so the simulated coordinate follows the rendered lane.
   const lon=p.lon+(sideX*cos+sideZ*sin)/lonM;
   const lat=p.lat+(-sideX*sin+sideZ*cos)/E;
   return {x:v.x+sideX,z:v.z+sideZ,angle:Math.atan2(dx,dz),lat,lon};
 }
 const osm=sourceId.startsWith('osm:');
 const source=osm?'© OpenStreetMap contributors':'US Census TIGER/Line';
 const sourceUrl=osm?'https://www.openstreetmap.org/copyright':'https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.html';
 return Object.freeze({...routeOptions(chapter)[choice-1],length,start:offset,sourceLength:total,source,sourceUrl,sample});
}
export const routeCity=cityFor;
