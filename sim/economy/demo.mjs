import { EconomyPilot } from './pilot.mjs';
const p = new EconomyPilot('kc-snack-demo');
const results = [];
function act(id,kind,quantity) { const r=p.execute({id,kind,quantity}); results.push(r); return r; }
act('stockout','buy',1);
for (const kind of ['procure','produce','wholesale','restock']) act(kind,kind,5);
const order=act('visitor-order','buy',2);
const retry=p.execute({id:'visitor-order',kind:'buy',quantity:2}); // same receipt, not another sale
results.push(p.execute({id:'sanitation','kind':'spendSanitation',amount:15}));
console.log(JSON.stringify({ label:'OFFLINE FICTIONAL PLAY CREDITS — no real checkout, transactions, revenue or municipal operations',
  quote:p.quote(), results, retrySameReceipt:retry===order, snapshot:p.snapshot() },null,2));
