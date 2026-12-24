// Independent local Web Crypto verifier. Matches blueback-demo-v1 exactly.
// The raw seed is a 32-byte hex string, not UTF-8 text of that hex.
const encoder=new TextEncoder();
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('');
const bytes=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
export async function verifyDemoRound({serverSeed,expectedHash,clientSeed,gameId,epoch,nonce,targetUnder,stake,expectedResult,expectedProof,expectedPayout}){
 if(!globalThis.crypto?.subtle)throw Error('Web Crypto requires HTTPS or localhost');
 if(!/^[a-f0-9]{64}$/.test(serverSeed)||!/^[-a-zA-Z0-9_.:]{8,128}$/.test(clientSeed)||!/^[a-z0-9-]{1,80}$/.test(gameId)||
  !Number.isSafeInteger(epoch)||epoch<1||!Number.isSafeInteger(nonce)||nonce<1||!Number.isSafeInteger(targetUnder)||targetUnder<100||targetUnder>9900||!Number.isSafeInteger(stake)||stake<1||stake>1_000_000_000)throw Error('Invalid round parameters');
 if(!/^[a-f0-9]{64}$/.test(expectedHash))throw Error('A prior commitment hash is required');
 const seed=bytes(serverSeed),computedHash=hex(await crypto.subtle.digest('SHA-256',seed));
 const key=await crypto.subtle.importKey('raw',seed,{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const limit=Math.floor(2**32/10000)*10000;
 for(let attempt=0;attempt<128;attempt++){
  const signature=await crypto.subtle.sign('HMAC',key,encoder.encode(JSON.stringify(['blueback-demo-v1',clientSeed,gameId,epoch,nonce,attempt])));
  const n=new DataView(signature).getUint32(0,false);
  if(n>=limit)continue;
  const result=n%10000,proof=hex(signature),payout=result<targetUnder?Number(BigInt(stake)*9800n/BigInt(targetUnder)):0;
  return {computedHash,hashMatches:computedHash===expectedHash,proof,result,diceRoll:result/100,payout,isWin:result<targetUnder,attempt,
   outcomeMatches:expectedResult===undefined?null:result===expectedResult,
   proofMatches:expectedProof===undefined?null:proof===expectedProof,
   payoutMatches:expectedPayout===undefined?null:payout===expectedPayout};
 }
 throw Error('RNG unavailable');
}
