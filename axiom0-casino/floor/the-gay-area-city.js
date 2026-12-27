import {LiveCity,kcMaterials,KC_CREDIT} from './kc-live.js';
import {TileStore,tileSW,tileAt,decodeTile,nearestOnStreets} from './kc-grid.js';
import {makeGeodesic} from './truth-ave-core.js';
import {KCLife} from './misfits-world.js';
import {lines} from './kc-centerlines.js';
export {KC_CREDIT};

// The packaged TIGER corridors are a smaller offline stage. Clip each segment
// to the actual KC tile, so traffic and corner signs still read the same data.
export function localTile(c,r){
 const sw=tileSW(c,r),ox=Math.round((sw.lon+94.564)*1e6),oy=Math.round((sw.lat-39.088)*1e6);
 const tile={v:1,c,r,s:[],a:[],n:[],b:[]};
 for(const [name,parts] of Object.entries(lines))for(const [, ...pts] of parts){
  let chain=[];
  for(let j=2;j<pts.length;j+=2){
   const x=pts[j-2]-ox,y=pts[j-1]-oy,dx=pts[j]-ox-x,dy=pts[j+1]-oy-y;
   let lo=0,hi=1;
   for(const [v,d,limit] of [[x,dx,5000],[y,dy,4000]]){
    if(!d){if(v<0||v>limit)hi=-1;continue}
    const a=-v/d,b=(limit-v)/d;
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   }
   if(hi<=lo)continue;
   const ax=x+lo*dx,ay=y+lo*dy;
   if(chain.at(-2)!==ax||chain.at(-1)!==ay){chain=[ax,ay];tile.s.push([name,3,chain])}
   chain.push(x+hi*dx,y+hi*dy);
  }
 }
 return tile;
}
export async function loadCity(world,cam){
 const geo=makeGeodesic(),night={value:0};
 const request=async u=>{
  const res=await fetch(u,{signal:AbortSignal.timeout(6500)});
  if(!res.ok)throw Error('Tile unavailable');
  const data=await res.json();if(data.v!==1||!data.s?.length)throw Error('No roads');
  return data;
 };
 const origin=tileAt(39.0904,-94.551838),start=geo.toMeters(39.0904,-94.551838);
 const probe=await request('/api/kc/tile/'+origin.c+'/'+origin.r).then(data=>{
  const decoded=decodeTile(data,(lat,lon)=>geo.toMeters(lat,lon));
  const n=nearestOnStreets(decoded.streets,start.x,start.z);
  if(!n||n.d>6||!/^Prospect/i.test(n.street.name))return null;
  return data;
 }).catch(()=>null);
 const compactTiles=new Set();
 const offline=!probe;
 const store=new TileStore((lat,lon)=>geo.toMeters(lat,lon),{fetcher:async u=>{
  const [c,r]=u.split('/').slice(-2).map(Number);
  let data=c===origin.c&&r===origin.r?probe:null;
  if(!offline&&!data)data=await request(u).catch(()=>null);
  const id=c+','+r;
  if(!data){
   data=localTile(c,r);
   if(!data.s.length)throw Error('Outside packaged streets');
   compactTiles.add(id);
  }else compactTiles.delete(id);
  return {ok:true,json:async()=>data};
 }});
 const low=innerWidth<850,city=new LiveCity(world,geo,{materials:kcMaterials(night),store,ring:low?1:2,detail:true});
 // Compact mode adds fictional scenery only on empty lots away from the road.
 city.prepare=async tile=>{
  if(!compactTiles.has(tile.c+','+tile.r))return;
  for(let i=0;i<18;i++)for(let j=0;j<18;j++){
   const {lat,lon}=tileSW(tile.c,tile.r);
   const {x,z}=geo.toMeters(lat+.00011+j*.00022,lon+.00014+i*.00027);
   const near=nearestOnStreets(tile.streets,x,z);
   if(!near||near.d<near.street.width/2+12||near.d>42)continue;
   const shop=near.street.arterial||j%5===1;
   tile.buildings.push({h:shop?9+(i*j%4)*3:6,kind:shop?4:1,made:true,
    pts:[{x:x-7,z:z-7},{x:x+7,z:z-7},{x:x+7,z:z+7},{x:x-7,z:z+7}]});
  }
 };
 const life=new KCLife(world,city,cam,{low,night});
 const at=(lat,lon)=>{const {x,z}=geo.toMeters(lat,lon);return [x,z]};
 const local=(x,y)=>at(39.088+y/1e6,-94.564+x/1e6);
 const prospect=y=>local(12042+.05*y,y);
 const eighteenth=x=>local(x,3225-.03445*x);
 const truman=x=>local(x,7209-.0356*x);
 const twelfth=x=>local(x,11273-.0337*x);
 // On the compact map, scenes outside the packaged footprint are staged on
 // adjacent corridors. No real clinic, ward or witness address is identified.
 const points=[
  [prospect(2950),prospect(3080),prospect(3480),prospect(4410)],
  offline?[eighteenth(8500),eighteenth(6500),eighteenth(5450)]:
   [at(39.0566,-94.5933),at(39.0566,-94.5907),at(39.0566,-94.5888)],
  [truman(8000),truman(8750),prospect(7500)],
  [],
  [prospect(10300),twelfth(10200),prospect(9200),prospect(5200)],
  [offline?prospect(13000):at(39.1095,-94.583)],
  [eighteenth(16000)],
  [eighteenth(14200),twelfth(8200),eighteenth(2000)],
  [eighteenth(4100),eighteenth(7700),eighteenth(4100)]
 ];
 const snaps=new Map();
 function snap(p){
  if(!p)return p;
  if(snaps.has(p))return snaps.get(p);
  const [x,z]=p,n=nearestOnStreets(city.near(x,z,100).flatMap(t=>t.streets.filter(k=>k.cls<=3)),x,z);
  if(!n||n.d>90)return p;
  const q=[n.x,n.z];snaps.set(p,q);return q;
 }
 function clear(x,z,radius){
  const t=city.tileOf(x,z),tile=city.live.get(t.c+','+t.r)?.tile;
  if(!tile?.streets.length)return false;
  return !city.near(x,z,35).some(q=>q.colliders?.some(b=>x>b.minX-radius&&x<b.maxX+radius&&z>b.minZ-radius&&z<b.maxZ+radius));
 }
 await store.load(origin.c,origin.r);
 city.update(start.x,start.z);
 const compactAt=(x,z)=>{const t=city.tileOf(x,z);return compactTiles.has(t.c+','+t.r)};
 return {city,life,night,offline,compactAt,points,clear,snap,prospect,
  start:prospect(2400),backup:offline?eighteenth(7450):at(39.0566,-94.592),
  finds:[eighteenth(11200),twelfth(6300),truman(4700)]};
}
