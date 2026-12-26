// Two local synthetic clients; temporary storage and no credential output.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { startSandbox, newSecret, SEATS } from './sandbox.mjs';
const directory=mkdtempSync(join(tmpdir(),'blueback-multiplayer-demo-'));
const credentials=Object.fromEntries(SEATS.map(s=>[s,newSecret()]));
let service;
async function call(path,{token,body}={}) {
  const r=await fetch(service.url+path,{method:body===undefined?'GET':'POST',
    headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body!==undefined?{'Content-Type':'application/json'}:{})},
    ...(body!==undefined?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw Error('demo request failed: '+r.status);
  return r.json();
}
const login=seat=>call('/session',{body:{seat,secret:credentials[seat]}});
try {
  service=await startSandbox({directory,credentials});
  const [a,b]=await Promise.all(SEATS.map(login));
  const command=(token)=>call('/command',{token,body:{seq:1,type:'move',direction:'east'}});
  const [first,second]=await Promise.all([command(a.token),command(b.token)]);
  assert.deepEqual(await command(a.token),first);
  const before=await call('/snapshot',{token:b.token});
  await service.close();
  service=await startSandbox({directory,credentials});
  const [a2,b2]=await Promise.all(SEATS.map(login));
  const after=await call('/snapshot',{token:b2.token});
  assert.deepEqual(after,before);
  assert.deepEqual(await command(a2.token),first);
  console.log(JSON.stringify({fictional:true,accepted:[first,second],sharedSnapshotRecovered:after,
    sameSnapshotAfterRestart:true,exactRetryPreserved:true},null,2));
} finally {
  if(service)await service.close();
  rmSync(directory,{recursive:true,force:true});
}
