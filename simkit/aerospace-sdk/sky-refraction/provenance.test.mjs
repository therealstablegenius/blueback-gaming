import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const manifest=JSON.parse(readFileSync(new URL('./vendor/upstream-provenance.json',import.meta.url),'utf8'));
test('retained MIT notice and excerpt match pinned SHA-256',()=>{
  assert.equal(manifest.licenseSPDX,'MIT');
  assert.equal(manifest.commit,'6374bf5841c474bb3d5f6f83aded4940331d0207');
  for(const {path,sha256} of manifest.vendored){
    const digest=createHash('sha256').update(readFileSync(new URL('./vendor/'+path,import.meta.url))).digest('hex');
    assert.equal(digest,sha256);
  }
  const notice=readFileSync(new URL('./vendor/LICENSE',import.meta.url),'utf8');
  assert.match(notice,/Copyright \(c\) 2013 Sonia Keys/);
  assert.match(notice,/Copyright \(c\) 2016 Commenthol/);
});
