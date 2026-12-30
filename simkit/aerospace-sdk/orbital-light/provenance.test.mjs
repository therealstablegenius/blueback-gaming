import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('./vendor/'+name,import.meta.url),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex');
test('exact imported bytes and MIT notice',()=>{
 const p=JSON.parse(read('upstream-provenance.json'));
 const v=read('astronomy-engine-disc.mjs'), notice=read('LICENSE');
 assert.equal(hash(v),p.vendorSHA256);
 assert.equal(hash(notice),p.licenseSHA256);
 const excerpt=v.slice(v.indexOf('function Obscuration('),v.indexOf('\nexport { Obscuration };'));
 assert.equal(hash(excerpt),p.excerptSHA256);
 assert.match(notice,/MIT License/);assert.match(notice,/Don Cross/);
 assert.equal(p.commit,'61dc07020aaa6885d2c7f688a4d82beaf6edb9ef');
});