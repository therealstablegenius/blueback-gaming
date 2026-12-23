// Fixed fictional service zones, not actual work locations or dispatch routes.
// Position only on the modeled public sidewalk of a loaded Census street tile.
import { crewSnapshots } from './kc-municipal-view-model.js';
const ZONES=Object.freeze({animal:[43,70],water:[44,70],parks:[45,74],works:[45,69],waste:[48,71],fire:[46,74],police:[47,70]});
export const crewZones=ZONES;
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
function dist(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz;if(!L)return Math.hypot(p.x-a.x,p.z-a.z);const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/L));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)}
function clearRoads(p,roads){return roads.every(s=>Number.isFinite(s.width)&&s.width>0&&Array.isArray(s.pts)&&s.pts.every(finite)&&s.pts.slice(1).every((b,i)=>dist(p,s.pts[i],b)>=s.width/2+0.7))}
export function placeCrew(crew,tile,tiles,{ground,blocked,belongs,roadAligned=()=>true}){
  if(!crew||!tile||!Array.isArray(tile.missing)||tile.missing.length||!Array.isArray(tile.colliders)||!finite(tile.origin)||!Array.isArray(tile.streets))return null;
  if(!Array.isArray(tiles)||tiles.some(t=>!Array.isArray(t.missing)||t.missing.length||!Array.isArray(t.streets)))return null;
  const roads=tiles.flatMap(t=>t.streets);
  const options=[];
  for(const s of tile.streets){
    if(s.cls!==3||!s.name||!Array.isArray(s.pts)||!s.pts.every(finite)||!Number.isFinite(s.width)||s.width<5||s.width>20)continue;
    for(let i=1;i<s.pts.length;i++){
      const a=s.pts[i-1],b=s.pts[i],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);if(L<20)continue;
      const ux=dx/L,uz=dz/L;
      for(const side of [-1,1]){
        const x=(a.x+b.x)/2-uz*side*(s.width/2+1.5),z=(a.z+b.z)/2+ux*side*(s.width/2+1.5);
        const members=[-1.25,1.25].map(k=>({x:x+ux*k,z:z+uz*k}));
        if(!members.every(p=>belongs(p,tile)&&clearRoads(p,roads)&&!blocked(p.x,p.z,0.65)))continue;
        if(!roadAligned(s,{x:(a.x+b.x)/2,z:(a.z+b.z)/2}))continue;
        const heights=members.map(p=>ground(p.x,p.z));if(!heights.every(Number.isFinite)||Math.abs(heights[0]-heights[1])>0.8)continue;
        options.push({street:s.name,tile:[tile.c,tile.r],members:members.map((p,i)=>({...p,y:heights[i],yaw:Math.atan2(ux,uz)})),rank:Math.hypot(x-tile.origin.x,z-tile.origin.z),x,z});
      }
    }
  }
  options.sort((a,b)=>a.rank-b.rank||a.street.localeCompare(b.street)||a.x-b.x||a.z-b.z);
  const p=options[0];return p?{...p,crew,placement:'modeled-sidewalk',source:'Census TIGER centerline via loaded KC tile; modeled sidewalk, fictional crew',synthetic:true}:null;
}
export function visibleCrewSites(minute,city,viewer,tiles,adapters,reach=180){
  if(city!=='kc'||!finite(viewer)||!Number.isFinite(reach)||reach<=0||!Array.isArray(tiles))return [];
  const out=[];
  for(const crew of crewSnapshots(minute,city)){
    if(!['field-service','briefing','meal','return'].includes(crew.phase))continue;
    const zone=ZONES[crew.department],tile=tiles.find(t=>t.c===zone[0]&&t.r===zone[1]);
    if(!tile||!finite(tile.origin)||Math.hypot(tile.origin.x-viewer.x,tile.origin.z-viewer.z)>reach+320)continue;
    const p=placeCrew(crew,tile,tiles,adapters);
    if(p&&Math.hypot(p.x-viewer.x,p.z-viewer.z)<=reach)out.push(p);
  }
  return out;
}
