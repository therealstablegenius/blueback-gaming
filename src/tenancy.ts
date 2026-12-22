// Trusted configuration only: no client-controlled tenant IDs, wildcard
// fallback, aliases, or tenant data sharing across hostnames.
export type Tenant = Readonly<{id:string;host:string;origin:string}>;
export type TenantSecrets = Readonly<{adminKey?:string;oracleReadKey?:string;oracleSigningKey?:string}>;
const ID=/^[a-z][a-z0-9-]{1,47}$/;
const HOST=/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const object=(value:unknown):value is Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value);
export function readTenants(json:string):ReadonlyMap<string,Tenant> {
  const raw:unknown=JSON.parse(json);
  if(!object(raw))throw Error('TENANT_HOSTS must be an object');
  const rows=Object.entries(raw);
  if(rows.length<1||rows.length>128)throw Error('Pilot tenant registry requires 1–128 entries');
  const hosts=new Map<string,Tenant>(),ids=new Set<string>();
  for(const [host,id] of rows){
    if(!HOST.test(host)||typeof id!=='string'||!ID.test(id)||ids.has(id))throw Error('Invalid or duplicate tenant registry entry');
    ids.add(id);hosts.set(host,Object.freeze({id,host,origin:'https://'+host}));
  }
  return hosts;
}
export function readTenantSecrets(json:string|undefined,tenants:ReadonlyMap<string,Tenant>):ReadonlyMap<string,TenantSecrets>{
  const raw:unknown=JSON.parse(json||'{}'),ids=new Set([...tenants.values()].map(x=>x.id));
  if(!object(raw))throw Error('Invalid tenant secret configuration');
  const result=new Map<string,TenantSecrets>(),used=new Set<string>();
  for(const [id,value] of Object.entries(raw)){
    if(!ids.has(id)||!object(value))throw Error('Unknown tenant secret entry');
    for(const [key,secret] of Object.entries(value)){
      if(!['adminKey','oracleReadKey','oracleSigningKey'].includes(key)||typeof secret!=='string'||secret.length<32||secret.length>512||/[\r\n]/.test(secret)||used.has(secret))throw Error('Missing, invalid or shared tenant credential');
      used.add(secret);
    }
    if(Boolean(value.oracleReadKey)!==Boolean(value.oracleSigningKey))throw Error('Oracle requires a separate read and signing key');
    result.set(id,Object.freeze({...value}) as TenantSecrets);
  }
  return result;
}
export function tenantForHost(host:string|null|undefined,tenants:ReadonlyMap<string,Tenant>):Tenant|undefined{
  if(!host||typeof host!=='string')return undefined;
  // ALB may preserve an explicit default HTTPS port. Reject other ports,
  // forwarded host headers, whitespace and userinfo.
  const canonical=host.toLowerCase().replace(/:443$/,'');
  return HOST.test(canonical)?tenants.get(canonical):undefined;
}
export function tenantObjectName(id:string):string{
  if(!ID.test(id))throw Error('Invalid tenant identity');
  return id==='blueback'?'axiom-demo-v2':'tenant-v1:'+id;
}
export function tenantOracleAccount(id:string,deployment='cloudflare'):string{
  if(!ID.test(id)||!['cloudflare','aws-dev','aws-pilot','azure-dev','azure-pilot'].includes(deployment))throw Error('Invalid tenant deployment identity');
  return deployment==='cloudflare'&&id==='blueback'?'blueback-gaming:peer-progressive:demo-v1':'blueback-gaming:'+deployment+':'+id+':peer-progressive:demo-v1';
}
