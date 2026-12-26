// Separate, loopback-only developer preview; never mount in production.
// Browser uses a random launch capability, not the native sandbox credentials.
import {createServer} from 'node:http';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {startSandbox,newSecret,SEATS} from './sandbox.mjs';
import {createPhoneEnrollment} from './phone-enrollment.mjs';

const assets=new Map([['/','contact-center.html'],['/contact-center.css','contact-center.css'],['/contact-center.mjs','contact-center.mjs'],['/voice-adapter.mjs','voice-adapter.mjs']]);
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',mjs:'text/javascript; charset=utf-8'};
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
const seat=SEATS[0], sampleNumber='+12025550101', sampleCode='123456';
function json(res,status,data){res.writeHead(status,{...headers,'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));}
async function input(req){
  if(req.headers['content-type']!=='application/json'||req.headers['transfer-encoding']!==undefined||Number(req.headers['content-length'])>1024)throw Error('invalid input');
  let size=0,parts=[];for await(const c of req){size+=c.length;if(size>1024)throw Error('invalid input');parts.push(c);}
  return JSON.parse(Buffer.concat(parts).toString());
}
export async function startContactCenter(){
  const directory=mkdtempSync(join(tmpdir(),'blueback-contact-preview-'));
  const credentials=Object.fromEntries(SEATS.map(id=>[id,newSecret()]));
  const started=Date.now();
  // Deliberately synthetic midday game clock; no actual visitor location or time.
  const gameClock=()=>750*60000+(Date.now()-started);
  const native=await startSandbox({directory,credentials,now:gameClock,limit:100});
  const cap=randomBytes(32).toString('base64url');
  const phone=createPhoneEnrollment({provider:{
    async begin(number){if(number!==sampleNumber)throw Error('fictional number only');return 'demo:challenge';},
    async verify(challenge,code){return challenge==='demo:challenge'&&code===sampleCode?{contactRef:'demo:phone-ref'}:null;}
  }});
  let token,expires=0, busy=false;
  async function login(){
    if(token&&expires>gameClock()+2000)return;
    const r=await fetch(native.url+'/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({seat,secret:credentials[seat]})});
    if(!r.ok)throw Error('sandbox login failed');const j=await r.json();token=j.token;expires=j.expires;
  }
  async function nativeRequest(path,body){
    await login();
    const r=await fetch(native.url+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    return {status:r.status,body:await r.json()};
  }
  async function state(){
    await login();
    const results=await Promise.all(['/snapshot','/semi-souls','/roles'].map(p=>nativeRequest(p)));
    if(results.some(r=>r.status!==200))throw Error('sandbox state unavailable');
    return {snapshot:results[0].body,souls:results[1].body,roles:results[2].body,phone:phone.status(seat),fictional:true};
  }
  const server=createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:4096},async(req,res)=>{
    try{
      const origin='http://127.0.0.1:'+server.address().port;
      if(req.headers.host!==origin.slice(7)|| (req.headers.origin!==undefined&&req.headers.origin!==origin)||
          (req.headers['sec-fetch-site']!==undefined&&!['same-origin','none'].includes(req.headers['sec-fetch-site'])))return json(res,403,{error:'local_only'});
      if(req.method==='GET'&&assets.has(req.url)){
        const filename=assets.get(req.url);res.writeHead(200,{...headers,'Content-Type':types[filename.split('.').at(-1)]});
        return res.end(readFileSync(new URL('./'+filename,import.meta.url)));
      }
      const provided=req.headers['x-blueback-dev'];
      if(typeof provided!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(provided)||!timingSafeEqual(Buffer.from(provided),Buffer.from(cap)))return json(res,401,{error:'preview_capability_required'});
      if(req.method==='GET'&&req.url==='/api/state')return json(res,200,await state());
      if(req.method==='POST'&&req.headers.origin!==origin)return json(res,403,{error:'same_origin_required'});
      if(req.method!=='POST')return json(res,404,{error:'not_found'});
      if(busy)return json(res,409,{error:'preview_busy'});
      busy=true;
      try{
        const b=await input(req);
        if(req.url==='/api/command'){
          // Only the local sandbox's command vocabulary; never proxy arbitrary URL or seat.
          const r=await nativeRequest('/command',b);return json(res,r.status,r.body);
        }
        if(req.url==='/api/phone/enroll'){
          if(!b||Object.keys(b).length!==1||b.number!==sampleNumber)return json(res,400,{error:'fictional_sample_number_only'});
          return json(res,200,await phone.begin(seat,b.number));
        }
        if(req.url==='/api/phone/verify'){
          if(!b||Object.keys(b).length!==1||typeof b.code!=='string'||!/^\d{6}$/.test(b.code))return json(res,400,{error:'invalid_demo_code'});
          return json(res,200,await phone.confirm(seat,b.code));
        }
        if(req.url==='/api/phone/revoke'&&b&&Object.keys(b).length===0)return json(res,200,phone.revoke(seat));
        return json(res,404,{error:'not_found'});
      }finally{busy=false;}
    }catch{if(!res.headersSent&&!res.destroyed)json(res,400,{error:'preview_request_failed'});}
  });
  server.maxConnections=12;
  try{await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,'127.0.0.1',()=>{server.off('error',bad);ok();});});}
  catch(e){await native.close();rmSync(directory,{recursive:true,force:true});throw e;}
  const url='http://127.0.0.1:'+server.address().port;
  let closing;
  return {url,launchUrl:url+'/#'+cap,capability:cap,close(){return closing??=(async()=>{
    await new Promise(ok=>{server.close(ok);server.closeAllConnections();});
    await native.close();rmSync(directory,{recursive:true,force:true});
  })();}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const preview=await startContactCenter();console.log('Local fictional preview (private launch URL): '+preview.launchUrl);
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{await preview.close();process.exit(0);});
}
