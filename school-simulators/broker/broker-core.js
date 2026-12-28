// Local-only fictional classroom account. No markets, currency, credentials or network.
import {paperStart,preview,buy,sell,paperNext,equity} from './simkit-broker.js';
export const CONFIG=Object.freeze({seed:42,profile:'guarded',initialCents:2500000,replayTicks:3,minQty:1,maxQty:5,offsets:Object.freeze([1,50,100,150,200])});
export function start(){return{account:paperStart(CONFIG.seed,CONFIG.profile),qty:2,offsetIndex:2,quote:null,stage:'prepare',ticks:0,receipt:null,fault:false,recorded:false}}
export const price=s=>s.account.candles[s.account.idx].close;
export const stop=s=>price(s)-CONFIG.offsets[s.offsetIndex];
export function dial(s,key,delta){
 if(s.stage!=='prepare'||![-1,1].includes(delta))return false;
 const [lo,hi]=key==='qty'?[CONFIG.minQty,CONFIG.maxQty]:key==='offsetIndex'?[0,CONFIG.offsets.length-1]:[null,null];
 if(lo===null)return false; const next=s[key]+delta;if(next<lo||next>hi)return false;s[key]=next;s.quote=null;return true;
}
export function quote(s){if(s.stage!=='prepare')return false;const p=preview(s.account,s.qty,stop(s));s.quote={...p,qty:s.qty,stop:stop(s),idx:s.account.idx};return p.ok}
export function submit(s){if(s.stage!=='prepare'||!s.quote?.ok||s.quote.idx!==s.account.idx||s.quote.qty!==s.qty||s.quote.stop!==stop(s))return false;
 const p=buy(s.account,s.qty,stop(s));if(!p.ok)return false;s.stage='replay';return true}
export function advance(s){if(s.stage!=='replay'||s.ticks>=CONFIG.replayTicks||!paperNext(s.account))return false;s.ticks++;if(s.ticks===CONFIG.replayTicks)s.stage='close';return true}
// Independently reconstruct from the immutable-in-the-UI execution journal.
// All values are virtual integer cents. No profit target or real financial behavior.
export function ledger(trades){
 let cash=CONFIG.initialCents,qty=0,basis=0,pnl=0;
 for(const t of trades){
  if(!Number.isSafeInteger(t.q)||!Number.isSafeInteger(t.fill)||t.q<1||t.q>CONFIG.maxQty||t.fill<1)return null;
  const value=t.q*t.fill;if(!Number.isSafeInteger(value))return null;
  if(t.side==='BUY'){if(value>cash)return null;cash-=value;qty+=t.q;basis+=value;}
  else if(t.side==='SELL'||t.side==='STOP'){if(t.q>qty)return null;const allocated=t.q===qty?basis:Math.round(basis*t.q/qty);cash+=value;qty-=t.q;basis-=allocated;pnl+=value-allocated;if(t.pnl!==value-allocated)return null;}
  else return null;
  if(![cash,qty,basis,pnl].every(Number.isSafeInteger))return null;
 }
 return {cash,qty,basis,pnl};
}
export function close(s){if(s.stage!=='close')return false;if(s.account.qty&&!sell(s.account,s.account.qty))return false;s.stage='receipt';return true}
export function printReceipt(s){if(s.stage!=='receipt')return false;const a=s.account;s.receipt={cash:a.cash+(s.fault?1:0),qty:a.qty,basis:a.basis,pnl:a.realized};return true}
export function inject(s){if(s.stage!=='receipt')return false;s.fault=true;return printReceipt(s)}
export function clearFault(s){if(s.stage!=='receipt'||!s.fault)return false;s.fault=false;s.receipt=null;return true}
export function compare(s){if(s.stage!=='receipt'||!s.receipt)return false;const j=ledger(s.account.trades),a=s.account,r=s.receipt;if(!j||s.fault||j.cash!==a.cash||j.qty!==a.qty||j.basis!==a.basis||j.pnl!==a.realized||j.cash!==r.cash||j.qty!==r.qty||j.basis!==r.basis||j.pnl!==r.pnl||j.qty!==0||j.basis!==0)return false;s.recorded=true;s.stage='complete';return true}
export function snapshot(s){return s.recorded?{trainingOnly:true,synthetic:true,seed:CONFIG.seed,profile:CONFIG.profile,replayTicks:s.ticks,receipt:{...s.receipt},equityCents:equity(s.account),trades:s.account.trades.map(t=>({...t}))}:null}

// Hardware-agnostic canvas gesture guard. Down only arms; release on the same
// enabled key commits once. CSS-pixel slop is a classroom UI choice, not device calibration.
export const DESK_PRESS_SLOP_PX=12;
export function bindDeskPress(surface,{hit,isReady,isAllowed,activate}){
 let armed=null;
 const cancel=()=>{armed=null};
 const usable=e=>e.isPrimary===true&&Number.isSafeInteger(e.pointerId)&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY);
 const within=(e,a)=>(e.clientX-a.x)**2+(e.clientY-a.y)**2<=DESK_PRESS_SLOP_PX**2;
 const matching=e=>armed!==null&&armed.id===e.pointerId;
 surface.addEventListener('pointerdown',e=>{
  const alreadyArmed=armed!==null;cancel();
  if(alreadyArmed||!isReady()||!usable(e)||e.button!==0||e.buttons!==1)return;
  const key=hit(e);if(!key||!isAllowed(key))return;
  armed={id:e.pointerId,key,x:e.clientX,y:e.clientY};
 });
 surface.addEventListener('pointermove',e=>{
  if(matching(e)&&(!usable(e)||e.buttons!==1||!within(e,armed)))cancel();
 });
 surface.addEventListener('pointerup',e=>{
  if(!matching(e)){cancel();return}
  const a=armed;cancel(); // clear before any mutation or synchronous callback
  if(!isReady()||!usable(e)||e.button!==0||e.buttons!==0||!within(e,a)||!isAllowed(a.key)||hit(e)!==a.key)return;
  activate(a.key);
 });
 for(const type of ['pointercancel','pointerleave','lostpointercapture'])
  surface.addEventListener(type,e=>{if(matching(e))cancel()});
 return Object.freeze({cancel});
}
