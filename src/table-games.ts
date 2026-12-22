import {RULES,evaluate} from './slot-engine.ts';
import {PARLOR} from './parlor-list.ts';
import {isParlor,parlorStart,parlorAction,parlorView,parlorCanAct,parlorBot} from './parlor.ts';
export const GAMES=['solitaire','blackjack','tunk','pitty-pat','slots','craps','dominoes','poker','baccarat','roulette',...PARLOR] as const;
export type Game=typeof GAMES[number];
export class RuleError extends Error{}
export function rule(c:unknown,msg:string):asserts c{if(!c)throw new RuleError(msg)}
export function randomInt(n:number){rule(Number.isInteger(n)&&n>0&&n<=0x100000000,'Random range');const cutoff=Math.floor(0x100000000/n)*n,b=new Uint32Array(1);do{crypto.getRandomValues(b)}while(b[0]>=cutoff);return b[0]%n}
export function shuffle<T>(a:T[]){a=[...a];for(let i=a.length-1;i>0;i--){const j=randomInt(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
export const pack=()=>Array.from({length:52},(_,i)=>i);
export const rank=(c:number)=>c%13+1,suit=(c:number)=>Math.floor(c/13),red=(c:number)=>suit(c)===1||suit(c)===2;
const cardPoints=(c:number)=>Math.min(rank(c),10);
const points=(cards:number[])=>cards.reduce((n,c)=>n+cardPoints(c),0);
const matchRank=(a:number,b:number)=>rank(a)===rank(b);
const idx=(v:any,length:number)=>{rule(Number.isSafeInteger(v)&&v>=0&&v<length,'Invalid card or position');return v as number};
const seat=(p:number)=>1-p;
function finish(s:any,winner:number|null,message:string){s.finished=true;s.winner=winner;s.message=message}
function requireTurn(s:any,p:number){rule(!s.finished,'Game finished');rule(s.turn===p,'Wait for your turn')}
function startCards(game:Game){const stock=shuffle(pack()),hands=[stock.splice(0,5),stock.splice(0,5)],discard=[stock.pop()];const s:any={game,stock,hands,discard,turn:0,phase:'draw',melds:[],finished:false,message:'Seat 1 begins.'};if(game==='tunk'){const q=hands.map(points),win=q.map(x=>x===49||x===50);if(win[0]||win[1])finish(s,win[0]&&win[1]?null:win[0]?0:1,'Opening 49/50 point hand.')}return s}
function drawPile(s:any){if(!s.stock.length&&s.discard.length>1){const top=s.discard.pop();s.stock=shuffle(s.discard);s.discard=[top]}return s.stock.pop()}
function validMeld(cards:number[]){if(cards.length<3||cards.length>13||new Set(cards).size!==cards.length)return false;if(cards.length<=4&&cards.every(c=>rank(c)===rank(cards[0])))return true;const r=cards.map(rank).sort((a,b)=>a-b);return cards.every(c=>suit(c)===suit(cards[0]))&&r.every((n,i)=>i===0||n===r[i-1]+1)}
function tunk(s:any,p:number,a:any){requireTurn(s,p);const h=s.hands[p];if(a.type==='drop'){rule(s.phase==='draw','Drop only before drawing');const v=s.hands.map(points);finish(s,v[p]<v[seat(p)]?p:seat(p),'Drop: lowest unmatched hand wins; a tie defeats the dropper.');return}
 if(a.type==='draw'){rule(s.phase==='draw','Already drawn');rule(['stock','discard'].includes(a.source),'Choose stock or discard');const c=a.source==='discard'?s.discard.pop():drawPile(s);rule(c!==undefined,'No card available');h.push(c);s.phase='discard';s.message='Drawn. Meld or discard.';return}
 rule(s.phase==='discard','Draw first');
 if(a.type==='meld'){rule(Array.isArray(a.cards)&&a.cards.length>=3&&new Set(a.cards).size===a.cards.length&&a.cards.every((c:any)=>h.includes(c))&&validMeld(a.cards),'Choose a valid book or same-suit run');for(const c of a.cards)h.splice(h.indexOf(c),1);s.melds.push({owner:p,cards:a.cards});if(!h.length)finish(s,p,'Tunk! All cards played.');return}
 if(a.type==='layoff'){const m=s.melds[idx(a.meld,s.melds.length)],c=h[idx(a.index,h.length)];rule(validMeld([...m.cards,c]),'Card cannot extend that meld');m.cards.push(c);h.splice(a.index,1);if(!h.length)finish(s,p,'Tunk! All cards played.');return}
 if(a.type==='discard'){s.discard.push(h.splice(idx(a.index,h.length),1)[0]);if(!h.length){finish(s,p,'Tunk! All cards played.');return}s.turn=seat(p);s.phase='draw';s.message='Next player draws or drops.';return}throw new RuleError('Unknown Tunk action')}
function pitty(s:any,p:number,a:any){requireTurn(s,p);const h=s.hands[p],top=s.discard.at(-1);if(a.type==='pair'){rule(s.phase!=='finish-pair','Discard a second card first');const c=h[idx(a.index,h.length)];rule(top!==undefined&&matchRank(c,top),'Match the upcard rank');s.discard.push(h.splice(a.index,1)[0]);if(!h.length){finish(s,p,'Pitty Pat! Hand empty.');return}s.phase='finish-pair';s.message='Discard any second card.';return}
 if(a.type==='discard'){rule(s.phase==='finish-pair','Match the upcard first');s.discard.push(h.splice(idx(a.index,h.length),1)[0]);if(!h.length){finish(s,p,'Pitty Pat! Hand empty.');return}s.turn=seat(p);s.phase='draw';s.message='Match the upcard or turn a new card.';return}
 if(a.type==='turn'){
  rule(s.phase==='draw'&&!h.some((c:number)=>matchRank(c,top)),'Play an available matching rank first');
  // Recycling cannot help if every copy of every held rank is in the two hands.
  // Include the upcard because it can enter a future recycle.
  const held=new Set(s.hands.flat().map(rank));
  const playable=(card:number)=>held.has(rank(card));
  const c=s.stock.some(playable)||s.discard.some(playable)?drawPile(s):undefined;
  if(c===undefined){
   const v=s.hands.map((x:any[])=>x.length);
   finish(s,v[0]===v[1]?null:v[0]<v[1]?0:1,'No matches left. Fewest cards wins.');
   return
  }
  s.discard.push(c);
  if(h.some((x:number)=>matchRank(x,c))){s.phase='match-new';s.message='New upcard matches your hand.'}
  else{s.turn=seat(p);s.phase='draw';s.message='No match. Turn passes.'}
  return
 }
 throw new RuleError('Unknown Pitty Pat action')
}
export function blackjackValue(cards:number[]){let total=points(cards);const aces=cards.filter(c=>rank(c)===1).length;const soft=aces>0&&total+10<=21;return {total:total+(soft?10:0),soft,natural:cards.length===2&&total+(soft?10:0)===21}}
function blackjackStart(){const stock=shuffle(pack()),hands=[stock.splice(0,2),stock.splice(0,2)],dealer=stock.splice(0,2);const s:any={game:'blackjack',stock,hands,dealer,turn:0,stakes:[10,10],results:[null,null],finished:false,stood:[false,false],message:'Hit, stand or double. Dealer stands on soft 17.'};for(let p=0;p<2;p++)if(blackjackValue(hands[p]).natural)s.stood[p]=true;if(blackjackValue(dealer).natural||s.stood.every(Boolean))blackjackSettle(s);else s.turn=s.stood[0]?1:0;return s}
function blackjackSettle(s:any){while(blackjackValue(s.dealer).total<17&&!s.hands.every((h:number[])=>blackjackValue(h).total>21))s.dealer.push(s.stock.pop());const d=blackjackValue(s.dealer);s.results=s.hands.map((h:number[],p:number)=>{const v=blackjackValue(h),stake=s.stakes[p];return v.total>21?-stake:d.natural?(v.natural?0:-stake):v.natural?stake*1.5:d.total>21||v.total>d.total?stake:v.total===d.total?0:-stake});finish(s,s.results[0]===s.results[1]?null:s.results[0]>s.results[1]?0:1,'Dealer settled both hands; higher net points wins.')}
function bj(s:any,p:number,a:any){requireTurn(s,p);const h=s.hands[p];rule(['hit','stand','double'].includes(a.type),'Invalid blackjack action');if(a.type==='double'){rule(h.length===2,'Double only on first two cards');s.stakes[p]*=2;h.push(s.stock.pop());s.stood[p]=true}else if(a.type==='hit'){h.push(s.stock.pop());if(blackjackValue(h).total>=21)s.stood[p]=true}else s.stood[p]=true;if(s.stood[p]){if(s.stood[seat(p)])blackjackSettle(s);else s.turn=seat(p)}}
function klondike(deck:number[]){const d=[...deck],tableau=Array.from({length:7},(_,i)=>({cards:d.splice(0,i+1),open:1}));return {tableau,stock:d,waste:[],foundations:[[],[],[],[]],redeals:0,moves:0}}
function solitaireStart(){const deck=shuffle(pack());return {game:'solitaire',boards:[klondike(deck),klondike(deck)],finished:false,message:'Same shuffle, separate boards. First to 52 foundation cards wins.'}}
function sol(s:any,p:number,a:any){rule(!s.finished,'Game finished');const b=s.boards[p];if(a.type==='stock'){if(b.stock.length)b.waste.push(b.stock.pop());else{rule(b.waste.length>0,'Stock empty');b.stock=b.waste.reverse();b.waste=[];b.redeals++}b.moves++;return}
 rule(a.type==='move'&&typeof a.from==='string'&&typeof a.to==='string'&&a.from!==a.to,'Choose a source and destination');
 let cards:number[]=[],source:any,sourceType:string,sourceIndex=0;
 if(a.from==='waste'){rule(b.waste.length,'Waste empty');cards=[b.waste.at(-1)];source=b.waste;sourceType='pile';}
 else if(/^t[0-6]$/.test(a.from)){sourceIndex=Number(a.from[1]);source=b.tableau[sourceIndex];const start=idx(a.index,source.cards.length);rule(start>=source.cards.length-source.open,'Card face down');cards=source.cards.slice(start);sourceType='tableau';}
 else throw new RuleError('Unsupported source');
 for(let i=1;i<cards.length;i++)rule(rank(cards[i-1])===rank(cards[i])+1&&red(cards[i-1])!==red(cards[i]),'Sequence not descending alternating colors');
 if(/^f[0-3]$/.test(a.to)){const f=Number(a.to[1]),dest=b.foundations[f];rule(cards.length===1&&suit(cards[0])===f&&rank(cards[0])===dest.length+1,'Foundation must build ace to king in suit');dest.push(cards[0]);}
 else if(/^t[0-6]$/.test(a.to)){const dest=b.tableau[Number(a.to[1])],top=dest.cards.at(-1);rule(top===undefined?rank(cards[0])===13:rank(top)===rank(cards[0])+1&&red(top)!==red(cards[0]),'Tableau: alternating colors and descending rank; kings to empty');dest.cards.push(...cards);dest.open+=cards.length;}
 else throw new RuleError('Invalid destination');
 if(sourceType==='pile')source.pop();else{source.cards.splice(source.cards.length-cards.length,cards.length);source.open-=cards.length;if(source.cards.length&&source.open===0)source.open=1;}
 b.moves++;if(b.foundations.reduce((n:number,f:any[])=>n+f.length,0)===52)finish(s,p,'All 52 cards built!')}
function dominoStart(){const all=[];for(let i=0;i<=6;i++)for(let j=i;j<=6;j++)all.push([i,j]);const stock=shuffle(all),hands=[stock.splice(0,7),stock.splice(0,7)];return {game:'dominoes',stock,hands,board:[],turn:0,passes:0,finished:false,message:'Draw dominoes. Match either open end.'}}
function fits(tile:number[],ends:number[]){return !ends.length||tile.some(x=>ends.includes(x))}
function domino(s:any,p:number,a:any){requireTurn(s,p);const h=s.hands[p],ends=s.board.length?[s.board[0][0],s.board.at(-1)[1]]:[];if(a.type==='draw'){rule(!h.some((x:number[])=>fits(x,ends))&&s.stock.length,'Draw only when no playable tile');h.push(s.stock.pop());return}
 if(a.type==='pass'){rule(!s.stock.length&&!h.some((x:number[])=>fits(x,ends)),'Draw or play first');s.passes++;if(s.passes>=2){const scores=s.hands.map((x:number[][])=>x.flat().reduce((a,b)=>a+b,0));finish(s,scores[0]===scores[1]?null:scores[0]<scores[1]?0:1,'Blocked table: lowest remaining pips wins.')}else s.turn=seat(p);return}
 rule(a.type==='play'&&['left','right'].includes(a.end),'Choose a tile and side');const tile=[...h[idx(a.index,h.length)]];if(!ends.length)s.board.push(tile);else if(a.end==='left'){rule(tile.includes(ends[0]),'Tile does not fit left end');if(tile[1]!==ends[0])tile.reverse();s.board.unshift(tile)}else{rule(tile.includes(ends[1]),'Tile does not fit right end');if(tile[0]!==ends[1])tile.reverse();s.board.push(tile)}h.splice(a.index,1);s.passes=0;if(!h.length)finish(s,p,'Domino! All tiles played.');else s.turn=seat(p)}
function slotsStart(){return {game:'slots',scores:[0,0],rounds:[0,0],last:[null,null],finished:false,mode:'classic',message:'Five equal 1-point spins each; highest total award wins.'}}
function slots(s:any,p:number,a:any){rule(!s.finished&&a.type==='spin'&&s.rounds[p]<5,'Five spins per seat');const r=RULES.classic,stops=r.reelStrips.map(x=>randomInt(x.length)),grid=stops.map((v,i)=>[r.reelStrips[i][v]]);const outcome=evaluate('classic',grid,1);s.last[p]={grid,win:outcome.totalWin};s.scores[p]+=outcome.totalWin;s.rounds[p]++;if(s.rounds.every((n:number)=>n===5))finish(s,s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1,'Five spins complete. Highest award score wins.')}
export const POINTS=[4,5,6,8,9,10];
export const CRAPS_BETS=[
 {key:'pass',label:'Pass line',odds:'1:1'},{key:'dont',label:"Don't pass",odds:'1:1 (12 push)'},{key:'come',label:'Come',odds:'1:1'},{key:'dontcome',label:"Don't come",odds:'1:1 (12 push)'},{key:'odds',label:'Attached odds',odds:'True odds · 3–4–5×'},
 ...POINTS.flatMap(n=>[{key:'place'+n,label:'Place '+n,odds:n===4||n===10?'9:5':n===5||n===9?'7:5':'7:6'},{key:'buy'+n,label:'Buy '+n,odds:n===4||n===10?'2:1 less vig':n===5||n===9?'3:2 less vig':'6:5 less vig'},{key:'lay'+n,label:'Lay '+n,odds:n===4||n===10?'1:2 less vig':n===5||n===9?'2:3 less vig':'5:6 less vig'}]),
 {key:'field',label:'Field',odds:'1:1 · 2 double · 12 triple'},... [4,6,8,10].map(n=>({key:'hard'+n,label:'Hard '+n,odds:n===4||n===10?'7:1':'9:1'})),
 {key:'any7',label:'Any seven',odds:'4:1'},{key:'anycraps',label:'Any craps',odds:'7:1'},{key:'roll2',label:'Two',odds:'30:1'},{key:'roll3',label:'Three',odds:'15:1'},{key:'roll11',label:'Eleven',odds:'15:1'},{key:'roll12',label:'Twelve',odds:'30:1'},{key:'horn',label:'Horn',odds:'Equal 2/3/11/12 stakes'},{key:'ce',label:'C & E',odds:'Half any craps / half eleven'}
];
function oddsRatio(n:number,against=false){const f=n===4||n===10?[2,1]:n===5||n===9?[3,2]:[6,5];return against?[f[1],f[0]]:f}
export function crapsStart(){return {game:'craps',point:null,shooter:0,ready:[false,false],bank:[6000,6000],bets:[],nextBet:1,rolls:0,dice:null,history:[],finished:false,message:'Come-out roll. Both seats place practice bets and ready up.'}}
const contrary=(k:string)=>k==='dont'||k==='dontcome';
const contract=(k:string)=>['pass','dont','come','dontcome'].includes(k);
export function settleCraps(s:any,d1:number,d2:number){
 const total=d1+d2,point=s.point,comeOut=point===null;let settled:any[]=[];const pending:any[]=[];
 function settle(b:any,result:string,profit=0){let credit=0;if(result==='win')credit=b.stake+profit;else if(result==='push')credit=b.stake;else if(result==='keep')return pending.push(b);s.bank[b.p]+=credit;settled.push({p:b.p,kind:b.kind,result,credit,profit:credit-b.stake});}
 const resolved=new Map<number,string>();
 // First settle flat contracts so attached odds resolve against the same parent event.
 for(const b of s.bets.filter((x:any)=>contract(x.kind))){
  let result='keep';if(b.point!==null){if(total===b.point)result=contrary(b.kind)?'lose':'win';else if(total===7)result=contrary(b.kind)?'win':'lose'}
  else{if(total===7||total===11)result=contrary(b.kind)?'lose':'win';else if(total===2||total===3||total===12)result=contrary(b.kind)?(total===12?'push':'win'):'lose';else if(POINTS.includes(total))b.point=total}
  resolved.set(b.id,result);settle(b,result,result==='win'?b.stake:0)
 }
 for(const b of s.bets.filter((x:any)=>!contract(x.kind))){
  const k=b.kind,n=b.point,stake=b.stake;
  if(k==='odds'){const parent=s.bets.find((x:any)=>x.id===b.parent);if(!parent){settle(b,'push');continue}
   const out=resolved.get(parent.id);if(out==='keep'){settle(b,'keep');continue}
   // Come odds are off on come-out; don't-come odds work. Flat always settles.
   if(comeOut&&parent.kind==='come'){settle(b,'push');continue}
   const [a,c]=oddsRatio(n,contrary(parent.kind));settle(b,out||'push',out==='win'?stake*a/c:0);continue}
  if(k.startsWith('place')||k.startsWith('buy')||k.startsWith('lay')||k.startsWith('hard')){
   if(comeOut){settle(b,'keep');continue}
   if(k.startsWith('hard')){if(total===7||total===n&&d1!==d2)settle(b,'lose');else if(total===n&&d1===d2)settle(b,'win',stake*(n===4||n===10?7:9));else settle(b,'keep');continue}
   const lay=k.startsWith('lay'),buy=k.startsWith('buy');if(total===n||total===7){const win=lay?total===7:total===n;if(!win){settle(b,'lose');continue}
    let rate=oddsRatio(n,lay);if(!lay&&!buy)rate=n===4||n===10?[9,5]:n===5||n===9?[7,5]:[7,6];
    let profit=stake*rate[0]/rate[1];if(buy||lay)profit-=Math.ceil((lay?profit:stake)*.05);settle(b,'win',profit);
   }else settle(b,'keep');continue}
  let profit:number|null=null;
  if(k==='field'&&[2,3,4,9,10,11,12].includes(total))profit=stake*(total===2?2:total===12?3:1);
  if(k==='any7'&&total===7)profit=stake*4;
  if(k==='anycraps'&&[2,3,12].includes(total))profit=stake*7;
  if(k.startsWith('roll')&&total===Number(k.slice(4)))profit=stake*([2,12].includes(total)?30:15);
  if(k==='horn'&&[2,3,11,12].includes(total))profit=stake/4*([2,12].includes(total)?31:16)-stake;
  if(k==='ce'&&[2,3,11,12].includes(total))profit=stake/2*(total===11?16:8)-stake;
  settle(b,profit===null?'lose':'win',profit??0);
 }
 s.bets=pending;s.dice=[d1,d2];s.rolls++;s.history.unshift({dice:[d1,d2],total,point,settled});s.history=s.history.slice(0,12);
 if(comeOut&&POINTS.includes(total))s.point=total;else if(!comeOut&&(total===7||total===point)){s.point=null;if(total===7)s.shooter=seat(s.shooter)}
 s.ready=[false,false];s.message='Rolled '+total+(s.point?' · point '+s.point:' · come-out');
 if(s.rolls>=30){for(const b of s.bets)s.bank[b.p]+=b.stake;s.bets=[];finish(s,s.bank[0]===s.bank[1]?null:s.bank[0]>s.bank[1]?0:1,'30-roll practice session complete; unresolved stakes returned.')}
}
function craps(s:any,p:number,a:any){rule(!s.finished,'Table session finished');if(a.type==='ready'){rule(!s.ready[p],'Already ready');s.ready[p]=true;return}
 if(a.type==='unready'){rule(!s.ready.every(Boolean),'Both seats ready');s.ready[p]=false;return}
 if(a.type==='roll'){rule(s.shooter===p&&s.ready.every(Boolean),'Both players must ready; only shooter rolls');settleCraps(s,randomInt(6)+1,randomInt(6)+1);return}
 rule(!s.ready[p],'Unready to edit bets');if(a.type==='remove'){const i=s.bets.findIndex((b:any)=>b.id===a.id&&b.p===p);rule(i>=0,'Bet missing');const b=s.bets[i];rule(!contract(b.kind)||b.point===null,'Established contract cannot be cancelled');rule(!s.bets.some((x:any)=>x.parent===b.id),'Remove attached odds first');s.bank[p]+=b.stake;s.bets.splice(i,1);return}
 rule(a.type==='bet'&&CRAPS_BETS.some(x=>x.key===a.kind),'Invalid bet type');const stake=a.stake;rule(Number.isSafeInteger(stake)&&stake>=60&&stake<=600&&stake%60===0&&s.bank[p]>=stake,'Stake: 60–600 practice chips in steps of 60');rule(s.bets.length<80,'Table bet limit');const kind=a.kind;
 let point:number|null=null,parent:number|null=null;
 if(contract(kind)){rule(['pass','dont'].includes(kind)?s.point===null:s.point!==null,'That contract is unavailable in this phase');rule(!s.bets.some((b:any)=>b.p===p&&b.kind===kind&&b.point===null),'Only one pending contract per kind')}
 else if(kind==='odds'){const b=s.bets.find((x:any)=>x.id===a.parent&&x.p===p&&contract(x.kind)&&x.point!==null);rule(b,'Select established flat contract');point=b.point;parent=b.id;const cap=contrary(b.kind)?6:point===4||point===10?3:point===5||point===9?4:5;const prior=s.bets.filter((x:any)=>x.parent===b.id).reduce((n:number,x:any)=>n+x.stake,0);rule(prior+stake<=b.stake*cap,'3–4–5× odds limit')}
 else if(/^(place|buy|lay|hard)/.test(kind)){point=Number(kind.match(/\d+$/)[0])}
 s.bank[p]-=stake;s.bets.push({id:s.nextBet++,p,kind,stake,point,parent});s.message='Practice chips placed.';
}
export function newGame(game:Game):any{if(isParlor(game))return parlorStart(game);switch(game){case 'poker':case 'baccarat':case 'roulette':return duelStart(game);case 'tunk':case 'pitty-pat':return startCards(game);case 'blackjack':return blackjackStart();case 'solitaire':return solitaireStart();case 'dominoes':return dominoStart();case 'slots':return slotsStart();case 'craps':return crapsStart()}}
export function action(s:any,p:number,a:any){rule(a&&typeof a==='object'&&typeof a.type==='string','Invalid action');if(isParlor(s.game))return parlorAction(s,p,a);switch(s.game){case 'poker':case 'baccarat':case 'roulette':duel(s,p,a);break;case 'tunk':tunk(s,p,a);break;case 'pitty-pat':pitty(s,p,a);break;case 'blackjack':bj(s,p,a);break;case 'solitaire':sol(s,p,a);break;case 'dominoes':domino(s,p,a);break;case 'slots':slots(s,p,a);break;case 'craps':craps(s,p,a);break;default:throw new RuleError('Unsupported game')};return s}
export function playerView(s:any,p:number){
 if(isParlor(s.game))return parlorView(s,p);
 const {stock,hands,boards,dealer,discard,...safe}=s;
 if(s.picks){
  const reveal=s.result!==undefined;
  return {...safe,picks:reveal?s.picks:s.picks.map((v:any,i:number)=>i===p?v:null),
    locked:s.picks.map((v:any)=>v!==null),hand:hands?.[p],hands:reveal?hands:undefined};
 }
 if(s.finished&&s.game==='blackjack')return {...safe,hands,dealer};
 if(s.game==='blackjack')return {...safe,hand:hands[p],opponentCount:hands[seat(p)].length,dealer:[dealer[0],null]};
 if(s.game==='solitaire'){const b=boards[p],op=boards[seat(p)],{stock,...rest}=b;return {...safe,board:{...rest,stockCount:stock.length,tableau:b.tableau.map((t:any)=>({open:t.open,cards:t.cards.map((c:number,i:number)=>i<t.cards.length-t.open?null:c)}))},opponentFoundations:op.foundations.reduce((n:number,f:any[])=>n+f.length,0)}}
 if(hands)return {...safe,hand:hands[p],opponentCount:hands[seat(p)].length,stockCount:stock.length,upcard:discard?.at(-1)??null};
 return safe
}

// Heads-up, simultaneous commitments. Keep choices and draws private until reveal.
export function pokerScore(cards:number[]){
 const ranks=cards.map(c=>rank(c)===1?14:rank(c));
 const groups=[...new Set(ranks)].map(r=>({r,n:ranks.filter(x=>x===r).length}))
   .sort((a,b)=>b.n-a.n||b.r-a.r);
 const values=groups.map(x=>x.r), pattern=groups.map(x=>x.n).join('');
 const flush=cards.every(c=>suit(c)===suit(cards[0]));
 const wheel=values.join()==='14,5,4,3,2';
 const straight=values.length===5&&(wheel||values[0]-values[4]===4);
 const category=straight&&flush?8:pattern==='41'?7:pattern==='32'?6:flush?5:straight?4:
   pattern==='311'?3:pattern==='221'?2:pattern==='2111'?1:0;
 let score=category;
 for(let i=0;i<5;i++)score=score*15+(wheel?(i?0:5):values[i]||0);
 return score
}
export function puntoBanco(stock:number[]){
 const draw=()=>stock.pop()!,value=(c:number)=>cardPoints(c)%10;
 const total=(h:number[])=>h.reduce((n,c)=>n+value(c),0)%10;
 const player=[draw()],banker=[draw()];player.push(draw());banker.push(draw());
 const p=total(player),b=total(banker);
 if(Math.max(p,b)<8){
  if(p<=5){
   const card=draw(),v=value(card);player.push(card);
   if(b<=2||b===3&&v!==8||b===4&&v>=2&&v<=7||b===5&&v>=4&&v<=7||b===6&&(v===6||v===7))banker.push(draw());
  }else if(b<=5)banker.push(draw());
 }
 const result=total(player)===total(banker)?'tie':total(player)>total(banker)?'player':'banker';
 return {player,banker,result,totals:[total(player),total(banker)]};
}
function duelStart(game:Game){
 const stock=shuffle(pack());
 return {game,stock,hands:game==='poker'?[stock.splice(0,5),stock.splice(0,5)]:undefined,
  picks:[null,null],finished:false,message:game==='poker'?'Select up to five cards to replace, or keep your hand.':'Each seat chooses once. Correct picks score one point.'}
}
function duel(s:any,p:number,a:any){
 rule(!s.finished&&s.picks[p]===null,'Choice already locked');
 if(s.game==='poker'){
  rule(a.type==='draw'&&Array.isArray(a.indices)&&a.indices.length<=5&&new Set(a.indices).size===a.indices.length,'Invalid draw');
  for(const i of a.indices)idx(i,5);
  s.picks[p]=a.indices;
 }else{
  const options=s.game==='roulette'?['red','black','zero']:['player','banker','tie'];
  rule(a.type==='pick'&&options.includes(a.choice),'Invalid pick');s.picks[p]=a.choice;
 }
 if(s.picks.includes(null)){s.message='One seat locked. Waiting for the other player.';return}
 if(s.game==='poker'){
  s.picks.forEach((draw:number[],seat:number)=>{for(const i of draw)s.hands[seat][i]=s.stock.pop()});
  s.scores=s.hands.map(pokerScore);
  const names=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
  s.result=s.scores.map((n:number)=>names[Math.floor(n/15**5)]).join(' / ');
 }else{
  if(s.game==='roulette'){
   s.number=randomInt(37);
   s.result=!s.number?'zero':[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36].includes(s.number)?'red':'black';
  }else Object.assign(s,puntoBanco(s.stock));
  s.scores=s.picks.map((x:string)=>Number(x===s.result));
 }
 finish(s,s.scores[0]===s.scores[1]?null:s.scores[0]>s.scores[1]?0:1,(s.number===undefined?'':s.number+' · ')+s.result);
}

// ---- Solo play: the house seat --------------------------------------------
// Plays any seat by the same rules engine and reads only what that seat may
// see: its own hand or board, the upcard, the public board and melds. Plain
// deterministic policy: no Ollama or Ezmerelda in this path, and no peeking.
export const HOUSE_SEAT=1;
function findMeld(h:number[]){
 for(const r of new Set(h.map(rank))){const book=h.filter(c=>rank(c)===r);if(book.length>=3)return book.slice(0,4)}
 for(let su=0;su<4;su++){const cards=h.filter(c=>suit(c)===su).sort((a,b)=>rank(a)-rank(b));let run:number[]=[];for(const c of cards){if(run.length&&rank(c)===rank(run.at(-1)!)+1)run.push(c);else{if(run.length>=3)return run;run=[c]}}if(run.length>=3)return run}
 return null}
const highest=(h:number[])=>h.reduce((bi,c,i)=>cardPoints(c)>cardPoints(h[bi])?i:bi,0);
function solitaireMove(b:any){
 const top=(t:any)=>t.cards.at(-1),fits=(c:number,t:any)=>{const x=top(t);return x===undefined?rank(c)===13:rank(x)===rank(c)+1&&red(x)!==red(c)},toF=(c:number)=>rank(c)===b.foundations[suit(c)].length+1;
 const w=b.waste.at(-1);if(w!==undefined&&toF(w))return {type:'move',from:'waste',to:'f'+suit(w)};
 for(let i=0;i<7;i++){const t=b.tableau[i],c=top(t);if(c!==undefined&&toF(c))return {type:'move',from:'t'+i,index:t.cards.length-1,to:'f'+suit(c)}}
 for(let i=0;i<7;i++){const t=b.tableau[i];if(!t.cards.length)continue;const start=t.cards.length-t.open,c=t.cards[start];if(start===0&&rank(c)===13)continue;
  for(let j=0;j<7;j++)if(j!==i&&fits(c,b.tableau[j])&&!(rank(c)===13&&start===0))return {type:'move',from:'t'+i,index:start,to:'t'+j}}
 if(w!==undefined)for(let j=0;j<7;j++)if(fits(w,b.tableau[j]))return {type:'move',from:'waste',to:'t'+j};
 if(b.stock.length||b.waste.length)return {type:'stock'};
 return null}
export function botCanAct(s:any,p:number){
 if(s.finished)return false;
 if(isParlor(s.game))return s.game!=='bingo'&&s.game!=='trucker-bingo'&&parlorCanAct(s,p);
 switch(s.game){case 'poker':case 'baccarat':case 'roulette':return s.picks[p]===null;case 'slots':return s.rounds[p]<s.rounds[seat(p)]||s.rounds[seat(p)]===5&&s.rounds[p]<5;case 'solitaire':return true;
  case 'craps':return !s.ready[p]||s.ready.every(Boolean)&&s.shooter===p;default:return s.turn===p}}
export function botAction(s:any,p:number):any{
 if(isParlor(s.game))return parlorBot(s,p);
 switch(s.game){
 case 'tunk':{const h=s.hands[p];if(s.phase==='draw'){const top=s.discard.at(-1);if(points(h)<=5||top===undefined&&!s.stock.length)return {type:'drop'};return {type:'draw',source:top!==undefined&&h.some((c:number)=>matchRank(c,top))?'discard':'stock'}}
  const m=findMeld(h);if(m)return {type:'meld',cards:m};
  for(let mi=0;mi<s.melds.length;mi++)for(let i=0;i<h.length;i++)if(validMeld([...s.melds[mi].cards,h[i]]))return {type:'layoff',meld:mi,index:i};
  return {type:'discard',index:highest(h)}}
 case 'pitty-pat':{const h=s.hands[p],top=s.discard.at(-1);if(s.phase==='finish-pair')return {type:'discard',index:highest(h)};const i=h.findIndex((c:number)=>top!==undefined&&matchRank(c,top));return i>=0?{type:'pair',index:i}:{type:'turn'}}
 case 'blackjack':{const h=s.hands[p],v=blackjackValue(h);if(h.length===2&&!v.soft&&(v.total===10||v.total===11))return {type:'double'};return {type:v.total<17||v.soft&&v.total===17?'hit':'stand'}}
 case 'solitaire':return solitaireMove(s.boards[p]);
 case 'dominoes':{const h=s.hands[p],ends=s.board.length?[s.board[0][0],s.board.at(-1)[1]]:[];let best=-1;h.forEach((t:number[],i:number)=>{if(fits(t,ends)&&(best<0||t[0]+t[1]>h[best][0]+h[best][1]))best=i});
  if(best>=0)return {type:'play',index:best,end:!ends.length||h[best].includes(ends[0])?'left':'right'};return s.stock.length?{type:'draw'}:{type:'pass'}}
 case 'slots':return {type:'spin'};
 case 'craps':{if(s.ready.every(Boolean)&&s.shooter===p)return {type:'roll'};
  const mine=s.bets.filter((b:any)=>b.p===p);
  if(s.point===null&&!mine.some((b:any)=>b.kind==='pass'&&b.point===null)&&s.bank[p]>=60)return {type:'bet',kind:'pass',stake:60};
  const flat=mine.find((b:any)=>b.kind==='pass'&&b.point!==null&&!s.bets.some((x:any)=>x.parent===b.id));if(flat&&s.bank[p]>=60)return {type:'bet',kind:'odds',parent:flat.id,stake:60};
  return {type:'ready'}}
 case 'poker':{const h=s.hands[p];if(Math.floor(pokerScore(h)/15**5)>=4)return {type:'draw',indices:[]};const counts=h.map((c:number)=>h.filter((x:number)=>rank(x)===rank(c)).length);
  let keep=counts.map((n:number)=>n>=2);if(!keep.some(Boolean)){const hi=(c:number)=>rank(c)===1?14:rank(c);const order=[0,1,2,3,4].sort((a,b)=>hi(h[b])-hi(h[a]));keep=[0,1,2,3,4].map(i=>i===order[0]||i===order[1])}
  return {type:'draw',indices:[0,1,2,3,4].filter(i=>!keep[i])}}
 case 'baccarat':return {type:'pick',choice:randomInt(20)<9?'player':randomInt(10)<9?'banker':'tie'};
 case 'roulette':return {type:'pick',choice:randomInt(2)?'red':'black'};
 }
 return null}
// Let the house act until it is the person's move. Solitaire is a race on
// separate boards, so the house makes one move per human move there.
export function housePlay(s:any){let n=0;const limit=s.game==='solitaire'?1:400;
 while(n<limit&&botCanAct(s,HOUSE_SEAT)){const a=botAction(s,HOUSE_SEAT);if(!a)break;action(s,HOUSE_SEAT,a);n++}
 return n}
