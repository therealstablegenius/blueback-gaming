// Deterministic fictional market. All money is integer virtual cents. No broker or market-data connection.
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
