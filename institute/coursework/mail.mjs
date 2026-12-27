// Use the VM identity. No credentials, provider replies, codes or addresses in logs.
const imds='http://169.254.169.254/metadata/identity/oauth2/token?api-version=2018-02-01&resource=https%3A%2F%2Fcommunication.azure.com';
export function azureSender(env, request=fetch) {
  const endpoint=env.BU_EMAIL_ENDPOINT, sender=env.BU_EMAIL_FROM;
  if (!/^https:\/\/[a-z0-9-]+\.communication\.azure\.com$/i.test(endpoint||'') ||
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(sender||'')) return null;
  return async (to,subject,plainText)=>{
    const options=()=>({signal:AbortSignal.timeout(8000),redirect:'error'});
    const identity=await request(imds,{...options(),headers:{Metadata:'true'}});
    if(!identity.ok) throw Error('Mail identity unavailable');
    const token=(await identity.json()).access_token;
    if(!token) throw Error('Mail identity unavailable');
    const headers={'Content-Type':'application/json',Authorization:'Bearer '+token};
    const result=await request(endpoint+'/emails:send?api-version=2023-03-31',{
      ...options(),method:'POST',headers,body:JSON.stringify({
        senderAddress:sender,recipients:{to:[{address:to}]},content:{subject,plainText}
      })
    });
    if(result.status!==202) throw Error('Mail was not accepted');
    const location=result.headers.get('operation-location');
    if(!location || new URL(location).origin!==endpoint) throw Error('Missing mail status');
    // Accepted means queued at the provider, never proof of inbox delivery.
    return location;
  };
}
