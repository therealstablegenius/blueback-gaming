// Blueback parlor games: Spades, Bid Whist, Texas Hold'em, video poker,
// Three Card Poker, Pai Gow, Bingo and Trucker Bingo.
// Same contract as table-games.ts: two human seats (0 and 1). Four-handed
// games seat house partners at 2 and 3, who play only from their own hands.
// Practice chips and points only.
import {rule,RuleError,randomInt,shuffle,pack,rank,suit,pokerScore} from './table-games.ts';

import {PARLOR} from './parlor-list.ts';
export {PARLOR};
export type ParlorGame=typeof PARLOR[number];
export const isParlor=(g:string):g is ParlorGame=>(PARLOR as readonly string[]).includes(g);

const hi=(c:number)=>rank(c)===1?14:rank(c);
const team=(seat:number)=>seat%2;
const next4=(seat:number)=>(seat+1)%4;
function done(s:any,winner:number|null,message:string){s.finished=true;s.winner=winner;s.message=message}
const pickIdx=(v:any,n:number)=>{rule(Number.isSafeInteger(v)&&v>=0&&v<n,'Invalid card or position');return v as number};
const own=(h:number[],c:any)=>{rule(Number.isSafeInteger(c)&&h.includes(c),'That card is not in your hand');return c as number};
const sortHand=(h:number[])=>h.sort((a,b)=>suit(a)-suit(b)||hi(a)-hi(b));

// ---------- Best five of seven (Hold'em) ----------
export function bestFive(cards:number[]){let best=-1,hand:number[]=[];const n=cards.length;
 for(let a=0;a<n;a++)for(let b=a+1;b<n;b++){const five=cards.filter((_,i)=>i!==a&&i!==b);if(n===7){const sc=pokerScore(five);if(sc>best){best=sc;hand=five}}}
 if(n===5){best=pokerScore(cards);hand=cards}if(n===6)for(let a=0;a<6;a++){const five=cards.filter((_,i)=>i!==a),sc=pokerScore(five);if(sc>best){best=sc;hand=five}}
 return {score:best,hand}}
export const HAND_NAMES=['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
export const category=(score:number)=>Math.floor(score/15**5);
export const handName=(score:number)=>{const c=category(score);if(c===8&&score%15**5===14*15**4+13*15**3+12*15**2+11*15+10)return 'Royal flush';return HAND_NAMES[c]};

// =================== SPADES ===================
const SPADE=0;
function spadesDeal(s:any){const d=shuffle(pack());s.hands=[0,1,2,3].map(i=>sortHand(d.slice(i*13,i*13+13)));s.bids=[null,null,null,null];s.tricks=[0,0,0,0];s.trick=[];s.broken=false;s.phase='bid';s.turn=next4(s.dealer);s.lastTrick=null}
function spadesStart(){const s:any={game:'spades',dealer:3,scores:[0,0],bags:[0,0],handNo:1,maxHands:6,target:200,finished:false,message:'Bid how many tricks you’ll take. Your partner sits across from you.',history:[]};spadesDeal(s);advance(s);return s}
function spadesLegal(s:any,p:number){const h=s.hands[p];if(!s.trick.length){const non=h.filter((c:number)=>suit(c)!==SPADE);return s.broken||!non.length?h:non}const led=suit(s.trick[0].card),follow=h.filter((c:number)=>suit(c)===led);return follow.length?follow:h}
function trickWinner(trick:any[],power:(c:number)=>number){let best=trick[0];for(const t of trick)if(power(t.card)>power(best.card))best=t;return best.seat}
function spadesPower(trick:any[]){const led=suit(trick[0].card);return (c:number)=>suit(c)===SPADE?100+hi(c):suit(c)===led?hi(c):0}
function spadesScoreHand(s:any){const line:any={hand:s.handNo,teams:[]};for(const t of [0,1]){const seats=[t,t+2];let pts=0,taken=seats.reduce((n,x)=>n+s.tricks[x],0),contract=0;
  for(const x of seats){if(s.bids[x]===0)pts+=s.tricks[x]===0?100:-100;else contract+=s.bids[x]}
  if(contract){if(taken>=contract){const over=taken-contract;pts+=contract*10+over;s.bags[t]+=over;if(s.bags[t]>=10){pts-=100;s.bags[t]-=10}}else pts-=contract*10}
  s.scores[t]+=pts;line.teams.push({bid:seats.map(x=>s.bids[x]),taken,points:pts})}
 s.history.unshift(line)}
function spadesAct(s:any,p:number,a:any){rule(s.turn===p,'Wait for your turn');const h=s.hands[p];
 if(s.phase==='bid'){rule(a.type==='bid'&&Number.isSafeInteger(a.bid)&&a.bid>=0&&a.bid<=13,'Bid 0 (nil) to 13 tricks');s.bids[p]=a.bid;s.turn=next4(p);if(s.bids.every((b:any)=>b!==null)){s.phase='play';s.turn=next4(s.dealer);s.message='Bids are in. Spades are trump; they can’t lead until broken.'}return}
 rule(a.type==='play','Play a card');const c=own(h,a.card);rule(spadesLegal(s,p).includes(c),s.trick.length?'Follow the suit that was led':'Spades aren’t broken yet');
 h.splice(h.indexOf(c),1);s.trick.push({seat:p,card:c});if(suit(c)===SPADE)s.broken=true;
 if(s.trick.length<4){s.turn=next4(p);return}
 const w=trickWinner(s.trick,spadesPower(s.trick));s.tricks[w]++;s.lastTrick={cards:s.trick,winner:w};s.trick=[];s.turn=w;
 if(s.hands.every((x:number[])=>!x.length)){spadesScoreHand(s);const [a0,a1]=s.scores;
  if(s.handNo>=s.maxHands||Math.max(a0,a1)>=s.target){done(s,a0===a1?null:a0>a1?0:1,'Final score '+a0+' to '+a1+'.');return}
  s.handNo++;s.dealer=next4(s.dealer);spadesDeal(s);s.message='Hand '+s.handNo+'. New deal — bid again.'}}
function spadesBid(h:number[]){let n=0;for(const c of h){const r=hi(c),len=h.filter(x=>suit(x)===suit(c)).length;if(suit(c)===SPADE){if(r>=12)n+=1;}else if(r===14)n+=1;else if(r===13&&len>=2&&len<=5)n+=.7}
 n+=Math.max(0,h.filter(c=>suit(c)===SPADE).length-3);return Math.max(1,Math.min(13,Math.round(n)))}
function spadesBot(s:any,p:number){if(s.phase==='bid')return {type:'bid',bid:spadesBid(s.hands[p])};const legal=spadesLegal(s,p),low=(xs:number[])=>xs.reduce((a,b)=>hi(a)<=hi(b)&&(suit(a)!==SPADE||suit(b)===SPADE)?a:b),high=(xs:number[])=>xs.reduce((a,b)=>hi(a)>=hi(b)?a:b);
 if(!s.trick.length){const aces=legal.filter(c=>hi(c)===14&&suit(c)!==SPADE);return {type:'play',card:aces[0]??low(legal)}}
 const power=spadesPower([...s.trick,{seat:p,card:legal[0]}]),curBest=s.trick.reduce((b:any,t:any)=>power(t.card)>power(b.card)?t:b),partnerWinning=team(curBest.seat)===team(p);
 const winners=legal.filter(c=>power(c)>power(curBest.card));
 if(partnerWinning||!winners.length)return {type:'play',card:low(legal)};
 return {type:'play',card:winners.reduce((a,b)=>power(a)<=power(b)?a:b)}}

// =================== BID WHIST ===================
// 52 cards + little joker (52) and big joker (53). Twelve each, six in the kitty.
const LJ=52,BJ=53,isJoker=(c:number)=>c>=52;
function whistDeal(s:any){const d=shuffle(Array.from({length:54},(_,i)=>i));s.hands=[0,1,2,3].map(i=>whistSort(d.slice(i*12,i*12+12)));s.kitty=d.slice(48);s.bids=[null,null,null,null];s.high=null;s.trump=null;s.mode=null;s.declarer=null;s.tricks=[0,0,0,0];s.trick=[];s.phase='bid';s.turn=next4(s.dealer);s.lastTrick=null}
function whistSort(h:number[]){return h.sort((a,b)=>(isJoker(a)?9:suit(a))-(isJoker(b)?9:suit(b))||(a-b))}
function whistStart(){const s:any={game:'bid-whist',dealer:3,scores:[0,0],handNo:1,maxHands:8,target:7,finished:false,message:'Bid books over six: 3 to 7, uptown, downtown or no-trump.',history:[]};whistDeal(s);advance(s);return s}
const MODES=['down','up','none'];
const bidRank=(b:any)=>b?b.books*3+MODES.indexOf(b.mode):0;
function whistValue(s:any,c:number){if(isJoker(c))return s.mode==='none'?0:c===BJ?40:39;const r=rank(c);return s.mode==='down'?(r===1?14:15-r):hi(c)}
const whistSuit=(s:any,c:number)=>isJoker(c)?(s.mode==='none'?-1:s.trump):suit(c);
function whistLed(s:any){const first=s.trick.find((t:any)=>whistSuit(s,t.card)!==-1);return first?whistSuit(s,first.card):null}
function whistLegal(s:any,p:number){const h=s.hands[p],led=whistLed(s);if(led===null)return h;const follow=h.filter((c:number)=>whistSuit(s,c)===led);return follow.length?[...follow,...(s.mode==='none'?h.filter(isJoker):[])]:h}
function whistPower(s:any){const led=whistLed(s);return (c:number)=>{const su=whistSuit(s,c);if(su===-1)return 0;if(s.mode!=='none'&&su===s.trump)return 100+whistValue(s,c);return su===led?whistValue(s,c):0}}
function whistAct(s:any,p:number,a:any){rule(s.turn===p,'Wait for your turn');
 if(s.phase==='bid'){const dealerStuck=p===s.dealer&&!s.high;
  if(a.type==='pass'){rule(!dealerStuck,'The dealer is stuck: bid at least 3');s.bids[p]='pass'}
  else{rule(a.type==='bid'&&Number.isSafeInteger(a.books)&&a.books>=3&&a.books<=7&&MODES.includes(a.mode),'Bid 3–7 books: uptown, downtown or no-trump');const b={books:a.books,mode:a.mode};rule(bidRank(b)>bidRank(s.high),'Bid higher than '+s.high?.books+' '+s.high?.mode);s.bids[p]=b;s.high=b;s.declarer=p}
  if(p===s.dealer){s.mode=s.high.mode;s.phase='kitty';s.turn=s.declarer;s.hands[s.declarer].push(...s.kitty);whistSort(s.hands[s.declarer]);s.kitty=[];s.message='Winning bid: '+s.high.books+' '+({up:'uptown',down:'downtown',none:'no-trump'} as any)[s.mode]+'. The winner takes the kitty, discards six and names trump.'}else s.turn=next4(p);return}
 if(s.phase==='kitty'){rule(a.type==='discard'&&Array.isArray(a.cards)&&a.cards.length===6&&new Set(a.cards).size===6,'Discard exactly six cards');const h=s.hands[p];for(const c of a.cards)own(h,c);
  if(s.mode!=='none')rule(Number.isSafeInteger(a.trump)&&a.trump>=0&&a.trump<4,'Name a trump suit');for(const c of a.cards)h.splice(h.indexOf(c),1);s.trump=s.mode==='none'?null:a.trump;s.tricks[p]++;s.phase='play';s.turn=p;s.message='Play begins. The kitty counts as the declarer’s first book.';return}
 rule(a.type==='play','Play a card');const h=s.hands[p],c=own(h,a.card);rule(whistLegal(s,p).includes(c),'Follow the suit that was led');h.splice(h.indexOf(c),1);s.trick.push({seat:p,card:c});
 if(s.trick.length<4){s.turn=next4(p);return}
 const pw=whistPower(s),w=s.trick.reduce((b:any,t:any)=>pw(t.card)>pw(b.card)?t:b).seat;s.tricks[w]++;s.lastTrick={cards:s.trick,winner:w};s.trick=[];s.turn=w;
 if(s.hands.every((x:number[])=>!x.length)){const t=team(s.declarer),books=s.tricks[t]+s.tricks[t+2],need=6+s.high.books,mult=s.mode==='none'?2:1,pts=books>=need?(books-6)*mult:-s.high.books*mult;s.scores[t]+=pts;
  s.history.unshift({hand:s.handNo,declarerTeam:t,bid:s.high,books,points:pts});const [a0,a1]=s.scores;
  if(s.handNo>=s.maxHands||a0>=s.target||a1>=s.target||a0<=-s.target||a1<=-s.target){done(s,a0===a1?null:a0>a1?0:1,'Final score '+a0+' to '+a1+'.');return}
  s.handNo++;s.dealer=next4(s.dealer);whistDeal(s);s.message='Hand '+s.handNo+'. New deal — bidding opens.'}}
function whistStrength(h:number[],mode:string){let n=h.filter(isJoker).length;for(const c of h){if(isJoker(c))continue;const r=rank(c);if(mode==='up'&&(r===1||r===13))n+=r===1?1:.6;if(mode==='down'&&(r===1||r===2||r===3))n+=r===3?.6:1}return n}
function whistBot(s:any,p:number){const h=s.hands[p];
 if(s.phase==='bid'){const best=['up','down'].map(m=>({mode:m,n:whistStrength(h,m)})).sort((a,b)=>b.n-a.n)[0],books=Math.max(3,Math.min(7,Math.floor(best.n)));const b={books,mode:best.mode};
  if(best.n>=3.5&&bidRank(b)>bidRank(s.high))return {type:'bid',...b};if(p===s.dealer&&!s.high)return {type:'bid',books:3,mode:best.mode};return {type:'pass'}}
 if(s.phase==='kitty'){const counts=[0,1,2,3].map(su=>h.filter(c=>!isJoker(c)&&suit(c)===su).length),trump=counts.indexOf(Math.max(...counts)),keep=(c:number)=>isJoker(c)?99:(suit(c)===trump?50:0)+whistValue(s,c);
  const cards=[...h].sort((a,b)=>keep(a)-keep(b)).slice(0,6);return {type:'discard',cards,trump}}
 const legal=whistLegal(s,p),pw=whistPower({...s,trick:s.trick.length?s.trick:[{seat:p,card:legal[0]}]}),low=(xs:number[])=>xs.reduce((a,b)=>pw(a)<=pw(b)?a:b);
 if(!s.trick.length)return {type:'play',card:legal.reduce((a,b)=>whistValue(s,a)>=whistValue(s,b)?a:b)};
 const best=s.trick.reduce((b:any,t:any)=>pw(t.card)>pw(b.card)?t:b);if(team(best.seat)===team(p))return {type:'play',card:low(legal)};
 const wins=legal.filter(c=>pw(c)>pw(best.card));return {type:'play',card:wins.length?low(wins):low(legal)}}

// =================== TEXAS HOLD'EM (heads-up, fixed limit) ===================
function holdemDeal(s:any){if(s.chips.some((c:number)=>c<=0)||s.handNo>=s.maxHands){const [a,b]=s.chips;done(s,a===b?null:a>b?0:1,'Session over: '+a+' to '+b+' chips.');return}
 s.handNo++;s.button=1-s.button;s.stock=shuffle(pack());s.hands=[s.stock.splice(0,2),s.stock.splice(0,2)];s.board=[];s.street=0;s.pot=0;s.bets=[0,0];s.raises=1;s.acted=[false,false];s.folded=null;
 const sb=s.button,bb=1-sb,post=(p:number,n:number)=>{const x=Math.min(n,s.chips[p]);s.chips[p]-=x;s.bets[p]+=x;s.pot+=x};post(sb,10);post(bb,20);s.turn=sb;s.message='Hand '+s.handNo+'. Blinds 10/20; limit 20 before the turn, 40 after.'}
function holdemStart(){const s:any={game:'holdem',chips:[1000,1000],button:1,handNo:0,maxHands:12,finished:false,showdown:null};holdemDeal(s);return s}
const betSize=(s:any)=>s.street<2?20:40;
function holdemStreet(s:any){s.bets=[0,0];s.raises=0;s.acted=[false,false];s.street++;if(s.street===1)s.board.push(...s.stock.splice(0,3));else if(s.street<=3)s.board.push(s.stock.pop());
 if(s.street>3||s.chips.some((c:number)=>c===0)){while(s.board.length<5)s.board.push(s.stock.pop());holdemShowdown(s);return}s.turn=1-s.button}
function holdemShowdown(s:any){const sc=s.hands.map((h:number[])=>bestFive([...h,...s.board]).score),w=sc[0]===sc[1]?null:sc[0]>sc[1]?0:1;
 if(w===null){s.chips[0]+=Math.floor(s.pot/2);s.chips[1]+=Math.ceil(s.pot/2)}else s.chips[w]+=s.pot;
 s.showdown={hands:s.hands,board:s.board,names:sc.map(handName),winner:w,pot:s.pot,handNo:s.handNo};holdemDeal(s)}
function holdemAct(s:any,p:number,a:any){rule(s.turn===p,'Wait for your turn');const o=1-p,toCall=s.bets[o]-s.bets[p];
 if(a.type==='fold'){rule(toCall>0,'Nothing to call — check instead');s.chips[o]+=s.pot;s.showdown={folded:p,winner:o,pot:s.pot,handNo:s.handNo,board:s.board};holdemDeal(s);return}
 if(a.type==='check'){rule(toCall===0,'You must call, raise or fold')}
 else if(a.type==='call'){rule(toCall>0,'Nothing to call');const x=Math.min(toCall,s.chips[p]);s.chips[p]-=x;s.bets[p]+=x;s.pot+=x}
 else if(a.type==='raise'){rule(s.raises<4,'Betting is capped at four bets');const x=Math.min(toCall+betSize(s),s.chips[p]);rule(x>toCall,'Not enough chips to raise');s.chips[p]-=x;s.bets[p]+=x;s.pot+=x;s.raises++;s.acted[o]=false}
 else throw new RuleError('Fold, check, call or raise');
 s.acted[p]=true;const allIn=s.chips.some((c:number)=>c===0);if((s.acted[o]&&s.bets[0]===s.bets[1])||(allIn&&a.type==='call')){holdemStreet(s);return}s.turn=o}
function holdemBot(s:any,p:number){const h=s.hands[p],o=1-p,toCall=s.bets[o]-s.bets[p];let strength:number;
 if(!s.board.length){const [x,y]=h.map(hi).sort((a,b)=>b-a);strength=x===y?2+x/14:(x>=12||x+y>=22)?1.4:suit(h[0])===suit(h[1])&&x-y<=2?1.1:x>=10?.9:.4}
 else{const sc=bestFive([...h,...s.board]).score,c=category(sc);strength=c>=2?2+c/4:c===1?1.3:.4}
 if(strength>=2&&s.raises<4)return {type:'raise'};if(toCall===0)return {type:'check'};if(strength>=1||toCall<=10)return {type:'call'};return {type:'fold'}}

// =================== VIDEO POKER (Jacks or Better 9/6) ===================
export const PAYTABLE:[string,number][]=[['Royal flush',800],['Straight flush',50],['Four of a kind',25],['Full house',9],['Flush',6],['Straight',4],['Three of a kind',3],['Two pair',2],['Jacks or better',1]];
export function jacksPay(cards:number[]){const sc=pokerScore(cards),c=category(sc),name=handName(sc);if(name==='Royal flush')return {name,pay:800};
 if(c===1){const pair=[...new Set(cards.map(hi))].find(r=>cards.filter(x=>hi(x)===r).length===2)!;return pair>=11?{name:'Jacks or better',pay:1}:{name:'Low pair',pay:0}}
 const row=PAYTABLE.find(x=>x[0]===name);return {name,pay:row?row[1]:0}}
function vpStart(){return {game:'video-poker',machines:[0,1].map(()=>({stock:[],hand:[],phase:'deal',credits:200,played:0,last:null})),rounds:10,finished:false,message:'Ten hands each at 5 credits a hand. Hold, then draw. Most credits wins.'}}
function vpAct(s:any,p:number,a:any){const m=s.machines[p];
 if(a.type==='deal'){rule(m.phase==='deal'&&m.played<s.rounds,'Ten hands per seat');m.credits-=5;m.stock=shuffle(pack());m.hand=m.stock.splice(0,5);m.phase='draw';return}
 rule(a.type==='draw'&&m.phase==='draw'&&Array.isArray(a.hold)&&a.hold.length<=5&&new Set(a.hold).size===a.hold.length,'Choose cards to hold, then draw');for(const i of a.hold)pickIdx(i,5);
 for(let i=0;i<5;i++)if(!a.hold.includes(i))m.hand[i]=m.stock.pop();const r=jacksPay(m.hand),win=r.pay*5;m.credits+=win;m.last={hand:[...m.hand],name:r.name,win};m.played++;m.phase='deal';m.stock=[];
 if(s.machines.every((x:any)=>x.played>=s.rounds&&x.phase==='deal')){const [a0,a1]=s.machines.map((x:any)=>x.credits);done(s,a0===a1?null:a0>a1?0:1,'Ten hands each: '+a0+' to '+a1+' credits.')}}
export function vpHold(h:number[]){const made=jacksPay(h);if(made.pay>=3&&made.name!=='Three of a kind'||made.name==='Royal flush')return [0,1,2,3,4];
 const by=(f:(c:number)=>number)=>{const g=new Map<number,number[]>();h.forEach((c,i)=>{const k=f(c);g.set(k,[...(g.get(k)||[]),i])});return [...g.values()]};
 const ranks=by(hi).filter(x=>x.length>=2);if(ranks.length)return ranks.flat();
 const flush=by(suit).find(x=>x.length===4);if(flush)return flush;
 const high=h.map((c,i)=>[c,i]).filter(([c])=>hi(c)>=11).map(([,i])=>i).slice(0,2);return high}
function vpBot(s:any,p:number){const m=s.machines[p];return m.phase==='deal'?{type:'deal'}:{type:'draw',hold:vpHold(m.hand)}}

// =================== THREE CARD POKER ===================
export function threeScore(h:number[]){const r=h.map(hi).sort((a,b)=>b-a),flush=h.every(c=>suit(c)===suit(h[0])),wheel=r.join()==='14,3,2',straight=wheel||(r[0]-r[2]===2&&new Set(r).size===3),trips=new Set(r).size===1,pair=new Set(r).size===2;
 const cat=straight&&flush?5:trips?4:straight?3:flush?2:pair?1:0;const v=wheel?[3,2,1]:pair?[r[0]===r[1]?r[0]:r[1],r[0]===r[1]?r[2]:r[0],0]:r;return cat*15**3+v[0]*225+v[1]*15+v[2]}
export const THREE_NAMES=['High card','Pair','Flush','Straight','Three of a kind','Straight flush'];
function tcDeal(s:any){if(s.round>=s.rounds||s.chips.some((c:number)=>c<20)){const [a,b]=s.chips;done(s,a===b?null:a>b?0:1,'Ten hands: '+a+' to '+b+' chips.');return}s.round++;s.stock=shuffle(pack());s.hands=[s.stock.splice(0,3),s.stock.splice(0,3)];s.dealer=s.stock.splice(0,3);s.decisions=[null,null];for(const p of [0,1])s.chips[p]-=10}
function tcStart(){const s:any={game:'three-card',chips:[500,500],round:0,rounds:10,finished:false,last:null,message:'Ante 10 is in. Play (another 10) or fold. Dealer needs queen-high to qualify.'};tcDeal(s);return s}
function tcAct(s:any,p:number,a:any){rule(s.decisions[p]===null,'Decision already made');rule(['play','fold'].includes(a.type),'Play or fold');if(a.type==='play'){rule(s.chips[p]>=10,'Not enough chips');s.chips[p]-=10}s.decisions[p]=a.type;
 if(s.decisions.includes(null))return;const d=threeScore(s.dealer),qualifies=d>=12*225,res:any[]=[];
 for(const q of [0,1]){const mine=threeScore(s.hands[q]),cat=Math.floor(mine/15**3);let back=0;
  // Ante 10 and Play 10. Dealer short of queen-high: ante pays 1:1, play pushes. Ante bonus: straight 1:1, trips 4:1, straight flush 5:1.
  if(s.decisions[q]==='play'){back=!qualifies?30:mine>d?40:mine===d?20:0;back+=cat===5?50:cat===4?40:cat===3?10:0}
  s.chips[q]+=back;res.push({hand:s.hands[q],name:THREE_NAMES[cat],decision:s.decisions[q],net:back-(s.decisions[q]==='play'?20:10)})}
 s.last={dealer:s.dealer,dealerName:THREE_NAMES[Math.floor(d/15**3)],qualifies,results:res,round:s.round};tcDeal(s)}
function tcBot(s:any,p:number){const sc=threeScore(s.hands[p]);return {type:sc>=12*225+6*15+4?'play':'fold'}}

// =================== PAI GOW POKER (52 cards, no joker) ===================
export function twoScore(h:number[]){const [a,b]=h.map(hi).sort((x,y)=>y-x);return a===b?1000+a:a*15+b}
function lowOk(high:number[],low:number[]){const hs=pokerScore(high),cat=category(hs),ls=twoScore(low);if(ls>=1000){const lp=ls-1000;if(cat>=2)return true;if(cat===1){const pr=[...new Set(high.map(hi))].find(r=>high.filter(x=>hi(x)===r).length===2)!;return pr>=lp}return false}
 if(cat>=1)return true;const hr=high.map(hi).sort((x,y)=>y-x),lr=low.map(hi).sort((x,y)=>y-x);return hr[0]>lr[0]||hr[0]===lr[0]&&hr[1]>=lr[1]}
export function houseWay(h:number[]){let best:any=null;for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){const low=[h[i],h[j]],high=h.filter((_,k)=>k!==i&&k!==j);if(!lowOk(high,low))continue;
  const ls=twoScore(low),val=category(pokerScore(high))*3+(ls>=1000?3+(ls-1000)/14:Math.floor(ls/15)/14);if(!best||val>best.val)best={val,low:[i,j]}}return best.low as number[]}
function pgSplit(h:number[],low:number[]){return {low:low.map(i=>h[i]),high:h.filter((_,k)=>!low.includes(k))}}
function pgDeal(s:any){if(s.round>=s.rounds||s.chips.some((c:number)=>c<20)){const [a,b]=s.chips;done(s,a===b?null:a>b?0:1,'Eight hands: '+a+' to '+b+' chips.');return}s.round++;s.stock=shuffle(pack());s.hands=[s.stock.splice(0,7).sort((a,b)=>hi(b)-hi(a)),s.stock.splice(0,7).sort((a,b)=>hi(b)-hi(a))];s.dealer=s.stock.splice(0,7);s.sets=[null,null]}
function pgStart(){const s:any={game:'pai-gow',chips:[500,500],round:0,rounds:8,finished:false,last:null,message:'Set two cards for your low hand. Your five-card hand must beat it. Win both to win; split is a push.'};pgDeal(s);return s}
function pgAct(s:any,p:number,a:any){rule(s.sets[p]===null,'Hand already set');rule(a.type==='set'&&Array.isArray(a.low)&&a.low.length===2&&a.low[0]!==a.low[1],'Choose two cards for the low hand');for(const i of a.low)pickIdx(i,7);
 const sp=pgSplit(s.hands[p],a.low);rule(lowOk(sp.high,sp.low),'Foul: your five-card hand must outrank your two-card hand');s.sets[p]=a.low;if(s.sets.includes(null))return;
 const ds=pgSplit(s.dealer,houseWay(s.dealer)),res:any[]=[];for(const q of [0,1]){const m=pgSplit(s.hands[q],s.sets[q]),wh=pokerScore(m.high)>pokerScore(ds.high),wl=twoScore(m.low)>twoScore(ds.low),net=wh&&wl?19:!wh&&!wl?-20:0;s.chips[q]+=net;res.push({high:m.high,low:m.low,highName:handName(pokerScore(m.high)),net})}
 s.last={dealerHigh:ds.high,dealerLow:ds.low,dealerName:handName(pokerScore(ds.high)),results:res,round:s.round};pgDeal(s)}
function pgBot(s:any,p:number){return {type:'set',low:houseWay(s.hands[p])}}

// =================== BINGO ===================
export const BINGO_LETTERS='BINGO';
function bingoCard(){const cols=[0,1,2,3,4].map(c=>shuffle(Array.from({length:15},(_,i)=>c*15+i+1)).slice(0,5));const grid:number[]=[];for(let r=0;r<5;r++)for(let c=0;c<5;c++)grid.push(r===2&&c===2?0:cols[c][r]);return grid}
const LINES=[...[0,1,2,3,4].map(r=>[0,1,2,3,4].map(c=>r*5+c)),...[0,1,2,3,4].map(c=>[0,1,2,3,4].map(r=>r*5+c)),[0,6,12,18,24],[4,8,12,16,20]];
export function hasLine(marked:boolean[]){return LINES.find(l=>l.every(i=>marked[i]))||null}
function bingoStart(game:'bingo'|'trucker-bingo'){const trucker=game==='trucker-bingo';const s:any={game,stock:shuffle(trucker?Array.from({length:ROAD.length},(_,i)=>i+1):Array.from({length:75},(_,i)=>i+1)),called:[],cards:trucker?[truckerCard(),truckerCard()]:[bingoCard(),bingoCard()],caller:0,finished:false,
  message:trucker?'Roll out. Each call is something you see on the road; five in a row wins.':'Call the balls. Five in a row — across, down or diagonal — wins.'};
 s.marked=s.cards.map((c:number[])=>c.map(x=>x===0));return s}
function truckerCard(){const items=shuffle(Array.from({length:ROAD.length},(_,i)=>i+1)).slice(0,24);items.splice(12,0,0);return items}
function bingoAct(s:any,p:number,a:any){rule(a.type==='call','Call the next one');const n=s.stock.pop();rule(n!==undefined,'Out of calls');s.called.push(n);s.lastCaller=p;
 s.cards.forEach((c:number[],q:number)=>c.forEach((x,i)=>{if(x===n)s.marked[q][i]=true}));
 const lines=s.marked.map((m:boolean[])=>hasLine(m));if(lines[0]||lines[1]){s.lines=lines;done(s,lines[0]&&lines[1]?null:lines[0]?0:1,lines[0]&&lines[1]?'Double bingo — a tie!':'BINGO!');return}
 if(!s.stock.length)done(s,null,'Every call is out and no line was made.')}

// Road calls for Trucker Bingo. Each one teaches a true fact about trucking.
export const ROAD:[string,string][]=[
 ['Weigh station','Most trucks on the interstate can weigh no more than 80,000 pounds loaded; weigh stations check it.'],
 ['30-minute break','A driver must take a 30-minute break after 8 hours of driving.'],
 ['11-hour rule','After 10 hours off duty, a driver may drive up to 11 hours.'],
 ['14-hour window','Driving has to stop 14 hours after a driver comes on duty, breaks or not.'],
 ['ELD','Electronic logging devices record a driver’s hours; most interstate drivers have needed one since December 2017.'],
 ['Runaway truck ramp','A gravel escape lane that stops a truck whose brakes fail on a steep downgrade.'],
 ['Jake brake','An engine brake that slows a diesel by releasing compressed air; some towns ban it for the noise.'],
 ['CB channel 19','Channel 19 is the traditional trucker channel on CB radio.'],
 ['10-4','On the CB, “10-4” means message received.'],
 ['Diesel pump','Diesel engines ignite fuel with the heat of compressed air, not with spark plugs.'],
 ['Pre-trip inspection','Drivers inspect brakes, tires, lights and the coupling before every trip.'],
 ['Air brakes','Big rigs stop with air brakes; drivers check the air pressure before rolling.'],
 ['Fifth wheel','The coupling plate on the tractor that locks onto the trailer’s kingpin.'],
 ['Kingpin','The steel pin under the trailer that locks into the fifth wheel.'],
 ['18 wheeler','A tractor with a standard trailer rolls on 18 wheels.'],
 ['Reefer','A refrigerated trailer that keeps food and medicine cold.'],
 ['Flatbed','An open trailer; every load has to be strapped or chained down.'],
 ['Tanker','Liquid sloshes in a tanker, so drivers brake and turn smoothly.'],
 ['Hazmat placard','Diamond-shaped signs show which class of hazardous material is on board.'],
 ['13 ft 6 in','A standard semi trailer stands about 13 feet 6 inches tall — watch the bridge signs.'],
 ['Black ice','Bridges freeze first because cold air hits them from above and below.'],
 ['Chain law','Some mountain states require tire chains on trucks in snow.'],
 ['No-zone','If you can’t see a truck driver in their mirror, the driver can’t see you.'],
 ['Wide right turn','Trucks swing left before a right turn; never squeeze in on their right.'],
 ['Deadhead','Driving with an empty trailer, earning no freight pay for those miles.'],
 ['Bobtail','Driving the tractor with no trailer attached.'],
 ['Bill of lading','The shipping paper that lists exactly what freight is on the truck.'],
 ['Load board','Where carriers and owner-operators find freight to haul.'],
 ['Owner-operator','A driver who owns the truck and runs their own trucking business.'],
 ['CDL Class A','The license a driver needs to haul a tractor-trailer.'],
 ['I-70','Even-numbered interstates like I-70 run east–west; I-70 runs through Kansas City.'],
 ['I-35','Odd-numbered interstates like I-35 run north–south; I-35 runs through Kansas City too.'],
 ['Mile marker','On interstates, mile markers usually count up from the state’s south or west border.'],
 ['Work zone','Many states raise fines for speeding in work zones.'],
 ['Rumble strip','Grooves on the shoulder that buzz to wake up a drifting driver.'],
 ['Mud flaps','They keep rocks and spray off the cars behind.'],
 ['Truck stop','Fuel, food, showers and parking — a driver’s home on the road.'],
 ['Dispatch','The dispatcher plans loads and routes and keeps drivers moving.'],
 ['Double clutch','A shifting technique for transmissions without synchronizers.'],
 ['Sleeper berth','The bed behind the cab where drivers take their 10 hours off.']
];

// =================== shared plumbing ===================
export function parlorStart(game:ParlorGame){switch(game){case 'spades':return spadesStart();case 'bid-whist':return whistStart();case 'holdem':return holdemStart();case 'video-poker':return vpStart();case 'three-card':return tcStart();case 'pai-gow':return pgStart();case 'bingo':case 'trucker-bingo':return bingoStart(game)}}
function botFor(s:any,p:number):any{switch(s.game){case 'spades':return spadesBot(s,p);case 'bid-whist':return whistBot(s,p);case 'holdem':return holdemBot(s,p);case 'video-poker':return vpBot(s,p);case 'three-card':return tcBot(s,p);case 'pai-gow':return pgBot(s,p);case 'bingo':case 'trucker-bingo':return {type:'call'}}}
function rawAct(s:any,p:number,a:any){switch(s.game){case 'spades':return spadesAct(s,p,a);case 'bid-whist':return whistAct(s,p,a);case 'holdem':return holdemAct(s,p,a);case 'video-poker':return vpAct(s,p,a);case 'three-card':return tcAct(s,p,a);case 'pai-gow':return pgAct(s,p,a);case 'bingo':case 'trucker-bingo':return bingoAct(s,p,a)}}
// House partners at seats 2 and 3 always play themselves.
function advance(s:any){let n=0;while(!s.finished&&s.turn>=2&&n++<200)rawAct(s,s.turn,botFor(s,s.turn))}
export function parlorAction(s:any,p:number,a:any){rule(!s.finished,'Game finished');rule(p===0||p===1,'Seat');rawAct(s,p,a);advance(s);return s}
export function parlorCanAct(s:any,p:number){if(s.finished)return false;switch(s.game){case 'video-poker':{const m=s.machines[p],o=s.machines[1-p];return m.played<s.rounds&&(m.phase==='draw'||m.played<=o.played)}
 case 'three-card':return s.decisions[p]===null;case 'pai-gow':return s.sets[p]===null;case 'bingo':case 'trucker-bingo':return true;default:return s.turn===p}}
export const parlorBot=botFor;
/** What one seat may see. Decks, the kitty and other hands stay hidden; the house partner's hand too. */
export function parlorView(s:any,p:number){const {stock,hands,dealer,kitty,machines,...safe}=s;const v:any={...safe,legal:parlorLegal(s,p)};
 switch(s.game){
 case 'spades':case 'bid-whist':v.hand=hands[p];v.counts=hands.map((h:number[])=>h.length);v.dealerSeat=dealer;break;
 case 'holdem':v.hand=hands?.[p];break;
 case 'video-poker':v.machine={...machines[p],stock:undefined};v.opponent={credits:machines[1-p].credits,played:machines[1-p].played,last:machines[1-p].last};break;
 case 'three-card':v.hand=hands?.[p];break;
 case 'pai-gow':v.hand=hands?.[p];break;
 }
 if(s.game==='bingo'||s.game==='trucker-bingo'){v.card=s.cards[p];v.marks=s.marked[p];v.opponentMarks=s.marked[1-p].filter(Boolean).length;delete v.cards;delete v.marked;v.road=s.game==='trucker-bingo'?ROAD:undefined}
 return v}
/** A short list of legal moves for the seat, most useful first. The page uses it for buttons; tests use it to play. */
export function parlorLegal(s:any,p:number):any[]{if(s.finished||!parlorCanAct(s,p))return [];switch(s.game){
 case 'spades':return s.phase==='bid'?[{type:'bid',bid:spadesBid(s.hands[p])}]:spadesLegal(s,p).map((card:number)=>({type:'play',card}));
 case 'bid-whist':{if(s.phase==='play')return whistLegal(s,p).map((card:number)=>({type:'play',card}));return [whistBot(s,p)]}
 case 'holdem':{const toCall=s.bets[1-p]-s.bets[p];return toCall>0?[{type:'call'},{type:'fold'},...(s.raises<4?[{type:'raise'}]:[])]:[{type:'check'},...(s.raises<4?[{type:'raise'}]:[])]}
 default:return [botFor(s,p)]}}
