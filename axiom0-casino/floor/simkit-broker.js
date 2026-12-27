// Deterministic fictional market. All money is integer virtual cents. No broker or market-data connection.
// v2 adds a full paper season: several fictional symbols, a news deck whose
// events move prices on scheduled days, margin with honest margin calls, and
// an end-of-season report card. Every symbol, company and headline below is
// invented for the classroom. Nothing here is a real security, real market
// data, investment advice, or a connection to any real-money system — the
// season is play money in a fictional market, labelled as such in the UI.
export const PROFILES={guarded:{label:'Risk-controlled classroom (0.5% cap)',cap:.005,slip:2},standard:{label:'Standard classroom (1% cap)',cap:.01,slip:1},volatile:{label:'Higher-friction classroom (1% cap)',cap:.01,slip:5}};
export function generateCandles(seed=42,n=260){let x=seed>>>0,p=5000;const r=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);return Array.from({length:n},(_,i)=>{const open=Math.max(100,p+(i%31===0?Math.round((r()-.5)*420):0)),close=Math.max(100,open+Math.round((r()-.49)*100+Math.sin(i*.09)*15)),high=Math.max(open,close)+Math.round(r()*45),low=Math.max(1,Math.min(open,close)-Math.round(r()*45));p=close;return{open,high,low,close}})}
export function paperStart(seed=42,profile='guarded'){return{seed,profile,candles:generateCandles(seed),idx:40,cash:2500000,qty:0,basis:0,realized:0,stop:null,trades:[],peak:2500000,drawdown:0}}
export const equity=s=>s.cash+s.qty*s.candles[s.idx].close;
function assess(s){s.peak=Math.max(s.peak,equity(s));s.drawdown=Math.max(s.drawdown,s.peak-equity(s))}
export function preview(s,q,stop){const px=s.candles[s.idx].close,p=PROFILES[s.profile],fill=px+p.slip;
 if(!Number.isSafeInteger(q)||q<1||q>100000||!Number.isSafeInteger(stop)||stop<1||stop>=px)return{ok:false,note:'Enter whole shares and a valid stop below the current virtual price.'};
 const size=s.qty+q,cost=q*fill,risk=Math.max(0,s.basis+cost-size*Math.max(1,stop-p.slip)),cap=Math.floor(equity(s)*p.cap);
 return{ok:cost<=s.cash&&risk<=cap,fill,cost,risk,cap,note:cost>s.cash?'Insufficient paper cash.':risk>cap?'Order exceeds the classroom risk limit.':'Estimated total risk within classroom cap; gaps may exceed it.'}}
export function buy(s,q,stop){const p=preview(s,q,stop);if(!p.ok)return p;s.cash-=p.cost;s.basis+=p.cost;s.qty+=q;s.stop=stop;s.trades.push({side:'BUY',q,fill:p.fill,idx:s.idx,pnl:null});assess(s);return p}
export function sell(s,q,fill=s.candles[s.idx].close-PROFILES[s.profile].slip,side='SELL'){if(!Number.isSafeInteger(q)||q<1||q>s.qty)return false;fill=Math.max(1,fill);const cost=q===s.qty?s.basis:Math.round(s.basis*q/s.qty),pnl=q*fill-cost;s.cash+=q*fill;s.basis-=cost;s.qty-=q;s.realized+=pnl;if(!s.qty)s.stop=null;s.trades.push({side,q,fill,idx:s.idx,pnl});assess(s);return true}
export function paperNext(s){if(s.idx>=s.candles.length-1)return false;const c=s.candles[++s.idx];if(s.qty&&s.stop!==null&&c.low<=s.stop){sell(s,s.qty,Math.min(c.open,s.stop)-PROFILES[s.profile].slip,'STOP')}assess(s);return true}

// ---------------------------------------------------------------------------
// v2 — the season. Twelve fictional weeks, five trading days each. Symbols
// are invented companies in invented industries; the news deck is written
// fiction whose shocks land on scheduled days, so a season replays exactly
// (same seed, same season) and the report card can be compared across
// sittings. Margin is available and dangerous on purpose: borrow against
// equity, and if equity falls below the maintenance fraction of position
// value, the fictional broker liquidates you at the next open — the season's
// most expensive lesson, priced in play money.
// ---------------------------------------------------------------------------
export const SYMBOLS=Object.freeze([
 {sym:'KITE',name:'Kitewind Turbines (fictional)',seed:101,start:4200,drift:0.6},
 {sym:'BRLO',name:'Barlow Grain Co. (fictional)',seed:202,start:2600,drift:0.2},
 {sym:'NOVA',name:'Novapress Media (fictional)',seed:303,start:7800,drift:-0.2},
 {sym:'FERN',name:'Fernway Rail (fictional)',seed:404,start:5100,drift:0.35}
]);
export const NEWS_DECK=Object.freeze([
 {day:4,sym:'KITE',headline:'Kitewind announces a fictional harbour-turbine contract',shock:0.09},
 {day:9,sym:'NOVA',headline:'Novapress loses a fictional printing contract',shock:-0.11},
 {day:13,sym:'BRLO',headline:'Fictional harvest forecast revised upward for Barlow’s region',shock:0.06},
 {day:18,sym:'FERN',headline:'Fernway wins a fictional freight tender',shock:0.08},
 {day:23,sym:'KITE',headline:'Kitewind recalls a fictional blade batch; costs unclear',shock:-0.13},
 {day:27,sym:'ALL',headline:'Fictional central bank hints at slower rate path; broad relief',shock:0.05},
 {day:32,sym:'NOVA',headline:'Novapress launches a fictional streaming imprint to strong reviews',shock:0.12},
 {day:37,sym:'FERN',headline:'Fictional storm damage closes a Fernway route for a week',shock:-0.09},
 {day:43,sym:'BRLO',headline:'Barlow’s fictional export deal falls through at signing',shock:-0.08},
 {day:48,sym:'ALL',headline:'Fictional fuel costs spike across the market',shock:-0.06},
 {day:54,sym:'KITE',headline:'Kitewind’s fictional harbour turbines pass storm trials',shock:0.1},
 {day:58,sym:'NOVA',headline:'Novapress buys back fictional shares; board signals confidence',shock:0.07}
]);
const srng=seed=>{let x=seed>>>0||1;return()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296)};
export function seasonCandles(symSeed,start,n=60,drift=0){
 let x=symSeed>>>0||1,p=start;const r=()=>((x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296);
 const shocks={};for(const e of NEWS_DECK){/* applied by season, keyed by absolute day */}
 return Array.from({length:n},(_,i)=>{const open=Math.max(50,p),close=Math.max(50,open+Math.round((r()-.485+drift*.01)*open*.028)),high=Math.max(open,close)+Math.round(r()*open*.012),low=Math.max(10,Math.min(open,close)-Math.round(r()*open*.012));p=close;return{open,high,low,close}});
}
export class PaperSeason{
 constructor({seed=11,cash=5000000,maintenance=0.3,slip=2}={}){
  this.seed=seed;this.day=0;this.days=60;this.cash=cash;this.startCash=cash;this.borrowed=0;this.maintenance=maintenance;this.slip=slip;
  this.book={};for(const s of SYMBOLS)this.book[s.sym]={qty:0,basis:0,candles:seasonCandles(s.seed+seed,s.start,this.days,s.drift)};
  this.trades=[];this.marginCalls=0;this.liquidations=[];this.peak=cash;this.maxDrawdown=0;this.newsSeen=[];
 }
 price(sym){return this.book[sym].candles[Math.min(this.day,this.days-1)].close}
 positionsValue(){return SYMBOLS.reduce((a,s)=>a+this.book[s.sym].qty*this.price(s.sym),0)}
 equityNow(){return this.cash+this.positionsValue()-this.borrowed}
 exposure(){const v=this.positionsValue();return v===0?0:this.borrowed/v}
 buy(sym,q,{useMargin=false}={}){
  const b=this.book[sym];if(!b||!Number.isSafeInteger(q)||q<1)return{ok:false,note:'Unknown symbol or quantity.'};
  const fill=this.price(sym)+this.slip,cost=q*fill;
  let borrow=0;
  if(cost>this.cash){if(!useMargin)return{ok:false,note:'Insufficient paper cash — margin is available but must be chosen, never assumed.'};borrow=cost-this.cash;const maxBorrow=Math.floor(this.equityNow()*1.0);if(this.borrowed+borrow>maxBorrow)return{ok:false,note:'Order exceeds the fictional margin limit (100% of equity).'};}
  this.cash-=Math.min(cost,this.cash);this.borrowed+=borrow;b.basis+=cost;b.qty+=q;
  this.trades.push({day:this.day,side:'BUY',sym,q,fill,borrow});this.track();return{ok:true,fill,cost,borrow};
 }
 sell(sym,q){
  const b=this.book[sym];if(!b||!Number.isSafeInteger(q)||q<1||q>b.qty)return{ok:false,note:'Nothing to sell in that size.'};
  const fill=Math.max(1,this.price(sym)-this.slip),cost=q===b.qty?b.basis:Math.round(b.basis*q/b.qty),proceeds=q*fill,pnl=proceeds-cost;
  b.qty-=q;b.basis-=cost;this.cash+=proceeds;
  // Sale proceeds repay margin first — the fictional broker insists.
  const repay=Math.min(this.borrowed,Math.max(0,this.cash-100000));this.cash-=repay;this.borrowed-=repay;
  this.trades.push({day:this.day,side:'SELL',sym,q,fill,pnl});this.track();return{ok:true,fill,pnl};
 }
 track(){const e=this.equityNow();this.peak=Math.max(this.peak,e);this.maxDrawdown=Math.max(this.maxDrawdown,this.peak-e)}
 advanceDay(){
  if(this.day>=this.days-1)return{done:true};
  this.day++;
  const events=[];
  for(const e of NEWS_DECK){if(e.day!==this.day)continue;
   const targets=e.sym==='ALL'?SYMBOLS.map(s=>s.sym):[e.sym];
   for(const sym of targets){const b=this.book[sym],c=b.candles[this.day];const delta=Math.round(c.close*e.shock);c.open=Math.max(50,c.open+Math.round(delta*.6));c.close=Math.max(50,c.close+delta);c.high=Math.max(c.high,c.close);c.low=Math.min(c.low,c.close);}
   this.newsSeen.push(e);events.push(e);
  }
  // Margin check at the new prices: equity below maintenance fraction of
  // gross position value triggers a call; unmet by the next advance, the
  // broker liquidates the largest position at the open, minus friction.
  let marginCall=false;
  const gross=this.positionsValue();
  if(this.borrowed>0&&gross>0&&this.equityNow()<gross*this.maintenance){
   marginCall=true;this.marginCalls++;
   const worst=SYMBOLS.map(s=>({sym:s.sym,qty:this.book[s.sym].qty})).sort((a,b)=>b.qty*this.price(b.sym)-a.qty*this.price(a.sym))[0];
   if(worst&&worst.qty>0){const b=this.book[worst.sym],fill=Math.max(1,b.candles[this.day].open-this.slip*3),cost=worst.qty===b.qty?b.basis:Math.round(b.basis*worst.qty/b.qty),proceeds=worst.qty*fill;this.cash+=proceeds;b.qty-=worst.qty;b.basis-=cost;const repay=Math.min(this.borrowed,this.cash);this.cash-=repay;this.borrowed-=repay;this.liquidations.push({day:this.day,sym:worst.sym,q:worst.qty,fill,pnl:proceeds-cost});}
  }
  this.track();
  return {done:this.day>=this.days-1,day:this.day,events,marginCall};
 }
 reportCard(){
  const endEquity=this.equityNow(),ret=(endEquity-this.startCash)/this.startCash;
  const wins=this.trades.filter(t=>t.pnl>0).length,losses=this.trades.filter(t=>t.pnl<0).length;
  const band=this.liquidations.length?'liquidated':ret>=0.25?'distinction':ret>=0.08?'pass':ret>=0?'marginal':'underwater';
  return {schema:'blueback-broker-season-2',educationalOnly:true,fictionalMarket:true,
   startCash:this.startCash,endEquity,returnPct:Math.round(ret*10000)/100,maxDrawdown:this.maxDrawdown,
   trades:this.trades.length,wins,losses,marginCalls:this.marginCalls,liquidations:this.liquidations,
   newsSeen:this.newsSeen.map(n=>({day:n.day,headline:n.headline})),
   band,note:{distinction:'A quarter gained in a fictional season — the report still asks which trades were luck wearing the news.',pass:'Ahead, with the drawdown named below. Survival plus return is the whole curriculum.',marginal:'Roughly flat. The season’s tuition was time; the debrief lists the trades that charged it.',underwater:'Below water in play money — the cheapest tuition this market charges. The drawdown and the margin record are the syllabus.',liquidated:'The fictional broker closed a position for you. Margin is a loan secured by your own confidence; the report shows the day it collected.'}[band],
   disclaimer:'Fictional paper season for classroom use. Not investment advice, not real market data, not connected to any brokerage, casino, or real-money system.'};
 }
}
