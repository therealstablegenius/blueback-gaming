// Public syllabus exports only. Never point this at the registrar or student submissions.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';

const prefix='/api/institute/study/';
const metadata='http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fstorage.azure.com%2F';

export function studyExports(env, request=fetch) {
  const account=env.BBU_STUDY_ACCOUNT;
  const directory=env.BBU_STUDY_DIRECTORY;
  let token, pending;
  async function credential() {
    if (token && Number(token.expires_on)*1000>Date.now()+120000) return token.access_token;
    if (!pending) pending=(async()=>{
      const result=await request(metadata,{headers:{Metadata:'true'},redirect:'error',signal:AbortSignal.timeout(2500)});
      if(!result.ok) throw Error('identity unavailable');
      const value=await result.json();
      if(!value.access_token) throw Error('identity unavailable');
      token=value;
      return value.access_token;
    })().finally(()=>{pending=null});
    return pending;
  }
  return async function serve(req,res) {
    if(!req.url.startsWith(prefix)) return false;
    const finish=(status,body,headers={})=>{
      res.writeHead(status,{'X-Content-Type-Options':'nosniff','Cache-Control':'no-store',...headers});
      res.end(req.method==='HEAD'?undefined:body);
      return true;
    };
    if(!account && !directory) return finish(404);
    if(!['GET','HEAD'].includes(req.method)) return finish(405,null,{Allow:'GET, HEAD'});
    const name=req.url.slice(prefix.length);
    if(!/^[A-Z0-9]{2,12}-[0-9]{3}(?:\.ics|-[1-9]\.mp3)$/.test(name)) return finish(404);
    const calendar=name.endsWith('.ics');
    try {
      let data;
      if(account) {
        if(directory || !/^[a-z0-9]{3,24}$/.test(account)) return finish(503);
        const authorization='Bearer '+await credential();
        const blob=await request('https://'+account+'.blob.core.windows.net/bbu-study/'+name,{
          redirect:'error',signal:AbortSignal.timeout(10000),
          headers:{Authorization:authorization,'x-ms-version':'2023-11-03','x-ms-date':new Date().toUTCString()}
        });
        if(blob.status===404) return finish(404);
        if(!blob.ok) return finish(503);
        const parts=[];
        let size=0;
        for await(const part of blob.body){
          size+=part.length;
          if(size>8388608) return finish(503);
          parts.push(part);
        }
        data=Buffer.concat(parts);
      } else data=await readFile(join(directory,name));
      if(!data.length || data.length>8388608) return finish(503);
      if(calendar && !data.toString().startsWith('BEGIN:VCALENDAR')) return finish(503);
      return finish(200,data,{'Content-Type':calendar?'text/calendar; charset=utf-8':'audio/mpeg',
        'Content-Disposition':(calendar?'attachment':'inline')+'; filename="'+name+'"',
        'Content-Length':data.length,'Cache-Control':'public, max-age=300'});
    } catch(err) {return finish(err.code==='ENOENT'?404:503)}
  };
}
