import {lines} from '../../axiom0-casino/floor/kc-centerlines.js';
import {localCityWays} from '../../axiom0-casino/floor/local-city-streets.js';
import {writeFileSync} from 'node:fs';
const kc=Object.entries(lines).flatMap(([name,segs])=>segs.map(([id,...v])=>[id,name,Array.from({length:v.length/2},(_,i)=>[-94.564+v[i*2]/1e6,39.088+v[i*2+1]/1e6])]));
const kcIds=['1106087449270','1108310723747','110381524857','110381509763','110381488106','110381518597','110381506263','110381515169','1106087443271','110381503244','1106087320078','110381515445','110381520785','110381501243','110381520327'];
const stlIds=['1108310724648','1102216632405','1102868912786','1105598229001','1102216628612','110451966812','110451962865','1105045883469','1102216608663','1105598240443','1105046638012','1105598256138','1103689925780','1105046623898','110451963058'];
function choose(data,ids){return ids.map(id=>{let r=data.find(x=>x[0]===id);if(!r)throw Error(id);return r;});}
const routes={kc:choose(kc,kcIds),stl:choose(localCityWays.stl,stlIds)};
writeFileSync(new URL('../../public/genine/routes-data.js',import.meta.url),'// Extracted from Blueback Gaming commit ff5d62153d535ad57cc99802b25d67c6933913dd\n// US Census TIGER/Line 2025 roads: public domain; geographic coordinates only.\n// Source: axiom0-casino/floor/kc-centerlines.js and local-city-streets.js (stl).\nexport const SOURCE_ROADS = '+JSON.stringify(routes,null,0)+';\n');
