// Read-only canonical ledger audit; no runtime or source mutations.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {join} from 'node:path';
const root='docs/street-atlas',out=process.argv[2]||'street-v108-inventory-evidence';
const head=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
mkdirSync(out,{recursive:true});const inputs={};
const read=p=>{const b=readFileSync(p);inputs[p]=createHash('sha256').update(b).digest('hex');return b.toString('utf8')};
function csv(s){
 let rows=[],row=[],cur='',quoted=false;
 for(let i=0;i<s.length;i++){let c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){cur+='"';i++}else quoted=false}else cur+=c}
 else if(c==='"'&&cur==='')quoted=true;else if(c===','){row.push(cur);cur=''}else if(c==='\n'){row.push(cur.replace(/\r$/,''));rows.push(row);row=[];cur=''}else cur+=c}
 if(row.length||cur){row.push(cur.replace(/\r$/,''));rows.push(row)}assert.ok(!quoted,'unterminated CSV quote');
 const h=rows.shift();return rows.filter(r=>r.some(Boolean)).map(r=>{assert.equal(r.length,h.length,'CSV width '+r[0]);return Object.fromEntries(h.map((x,i)=>[x,r[i]]))});
}
const split=s=>(s||'').split('|').map(x=>x.trim()).filter(Boolean);
const cell=v=>'"'+String(v??'').replaceAll('"','""')+'"';
const alias=new Map(csv(read(join(root,'v28-kc-ordinal-aliases.csv'))).map(r=>[r.alias_key,r.canonical_key]));
const carriage=JSON.parse(read(join(root,'sources/kc-olathe-carriage-v45-2026-12-25.json')));alias.set(carriage.aliasKey,carriage.canonicalKey);
const cities=['ldn','kc','stl','como','jc','anc','cpt','dxb','tyo','i70'],all=new Map(),evidence=[],byCity={},rows={};
for(const k of cities){let paths=[join(root,k+'.csv')];if(k==='kc')for(let v of [29,30]){const d=join(root,'kc-metro-v'+v);paths.push(...readdirSync(d).filter(n=>/^identities-.*\.csv$/.test(n)).sort().map(n=>join(d,n)))}
 let kept=[];for(let p of paths)for(let r of csv(read(p))){const held=r.mapping.toLowerCase().includes('hold'),canonical=alias.get(r.street_key)||r.street_key;
 evidence.push({source_file:p,atlas_city:k,held,canonical_key:canonical,original:r});
 if(held||alias.has(r.street_key))continue;assert.ok(!all.has(canonical),'duplicate canonical '+canonical);const item={...r,atlas_city:k,identity_source:p};all.set(canonical,item);kept.push(item)}
 rows[k]=kept;byCity[k]={n:kept.length,frames:[...new Set(kept.map(r=>r.frame))],missingEvidence:kept.filter(r=>!r.source_id||!r.source_url||!r.source_date||!r.game_spaces||!r.latitude||!r.longitude).length};
}
const expected={ldn:976,kc:7672,stl:168,como:149,jc:115,anc:61,cpt:224,dxb:132,tyo:83,i70:1};
assert.equal(all.size,9581);for(const k of cities){assert.equal(byCity[k].n,expected[k]);assert.equal(byCity[k].missingEvidence,0)}
let aliasResolved=0;const associated=new Map();for(const e of evidence){if(e.held||!all.has(e.canonical_key))continue;
 if(e.original.street_key!==e.canonical_key)aliasResolved++;const x=associated.get(e.canonical_key)||{spaces:new Set(),ids:new Set(),spellings:new Set(),aliasKeys:new Set()};
 for(let v of split(e.original.game_spaces))x.spaces.add(v);for(let v of split(e.original.all_source_ids||e.original.source_id))x.ids.add(v);for(let v of split(e.original.source_spellings||e.original.street))x.spellings.add(v);
 if(e.original.street_key!==e.canonical_key)x.aliasKeys.add(e.original.street_key);associated.set(e.canonical_key,x)}
const headers=['street_key','municipality','street','atlas_city','game_spaces_all','source_id','source_url','source_date','all_source_ids','source_spellings','latitude','longitude','game_x_m','game_z_m','frame','mapping','verification','alias_keys','identity_source'];
const exportRows=[headers.map(cell).join(',')];for(let [key,r] of [...all.entries()].sort((a,b)=>a[0].localeCompare(b[0],'en'))){const x=associated.get(key);exportRows.push(headers.map(h=>cell(h==='game_spaces_all'?[...x.spaces].sort().join(' | '):h==='all_source_ids'?[...x.ids].sort().join(' | '):h==='source_spellings'?[...x.spellings].sort().join(' | '):h==='alias_keys'?[...x.aliasKeys].sort().join(' | '):r[h])).join(','))}
writeFileSync(join(out,'current-main-canonical-primary-inventory.csv'),exportRows.join('\n')+'\n');
writeFileSync(join(out,'original-source-identity-evidence.jsonl'),evidence.map(x=>JSON.stringify(x)).join('\n')+'\n');
const core=read('axiom0-casino/floor/truth-ave-core.js'),city=read('axiom0-casino/floor/truth-ave-city.js'),tour=read('axiom0-casino/floor/werewolf-tour.js');
const defs=core.split('\n').filter(l=>/^const WGS84_(?:A|F|E2) =|^const DEG2RAD =/.test(l)).join('\n');
const st=core.indexOf('export function makeGeodesic('),en=core.indexOf('/** Planckian',st);assert.ok(st>=0&&en>st);
const fn=Function(defs+'\n'+core.slice(st,en).replace('export function','function')+'\nreturn makeGeodesic')();
const parseAnchor=s=>JSON.parse('{'+s.replace(/(\w+):/g,'"$1":')+'}');
const a={kc:parseAnchor(core.match(/KCMO_GEODESIC_ANCHOR = Object.freeze\(\{([^}]+)\}/)[1])};
for(let k of ['stl','como','jc','ldn']){let re=k==='stl'?/const STL_ANCHOR = Object.freeze\(\{([^}]+)\}/:new RegExp('const '+k.toUpperCase()+' = makeCity\\(\\{[\\s\\S]*?anchor: Object.freeze\\(\\{([^}]+)\\}');a[k]=parseAnchor(city.match(re)[1])}
for(let k of ['anc','cpt','dxb','tyo'])a[k]=parseAnchor(tour.match(new RegExp("id: '"+k+"'[\\s\\S]*?anchor: \\{([^}]+)\\}"))[1]);
const kcLive=read('tools/street-atlas/build-kc-live-inventory.mjs');assert.ok(kcLive.includes('lat: 39.1068, lon: -94.5558'));
assert.equal(a.kc.lat,39.1068);assert.equal(a.kc.lon,-94.5558);
for(let [k,rs] of Object.entries(rows)){if(k==='i70')continue;const g=fn(a[k]);let z=byCity[k];Object.assign(z,{coordinates:0,maxRoundtripDeg:0,referenceFrameXYCompared:0,maxStoredReferenceOffsetM:0,offsetOverPoint1M:0});
 for(let r of rs){let lat=Number(r.latitude),lon=Number(r.longitude);assert.ok(r.latitude&&r.longitude&&Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180,r.street_key);
 const p=g.toMeters(lat,lon),t=g.toLatLon(p.x,p.z);z.coordinates++;z.maxRoundtripDeg=Math.max(z.maxRoundtripDeg,Math.abs(t.lat-lat),Math.abs(t.lon-lon));
 if(r.game_x_m.trim()&&r.game_z_m.trim()&&(r.frame===k||(k==='kc'&&r.frame==='kc-live'))){const d=Math.hypot(p.x-Number(r.game_x_m),p.z-Number(r.game_z_m));assert.ok(Number.isFinite(d));z.referenceFrameXYCompared++;z.maxStoredReferenceOffsetM=Math.max(z.maxStoredReferenceOffsetM,d);if(d>0.1)z.offsetOverPoint1M++}}
 assert.ok(z.maxRoundtripDeg<1e-10);assert.equal(z.offsetOverPoint1M,0);
}
const i=read('axiom0-casino/floor/i70-route.js'),ri=i.indexOf('export const I70_ROUTE ='),hi=i.indexOf('/* The DRAWN road.',ri);
const g=Function(i.slice(ri,hi).replaceAll('export ','')+'\nreturn {I70_ROUTE,routeAtMile,mapPointAtMile}')();let max=0,mid=0;
assert.equal(g.I70_ROUTE.length,1002);for(let j=0;j<g.I70_ROUTE.length;j++){const [m,lon,lat]=g.I70_ROUTE[j],t=g.routeAtMile(m),p=g.mapPointAtMile(m);max=Math.max(max,Math.abs(t.lat-lat),Math.abs(t.lon-lon),Math.abs(p.lat-lat),Math.abs(p.lon-lon));if(j){const v=g.I70_ROUTE[j-1];assert.ok(m>v[0]);const h=g.routeAtMile((m+v[0])/2);mid=Math.max(mid,Math.abs(h.lon-(lon+v[1])/2),Math.abs(h.lat-(lat+v[2])/2))}}assert.ok(max<1e-10&&mid<1e-10);
Object.assign(byCity.i70,{routeSamples:g.I70_ROUTE.length,maxEndpointErrorDeg:max,maxMidpointErrorDeg:mid});
const perSpace=new Map();for(const [key,x] of associated)for(const sp of x.spaces){let v=perSpace.get(sp)||new Set();v.add(key);perSpace.set(sp,v)}
const bySpace=[...perSpace].sort((a,b)=>a[0].localeCompare(b[0],'en')).map(([space,x])=>({space,associated_identities:x.size}));
const sum={bySpace,tested_commit:head,source_main_commit:'958da5fbdb6e71c58cf9a2c241d584d047e04043',identity_count:all.size,alias_keys:alias.size,alias_rows_resolved:aliasResolved,source_rows:evidence.length,byCity,city_coordinate_samples:Object.values(byCity).reduce((s,x)=>s+(x.coordinates||0),0),stored_reference_xy_pairs:Object.values(byCity).reduce((s,x)=>s+(x.referenceFrameXYCompared||0),0),new_playable_streets:0,inputs,scope:'Primary canonical ledger plus original rows and alias/hold evidence. Historical reference backfill overlays remain in their versioned source files and are not replaced by this export. Offset vs rounded stored references, not field accuracy or gameplay. Different scene frames not scored against city frame.'};
writeFileSync(join(out,'summary.json'),JSON.stringify(sum,null,2)+'\n');console.log('INVENTORY_AUDIT '+JSON.stringify({...sum,inputs:undefined}));
