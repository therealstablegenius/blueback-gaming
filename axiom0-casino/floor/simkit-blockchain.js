// This is a fictional ledger, not a real cryptocurrency, wallet, or consensus network.
export const MODES=Object.freeze({pow:'Toy proof of work',slot:'Toy scheduled slot',authority:'Toy designated signer'});
export const LIMITS=Object.freeze({maxNonce:65536,maxPending:20,maxBlocks:100,maxQuantity:1000});
export const INITIAL_CASH=1000000;
const ZERO='0'.repeat(64), HEX=/^[0-9a-f]{64}$/, int=Number.isSafeInteger;
const frozenTx=t=>Object.freeze({...t});
function frozenBlock(b){return Object.freeze({...b,txs:Object.freeze(b.txs.map(frozenTx))})}
const feeFor=(q,p)=>Math.ceil(q*p/1000); // 0.1%, always rounded up to a cent
const slipFor=p=>Math.max(1,Math.ceil(p/2000)); // 0.05% exercise slippage
const emptyBalance=()=>({cash:INITIAL_CASH,units:0,fees:0});
export function canonicalPayload(b){
 return JSON.stringify([b.index,b.previous,b.mode,b.difficulty,b.nonce,b.validator,b.txs.map(t=>[t.id,t.side,t.quantity,t.mark,t.fill,t.fee])]);
}
export async function sha256Hex(payload,subtle=globalThis.crypto?.subtle){
 if(!subtle)throw Error('SHA-256 unavailable in this browser context. Use a supported secure local origin.');
 const hash=await subtle.digest('SHA-256',new TextEncoder().encode(payload));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
function validatorFor(mode,index){return mode==='slot'?'training-node-'+(index%3+1):mode==='authority'?'training-authority':null;}
export async function makeBlock(index,previous,txs,mode,difficulty,{subtle=globalThis.crypto?.subtle,maxNonce=LIMITS.maxNonce}={}){
 if(!int(index)||index<0||!HEX.test(previous)||!Object.hasOwn(MODES,mode)||!Array.isArray(txs)||!int(maxNonce)||maxNonce<1||maxNonce>LIMITS.maxNonce)throw Error('Invalid block parameters.');
 if(mode==='pow'&&(!int(difficulty)||difficulty<1||difficulty>3))throw Error('Select a difficulty of 1–3 leading zeroes.');
 const candidate={index,previous,mode,difficulty:mode==='pow'?difficulty:0,validator:validatorFor(mode,index),txs:txs.map(frozenTx),nonce:0};
 for(let nonce=0;nonce<maxNonce;nonce++){
  candidate.nonce=nonce;
  const hash=await sha256Hex(canonicalPayload(candidate),subtle);
  if(mode!=='pow'||hash.startsWith('0'.repeat(difficulty)))return frozenBlock({...candidate,hash});
 }
 throw Error('Nonce work limit reached. Pending orders remain queued; choose a lower difficulty and retry.');
}
function applyTx(balance,t){
 if(!int(t.id)||t.id<1||!['BUY','SELL'].includes(t.side)||!int(t.quantity)||t.quantity<1||t.quantity>LIMITS.maxQuantity||!int(t.mark)||t.mark<100||t.mark>100000||!int(t.fill)||t.fill!==t.mark+(t.side==='BUY'?slipFor(t.mark):-slipFor(t.mark))||t.fee!==feeFor(t.quantity,t.fill))return false;
 const n=t.quantity*t.fill;
 if(t.side==='BUY'){if(balance.cash<n+t.fee)return false;balance.cash-=n+t.fee;balance.units+=t.quantity}
 else{if(balance.units<t.quantity)return false;balance.units-=t.quantity;balance.cash+=n-t.fee}
 balance.fees+=t.fee;return true;
}
export async function validateChain(chain,subtle=globalThis.crypto?.subtle){
 const balance=emptyBalance(), errors=[];let txId=0;
 if(!Array.isArray(chain)||!chain.length)return {valid:false,errors:[{index:0,reason:'Missing genesis'}],balance};
 for(let i=0;i<chain.length;i++){
  const b=chain[i];let reason='';
  if(!b||b.index!==i||!HEX.test(b.hash)||!Array.isArray(b.txs)||b.txs.length>LIMITS.maxPending||!Object.hasOwn(MODES,b.mode)||!int(b.nonce)||b.nonce<0||b.nonce>=LIMITS.maxNonce||b.validator!==validatorFor(b.mode,i)||!int(b.difficulty)|| (b.mode==='pow'?(b.difficulty<1||b.difficulty>3||!b.hash.startsWith('0'.repeat(b.difficulty))):(b.difficulty!==0||b.nonce!==0)))reason='Invalid block fields or proof target';
  else if(b.previous!==(i===0?ZERO:chain[i-1]?.hash))reason='Previous hash mismatch';
  else if(i===0&&(b.txs.length||b.mode!=='authority'))reason='Invalid exercise genesis';
  else if(b.txs.some(t=>!t||typeof t!=='object'))reason='Invalid transaction payload';
  else if(await sha256Hex(canonicalPayload(b),subtle)!==b.hash)reason='Recomputed SHA-256 mismatch';
  else if(i>0){
   const next={...balance};let nextId=txId;
   for(const t of b.txs){if(t.id!==nextId+1||!applyTx(next,t)){reason='Invalid ledger transaction or sequence';break}nextId=t.id}
   if(!reason){Object.assign(balance,next);txId=nextId}
  }
  if(reason)errors.push({index:i,reason});
 }
 return {valid:!errors.length,errors,balance};
}
export class LedgerLab{
 #busy=false;#chain=[];#pending=[];#balance=emptyBalance();#fault=null;#tick=0;#mode='pow';#price=10000;#subtle;
 constructor(subtle=globalThis.crypto?.subtle){this.#subtle=subtle}
 get chain(){return this.#chain.slice()}
 get pending(){return this.#pending.slice()}
 get balance(){return {...this.#balance}}
 get price(){return this.#price}
 get busy(){return this.#busy}
 get fault(){return this.#fault?.index??null}
 get mode(){return this.#mode}
 get projected(){const balance=this.balance;for(const tx of this.#pending){if(!applyTx(balance,tx))throw Error('Pending transaction reconciliation failed.')}return balance}
 get equity(){return this.#balance.cash+this.#balance.units*this.#price}
 snapshot(){return {fictional:true,priceCents:this.price,mode:this.mode,balance:this.balance,projected:this.projected,equityCents:this.equity,pending:this.pending,chain:this.chain,fault:this.fault}}
 #guard(){if(this.#busy)throw Error('A block operation is already running.');if(!this.#chain.length)throw Error('Initialize the ledger first.')}
 #usable(){this.#guard();if(this.#fault)throw Error('Restore the altered block before adding transactions.')}
 async reset(){
  if(this.#busy)throw Error('A block operation is already running.');this.#busy=true;
  try{const genesis=await makeBlock(0,ZERO,[],'authority',0,{subtle:this.#subtle});this.#chain=[genesis];this.#pending=[];this.#balance=emptyBalance();this.#fault=null;this.#tick=0;this.#price=10000;this.#mode='pow'}
  finally{this.#busy=false}
 }
 setMode(mode){this.#usable();if(!Object.hasOwn(MODES,mode))throw Error('Unknown exercise mode.');this.#mode=mode}
 stepPrice(){this.#usable();const moves=[175,-380,620,-190,-700,330,240,-90];this.#price=Math.max(100,Math.min(100000,this.#price+moves[this.#tick++%moves.length]));return this.#price}
 queue(side,quantity){
  this.#usable();if(!['BUY','SELL'].includes(side)||!int(quantity)||quantity<1||quantity>LIMITS.maxQuantity)throw Error('Enter a positive whole virtual quantity of 1–1000.');
  if(this.#pending.length>=LIMITS.maxPending)throw Error('Pending list full; commit or cancel the batch.');
  const mark=this.price,fill=mark+(side==='BUY'?slipFor(mark):-slipFor(mark)),fee=feeFor(quantity,fill);
  const lastTx=[...this.#chain].reverse().find(b=>b.txs.length)?.txs.at(-1);
  const t=frozenTx({id:(this.#pending.at(-1)?.id??lastTx?.id??0)+1,side,quantity,mark,fill,fee});
  if(!applyTx(this.projected,t))throw Error('Insufficient projected virtual cash or units.');
  this.#pending.push(t);return t;
 }
 cancelPending(){this.#usable();const count=this.#pending.length;this.#pending=[];return count}
 async commit(difficulty=2,{maxNonce=LIMITS.maxNonce}={}){
  this.#usable();if(!this.#pending.length)throw Error('Queue an order first.');if(this.#chain.length>=LIMITS.maxBlocks)throw Error('Exercise chain limit reached; export and reset.');
  this.#busy=true;
  try{
   const prev=this.#chain.at(-1),b=await makeBlock(prev.index+1,prev.hash,this.#pending,this.#mode,difficulty,{subtle:this.#subtle,maxNonce});
   const next=[...this.#chain,b],report=await validateChain(next,this.#subtle);
   if(!report.valid)throw Error('Block validation failed; pending batch retained.');
   this.#chain=next;this.#pending=[];this.#balance=report.balance;return b;
  }finally{this.#busy=false}
 }
 async verify(){this.#guard();this.#busy=true;try{return await validateChain(this.#chain,this.#subtle)}finally{this.#busy=false}}
 tamper(){
  this.#usable();if(this.#chain.length<2)throw Error('Commit a batch before demonstrating tampering.');
  const index=1,original=this.#chain[index];this.#fault={index,original};
  this.#chain[index]=frozenBlock({...original,txs:original.txs.map((t,i)=>i===0?{...t,quantity:t.quantity+1}:t)});
  return index;
 }
 restore(){this.#guard();if(!this.#fault)throw Error('There is no exercise fault to restore.');const {index,original}=this.#fault;this.#chain[index]=original;this.#fault=null;return index}
}

// Competing-branch exercise: fixed-target toy PoW, at most 3 blocks per peer
// after a common exercise genesis. No network, peer messages, or actual consensus.
export const FORK_SCENARIOS=Object.freeze({longer:'Longer honest branch',tampered:'Longer altered branch',tie:'Equal-length honest branches'});
const FORK_CAP=4,FORK_DIFFICULTY=1;
export async function compareToyBranches(a,b,subtle=globalThis.crypto?.subtle){
 const check=async(chain,label)=>{
  if(!Array.isArray(chain)||chain.length>FORK_CAP||!chain.length)return {label,valid:false,height:0,tip:null,errors:[{index:0,reason:'Outside bounded branch exercise'}]};
  const verified=await validateChain(chain,subtle),errors=[...verified.errors];
  for(let i=1;i<chain.length;i++)if(chain[i]?.mode!=='pow'||chain[i]?.difficulty!==FORK_DIFFICULTY)errors.push({index:i,reason:'Exercise requires an equal one-zero proof target'});
  return {label,valid:!errors.length,height:chain.length-1,tip:chain.at(-1)?.hash??null,errors};
 };
 const peers=[await check(a,'A'),await check(b,'B')];
 if(Array.isArray(a)&&Array.isArray(b)&&a[0]?.hash!==b[0]?.hash)return {peers,winner:null,reason:'No common genesis; not comparable.'};
 const valid=peers.filter(p=>p.valid);
 if(!valid.length)return {peers,winner:null,reason:'Neither branch passes validation.'};
 if(valid.length===1)return {peers,winner:valid[0].label,reason:'Only this branch passes validation.'};
 if(valid[0].height===valid[1].height)return {peers,winner:null,reason:valid[0].tip===valid[1].tip?'Peers share the same tip. No competing branch.':'Equal-length valid branches. Hold the tie; this exercise does not resolve it.'};
 const winner=valid[0].height>valid[1].height?'A':'B';
 return {peers,winner,reason:'Greater valid block count at the same toy proof target.'};
}
export async function runForkExercise(scenario,{subtle=globalThis.crypto?.subtle}={}){
 if(!Object.hasOwn(FORK_SCENARIOS,scenario))throw Error('Unknown fork exercise.');
 const genesis=await makeBlock(0,ZERO,[],'authority',0,{subtle});
 const branch=async(quantity,height)=>{
  const blocks=[genesis];
  for(let i=1;i<=height;i++){
   const mark=10000+i*10,fill=mark+slipFor(mark),tx={id:i,side:'BUY',quantity,mark,fill,fee:feeFor(quantity,fill)};
   blocks.push(await makeBlock(i,blocks.at(-1).hash,[tx],'pow',FORK_DIFFICULTY,{subtle,maxNonce:4096}));
  }
  return blocks;
 };
 const a=await branch(1,2),b=await branch(2,scenario==='tie'?2:3);
 if(scenario==='tampered'){const first=b[1];b[1]=frozenBlock({...first,txs:[{...first.txs[0],quantity:first.txs[0].quantity+1}]})}
 const decision=await compareToyBranches(a,b,subtle);
 return {scenario,rule:'Validate all SHA-256 payloads, common genesis, links, transactions and equal toy proof targets first; prefer the greater valid height; hold equal-height ties.',branches:{A:a,B:b},...decision};
}
