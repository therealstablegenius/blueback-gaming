// Independent process for an offline test. Mock fetch supports only a localhost
// fixed synthetic path, with no redirects, retries, credentials or real inputs.
import {admitSynthetic,finishSynthetic} from './transport-shared-admission-lab.mjs';
const [op,path,source,at,token,kind,arg]=process.argv.slice(2);
const now=Number(at);
async function mockPoll(){
 const port=Number(token);if(!Number.isInteger(port)||port<1||port>65535)return {status:'INVALID'};
 const a=admitSynthetic(path,source,now);if(a.status!=='RESERVED')return a;
 let outcome={kind:'unknown'};
 try{
  const r=await fetch(`http://127.0.0.1:${port}/synthetic-empty`,{redirect:'error',signal:AbortSignal.timeout(3000)});
  if(r.status===429){outcome={kind:'429',retryAfter:r.headers.get('retry-after')};await r.body?.cancel()}
  else if(r.status===200){const body=await r.text();if(body==='synthetic-empty')outcome={kind:'empty',sampleAt:now}}
  else await r.body?.cancel();
 }catch{/* Leave durable HOLD */}
 const closed=finishSynthetic(path,source,now,a.token,outcome);
 return {status:'MOCK_READ',closed:closed.status};
}
const v=op==='poll'?await mockPoll():op==='admit'?admitSynthetic(path,source,now):op==='finish'?finishSynthetic(path,source,now,Number(token),kind==='empty'?{kind,sampleAt:Number(arg)}:kind==='429'?{kind,retryAfter:arg}:{kind:'unknown'}):{status:'INVALID'};
console.log(JSON.stringify(v));
