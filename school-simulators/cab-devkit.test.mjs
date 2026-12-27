import test from 'node:test';
import assert from 'node:assert/strict';
import {createTelemetry,sampleTelemetry} from '../axiom0-casino/floor/cab-devkit/telemetry.js';
test('telemetry is derived from simulated state with explicit units and bounds',()=>{
 const s=sampleTelemetry({ticks:6,speed:10,steer:2,lat:13.4,art:2,mile:42,dir:-1,trailers:3});
 assert.equal(s.mph,22.36936);assert.equal(s.steer,1);assert.equal(s.direction,'WEST');assert.equal(s.trailers,3);assert.equal(s.articulation,2);assert.equal(s.mile,42);
});
test('history uses six-tick sampling, measured change of speed and bounded memory',()=>{
 const t=createTelemetry();assert(t.update({ticks:0,speed:1}));assert(!t.update({ticks:5,speed:2}));assert(t.update({ticks:6,speed:2}));assert.equal(t.current.acceleration,10);
 for(let n=12;n<700;n+=6)t.update({ticks:n,speed:2});
 assert.equal(t.history.length,60);assert.equal(t.current.acceleration,0);assert(!t.update({ticks:t.current.ticks,speed:2}));
 assert(t.update({ticks:0,speed:0}));assert.equal(t.history.length,1);
});
test('invalid values fail to bounded display defaults',()=>{const s=sampleTelemetry({ticks:NaN,speed:-3,steer:Infinity,trailers:99,art:-1});assert.equal(s.mph,0);assert.equal(s.steer,0);assert.equal(s.trailers,3);assert.equal(s.articulation,0);});
