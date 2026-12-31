import {test} from 'node:test';
import assert from 'node:assert/strict';
import {studyExports} from './study-exports.mjs';
import {createServer} from 'node:http';
import {readdir} from 'node:fs/promises';

const path='/api/institute/study/';
async function run(t,env,remote){
  const serve=studyExports(env,remote);
  const server=createServer(async(req,res)=>{if(!await serve(req,res)) res.end('registrar')});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  return (name,method='GET')=>fetch('http://127.0.0.1:'+server.address().port+path+name,{method});
}
test('disabled by default',async t=>{
  const get=await run(t,{});
  assert.equal((await get('DISC-100.ics')).status,404);
  assert.equal(await (await get('../campus')).text(),'registrar');
});
test('VM identity and Blob contract, simulated',async t=>{
  let identities=0;
  const get=await run(t,{BBU_STUDY_ACCOUNT:'teststorage'},async(url,opts)=>{
    assert.equal(opts.redirect,'error');
    if(url.startsWith('http://169.254.169.254/')){
      identities++;
      assert.equal(opts.headers.Metadata,'true');
      return Response.json({access_token:'fake',expires_on:Date.now()/1000+3600});
    }
    assert.equal(opts.headers.Authorization,'Bearer fake');
    assert.ok(url.startsWith('https://teststorage.blob.core.windows.net/bbu-study/'));
    if(url.endsWith('1.mp3')) return new Response('mock audio');
    if(url.endsWith('2.mp3')) return new Response('private error',{status:403});
    return new Response(null,{status:404});
  });
  assert.equal((await get('DISC-100-1.mp3')).headers.get('content-type'),'audio/mpeg');
  assert.equal((await get('DISC-100-2.mp3')).status,503);
  assert.equal((await get('DISC-100-3.mp3')).status,404);
  assert.equal((await get('DISC-100-1.mp3','POST')).status,405);
  assert.equal((await get('..%2Fsecret.ics')).status,404);
  assert.equal(identities,1);
  assert.equal(await (await get('../campus')).text(),'registrar');
});
test('all generated calendars',{skip:!process.env.TEST_EXPORTS},async t=>{
  const dir=process.env.TEST_EXPORTS;
  const get=await run(t,{BBU_STUDY_DIRECTORY:dir});
  const files=(await readdir(dir)).filter(n=>n.endsWith('.ics'));
  assert.equal(files.length,67);
  for(const name of files){
    const response=await get(name);
    assert.equal(response.status,200,name);
    assert.equal((await response.text()).match(/BEGIN:VEVENT/g).length,9);
  }
});
