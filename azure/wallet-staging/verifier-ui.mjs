import {verifyDemoRound} from './browser-verifier.mjs';
const $=id=>document.getElementById(id);
function tab(isVerify){$('verifyPanel').hidden=!isVerify;$('seedPanel').hidden=isVerify;$('verifyTab').setAttribute('aria-pressed',String(isVerify));$('seedTab').setAttribute('aria-pressed',String(!isVerify));}
$('verifyTab').onclick=()=>tab(true);$('seedTab').onclick=()=>tab(false);
$('verifyForm').onsubmit=async e=>{
 e.preventDefault();$('result').textContent='Verifying…';
 try{const r=JSON.parse($('receipt').value);
  if(!r||!Number.isSafeInteger(r.result)||!Number.isSafeInteger(r.payout)||!/^([a-f0-9]{64})$/.test(r.proof))throw Error('Original result, proof and payout are required');
  const v=await verifyDemoRound({serverSeed:$('seed').value,expectedHash:r.server_seed_hash,clientSeed:r.client_seed,gameId:r.game_id,epoch:r.epoch,nonce:r.nonce,targetUnder:r.target_under,stake:r.stake,expectedResult:r.result,expectedProof:r.proof,expectedPayout:r.payout});
  const all=v.hashMatches&&v.outcomeMatches&&v.proofMatches&&v.payoutMatches;
  $('result').textContent=(all?'VERIFIED':'MISMATCH')+'\n'+JSON.stringify(v,null,2);
 }catch(e){$('result').textContent='Unable to verify: '+e.message;}
};
async function refresh(){
 try{const r=await fetch('/api/fair/seed',{cache:'no-store',credentials:'same-origin'});if(!r.ok)throw Error('Gateway not connected or unauthorized');const v=await r.json();
  $('active').textContent=JSON.stringify(v.active,null,2);$('history').replaceChildren();
  for(const item of v.history||[]){const li=document.createElement('li'),text=document.createElement('span'),b=document.createElement('button');text.textContent='Epoch '+item.epoch+' · rounds 1–'+item.final_nonce+' · '+item.rotated_at;b.type='button';b.textContent='Use retired seed';b.onclick=()=>{$('seed').value=item.revealed_server_seed;tab(true);$('receipt').focus();};li.append(text,b);$('history').append(li);}
 }catch(e){$('active').textContent=e.message;}
}
$('refresh').onclick=refresh;
let attempt=null;
$('rotateForm').onsubmit=async e=>{
 e.preventDefault();const value=$('clientSeed').value,body=JSON.stringify(value?{nextClientSeed:value}:{});
 if(!attempt||attempt.body!==body)attempt={body,key:crypto.randomUUID()};
 $('rotate').disabled=true;$('notice').textContent='Rotating…';
 try{const r=await fetch('/api/fair/rotate',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Idempotency-Key':attempt.key},body});if(!r.ok)throw Error('Rotation unavailable; retry the same request.');
  await r.json();attempt=null;$('clientSeed').value='';$('notice').textContent='Rotated and archived. Refreshing history.';await refresh();
 }catch(e){$('notice').textContent=e.message;}finally{$('rotate').disabled=false;}
};
