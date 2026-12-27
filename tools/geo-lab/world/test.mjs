import {EntityInterpolator} from './public/interpolator.js'
import assert from 'node:assert/strict'
const i=new EntityInterpolator()
for (const [lon,tsMs,hdgDeg] of [[179,0,350],[-179,10000,10],[44,500,11]])i.upsert({id:'x',lat:0,altM:4,lon,tsMs,hdgDeg})
assert.equal(i.sampleAt(5000)[0].hdgDeg,0)
assert.equal(i.sampleAt(5000)[0].lon,-180)
assert.equal(i.sampleAt(200000)[0].lon,-176)
assert.equal(i.sampleAt(200000)[0].state,'stale')
assert.equal(i.sampleAt(620000).length,0)
console.log('interpolation PASS')
