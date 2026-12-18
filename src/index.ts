import {DurableObject} from 'cloudflare:workers';
import {MachineCore,SECURITY} from './machine.ts';
type Env={ASSETS:Fetcher,MACHINE:DurableObjectNamespace<Machine>,MODE:string,ADMIN_API_KEY?:string};
const ROUTES=new Set(['/health','/demo/session','/balance','/game-rules','/machine-math','/activity','/payouts','/fairness/commitment','/spin','/demo/deposit','/request-payout','/create-checkout-session','/webhook','/deposit','/live/payout','/api/admin/audit','/api/admin/sweep-rake']);
export class Machine extends DurableObject<Env>{
 core:MachineCore;
 constructor(ctx:DurableObjectState,env:Env){
  super(ctx,env);
  this.core=new MachineCore({exec:(sql,...a)=>ctx.storage.sql.exec(sql,...a).toArray(),tx:fn=>ctx.storage.transactionSync(fn)},env.ADMIN_API_KEY);
 }
 async fetch(request:Request){
  const response=await this.core.fetch(request);
  if(this.core.pending()&&!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(Date.now()+5000);
  return response;
 }
 async alarm(){this.core.settleDue();if(this.core.pending())await this.ctx.storage.setAlarm(Date.now()+5000);}
}
export default {
 async fetch(request:Request,env:Env){
  if(env.MODE!=='DEMO_ONLY')return new Response('Live mode is disabled',{status:503});
  const path=new URL(request.url).pathname;
  if(ROUTES.has(path))return env.MACHINE.get(env.MACHINE.idFromName('axiom-demo-v2')).fetch(request);
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Not found',{status:404});
  const response=await env.ASSETS.fetch(request),headers=new Headers(response.headers);
  for(const [k,v] of Object.entries(SECURITY))headers.set(k,v);
  headers.set('Cache-Control','no-cache');
  return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
 }
};
