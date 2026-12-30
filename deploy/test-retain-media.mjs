import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {retainMedia} from './retain-existing-media.mjs';

test('deployment preserves existing files and accepts only known media at fixed Blueback URLs',async t=>{
  const root=await mkdtemp(join(tmpdir(),'legacy-media-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const speech=join(root,'narration/flight-school');
  await mkdir(speech,{recursive:true});
  await writeFile(join(speech,'fs-welcome.mp3'),'existing');
  const requests=[];
  const saved=await retainMedia(root,async (url,options)=>{
    requests.push([url,options]);
    const data=Buffer.alloc(96);
    if(url.endsWith('/curtain.glb')){
      data.write('glTF');data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);
    } else if(url.endsWith('/fs-choose.mp3')) data.write('ID3');
    else if(url.endsWith('/concrete-orm.png')) data.write('89504e470d0a1a0a',0,'hex');
    else if(url.endsWith('/fs-landing.mp3')) return new Response('<html>'.repeat(15));
    else return new Response(null,{status:404});
    return new Response(data);
  });
  assert.equal(requests.length,44);
  for(const [url,options] of requests) {
    assert.equal(new URL(url).origin,'https://bluebackgaming.com');
    assert.match(new URL(url).pathname,/^\/casino-floor\/(kc3d\/precinct|narration\/flight-school)\//);
    assert.equal(options.redirect,'error');
    assert.equal(options.credentials,'omit');
  }
  assert.deepEqual(saved,{inBuild:1,retained:3,absent:40,unverified:1});
  assert.equal(await readFile(join(speech,'fs-welcome.mp3'),'utf8'),'existing');
  await assert.rejects(readFile(join(speech,'fs-landing.mp3')),{code:'ENOENT'});
});
