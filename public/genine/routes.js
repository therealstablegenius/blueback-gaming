import {SOURCE_ROADS} from './routes-data.js';
const rad=Math.PI/180, E=111195;
const mag=(x,z)=>Math.hypot(x,z);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const cityFor=(series,chapter)=>[1,5].includes(series)?'kc':[2,3,6].includes(series)?'stl':chapter%2===1?'kc':'stl';
export function routeFor(chapter,desired){
 const city=cityFor(chapter.series,chapter.chapter),all=SOURCE_ROADS[city];
 const [sourceId,street,coords]=all[(chapter.id*7+chapter.series*3)%all.length];
 const [lon0,lat0]=coords[0],lonM=E*Math.cos(lat0*rad);
 const xy=coords.map(([lon,lat])=>({x:(lon-lon0)*lonM,z:(lat-lat0)*E,lon,lat}));
 const points=[{...xy[0],s:0}];
 for(let i=1;i<xy.length;i++){let prev=points.at(-1),p=xy[i],d=mag(p.x-prev.x,p.z-prev.z);if(d>.05)points.push({...p,s:prev.s+d});}
 const total=points.at(-1).s, length=Math.floor(Math.min(desired,total-50));
 if(length<250)throw Error('Source centerline too short '+sourceId);
 const offset=Math.min(Math.max(20,(total-length)*(.1+((chapter.id*13)%7)*.105)),total-length-15);
 function locate(d){d=clamp(d,0,total);let i=1;while(i<points.length-1&&points[i].s<d)i++;const a=points[i-1],b=points[i],f=(d-a.s)/(b.s-a.s);return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,lon:a.lon+(b.lon-a.lon)*f,lat:a.lat+(b.lat-a.lat)*f};}
 const origin=locate(offset),after=locate(offset+2);const heading=Math.atan2(after.x-origin.x,after.z-origin.z),cos=Math.cos(heading),sin=Math.sin(heading);
 const rot=p=>({x:(p.x-origin.x)*cos-(p.z-origin.z)*sin,z:(p.x-origin.x)*sin+(p.z-origin.z)*cos});
 function sample(s,lane=0){
   const d=clamp(offset+s,0,total),p=locate(d),a=rot(locate(d-2)),b=rot(locate(d+2)),v=rot(p);
   const dx=b.x-a.x,dz=b.z-a.z,n=mag(dx,dz)||1;
   // The lane overlay is fictional; the centerline and GPS are real.
   return {x:v.x+lane*dz/n,z:v.z-lane*dx/n,angle:Math.atan2(dx,dz),lat:p.lat,lon:p.lon};
 }
 return Object.freeze({city,cityName:city==='kc'?'Kansas City, Missouri':'St. Louis, Missouri',street,sourceId,length,start:offset,sourceLength:total,source:'US Census TIGER/Line · Blueback street atlas',sample});
}
export const routeCity=cityFor;
