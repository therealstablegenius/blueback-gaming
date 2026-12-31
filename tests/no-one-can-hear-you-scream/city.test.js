import test from 'node:test';import assert from 'node:assert/strict';
import {SITES,moveCity,stepCar,dist} from '../src/systems/CityMotion.js';
test('nine distinct open-world scenario entrances',()=>{assert.equal(SITES.length,9);assert.equal(new Set(SITES.map(p=>p.x+','+p.z)).size,9)});
test('collision prevents high speed tunneling',()=>{const b={x:0,z:0};moveCity(b,0,-40,[{x:0,z:-12,w:10,d:2}],1.7);assert.ok(b.z>-10)});
test('vehicle accelerates, turns and brakes',()=>{const b={x:0,z:0,heading:0,speed:0};for(let i=0;i<100;i++)stepCar(b,{forward:true,reverse:false,left:false,right:false,brake:false},.05,[]);assert.ok(b.speed>20&&b.z<0);const old=b.heading;for(let i=0;i<10;i++)stepCar(b,{forward:true,reverse:false,left:true,right:false,brake:false},.05,[]);assert.ok(b.heading>old);const speed=b.speed;for(let i=0;i<10;i++)stepCar(b,{forward:false,reverse:false,left:false,right:false,brake:true},.05,[]);assert.ok(b.speed<speed/10)});
