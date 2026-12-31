import{LedgerLab,MODES,runForkExercise}from'./simkit-blockchain.js';
import{EventBus,Telemetry,AudioEngine,downloadLog}from'./simkit-core.js';
const $=id=>document.getElementById(id),lab=new LedgerLab(),bus=new EventBus(),audio=new AudioEngine();
let tele=new Telemetry(bus),busy=false,ready=false,report=null,fork=null;
const money=n=>'$'+(n/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const controls=['verify','tamper','restore','fork-scenario','run-fork','mode','difficulty','tick','qty','buy','sell','commit','cancel','voice','json','csv','reset'];
function text(tag,value,className){const el=document.createElement(tag);el.textContent=value;if(className)el.className=className;return el}
bus.on('*',({type,detail})=>{const log=$('log');log.prepend(text('li',type+': '+JSON.stringify(detail)));if(log.children.length>20)log.lastChild.remove()});
function setDisabled(){const healthy=ready&&report?.valid!==false;for(const k of controls)$(k).disabled=busy||!ready; $('reset').disabled=busy;$('difficulty').disabled=busy||!healthy||lab.mode!=='pow';for(const k of ['mode','tick','qty','buy','sell','commit','cancel','tamper'])$(k).disabled=busy||!healthy;$('commit').disabled||=!lab.pending.length;$('cancel').disabled||=!lab.pending.length;$('tamper').disabled||=lab.chain.length<2;$('restore').disabled=busy||lab.fault===null; $('chain').setAttribute('aria-busy',String(busy))}
function render(){
 const b=lab.balance,p=lab.projected,chain=lab.chain; $('mode').value=lab.mode;
 $('summary').replaceChildren(...[['Synthetic mark',money(lab.price)],['Settled cash',money(b.cash)],['Settled units',b.units],['Settled equity',money(lab.equity)],['Settled fees',money(b.fees)],['Block count',chain.length],['Queued orders',lab.pending.length],['Integrity',ready?(report?.valid===false?'INVALID':'VERIFIED'):'Unavailable']].map(([k,v])=>{let d=text('div','','sim-metric');d.append(text('strong',v),text('small',k));return d}));
 $('projected').textContent='Projected after commit: '+money(p.cash)+' cash · '+p.units+' tokens · '+money(p.fees)+' cumulative fees';
 $('pending').replaceChildren(...lab.pending.map(t=>{const tr=document.createElement('tr');for(const v of [t.id,t.side,t.quantity,money(t.fill),money(t.fee)])tr.append(text('td',v));return tr}));
 $('chain').replaceChildren(...chain.reverse().map(b=>{let err=report?.errors.find(e=>e.index===b.index),d=text('article','','ledger-block'+(err?' invalid':''));d.append(text('h3','Block '+b.index+' · '+(err?'INVALID':MODES[b.mode])),text('p','Nonce: '+b.nonce+' · '+(b.mode==='pow'?'Target: '+ '0'.repeat(b.difficulty):'Node: '+b.validator)+' · '+b.txs.length+' transaction(s)'),text('code','Previous: '+b.previous,'hash'),text('code','Hash: '+b.hash,'hash'));for(const t of b.txs)d.append(text('p','#'+t.id+' '+t.side+' '+t.quantity+' × '+money(t.fill)+' · fee '+money(t.fee)));if(err)d.append(text('p',err.reason));return d}));
 $('integrity').textContent=busy?'Working…':!ready?'SHA-256 unavailable or not initialized.':report?.valid===false?'INVALID — '+report.errors.map(e=>'block '+e.index+': '+e.reason).join('; ')+'; later ledger records are not trustworthy until restored.':'Verified SHA-256 payloads, links and applicable proof targets.';
 $('fork-status').textContent=fork?(fork.winner?'Select peer '+fork.winner+'. ':'No selection. ')+fork.reason:'Choose a scenario to compare.';
 $('fork-result').replaceChildren(...(fork?.peers??[]).map(peer=>{const d=text('article','','ledger-block'+(peer.valid?'':' invalid'));d.append(text('h3','Peer '+peer.label+' · '+(peer.valid?'VALID':'REJECTED')),text('p',peer.height+' block(s) after genesis · target: 0'),text('code','Tip: '+peer.tip,'hash'));for(const block of fork.branches[peer.label])d.append(text('code','#'+block.index+' · '+block.hash,'hash'));for(const error of peer.errors)d.append(text('p','Block '+error.index+': '+error.reason));return d}));
 setDisabled();
}
async function action(name,fn,{success='Exercise updated.'}={}){
 if(busy)return;busy=true;setDisabled();$('alert').textContent='Working: '+name+'…';$('integrity').textContent='Working…';
 try{await fn();$('alert').textContent=success;audio.beep(700,.08)}
 catch(e){$('alert').textContent=e.message;bus.emit('rejected',{action:name,reason:e.message});audio.beep(220,.13)}
 finally{busy=false;render()}
}
function reset(){return action('reset',async()=>{await lab.reset();report=await lab.verify();fork=null;ready=true;tele.dispose();tele=new Telemetry(bus);$('log').replaceChildren();bus.emit('reset',{fictional:true,genesis:lab.chain[0].hash})},{success:'Fresh fictional account and verified genesis.'})}
$('mode').onchange=()=>action('mode',()=>{lab.setMode($('mode').value);bus.emit('mode',{mode:lab.mode})});
$('tick').onclick=()=>action('market tick',()=>{bus.emit('price',{priceCents:lab.stepPrice()})});
function queue(side){action('queue '+side,()=>{bus.emit('queued',lab.queue(side,Number($('qty').value)))},{success:'Reserved in pending batch; nothing settled yet.'})}
$('buy').onclick=()=>queue('BUY');$('sell').onclick=()=>queue('SELL');
$('cancel').onclick=()=>action('cancel pending',()=>{bus.emit('cancel',{count:lab.cancelPending()})},{success:'Pending reservations released.'});
$('commit').onclick=()=>action('commit',async()=>{const b=await lab.commit(Number($('difficulty').value));report=await lab.verify();bus.emit('commit',{index:b.index,mode:b.mode,difficulty:b.difficulty,nonce:b.nonce,hash:b.hash,transactions:b.txs,balance:lab.balance})},{success:'Verified block committed and paper orders settled.'});
$('verify').onclick=()=>action('verification',async()=>{report=await lab.verify();bus.emit('verify',{valid:report.valid,errors:report.errors})},{success:'Verification complete; see integrity status.'});
$('tamper').onclick=()=>action('tamper demonstration',async()=>{const index=lab.tamper();report=await lab.verify();bus.emit('tamper',{index,valid:report.valid,errors:report.errors})},{success:'Altered the original transaction payload while retaining its hash. Settlement suspended.'});
$('restore').onclick=()=>action('restore',async()=>{const index=lab.restore();report=await lab.verify();bus.emit('restore',{index,valid:report.valid})},{success:'Restored the immutable lesson checkpoint and reverified the chain.'});
$('run-fork').onclick=()=>action('fork comparison',async()=>{fork=await runForkExercise($('fork-scenario').value);bus.emit('fork-comparison',{scenario:fork.scenario,winner:fork.winner,reason:fork.reason,peers:fork.peers})},{success:'Peer comparison complete; paper account unchanged.'});
$('voice').onclick=()=>audio.speak('This is a fictional paper ledger. Pending orders reserve virtual funds. Commit verifies SHA-256 data, previous links, and a toy proof target. Tampering invalidates that block and demonstrates why later records should not be trusted.');
const meta=()=>({lab:'blockchain',...lab.snapshot(),verification:report,forkExercise:fork});
$('json').onclick=()=>downloadLog(tele.json(meta()),'json','blueback-blockchain-lab');
$('csv').onclick=()=>downloadLog(tele.csv(meta()),'csv','blueback-blockchain-events');
$('reset').onclick=reset;setDisabled();reset();
