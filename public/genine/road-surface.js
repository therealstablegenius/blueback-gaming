// Original metric cross-section for GENINE's fictional urban road set.
// FHWA PDDM §9.3.11.1 informs the 0.15 m rise and near-vertical 4:1 batter.
// These are artistic dimensions, NOT surveyed curb or sidewalk coordinates.
export const ROAD_Y=.01, GRADE_Y=-.055, WALK_Y=.16;
export const ROAD_EDGE=5.75, WALK_EDGE=7.25, CURB_BATTER=.0375;
export const WALK_TILE=1.5;
export function roadExtent(route,length){
 return [-Math.min(route.start,22),length+Math.min(25,route.sourceLength-route.start-length)];
}
export function sidewalkProfile(side){
 if(side!==-1&&side!==1)throw Error('Sidewalk side must be -1 or 1');
 const right=[[ROAD_EDGE,ROAD_Y],[ROAD_EDGE+CURB_BATTER,WALK_Y],[WALK_EDGE,WALK_Y],[WALK_EDGE,GRADE_Y]];
 return side===1?right:right.map(([x,y])=>[-x,y]).reverse();
}
// Every band is independently indexed: flat slab, battered face and outer
// edge share coordinates but not smoothed normals. One batch per sidewalk.
export function surfaceData(route,from,to,profile,tileWidth,tileLength,step=4){
 const positions=[],uv=[],indices=[],distances=[];
 for(let d=from;;d=Math.min(to,d+step)){distances.push(d);if(d>=to)break;}
 let u=0;
 for(let band=0;band<profile.length-1;band++){
  const [x0,y0]=profile[band],[x1,y1]=profile[band+1];
  const uNext=u+Math.hypot(x1-x0,y1-y0)/tileWidth;
  const offset=positions.length/3;
  for(let i=0;i<distances.length;i++){
   const d=distances[i],a=route.sample(d,x0),b=route.sample(d,x1);
   positions.push(a.x,y0,a.z,b.x,y1,b.z);
   uv.push(u,d/tileLength,uNext,d/tileLength);
   if(i){const k=offset+i*2;indices.push(k-2,k,k-1,k-1,k,k+1);}
  }
  u=uNext;
 }
 return {positions,uv,indices};
}
// Decorative parked cars sit outside the walk, not on the raised curb.
export function parkingOffset(width){
 return WALK_EDGE+(Number.isFinite(width)&&width>0?width/2:1.1)+.30;
}
