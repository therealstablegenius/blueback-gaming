// Metres in the fictional 95th Street grounds. The map, signs, pavement
// and moving camera are all generated from these centre lines.
export const stops={
  gate:{label:'95th Street gate',p:[0,103]},
  house:{label:'Mansion steps',p:[0,33]},
  stable:{label:'Horse paddock',p:[72,41]},
  field:{label:'Stock pens',p:[112,41]},
  mill:{label:'Windmill',p:[112,-30]},
  orchard:{label:'Orchard',p:[-49,-30]}
};
export const roads=[
  ['Rice Drive','gate','house',[[0,68],[0,47]]],
  ['Stable Lane','house','stable',[[13,34],[35,39],[48,41]]],
  ['Pasture Road','stable','field',[]],
  ['Windmill Bend','field','mill',[[126,40],[138,32],[141,12],[140,-15],[131,-28]]],
  ['Orchard Road','mill','orchard',[[71,-32],[22,-33],[-25,-34]]],
  ['Tower Lane','orchard','house',[[-58,-20],[-59,6],[-55,25],[-41,33],[-15,33]]]
].map(([name,from,to,via])=>({name,from,to,points:[stops[from].p,...via,stops[to].p]}));
export function roadGeometry(road){
  const lengths=[0];
  for(let i=1;i<road.points.length;i++){
    const [x,z]=road.points[i], [a,b]=road.points[i-1];
    lengths.push(lengths.at(-1)+Math.hypot(x-a,z-b));
  }
  const length=lengths.at(-1);
  function point(distance){
    const d=Math.max(0,Math.min(length,distance));
    const i=lengths.findIndex((end,i)=>i>0&&end>=d);
    const a=road.points[i-1], b=road.points[i], k=(d-lengths[i-1])/(lengths[i]-lengths[i-1]);
    return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
  }
  return {length,point};
}
export function itinerary(index,reverse=false){
  const path=roads[index];
  const dest=reverse?path.from:path.to;
  const start=reverse?path.to:path.from;
  const {length,point}=roadGeometry(path);
  function sample(d){
    const at=n=>point(reverse?length-n:n);
    const [x,z]=at(d), [ax,az]=at(d-4), [bx,bz]=at(d+4);
    const yaw=Math.atan2(bx-ax,bz-az);
    return {x,z,yaw};
  }
  return {length,sample,start,dest,name:path.name};
}
export function turns(at){
  return roads.flatMap((r,i)=>r.from===at||r.to===at?[{index:i,reverse:r.to===at,to:r.from===at?r.to:r.from}]:[]);
}
