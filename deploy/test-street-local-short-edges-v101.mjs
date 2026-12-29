// Offline atlas source/HUD regression; no production calls. Run from repo root with Node.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function run(read, assert) {
  const strip=s=>s.replace(/^import .*;\s*$/gm,"").replace(/^export /gm,"");
  const floor=n=>read('axiom0-casino/floor/'+n);
  const core=Function(strip(floor('truth-ave-core.js'))+";return {makeGeodesic,KCMO_GEODESIC_ANCHOR}")();
  const local=Function(strip(floor('local-city-streets.js'))+";return {localCityWays,streetKey}")();
  const crossing=Function(strip(floor('london-crossings.js'))+";return {sourceLondonCrossings,sourceLondonFootbridges}")();
  const tour=Function(strip(floor('werewolf-tour.js'))+";return {tourCities}")();
  const cities=Function("makeGeodesic","KCMO_GEODESIC_ANCHOR","overseasLinks","tourCities","STORE_CITY",strip(floor('truth-ave-city.js'))+";return CITIES")(core.makeGeodesic,core.KCMO_GEODESIC_ANCHOR,()=>[],tour.tourCities,"kc");
  const fixtures={
    stl:[["osm:842446825",12,"JONAS HUBBARD STREET"]],
    como:[["110687387700",8,"LIBERTY ST"]],
    jc:[["1103730714561",0,"DAWSON DR"],["osm:525486850",37,"W CAPITOL AVE"]]
  };
  // Geometry sink validates finite primitive descriptors but does not render. The real
  // addStreetSegment implementation, acceptance threshold and bookkeeping execute.
  class Vec {constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})} applyAxisAngle(_axis,a){const x=this.x,z=this.z;this.x=x*Math.cos(a)+z*Math.sin(a);this.z=-x*Math.sin(a)+z*Math.cos(a);return this}}
  class Euler {set(...v){this.v=v;return this}}
  class Quaternion {setFromEuler(e){this.e=e;return this}}
  class Matrix {compose(p,q,s){assert([p.x,p.y,p.z,s.x,s.y,s.z].every(Number.isFinite),'nonfinite road transform');return this}}
  class Geometry {constructor(...v){assert(v.every(n=>Number.isFinite(n)&&n>0),'invalid primitive dimensions')}}
  const THREE={Vector3:Vec,Euler,Quaternion,Matrix4:Matrix,PlaneGeometry:Geometry,BoxGeometry:Geometry};
  const sink={add(){}};
  let report=[];
  for(const city of ['stl','como','jc','cpt','anc']){
    const CITY=cities[city];
    const Engine=Function("THREE","makeGeodesic","CITY","localCityWays","streetKey","sourceLondonCrossings","sourceLondonFootbridges",strip(floor('truth-ave-atlas.js'))+";return KCMOStreetAtlasEngine")(THREE,core.makeGeodesic,CITY,local.localCityWays,local.streetKey,crossing.sourceLondonCrossings,crossing.sourceLondonFootbridges);
    const atlas=Object.create(Engine.prototype);
    Object.assign(atlas,{geo:core.makeGeodesic(CITY.anchor),roadSegments:[],weatherState:{surfaceFriction:11.5},_roadB:{road:sink,center:sink,dash:sink,walk:sink}});
    for(const r of CITY.arterials){if(r.sourceReplaced)continue;const a=atlas.latLonToMeters(r.lat1,r.lon1),b=atlas.latLonToMeters(r.lat2,r.lon2);atlas.addStreetSegment(r.name,a.x,a.z,b.x,b.z,r.width,true)}
    const ways=local.localCityWays[city];
    atlas._buildLocalSurfaceStreets(ways);
    let n=0, short=0;
    for(const [id,index,name] of fixtures[city]||[]){
      const way=ways.find(w=>w[0]===id&&w[1]===name);
      assert(way,'Missing pinned source fixture '+id);
      const ab=way[2].slice(index,index+2);
      const [p,q]=ab.map(c=>atlas.latLonToMeters(c[1],c[0]));
      const length=Math.hypot(q.x-p.x,q.z-p.z);
      assert(length>=.01&&length<1,'Expected positive sub-meter source edge '+id);
      const same=(a,b)=>Math.abs(a-b)<1e-8;
      assert(atlas.roadSegments.filter(r=>r.sourceWayId===id&&r.localOSM&&r.streetName===name&&same(r.x1,p.x)&&same(r.z1,p.z)&&same(r.x2,q.x)&&same(r.z2,q.z)).length===1,'Missing or duplicated exact source edge '+id+' '+index);
      short++;
    }
    for(const r of atlas.roadSegments.filter(r=>r.localOSM)){
      for(const t of [.25,.5,.75]){
        const x=r.x1+(r.x2-r.x1)*t,z=r.z1+(r.z2-r.z1)*t;
        const got=atlas.getPlayerLocationTelemetry(x,z);
        assert(got.street===r.streetName,'HUD label mismatch '+city+' '+r.sourceWayId+' '+r.streetName+' vs '+got.street);
        n++;
      }
    }
    report.push({city,sourceEdges:atlas.roadSegments.filter(r=>r.localOSM).length,shortFixtures:short,hudSamples:n});
  }
  return report;
}
console.log(JSON.stringify(run(path=>readFileSync(path,'utf8'),assert),null,2));
