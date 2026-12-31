import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const results=JSON.parse(readFileSync(new URL('./browser-results.json',import.meta.url)));
assert.equal(results.length,12);
for(const part of [1,2,3]) for(const device of ['desktop','touch']){
 const pair=rev=>results.find(x=>x.tag===rev+'-part'+part+'-'+device);
 const b=pair('baseline'),c=pair('candidate');
 assert.ok(b.ok&&c.ok);
 assert.equal(b.frame.mount,false);assert.equal(c.frame.mount,true);
 for(const k of ['mirrorPixelDigest','mirrorColors','cam','angle','part','chapter'])assert.deepEqual(b.frame[k],c.frame[k]);
 assert.deepEqual(b.st,c.st);assert.deepEqual(b.movement,c.movement);
 assert.equal(c.frame.draws-b.frame.draws,2);
 assert.equal(c.frame.triangles-b.frame.triangles,44);
 for(const r of [b,c]){assert.ok(r.frame.mirrorColors>1);assert.equal(r.frame.contextLost,false);assert.equal(r.frame.lost,0);assert.equal(r.frame.cameraActive,false);assert.deepEqual(r.errors,[]);assert.deepEqual(r.requests,[]);}
 console.log('PASS',part,device,'digest',c.frame.mirrorPixelDigest,'colors',c.frame.mirrorColors,'draws',b.frame.draws,'->',c.frame.draws,'triangles',b.frame.triangles,'->',c.frame.triangles);
}
