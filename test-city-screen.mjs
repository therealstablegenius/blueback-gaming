// The city screen setting: public read, admin-only write, https links only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MachineCore} from './src/machine.ts';
import {openStore} from './local.mjs';
const KEY='city-screen-test-only-admin-key-0001',base='https://x.test';
const call=(core,path,method='GET',body,h={})=>core.fetch(new Request(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...h},body:body&&JSON.stringify(body)}));
test('players read the link; only the admin key can change it, from the same site',async()=>{
  const core=new MachineCore(openStore(),KEY),admin={'X-Admin-Key':KEY,Origin:base},next={version:0,on:true,url:'https://example.org/report',label:'Read more'};
  const first=await (await call(core,'/api/city-screen')).json();
  assert.equal(first.version,0);assert.equal(first.on,true);assert.equal(new URL(first.url).protocol,'https:');assert.ok(first.label);
  assert.equal((await call(core,'/api/admin/city-screen')).status,401);
  assert.equal((await call(core,'/api/admin/city-screen','PUT',next,{Origin:base})).status,401);
  assert.equal((await call(core,'/api/admin/city-screen','PUT',next,{...admin,Origin:'https://evil.test'})).status,403);
  assert.equal((await call(core,'/api/admin/city-screen','PUT',next,admin)).status,200);
  const now=await (await call(core,'/api/city-screen')).json();assert.equal(now.url,next.url);assert.equal(now.label,'Read more');assert.equal(now.version,1);
  assert.equal((await call(core,'/api/admin/city-screen','PUT',next,admin)).status,409,'a stale tab cannot overwrite');
  assert.equal((await call(core,'/api/admin/city-screen','PUT',{version:1,on:false,url:'',label:''},admin)).status,200);
  assert.equal((await (await call(core,'/api/city-screen')).json()).on,false);
});
test('unsafe or malformed settings are refused and nothing changes',async()=>{
  const core=new MachineCore(openStore(),KEY),admin={'X-Admin-Key':KEY,Origin:base},ok={version:0,on:true,url:'https://example.org/',label:'Go'};
  for(const bad of [{url:'javascript:alert(1)'},{url:'http://example.org/'},{url:'https://a:b@example.org/'},{url:'nope'},{label:''},{label:'x'.repeat(41)},{on:'yes'},{extra:1}])
    assert.equal((await call(core,'/api/admin/city-screen','PUT',{...ok,...bad},admin)).status,400,JSON.stringify(bad));
  assert.equal((await (await call(core,'/api/city-screen')).json()).version,0);
});
test('the live worker forwards both routes',()=>{const s=readFileSync('src/index.ts','utf8');for(const p of ['/api/city-screen','/api/admin/city-screen'])assert.ok(s.includes("'"+p+"'"),p);});
