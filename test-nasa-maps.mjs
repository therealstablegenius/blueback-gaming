import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL(file,import.meta.url));
const root='./public/nasa-maps/';
const data=JSON.parse(read(root+'manifest.json'));
const win={};runInNewContext(read(root+'data.js').toString(),{window:win});
test('offline manifest matches authoritative downloaded manifest',()=>{
  assert.equal(JSON.stringify(win.NASA_MAP_DATA),JSON.stringify(data));
  assert.deepEqual(Object.keys(data.areas),['ldn','kc','stl','como','jc','i70','anc','cpt','dxb','tyo']);
  assert.equal(data.assets.length,26);
  assert.equal(new Set(data.assets.map(a=>[a.z,a.x,a.y].join('/'))).size,13);
  assert.equal(new Set(data.assets.map(a=>a.asset)).size,26);
});
const tile=(lon,lat)=>[8,Math.floor((lon+180)/360*256),Math.floor((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*256)].join('/');
test('all original bytes, source IDs, bounds and attribution intact',()=>{
  for(const a of data.assets){
    const bytes=read(root+'tiles/'+a.asset);
    assert.equal(bytes.length,a.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),a.sha256);
    assert.equal(a.crs,'EPSG:3857');
    assert.equal(a.z,8);
    assert.ok(a.url.startsWith('https://gibs.earthdata.nasa.gov/wmts/'));
    const [w,s,e,n]=a.wgs84Bounds;
    assert.equal(tile((w+e)/2,(s+n)/2),[a.z,a.x,a.y].join('/'));
    for(const key of a.areas)assert.ok(data.areas[key].tiles.includes([a.z,a.x,a.y].join('/')));
  }
  for(const [key,area] of Object.entries(data.areas)){
    const [w,s,e,n]=area.bounds;
    assert.ok(w<=e&&s<=n);
    for(const id of area.tiles){
      assert.equal(data.assets.filter(a=>[a.z,a.x,a.y].join('/')===id&&a.areas.includes(key)).length,2);
    }
  }
});
test('route geometry unchanged and all 1,002 public positions covered',()=>{
  const raw=read('./axiom0-casino/floor/i70-route.js').toString().split('export const I70_ROUTE = Object.freeze([')[1].split(']);')[0];
  const route=[...raw.matchAll(/\[([\d.]+),(-?[\d.]+),(-?[\d.]+)\]/g)].map(m=>[+m[2],+m[3]]);
  assert.deepEqual(data.route,route);
  assert.equal(route.length,1002);
  for(const point of route)assert.ok(data.areas.i70.tiles.includes(tile(...point)));
});
test('each city inventory reference point is covered without asserting playable boundaries',()=>{
  // Current inventory CSV latitude/longitude columns are numeric, not quoted.
  for(const key of Object.keys(data.areas).filter(k=>k!=='i70')){
    const csv=read('./docs/street-atlas/'+key+'.csv').toString();
    // Parse quoted CSV values (including commas) with independent parser.
    const lines=csv.trim().split(/\r?\n/),parse=line=>[...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map(m=>m[1]?.replaceAll('""','"')??m[2]);
    const header=parse(lines.shift()),ix=header.indexOf('longitude'),iy=header.indexOf('latitude');
    assert.ok(ix>=0&&iy>=0);
    let count=0;
    for(const line of lines){const row=parse(line);if(row[ix]&&row[iy]){assert.ok(data.areas[key].tiles.includes(tile(+row[ix],+row[iy])),key+': '+row[ix]+','+row[iy]);count++}}
    assert.equal(count,data.areas[key].referencePoints);
  }
});
