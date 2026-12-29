'use strict';
const $=id=>document.getElementById(id),fmt=new Intl.NumberFormat('en-US');
const S={settings:null,revision:0,settingsPoll:null,account:null,ready:false,busy:false,available:0,reserved:0,game:'classic',rules:null,math:null,hashes:null,pending:null,last:null,poll:null,grid:null,stops:null,lines:[]};
window.bluebackCabinetBusy=()=>S.busy||!!S.pending||S.reserved>0||!S.ready;
const names={TENX7:'10× 7',WILD:'WILD',SEVEN:'7',DIAMOND:'◆',BAR:'BAR',BELL:'🔔',CHERRY:'🍒'};
const colors={TENX7:['#fff0a2','#9a5b15'],WILD:['#fff1b8','#9b6a1b'],SEVEN:['#e94b50','#761e35'],DIAMOND:['#4ad6ff','#146b90'],BAR:['#f4e9cb','#716248'],BELL:['#ffe17d','#a06e15'],CHERRY:['#ff718b','#a62f49']};
const modeNames={classic:['CLASSIC','777','Align three matching 10× 7 symbols for the special award.'],single:['FIVE REELS','SINGLE LINE','Five reels · one center payline · left-to-right matching.'],five:['FIVE REELS','FIVE LINES','Five reels · center, top, bottom, V and inverted V.'],royale:['BLUEBACK','ROYALE','The flagship: exact RTP 97.50% · three reels · WILD substitutes · 500× top award.']};
const ledgerNames={GRANT:'Demo credit grant',BET:'Wager',WIN:'Game win',PROGRESSIVE_WIN:'Oracle progressive award',DEMO_ADD:'Simulated deposit',HOLD:'Payout reserved',SIMULATED_SETTLEMENT:'Simulated settlement'};
function setConnection(ok,label){$('connection-led').className='led '+(ok?'online':'offline');$('connection-label').textContent=label;}
function msg(id,text,error=false){$(id).textContent=text;$(id).classList.toggle('error',error);}
class ApiError extends Error{constructor(message,status){super(message);this.status=status;}}
async function api(path,method='GET',body,key){const headers={};if(body!==undefined)headers['Content-Type']='application/json';if(key)headers['Idempotency-Key']=key;let r;try{r=await fetch(path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(10000)});}catch{throw new ApiError('Connection interrupted. Use retry for the same request.',0);}let data;try{data=await r.json();}catch{throw new ApiError('Invalid server response',0);}if(!r.ok)throw new ApiError(data.error||'Request rejected',r.status);return data;}
function storePending(p){if(p)sessionStorage.setItem('axiom-pending',JSON.stringify(p));else sessionStorage.removeItem('axiom-pending');S.pending=p;}
function amount(id,min,max){const n=Number($(id).value);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;}
function rule(){return S.rules?.[S.game];}
function update(){
 const r=rule(),count=r?.lines.length||1,per=amount('bet',1,Math.floor(100/count)),allow=S.ready&&!S.busy,p=S.pending,playAllowed=allow&&!S.settings?.paused&&(!S.settings||S.settings.enabledGames.includes(S.game));
 $('bet-display').textContent=per===null?'—':fmt.format(per*count);$('line-count').textContent=String(count);
 $('game-select').disabled=!allow||!!p;for(const opt of $('game-select').options)opt.disabled=!!S.settings&&!S.settings.enabledGames.includes(opt.value);$('bet').disabled=!allow||!!p;$('bet').max=String(Math.floor(100/count));
 $('bet-minus').disabled=!allow||!!p||!per||per<=1;$('bet-plus').disabled=!allow||!!p||!per||per>=Math.floor(100/count);
 for(const b of document.querySelectorAll('[data-bet]')){b.disabled=!allow||!!p||Number(b.dataset.bet)*count>100;b.classList.toggle('active',Number(b.dataset.bet)===per);}
 $('spin-button').disabled=!allow||(p?p.kind!=='spin':!playAllowed||per===null||per*count>S.available);
 $('spin-button').querySelector('span').textContent=p?.kind==='spin'&&!S.busy?'RETRY SPIN':'SPIN';$('spin-caption').textContent=S.busy?'Processing…':p?.kind==='spin'?'Recover the same spin':'Server-authoritative outcome';
 const deposit=amount('deposit-amount',1,10000),payout=amount('payout-amount',500,S.available);
 $('deposit-amount').disabled=!allow||!!p;$('payout-amount').disabled=!allow||!!p;
 $('deposit-button').disabled=!allow||(p?p.kind!=='deposit':deposit===null);
 $('payout-button').disabled=!allow||(p?p.kind!=='payout':payout===null);
 $('deposit-button').textContent=p?.kind==='deposit'&&!S.busy?'Retry same deposit':'Add credits';
 $('payout-button').textContent=p?.kind==='payout'&&!S.busy?'Retry same cash-out':'Simulate cash-out';
 $('verify-button').disabled=!S.last||S.busy;$('theme-select').disabled=S.settings?.allowThemeSelection===false;for(const b of [$('sound-toggle'),$('voice')])if(b){b.disabled=S.settings?.soundVolume===0||(S.settings?.soundProfile==='silent'&&!S.settings?.voiceEnabled);if(b.disabled)b.textContent='Sound disabled'}
}
function balance(d){S.available=d.availableCredits;S.reserved=d.reservedCredits;$('balance').textContent=fmt.format(S.available);$('wallet-balance').textContent=fmt.format(S.available);$('reserved').textContent=fmt.format(S.reserved);if(d.wallet)$('wallet-name').textContent='Demo …'+d.wallet.slice(-8);update();}
function row(title,detail,num,style){const li=document.createElement('li'),div=document.createElement('div'),a=document.createElement('span'),b=document.createElement('small'),c=document.createElement('b');a.className='entry-name';a.textContent=title;b.textContent=detail;div.append(a,b);c.textContent=num;if(style)c.className=style;li.append(div,c);return li;}
function date(ts){return new Date(ts*1000).toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});}
function list(id,items,empty){const el=$(id);if(items.length)el.replaceChildren(...items);else{const li=document.createElement('li');li.className='empty';li.textContent=empty;el.replaceChildren(li);}}
async function refresh(){const [b,p,a,f]=await Promise.all([api('/balance'),api('/payouts'),api('/activity'),api('/machine-math')]);balance(b);const credit=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});$('operational-balance').textContent=credit.format(f.operationalHundredths/100);$('prize-balance').textContent=credit.format(f.prizeHundredths/100);$('progressive-balance').textContent=credit.format(f.progressiveHundredths/100);$('progressive-meter').textContent=credit.format(f.progressiveHundredths/100);$('observed-rtp').textContent=f.observedRTP===null?'—':(f.observedRTP*100).toFixed(2)+'%';list('payout-list',p.payouts.map(x=>row(x.status==='PENDING_SIMULATION'?'Pending simulation':'Simulated settled',date(x.created_at),fmt.format(x.amount),x.status==='PENDING_SIMULATION'?'status-pending':'status-done')),'No payout requests.');list('activity-list',a.activity.map(x=>row(ledgerNames[x.category]||x.category,date(x.created_at),(x.delta_available>0?'+':'')+fmt.format(x.delta_available),x.delta_available>0?'credit':x.delta_available<0?'debit':'')),'No activity.');setConnection(true,'Machine online');if(p.payouts.some(x=>x.status==='PENDING_SIMULATION'))poll();}
function poll(){if(S.poll)return;S.poll=setTimeout(async()=>{S.poll=null;try{await refresh()}catch{setConnection(false,'Connection lost');poll();}},4000);}
function receiptValues(cost, returned) {
  const net = returned - cost;
  const kind = net > 0 ? 'Net win' : net < 0 ? (returned > 0 ? 'Partial return · net loss' : 'Net loss') : cost === 0 ? 'Free spin · no return' : 'Push · net zero';
  return { cost, returned, net, kind: cost === 0 && returned > 0 ? 'Free spin · net win' : kind };
}
function renderReceipt(cost, returned) {
  const r = cost === undefined ? null : receiptValues(cost, returned);
  const show = n => n.toLocaleString('en-US');
  $('receipt-kind').textContent = r ? r.kind : 'No spin recorded';
  $('receipt-cost').textContent = r ? show(r.cost) : '—';
  $('receipt-return').textContent = r ? show(r.returned) : '—';
  $('receipt-net').textContent = r ? (r.net > 0 ? '+' : r.net < 0 ? '−' : '') + show(Math.abs(r.net)) : '—';
  $('receipt-net').dataset.outcome = !r || r.net === 0 ? 'neutral' : r.net > 0 ? 'positive' : 'negative';
}

function selectGame(game){S.game=game;const r=rule();if(!r)return;$('game-select').value=game;const [a,b,c]=modeNames[game];$('machine-title').replaceChildren(document.createTextNode(a+' '),Object.assign(document.createElement('em'),{textContent:b}));$('game-desc').textContent=c;$('bonus-display').textContent=game==='classic'?'10×':Math.max(...r.symbols.map(s=>s['payout'+r.cols]))+'×';$('bonus-label').textContent=game==='classic'?'SPECIAL BONUS':'TOP LINE AWARD';$('bonus-caption').textContent=game==='classic'?'3 BONUS 7s · 250× + POOL':r.cols+' WILDS PER LINE';$('bet').value=String(Math.min(Number($('bet').value)||1,Math.floor(100/r.lines.length)));
 const table=$('paytable-grid');table.replaceChildren(...r.symbols.map(s=>{const item=document.createElement('div');const label=document.createElement('span');label.textContent=names[s.id];const b=document.createElement('b');b.textContent=r.cols===3?s.payout3+'×':s.payout3+' / '+s.payout4+' / '+s.payout5+'×';const small=document.createElement('small');small.textContent=r.cols===3?'3 of a kind':'3 / 4 / 5 matches';item.append(label,b,small);return item;}));$('math').textContent='Exact base RTP '+(S.math[game].rtp*100).toFixed(2)+'% · Single-line hit rate '+(S.math[game].lineHitRate*100).toFixed(2)+'% · '+r.lines.length+' payline'+(r.lines.length===1?'':'s');
 S.stops=Array.from({length:r.cols},(_,i)=>(i*7)%r.reelStrips[i].length);
 // Idle preview is not an outcome. Choose deterministic stops without any winning line.
 function previewWin(g){return r.lines.some(line=>r.symbols.some(s=>{let n=0;for(const [c,row] of line.entries()){const x=g[c][row];if(x===s.id||(game!=='classic'&&s.id!=='WILD'&&x==='WILD'))n++;else break;}return n>=3;}));}
 for(let trial=0;trial<64;trial++){S.stops=Array.from({length:r.cols},(_,i)=>(i*7+trial*(i+1))%r.reelStrips[i].length);S.grid=S.stops.map((stop,i)=>Array.from({length:r.rows},(_,j)=>r.reelStrips[i][(stop+j)%r.reelStrips[i].length]));if(!previewWin(S.grid))break;}
 // This selection discards the preceding result receipt and its replayable narration.
 if(S.last)BBAudio.speak('');
 S.lines=[];S.last=null;renderReceipt();$('last-win').textContent='0';msg('spin-status','Game selected. Spin to receive a verified outcome.');msg('proof-status','The server commits to a seed before the client supplies its seed.');$('proof-data').textContent='No spin recorded for this selection.';draw(S.grid);update();}
const canvas=$('reels'),ctx=canvas.getContext('2d');
function draw(grid,winning=[]){
 if(!grid)return;window.stageFrame?.({game:S.game,grid,spinning:grid!==S.grid,winning,paylines:rule()?.lines});const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.floor(rect.width*dpr)),h=Math.max(1,Math.floor(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const cols=grid.length,rows=grid[0].length,cw=w/cols,rh=h/rows,theme=document.body.dataset.theme||'midnight',glow={midnight:'#f6cc76',gold:'#ffdc94',emerald:'#82efb4',neon:'#efacff'}[theme];
 ctx.clearRect(0,0,w,h);ctx.fillStyle='#080e19';ctx.fillRect(0,0,w,h);
 for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
  const id=grid[c][r],p=Math.max(4,cw*.045),x=c*cw+p,y=r*rh+p,ww=cw-2*p,hh=rh-2*p;const [light,dark]=colors[id]||['#fff','#555'];
  const g=ctx.createLinearGradient(x,y,x,y+hh);g.addColorStop(0,'#354054');g.addColorStop(.5,'#121b2a');g.addColorStop(1,'#0b111c');ctx.fillStyle=g;ctx.beginPath();ctx.roundRect(x,y,ww,hh,Math.min(13*dpr,ww/9));ctx.fill();ctx.strokeStyle=dark;ctx.lineWidth=1.6*dpr;ctx.stroke();
  ctx.fillStyle=light;ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor=dark;ctx.shadowBlur=8*dpr;const glyph=names[id]||id;
  if(id==='TENX7'){ctx.font='900 '+Math.floor(Math.min(ww*.64,hh*.65))+'px Georgia';ctx.fillText('7',x+ww/2,y+hh*.42);ctx.font='800 '+Math.floor(Math.min(ww*.26,hh*.27))+'px system-ui';ctx.fillText('10×',x+ww/2,y+hh*.77);}
  else{ctx.font='900 '+Math.floor(Math.min(ww/(glyph.length>2?glyph.length*.78:1.35),hh*.62))+'px system-ui';ctx.fillText(glyph,x+ww/2,y+hh/2,ww*.88);}
  ctx.shadowBlur=0;
 }
 ctx.strokeStyle=winning.length?'#74f0b0':glow;ctx.lineWidth=Math.max(1,1.2*dpr);ctx.globalAlpha=winning.length?.9:.38;
 const lines=winning.length?winning.map(x=>rule().lines[x.lineIndex]):[rule()?.lines[0]||Array(cols).fill(0)];
 for(const line of lines){ctx.beginPath();line.forEach((r,c)=>c?ctx.lineTo((c+.5)*cw,(r+.5)*rh):ctx.moveTo((c+.5)*cw,(r+.5)*rh));ctx.stroke();}
 ctx.globalAlpha=1;
 canvas.setAttribute('aria-label',grid.map((col,i)=>'Reel '+(i+1)+': '+col.map(x=>names[x]).join(', ')).join('; '));
}
async function animate(result){BBAudio.cue("spin",result.grid.length);const r=rule();if(matchMedia('(prefers-reduced-motion: reduce)').matches){S.grid=result.grid;S.stops=result.stops;S.lines=result.winningLines;draw(S.grid,S.lines);return;}const from=S.stops||Array(r.cols).fill(0),start=performance.now();await new Promise(resolve=>{const tick=now=>{const t=Math.max(0,Math.min(1,(now-start)/720)),ease=1-(1-t)**3;const grid=from.map((s,i)=>{const strip=r.reelStrips[i],distance=strip.length+(result.stops[i]-s+strip.length)%strip.length,pos=Math.floor(s+ease*distance);return Array.from({length:r.rows},(_,j)=>strip[(pos+j)%strip.length]);});draw(grid);if(t<1)requestAnimationFrame(tick);else resolve();};requestAnimationFrame(tick);});S.grid=result.grid;S.stops=result.stops;S.lines=result.winningLines;draw(S.grid,S.lines);}
const bytesToHex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const hexToBytes=s=>Uint8Array.from(s.match(/../g).map(x=>parseInt(x,16)));
const randomSeed=()=>bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
async function verify(result,commit){
 const r=S.rules[result.game],proof=result.proof;
 const hash=bytesToHex(await crypto.subtle.digest('SHA-256',hexToBytes(proof.serverSeed)));
 const rh=bytesToHex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(r))));
 if(hash!==commit.serverSeedHash||rh!==commit.rulesHash||hash!==proof.serverSeedHash||rh!==proof.rulesHash||proof.nonce!==commit.nonce||proof.clientSeed!==commit.clientSeed||result.commitmentId!==commit.commitmentId||proof.engineVersion!==r.version)return false;
 const key=await crypto.subtle.importKey('raw',hexToBytes(proof.serverSeed),{name:'HMAC',hash:'SHA-256'},false,['sign']);const stops=[];
 for(let i=0;i<r.cols;i++){const n=r.reelStrips[i].length,lim=Math.floor(0x100000000/n)*n;for(let ctr=0;ctr<100;ctr++){const b=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(JSON.stringify([r.version,result.game,proof.clientSeed,proof.nonce,i,ctr]))),u=new DataView(b).getUint32(0,false);if(u<lim){stops.push(u%n);break;}}}
 if(JSON.stringify(stops)!==JSON.stringify(result.stops))return false;
 const grid=stops.map((s,i)=>Array.from({length:r.rows},(_,j)=>r.reelStrips[i][(s+j)%r.reelStrips[i].length]));if(JSON.stringify(grid)!==JSON.stringify(result.grid))return false;
 let expected=0,winning=[];
 for(const [lineIndex,line] of r.lines.entries()){let best=null;const seq=line.map((row,reel)=>grid[reel][row]);for(const s of r.symbols){let count=0;for(const x of seq){if(x===s.id||(result.game!=='classic'&&s.id!=='WILD'&&x==='WILD'))count++;else break;}const mult=count===3?s.payout3:count===4?s.payout4:count===5?s.payout5:0;if(mult>0&&(!best||mult>best.multiplier||mult===best.multiplier&&count>best.count))best={symbol:s.id,count,multiplier:mult};}if(best){const payout=best.multiplier*result.betPerLine;expected+=payout;winning.push({lineIndex,...best,payout});}}
 const p=result.oracle,policy=r.progressivePolicy,bonus=result.game==='classic'&&grid.every(col=>col[0]==='TENX7');
 if(!p||policy?.version!=='oracle-progressive-v1'||result.bonusTriggered!==bonus)return false;
 const available=p.poolBeforeHundredths+p.contributionHundredths,award=bonus?available-available%100:0;
 const validPool=[p.seq,p.poolBeforeHundredths,p.contributionHundredths,p.awardHundredths,p.poolAfterHundredths,available].every(x=>Number.isSafeInteger(x)&&x>=0)&&p.seq>0&&p.contributionHundredths===result.totalBet&&p.awardHundredths===award&&p.poolAfterHundredths===available-award&&result.progressiveWin===award/100&&result.totalAward===expected+award/100;
 return validPool&&expected===result.totalWin&&JSON.stringify(winning)===JSON.stringify(result.winningLines)&&result.totalBet===r.lines.length*result.betPerLine;
}
async function displayProof(result,commit){$('proof-data').textContent=JSON.stringify({commitment:commit,proof:result.proof,stops:result.stops,grid:result.grid,winningLines:result.winningLines,oracleReceipt:result.oracle,totalAward:result.totalAward},null,2);try{const ok=await verify(result,commit);msg('proof-status',ok?'Verified seed, stops, paytable and progressive receipt arithmetic.':'Proof mismatch — stop and review.',!ok);if(!ok)S.ready=false;return ok;}catch{msg('proof-status','Proof verification unavailable.',true);S.ready=false;return false;}}
function isAmbiguous(e){return e.status===0||e.status>=500||e.status===429||e.status===401;}
async function doSpin(){if(S.busy||!S.ready||S.pending&&S.pending.kind!=='spin'||!S.pending&&(S.settings?.paused||!S.settings?.enabledGames.includes(S.game)))return;S.busy=true;update();try{
 // An empty line clears the replay buffer. Stopping playback alone keeps the previous result.
 BBAudio.speak('');
 let p=S.pending;if(!p){const bet=amount('bet',1,Math.floor(100/rule().lines.length));if(!bet)throw new Error('Invalid wager');const c=await api('/fairness/commitment','POST',{mode:S.game});$('proof-data').textContent=JSON.stringify(c,null,2);msg('proof-status','Server seed committed. Generating independent client seed.');c.clientSeed=randomSeed();p={account:S.account,kind:'spin',key:crypto.randomUUID(),commit:c,body:{mode:S.game,betPerLine:bet,clientSeed:c.clientSeed,commitmentId:c.commitmentId}};storePending(p);}msg('spin-status','Waiting for committed server outcome…');const result=await api('/spin','POST',p.body,p.key);await animate(result);S.last={result,commit:p.commit};$('last-win').textContent=fmt.format(result.totalAward??result.totalWin);balance(result);const receipt=receiptValues(result.totalBet,result.totalAward??result.totalWin);renderReceipt(receipt.cost,receipt.returned);msg('spin-status',(result.bonusTriggered?'10× 777 bonus aligned. ':'')+receipt.kind+' · '+fmt.format(receipt.returned)+' credits returned.');if(await displayProof(result,p.commit))announce(result);storePending(null);try{await refresh()}catch{setConnection(false,'Connection lost');}}catch(e){if(S.pending&&!isAmbiguous(e))storePending(null);msg('spin-status',e.message,true);if(e.status===428||/loss limit/i.test(e.message))openLimits(e.message,e.status===428);}finally{S.busy=false;update();}}
async function walletAction(event,kind){event.preventDefault();if(S.busy||!S.ready||S.pending&&S.pending.kind!==kind)return;S.busy=true;update();try{let p=S.pending;if(!p){const amountCredits=kind==='deposit'?amount('deposit-amount',1,10000):amount('payout-amount',500,S.available);if(amountCredits===null)throw Error('Invalid amount');p={account:S.account,kind,key:crypto.randomUUID(),body:{amountCredits}};storePending(p);}const result=await api(kind==='deposit'?'/demo/deposit':'/request-payout','POST',p.body,p.key);balance(result);storePending(null);msg('wallet-status',kind==='deposit'?'Demo credits added. No real money accepted.':'Payout reserved. Simulated settlement will update automatically.');try{await refresh()}catch{poll();}}catch(e){if(S.pending&&!isAmbiguous(e))storePending(null);msg('wallet-status',e.message,true);}finally{S.busy=false;update();}}

function announce(result){
 const c=S.settings;
 if(BBAudio.enabled&&result.totalAward>result.totalBet)BBAudio.cue('win');
 if(!BBAudio.enabled||!c?.voiceEnabled||c.announcement==='bonus'&&!result.bonusTriggered||c.announcement==='wins'&&result.totalAward<=result.totalBet)return;
 const receipt=receiptValues(result.totalBet,result.totalAward??result.totalWin);
 const phrase=(result.bonusTriggered?'Bonus sevens. ':'')+receipt.kind+'. '+receipt.returned+' demo credits returned.';
 BBAudio.speak(phrase,result.totalAward>result.totalBet?'win':result.totalAward===result.totalBet?'push':result.totalAward?'partial':'loss');
}
async function syncSettings(initial=false){
 const data=await api('/cabinet-settings');if(!data?.settings)return;
 if(data.revision===S.revision&&!initial)return;
 const prev=S.settings;S.settings=data.settings;BBAudio.config(S.settings);S.revision=data.revision;
 document.body.dataset.screen=data.settings.screen;
 if(initial||!data.settings.allowThemeSelection||prev?.theme!==data.settings.theme){let theme=data.settings.theme;if(initial&&data.settings.allowThemeSelection){try{const stored=localStorage.getItem('axiom-theme');if(['midnight','gold','emerald','neon'].includes(stored))theme=stored}catch{}}document.body.dataset.theme=theme;$('theme-select').value=theme;}
 if(!S.pending&&(initial||!data.settings.enabledGames.includes(S.game)))selectGame(data.settings.defaultGame);else draw(S.grid,S.lines);
 if(data.settings.paused&&!S.pending)msg('spin-status','Cabinet paused by operator. Your ledger remains available.');
 update();
}
async function init(){try{const session=await api('/demo/session','POST');S.account=session.account;try{const p=JSON.parse(sessionStorage.getItem('axiom-pending'));if(p?.account===S.account)S.pending=p;}catch{}const data=await api('/game-rules');S.rules=data.rules;S.math=data.math;S.hashes=data.rulesHashes;await syncSettings(true);const requested=new URLSearchParams(location.search).get('mode');
selectGame(S.pending?.body.mode||(S.settings.enabledGames.includes(requested)?requested:S.settings.defaultGame));if(S.pending?.kind==='spin')$('bet').value=S.pending.body.betPerLine;await refresh();S.ready=true;update();msg('spin-status',S.settings.paused?'Cabinet paused by operator.':'Ready. Demo credits have no cash value.');S.settingsPoll=setInterval(()=>{if(!S.busy)syncSettings().catch(()=>{});},10000);}catch(e){setConnection(false,'Unavailable');msg('spin-status',e.message,true);}}
$('game-select').addEventListener('change',()=>selectGame($('game-select').value));$('bet').addEventListener('input',update);$('bet-minus').addEventListener('click',()=>{$('bet').value=Math.max(1,Number($('bet').value)-1);update();});$('bet-plus').addEventListener('click',()=>{$('bet').value=Math.min(Number($('bet').max),Number($('bet').value)+1);update();});document.querySelectorAll('[data-bet]').forEach(b=>b.addEventListener('click',()=>{$('bet').value=b.dataset.bet;update();}));
$('theme-select').addEventListener('change',()=>{document.body.dataset.theme=$('theme-select').value;try{localStorage.setItem('axiom-theme',$('theme-select').value);}catch{}draw(S.grid,S.lines);});try{const saved=localStorage.getItem('axiom-theme');if(['midnight','gold','emerald','neon'].includes(saved)){$('theme-select').value=saved;document.body.dataset.theme=saved;}}catch{}
$('spin-button').addEventListener('click',doSpin);$('deposit-form').addEventListener('submit',e=>walletAction(e,'deposit'));$('payout-form').addEventListener('submit',e=>walletAction(e,'payout'));$('deposit-amount').addEventListener('input',update);$('payout-amount').addEventListener('input',update);$('verify-button').addEventListener('click',()=>S.last&&displayProof(S.last.result,S.last.commit));window.addEventListener('resize',()=>draw(S.grid,S.lines));window.addEventListener('offline',()=>{S.ready=false;setConnection(false,'Offline');update();});window.addEventListener('online',()=>location.reload());if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});init();

/* Play limits + reality check — enforced by the server; this panel only shows and adjusts them. */
async function openLimits(reason,reality){
 const dlg=$('limits-dialog');if(!dlg)return;let v;try{v=await api('/limits')}catch(e){msg('spin-status',e.message,true);return}
 const r=$('limits-reason');r.hidden=!reason;r.textContent=reason||'';$('reality-continue').hidden=!reality&&!v.realityCheckDue;
 const st=$('limits-stats');st.replaceChildren();const n=new Intl.NumberFormat('en-US');
 for(const [k,val] of [['Playing this session',v.playingMinutes+' min'],['Spins today',n.format(v.spinsToday)],['Played today',n.format(v.wageredToday)+' credits'],['Returned today',n.format(v.wonToday)+' credits'],['Net today',(v.wonToday-v.wageredToday>=0?'+':'')+n.format(v.wonToday-v.wageredToday)+' credits'],['Daily loss limit',n.format(v.dailyLossCap)+' credits'+(v.pendingLossCap?' (→ '+n.format(v.pendingLossCap)+' on '+new Date(v.pendingLossCapAt*1000).toLocaleString()+')':'')]]){const dt=document.createElement('dt');dt.textContent=k;const dd=document.createElement('dd');dd.textContent=val;st.append(dt,dd)}
 $('loss-cap').value=v.pendingLossCap||v.dailyLossCap;if(!dlg.open)dlg.showModal();
}
$('limits-open')?.addEventListener('click',()=>openLimits());
$('limits-close')?.addEventListener('click',()=>$('limits-dialog').close());
$('limits-save')?.addEventListener('click',async()=>{const cap=Math.round(Number($('loss-cap').value));try{await api('/limits','POST',{dailyLossCap:cap});await openLimits('Saved.',false)}catch(e){$('limits-reason').hidden=false;$('limits-reason').textContent=e.message}});
$('reality-continue')?.addEventListener('click',async()=>{try{await api('/reality-check','POST',{});$('limits-dialog').close();msg('spin-status','Session reviewed. Next check in 30 minutes.')}catch(e){$('limits-reason').textContent=e.message}});
// "Limits" in the top deck too (the footer is hidden in focus mode)
(function addLimitsButton(tries=0){const deck=document.querySelector('nav.deck');if(!deck){if(tries<40)setTimeout(()=>addLimitsButton(tries+1),100);return}if(document.getElementById('limits-deck'))return;const b=document.createElement('button');b.type='button';b.id='limits-deck';b.textContent='Limits';b.addEventListener('click',()=>openLimits());deck.append(b)})();
