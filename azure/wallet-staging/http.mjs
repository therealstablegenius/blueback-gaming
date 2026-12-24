import {verifyFixtureSignature} from './wallet.mjs';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const MAX_BODY=8192;
// authenticate must return a server-verified account/edge context; never read raw CF
// location headers or userId from the body. No production authenticator supplied.
export function createHandler({wallet,authenticate,fixtureSecret,authorizeAmOE}){
 if(typeof authenticate!=='function'||typeof authorizeAmOE!=='function')throw Error('Trusted gateway callbacks required');
 return async function handle(req){
  try{
   const url=new URL(req.url),p=url.pathname,method=req.method;
   if(p==='/api/wallet-staging/health'&&method==='GET')return json({mode:'DEMO_ONLY',payoutEnabled:false});
   const ctx=await authenticate(req);
   if(!ctx?.trusted||!ctx.accountId)return json({error:'Unauthenticated'},401);
   const a=ctx.accountId;
   if(method==='GET'&&p==='/api/fair/seed')return json(wallet.seedView(a));
   if(method==='GET'&&p==='/api/wallet-staging/balance')return json(wallet.balance(a));
   if(method==='GET'&&p==='/api/fair/revealed')return json(wallet.revealed(a,Number(url.searchParams.get('epoch'))));
   if(method!=='POST')return json({error:'Not found'},404);
   const k=req.headers.get('Idempotency-Key');
   if(!k)return json({error:'Idempotency-Key required'},400);
   const declared=Number(req.headers.get('content-length')||0);
   if(declared>MAX_BODY)return json({error:'Body too large'},413);
   const reader=req.body?.getReader();const chunks=[];let bytes=0;
   if(reader){for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>MAX_BODY){await reader.cancel();return json({error:'Body too large'},413);}chunks.push(Buffer.from(value));}}
   const raw=Buffer.concat(chunks); let b;
   if(p==='/api/sweepstakes/purchase-gc'&&!verifyFixtureSignature(fixtureSecret,raw,req.headers.get('x-fixture-timestamp'),req.headers.get('x-fixture-signature')))return json({error:'Invalid fixture signature'},401);
   try{b=JSON.parse(raw.toString('utf8'));}catch{return json({error:'Invalid JSON'},400);}
   if(!b||typeof b!=='object'||Array.isArray(b)||Object.hasOwn(b,'userId')||Object.hasOwn(b,'destinationWallet'))return json({error:'Untrusted or invalid fields'},400);
   if(p==='/api/fair/rotate')return json(wallet.rotate(a,ctx,k,b.nextClientSeed??b.clientSeed??null));
   if(p==='/api/sweepstakes/bet')return json(wallet.bet(a,ctx,k,b));
   if(p==='/api/sweepstakes/purchase-gc')return json(wallet.fixtureCredit(a,ctx,k,b.eventId,b.packageId));
   if(p==='/api/sweepstakes/amoe'){
    if(!await authorizeAmOE(ctx,b.requestId))return json({error:'Fixture approval required'},403);
    return json(wallet.amoeFixture(a,ctx,k,b.requestId));
   }
   if(p==='/api/sweepstakes/redeem')return json(wallet.redeem(a,ctx,k,b.amountUnits));
   return json({error:'Not found'},404);
  }catch(e){const code=[400,401,403,404,409].includes(e.code)?e.code:500;return json({error:code===500?'Request failed':e.message},code);}
 };
}
