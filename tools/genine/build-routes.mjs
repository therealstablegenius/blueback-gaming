import {lines} from '../../axiom0-casino/floor/kc-centerlines.js';
import {localCityWays} from '../../axiom0-casino/floor/local-city-streets.js';
import {writeFileSync} from 'node:fs';
const kc=Object.entries(lines).flatMap(([name,segs])=>segs.map(([id,...v])=>[id,name,Array.from({length:v.length/2},(_,i)=>[-94.564+v[i*2]/1e6,39.088+v[i*2+1]/1e6])]));
// Keep the original 30 roads, then add the longest remaining named road in each city.
const kcIds=['1106087449270','1108310723747','110381524857','110381509763','110381488106','110381518597','110381506263','110381515169','1106087443271','110381503244','1106087320078','110381515445','110381520785','110381501243','110381520327'];
const stlIds=['1108310724648','1102216632405','1102868912786','1105598229001','1102216628612','110451966812','110451962865','1105045883469','1102216608663','1105598240443','1105046638012','1105598256138','1103689925780','1105046623898','110451963058'];
const nameKey=n=>n.trim().toUpperCase().replace(/\s+/g,' ');
function length(coords){const e=111195,lonM=e*Math.cos(coords[0][1]*Math.PI/180);let d=0;for(let i=1;i<coords.length;i++)d+=Math.hypot((coords[i][0]-coords[i-1][0])*lonM,(coords[i][1]-coords[i-1][1])*e);return d;}
function choose(data,ids){
 const selected=ids.map(id=>{const r=data.find(x=>x[0]===id);if(!r)throw Error(id);return r;});
 const names=new Set(selected.map(x=>nameKey(x[1])));
 const best=new Map;
 for(const r of data){
   const [id,name,coords]=r,k=nameKey(name);
   if(names.has(k)||/\b(?:BRG|BRIDGE)\b/.test(k)||coords.length<2)continue;
   const d=length(coords);
   if(d<215)continue;
   if(!best.has(k)||d>best.get(k).d)best.set(k,{r,d});
 }
 const extra=[...best.values()].sort((a,b)=>b.d-a.d||nameKey(a.r[1]).localeCompare(nameKey(b.r[1]))).slice(0,50-selected.length).map(x=>x.r);
 const result=[...selected,...extra];
 if(result.length!==50||new Set(result.map(x=>nameKey(x[1]))).size!==50)throw Error('Insufficient unique streets');
 return result;
}
const routes={kc:choose(kc,kcIds),stl:choose(localCityWays.stl,stlIds)};
writeFileSync(new URL('../../public/genine/routes-data.js',import.meta.url),'// Extracted from Blueback Gaming commit ff5d62153d535ad57cc99802b25d67c6933913dd\n// US Census TIGER/Line 2025 roads: public domain; geographic coordinates only.\n// Source: axiom0-casino/floor/kc-centerlines.js and local-city-streets.js (stl).\n// 50 distinct source-named streets from each city. Original 30 roads retained.\nexport const SOURCE_ROADS = '+JSON.stringify(routes,null,0)+';\n');
