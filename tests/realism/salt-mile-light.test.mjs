// Source-contract test, deliberately run without a renderer or native Three.
// The companion browser test inspects real scene meshes and actual controls.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('axiom0-casino/floor/black-salt.js', 'utf8');
const noir = readFileSync('axiom0-casino/floor/noir-models.js', 'utf8');
const captures = [];
const position = (x=0,y=0,z=0) => ({x,y,z,copy(p){this.x=p.x;this.y=p.y;this.z=p.z;return this;}});
const material=(color, roughness, more={})=>({color:{hex:color,setHex(hex){this.hex=hex}},roughness,...more});
class Group { constructor(){this.children=[]} add(...children){this.children.push(...children)} }
class PointLight { constructor(color,intensity,distance,decay){Object.assign(this,{color,intensity,distance,decay,position:position()})} }
const N={
 MATS:{black:{},steel:{}},std:material,box:(...size)=>size,
 rod(g,a,b,r,mat){g.add({a,b,r,mat});},
 put(g,size,mat,x,y,z){const q={size,material:mat,position:position(x,y,z)};g.add(q);return q;}
};
const scope={THREE:{Group,PointLight},N};
const oldLens=noir.match(/export function streetLamp\(\) \{[^\n]+/)[0];
const old=source.match(/q\.bulb\.intensity = id === 'lamp' \? 0 : 40;/);
test('original noir street lamp keeps an always-bright basic lens',()=>{
 assert.match(oldLens,/basic\(0xffd596\)/);
 assert.match(oldLens,/box\(0\.5, 0\.1, 0\.24\)/);
});
const functions=source.match(/function mileLamp\(\) \{[\s\S]*?\n\}\nfunction lightMile\(lamp, on\) \{[\s\S]*?\n\}/);
test('Mile 47 uses one housed lens + light per copy and toggles both',()=>{
 if(old) assert.fail('reproduced original: point light is switched but basic bulb remains bright');
 assert.ok(functions,'Mile 47 functions missing');
 const api=runInNewContext(functions[0]+'\n;({mileLamp, lightMile})',scope);
 for(let i=0;i<4;i++)captures.push(api.mileLamp());
 const [a,b]=captures;
 for(const q of captures){
  assert.equal(q.pole.children.length,6);
  assert.equal(q.pole.children.filter(p=>p instanceof PointLight).length,1);
  assert.equal(q.lens.material.roughness,0.52);
  assert.equal(q.lens.material.metalness,0);
  assert.equal(q.bulb.intensity,40);
  assert.equal(q.bulb.distance,26);
  const [,,foot,housing,lens]=q.pole.children;
  assert.equal(foot.position.y-foot.size[1]/2,0);
  assert.ok(Math.abs(housing.position.y-housing.size[1]/2-(lens.position.y+lens.size[1]/2))<1e-10);
  assert.ok(Math.abs(lens.position.y-lens.size[1]/2-q.bulb.position.y-0.015)<1e-10);
  assert.equal(q.bulb.position.x,lens.position.x);
  assert.equal(q.bulb.position.z,lens.position.z);
  api.lightMile(q,false);
  assert.equal(q.bulb.intensity,0);
  assert.equal(q.lens.material.emissiveIntensity,0);
  assert.equal(q.lens.material.color.hex,0x33373a);
  api.lightMile(q,true);
  assert.equal(q.bulb.intensity,40);
  assert.equal(q.lens.material.emissiveIntensity,0.85);
  assert.equal(q.lens.material.color.hex,0xc7b69b);
 }
 api.lightMile(a,false);
 assert.equal(b.lens.material.emissiveIntensity,0.85,'independent lenses');
 assert.match(source,/lightMile\(q\.lighting, id !== 'lamp'\)/);
 assert.match(source,/q\.userData = \{ h, nag, boards, ms, bulb: lighting\.bulb, lighting \}/);
});
