import test from 'node:test';
import assert from 'node:assert/strict';
import {missions} from './doctor-academy/doctor-academy-data.js';
import {anatomyParts} from './doctor-academy/doctor-academy-model.js';
test('50 complete introductory mission records and unique stable IDs',()=>{
 assert.equal(missions.length,50);assert.equal(new Set(missions.map(m=>m.id)).size,50);
 for(const [i,m] of missions.entries()){assert.equal(m.id,'DA-'+String(i+1).padStart(2,'0'));for(const k of ['title','type','lesson','transcript','question','correct'])assert.ok(m[k].length>0,m.id+' '+k);assert.equal(new Set([m.correct,...m.distractors]).size,3);assert.equal(m.distractors.length,2);}
});
test('every mission has finite 3D geometry, multiple labeled structures and usable dimensions',()=>{
 for(const m of missions){const parts=anatomyParts(m.type);assert(parts.length>2,m.type);assert(new Set(parts.map(p=>p.label).filter(Boolean)).size>=2,m.type);for(const p of parts){for(const k of ['x','y','z'])assert(Number.isFinite(p[k]));assert.match(p.c,/^#[0-9a-f]{6}$/i);if(p.line){assert(p.w>0);assert(p.a.every(Number.isFinite)&&p.b.every(Number.isFinite));assert.notDeepEqual(p.a,p.b);}else for(const k of ['rx','ry','rz'])assert(p[k]>0&&Number.isFinite(p[k]));}}
});
test('hypothalamus is schematically superior to pituitary and both superior to thyroid',()=>{const p=anatomyParts('Endocrine');const y=n=>p.find(x=>x.label===n).y;assert(y('Hypothalamus')>y('Pituitary'));assert(y('Pituitary')>y('Thyroid'));});
