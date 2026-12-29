// Reserve-only source-coordinate/HUD and I-70 reference-order regression.
// Usage: node deploy/test-street-v102-strand.mjs [--full]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
function run(read, assert, full=false) {
  const strip=s=>s.replace(/^import .*;\s*$/gm,"").replace(/^export /gm,"");
  const floor=n=>read('axiom0-casino/floor/'+n);
  const data=n=>JSON.parse(read('docs/street-atlas/'+n));
  const core=Function(strip(floor('truth-ave-core.js'))+";return {makeGeodesic,KCMO_GEODESIC_ANCHOR}")();
  const local=Function(strip(floor('local-city-streets.js'))+";return {localCityWays,streetKey}")();
  const crossing=Function(strip(floor('london-crossings.js'))+";return {sourceLondonCrossings,sourceLondonFootbridges}")();
  const tour=Function(strip(floor('werewolf-tour.js'))+";return {tourCities}")();
  const cities=Function("makeGeodesic","KCMO_GEODESIC_ANCHOR","overseasLinks","tourCities","STORE_CITY",strip(floor('truth-ave-city.js'))+";return CITIES")(core.makeGeodesic,core.KCMO_GEODESIC_ANCHOR,()=>[],tour.tourCities,"kc");
  class Vec {constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})} applyAxisAngle(_axis,a){const x=this.x,z=this.z;this.x=x*Math.cos(a)+z*Math.sin(a);this.z=-x*Math.sin(a)+z*Math.cos(a);return this}}
  class Euler {set(...v){this.v=v;return this}}
  class Quaternion {setFromEuler(e){this.e=e;return this}}
  class Matrix {compose(p,q,s){assert([p.x,p.y,p.z,s.x,s.y,s.z].every(Number.isFinite),'nonfinite road transform');return this}}
  class Geometry {constructor(...v){assert(v.every(n=>Number.isFinite(n)&&n>0),'invalid primitive dimensions')}}
  const THREE={Vector3:Vec,Euler,Quaternion,Matrix4:Matrix,PlaneGeometry:Geometry,BoxGeometry:Geometry};
  const sink={add(){}};

  const CITY=cities.ldn;
  const source=floor('truth-ave-atlas.js');
  assert(source.includes('const londonV102Ways = ['),'missing reference integration');
  const baseline=source.replace(/const londonV102Ways = \[[\s\S]*?\n\];\n/,'').replaceAll(',...londonV102Ways','');
  const mk=src=>{
    const Engine=Function("THREE","makeGeodesic","CITY","localCityWays","streetKey","sourceLondonCrossings","sourceLondonFootbridges",strip(src)+";return KCMOStreetAtlasEngine")(THREE,core.makeGeodesic,CITY,local.localCityWays,local.streetKey,crossing.sourceLondonCrossings,crossing.sourceLondonFootbridges);
    const t=Object.create(Engine.prototype);
    Object.assign(t,{geo:core.makeGeodesic(CITY.anchor),roadSegments:[],weatherState:{surfaceFriction:11.5},_roadB:{road:sink,center:sink,dash:sink,walk:sink}});
    for(const r of CITY.arterials) {
      if(r.sourceReplaced) continue;
      const p=t.latLonToMeters(r.lat1,r.lon1),q=t.latLonToMeters(r.lat2,r.lon2);
      t.addStreetSegment(r.name,p.x,p.z,q.x,q.z,r.width,true);
    }
    t._buildLondonStreets(); return t;
  };
  const bur=data('sources/london-v62-reference-backfill.json').backfills.find(r=>r.street_key==='ldn-burleigh_st').ways.find(r=>r.properties.osm_way_id==='4253267');
  const ids=[825296941,200596451,828837335,208169795,154986825,974889688,974889686,974868994];
  const screen=data('sources/london-v90-arterial-screen.json');
  const selected=screen.ways.filter(r=>ids.includes(r.source_id));
  const fixtures=[{source_id:4253267,tags:{name:bur.properties.name},coordinates:bur.geometry.coordinates[0]},...selected];
  assert(fixtures.length===9);
  assert(fixtures.every(r=>r.coordinates.every(([lon,lat])=>lon>=-0.1295&&lon<=-0.073&&lat>=51.499&&lat<=51.514)),'outside approved offline bounds');
  const old=mk(baseline),neo=mk(source);
  assert(old.roadSegments.length===7315&&neo.roadSegments.length===7341);
  const oldRecords=new Set(old.roadSegments.map(r=>JSON.stringify(r)));
  const nowRecords=new Set(neo.roadSegments.map(r=>JSON.stringify(r)));
  assert([...oldRecords].every(r=>nowRecords.has(r)),'existing geometry removed or altered');
  let samples=0,before=0,after=0,edges=0,length=0;
  for(const w of fixtures){
    for(let j=1;j<w.coordinates.length;j++){
      const [p,q]=w.coordinates.slice(j-1,j+1).map(c=>neo.latLonToMeters(c[1],c[0]));
      const expected=w.tags.name.toUpperCase();
      length+=Math.hypot(q.x-p.x,q.z-p.z);
      assert(neo.roadSegments.filter(r=>r.sourceWayId===w.source_id&&r.streetName===expected&&r.localOSM&&r.x1===p.x&&r.z1===p.z&&r.x2===q.x&&r.z2===q.z).length===1,'missing or duplicate exact source edge '+w.source_id);
      edges++;
      for(const f of [.25,.5,.75]){
        const x=p.x+(q.x-p.x)*f,z=p.z+(q.z-p.z)*f;
        if(old.getPlayerLocationTelemetry(x,z).street===expected)before++;
        if(neo.getPlayerLocationTelemetry(x,z).street===expected)after++;
        samples++;
      }
    }
  }
  assert(edges===26&&samples===78&&before===0&&after===78);
  const points=fixtures.flatMap(w=>w.coordinates.map(c=>old.latLonToMeters(c[1],c[0])));
  const box=[Math.min(...points.map(p=>p.x))-60,Math.min(...points.map(p=>p.z))-60,Math.max(...points.map(p=>p.x))+60,Math.max(...points.map(p=>p.z))+60];
  let controls=0,far=0;
  for(const r of old.roadSegments.filter(r=>r.localOSM)){
    for(const f of [.25,.5,.75]){
      const x=r.x1+(r.x2-r.x1)*f,z=r.z1+(r.z2-r.z1)*f;
      if(!full&&(x<box[0]||x>box[2]||z<box[1]||z>box[3])){far++;continue}
      assert(old.getPlayerLocationTelemetry(x,z).street===neo.getPlayerLocationTelemetry(x,z).street,'previous source checkpoint label changed '+r.sourceWayId);
      controls++;
    }
  }
  assert(controls+far===21933);
  // Exact coordinate review only; old source records and the 60 m separation of far
  // controls prevent new edges from outranking their zero-distance source centerlines.
  assert(neo.localJunctions.length===711&&old.localJunctions.length===706);
  // Independent replay of directional sample ordering, not a route or spawn check.
  const rows=data('us-regions/mo-i70-v75-coincident-direction.json').rows;
  const ix=r=>r.modot_segment_index+r.modot_fraction;
  const dist=(a,b)=>{const rad=Math.PI/180,phi=(a[1]+b[1])/2*rad;return Math.hypot((a[0]-b[0])*Math.cos(phi),a[1]-b[1])*rad*6371008.8};
  let pairs=0,crossCounty={E:0,W:0},changes={E:0,W:0},maxDifference=0,minAngle=180,maxAngle=0;
  for(let i=0;i<rows.length;i++){
    const r=rows[i]; minAngle=Math.min(minAngle,r.direction_tangent_angle_deg);maxAngle=Math.max(maxAngle,r.direction_tangent_angle_deg);
    assert(r.directions.E.tiger_county_fips===r.directions.W.tiger_county_fips);
    if(!i)continue;
    const p=rows[i-1]; assert(r.mile>p.mile);pairs++;
    const ref=dist(p.reference_lon_lat,r.reference_lon_lat);
    for(const key of ['E','W']){
      const a=p.directions[key],b=r.directions[key];
      assert(a.modot_path_index===b.modot_path_index);
      assert(key==='E'?ix(b)>ix(a):ix(b)<ix(a),'direction ordering reversed');
      if(a.tiger_county_fips!==b.tiger_county_fips)crossCounty[key]++;
      if(a.tiger_id!==b.tiger_id)changes[key]++;
      maxDifference=Math.max(maxDifference,Math.abs(dist(a.projected_lon_lat,b.projected_lon_lat)-ref));
    }
  }
  assert(rows.length===505&&pairs===504&&crossCounty.E===9&&crossCounty.W===9&&changes.E===10&&changes.W===9&&maxDifference<9&&minAngle>169);
  return {london:{edges,samples,before,after,length,controls,far,geometryBefore:old.roadSegments.length,geometryAfter:neo.roadSegments.length,junctionsBefore:old.localJunctions.length,junctionsAfter:neo.localJunctions.length},i70:{points:rows.length,pairs,crossCounty,changes,maxDifference,minAngle,maxAngle}};
}
console.log(JSON.stringify(run(path=>readFileSync(path,'utf8'),assert,process.argv.includes('--full')),null,2));
