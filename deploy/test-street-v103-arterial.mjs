// Reserve-only source-coordinate/HUD and I-70 reference-order regression.
// Usage: node deploy/test-street-v103-arterial.mjs [--full]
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
  assert(source.includes('const londonV103Ways = ['),'missing reference integration');
  const baseline=source.replace(/const londonV103Ways = \[[\s\S]*?\n\];\n/,'').replaceAll(',...londonV103Ways','');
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

  const manifest=data('sources/london-v103-arterial-batch.json');
  const raw=data('sources/london-v90-arterial-screen.json');
  const fixtures=manifest.ways;
  assert(fixtures.length===35 && new Set(fixtures.flatMap(w=>w.identity_keys)).size===13);
  const old=mk(baseline),neo=mk(source);
  assert(old.roadSegments.length===7341 && neo.roadSegments.length===7445);
  const oldSet=new Set(old.roadSegments.map(r=>JSON.stringify(r)));
  const newSet=new Set(neo.roadSegments.map(r=>JSON.stringify(r)));
  assert([...oldSet].every(r=>newSet.has(r)),'prior geometry changed');
  let edges=0,samples=0,before=0,after=0,length=0;
  for(const w of fixtures){
    assert(JSON.stringify(raw.ways.find(r=>r.source_id===w.source_id))===JSON.stringify(w),'source geometry/provenance changed');
    assert(!old.roadSegments.some(r=>r.sourceWayId===w.source_id),'existing source way duplicated');
    assert(w.entire_way_inside_offline && w.coordinates.every(([lon,lat])=>lon>=-0.1295&&lon<=-0.073&&lat>=51.499&&lat<=51.514));
    assert(!w.tag_keys.some(k=>/access|(?:^|:)bus(?::|$)|psv|bridge|tunnel|layer|motor_vehicle|(?:^|:)vehicle(?::|$)|construction|^maxheight|^covered|^note$/.test(k))&&!/Underpass/.test(w.tags.name),'grade or traffic-policy hold');
    for(let j=1;j<w.coordinates.length;j++){
      const [p,q]=w.coordinates.slice(j-1,j+1).map(c=>neo.latLonToMeters(c[1],c[0]));
      const expected=w.tags.name.toUpperCase();
      assert(neo.roadSegments.filter(r=>r.sourceWayId===w.source_id&&r.streetName===expected&&r.localOSM&&r.x1===p.x&&r.z1===p.z&&r.x2===q.x&&r.z2===q.z).length===1,'source edge missing or duplicated');
      length+=Math.hypot(q.x-p.x,q.z-p.z);edges++;
      for(const f of [.25,.5,.75]){
        const x=p.x+(q.x-p.x)*f,z=p.z+(q.z-p.z)*f;
        const t=neo.getPlayerLocationTelemetry(x,z);
        const lon=w.coordinates[j-1][0]+(w.coordinates[j][0]-w.coordinates[j-1][0])*f;
        const lat=w.coordinates[j-1][1]+(w.coordinates[j][1]-w.coordinates[j-1][1])*f;
        assert(Math.abs(+t.lat-lat)<=.000001 && Math.abs(+t.lon-lon)<=.000001,'GPS mismatch');
        if(old.getPlayerLocationTelemetry(x,z).street===expected)before++;
        if(t.street===expected)after++;
        samples++;
      }
    }
  }
  assert(edges===104&&samples===312&&before===195&&after===312&&Math.abs(length-1025.2208225737427)<1e-6);
  const boxes=fixtures.map(w=>{const p=w.coordinates.map(c=>old.latLonToMeters(c[1],c[0]));return [Math.min(...p.map(c=>c.x))-12,Math.min(...p.map(c=>c.z))-12,Math.max(...p.map(c=>c.x))+12,Math.max(...p.map(c=>c.z))+12]});
  let controls=0,far=0;
  for(const r of old.roadSegments.filter(r=>r.localOSM)){
    for(const f of [.25,.5,.75]){
      const x=r.x1+(r.x2-r.x1)*f,z=r.z1+(r.z2-r.z1)*f;
      if(!full&&!boxes.some(b=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3])){far++;continue}
      assert(old.getPlayerLocationTelemetry(x,z).street===neo.getPlayerLocationTelemetry(x,z).street,'prior source label changed '+r.sourceWayId);
      controls++;
    }
  }
  assert(controls+far===22011);
  assert(neo.localJunctions.length===715&&old.localJunctions.length===711);
  const node=neo.latLonToMeters(51.5074625,-0.1272837);
  assert(neo.localJunctions.some(r=>Math.hypot(r.x-node.x,r.z-node.z)<1e-8&&r.names.has('STRAND')&&r.names.has('CHARING CROSS')));
  // Exact paired-direction availability over the entire existing reference sample universe.
  const u=data('sources/i70-v93-cross-source.json').rows;
  const paired=data('us-regions/mo-i70-v75-coincident-direction.json').rows;
  const byMile=new Map(paired.map(r=>[r.mile,r]));
  assert(u.length===1002&&paired.length===505&&byMile.size===505);
  let found=0,eligible=0,missing=0,above25=0,run=0,maxRun=0,runCount=0;
  for(const r of u){
    const match=byMile.get(r.mile);
    if(match){found++;if(match.directions.E.tiger_id!==match.directions.W.tiger_id)eligible++;
      assert(r.nearest_offset_m<=25);
      if(run){maxRun=Math.max(maxRun,run);runCount++;run=0;}
    }else{missing++;run++;if(r.nearest_offset_m>25)above25++}
  }
  if(run){maxRun=Math.max(maxRun,run);runCount++}
  assert(found===505&&eligible===504&&missing===497&&above25===26&&runCount===99&&maxRun===67);
  return {london:{edges,samples,before,after,length,controls,far,geometryBefore:old.roadSegments.length,geometryAfter:neo.roadSegments.length,junctionsBefore:old.localJunctions.length,junctionsAfter:neo.localJunctions.length},i70:{samples:u.length,paired:found,eligible,missing,above25,runCount,maxRun}};
}
console.log(JSON.stringify(run(path=>readFileSync(path,'utf8'),assert,process.argv.includes('--full')),null,2));
