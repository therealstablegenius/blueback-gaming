export type SymbolId='TENX7'|'WILD'|'SEVEN'|'DIAMOND'|'BAR'|'BELL'|'CHERRY';
export type Mode='classic'|'single'|'five'|'royale';
export const ENGINE_VERSION='axiom-vlt-3';
// Versioned public accounting policy; never selected dynamically by AI.
export const PROGRESSIVE_POLICY={version:'oracle-progressive-v1',ratePercent:1,eligibleMode:'classic',trigger:'THREE_TENX7',awardUnit:'whole-credit',contributesAllModes:true} as const;
type SymbolRule={id:SymbolId,weight:number,payout3:number,payout4:number,payout5:number};
const fiveSymbols:SymbolRule[]=[
{id:'WILD',weight:2,payout3:35,payout4:120,payout5:400},
{id:'SEVEN',weight:4,payout3:18,payout4:65,payout5:200},
{id:'DIAMOND',weight:6,payout3:10,payout4:35,payout5:100},
{id:'BAR',weight:10,payout3:7,payout4:20,payout5:60},
{id:'BELL',weight:16,payout3:4,payout4:10,payout5:30},
{id:'CHERRY',weight:26,payout3:2,payout4:5,payout5:12}];
// Classic 777: the 10x bonus is applied ONCE to the ordinary 25x 777 award.
const classicSymbols:SymbolRule[]=[
{id:'TENX7',weight:8,payout3:250,payout4:0,payout5:0},
{id:'SEVEN',weight:7,payout3:25,payout4:0,payout5:0},
{id:'BAR',weight:11,payout3:10,payout4:0,payout5:0},
{id:'BELL',weight:14,payout3:5,payout4:0,payout5:0},
{id:'CHERRY',weight:18,payout3:3,payout4:0,payout5:0}];
// Blueback Royale — the flagship: three reels, one line, WILD substitutes (and pays on its own).
// 64 stops per reel. Exact RTP 97.4972% by full enumeration (64³ = 262,144 outcomes), published at /rtp.html.
const royaleSymbols:SymbolRule[]=[
{id:'WILD',weight:4,payout3:500,payout4:0,payout5:0},
{id:'SEVEN',weight:5,payout3:60,payout4:0,payout5:0},
{id:'DIAMOND',weight:7,payout3:25,payout4:0,payout5:0},
{id:'BAR',weight:10,payout3:15,payout4:0,payout5:0},
{id:'BELL',weight:14,payout3:8,payout4:0,payout5:0},
{id:'CHERRY',weight:24,payout3:3,payout4:0,payout5:0}];
function strip(symbols:SymbolRule[],reel:number):SymbolId[]{
 // Fixed public interleaving, not random shuffling at spin time. Permutation is
 // a bijection for the 64 or 58 stops, so all documented weights are preserved.
 const x=symbols.flatMap(s=>Array<SymbolId>(s.weight).fill(s.id)), n=x.length;
 return Array.from({length:n},(_,i)=>x[(i*17+reel*11)%n]);
}
function rules(mode:Mode){
 const symbols=mode==='classic'?classicSymbols:mode==='royale'?royaleSymbols:fiveSymbols;
 const lines=mode==='classic'||mode==='royale'?[[0,0,0]]:mode==='single'?[[1,1,1,1,1]]:[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2]];
 const cols=mode==='classic'||mode==='royale'?3:5,rows=mode==='classic'||mode==='royale'?1:3;
 return {mode,version:ENGINE_VERSION,progressivePolicy:PROGRESSIVE_POLICY,cols,rows,symbols,lines,reelStrips:Array.from({length:cols},(_,r)=>strip(symbols,r))};
}
export const RULES={classic:rules('classic'),single:rules('single'),five:rules('five'),royale:rules('royale')};
export const hex=(b:ArrayBuffer|Uint8Array)=>Array.from(b instanceof Uint8Array?b:new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
export const fromHex=(s:string)=>{if(!/^[0-9a-f]{64}$/.test(s))throw Error('Invalid seed');return Uint8Array.from(s.match(/../g)!.map(x=>parseInt(x,16)));};
export const freshSeed=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export async function sha256(value:string|Uint8Array){return hex(await crypto.subtle.digest('SHA-256',typeof value==='string'?new TextEncoder().encode(value):value));}
export async function rulesHash(mode:Mode){return sha256(JSON.stringify(RULES[mode]));}
export function bestLine(mode:Mode,symbols:SymbolId[]){
 let result:{symbol:SymbolId,count:number,multiplier:number}|null=null;
 for(const rule of RULES[mode].symbols){
  let count=0;for(const s of symbols){if(s===rule.id || (mode!=='classic'&&rule.id!=='WILD'&&s==='WILD'))count++;else break;}
  if(count<3)continue;
  const multiplier=count===3?rule.payout3:count===4?rule.payout4:rule.payout5;
  if(multiplier>0 && (!result||multiplier>result.multiplier||(multiplier===result.multiplier&&count>result.count)))result={symbol:rule.id,count,multiplier};
 }
 return result;
}
export function evaluate(mode:Mode,grid:SymbolId[][],betPerLine:number){
 const winningLines=[];let totalWin=0;
 for(const [lineIndex,line] of RULES[mode].lines.entries()){
  const best=bestLine(mode,line.map((row,reel)=>grid[reel][row]));
  if(best){const payout=best.multiplier*betPerLine;totalWin+=payout;winningLines.push({lineIndex,...best,payout});}
 }
 return {totalWin,winningLines,bonusTriggered:mode==='classic'&&grid.every(reel=>reel[0]==='TENX7')};
}
export async function spin(mode:Mode,serverSeed:string,clientSeed:string,nonce:number,betPerLine:number){
 const r=RULES[mode]; if(!r||!Number.isSafeInteger(nonce)||nonce<1||!Number.isSafeInteger(betPerLine)||betPerLine<1||betPerLine*r.lines.length>100)throw Error('Invalid spin arguments');
 fromHex(clientSeed);
 const key=await crypto.subtle.importKey('raw',fromHex(serverSeed),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const stops=[];
 for(let i=0;i<r.cols;i++){
  const n=r.reelStrips[i].length,limit=Math.floor(0x100000000/n)*n;
  // Rejection sampling prevents modulo bias.
  for(let counter=0;;counter++){
   const bytes=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(JSON.stringify([ENGINE_VERSION,mode,clientSeed,nonce,i,counter])));
   const sample=new DataView(bytes).getUint32(0,false);
   if(sample<limit){stops.push(sample%n);break;}
   if(counter>=100)throw Error('Rejection limit');
  }
 }
 const grid=stops.map((stop,i)=>Array.from({length:r.rows},(_,row)=>r.reelStrips[i][(stop+row)%r.reelStrips[i].length]));
 return {grid,stops,betPerLine,totalBet:betPerLine*r.lines.length,...evaluate(mode,grid,betPerLine),
 proof:{engineVersion:ENGINE_VERSION,serverSeed,serverSeedHash:await sha256(fromHex(serverSeed)),clientSeed,nonce,rulesHash:await rulesHash(mode)}};
}
export function exactMath(mode:Mode){
 const r=RULES[mode];let denominator=0n,weightedWin=0n,weightedHit=0n;
 function visit(seq:SymbolId[],w:bigint){
  if(seq.length===r.cols){denominator+=w;const win=bestLine(mode,seq);if(win){weightedWin+=w*BigInt(win.multiplier);weightedHit+=w;}return;}
  for(const s of r.symbols)visit([...seq,s.id],w*BigInt(s.weight));
 }
 visit([],1n);
 return {rtp:Number(weightedWin)/Number(denominator),lineHitRate:Number(weightedHit)/Number(denominator),
 numerator:weightedWin.toString(),denominator:denominator.toString()};
}
export const MATH={classic:exactMath('classic'),single:exactMath('single'),five:exactMath('five'),royale:exactMath('royale')};
