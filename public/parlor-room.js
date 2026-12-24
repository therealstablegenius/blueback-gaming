'use strict';
// Parlor tables: Spades, Bid Whist, Hold'em, video poker, Three Card Poker,
// Pai Gow, Bingo and Trucker Bingo. room.js hands each render a context with
// its own helpers so every table keeps the same look.
(()=>{
const SUITS=['♠','♥','♦','♣'],SUIT_NAMES=['spades','hearts','diamonds','clubs'],RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const cardName=c=>c===53?'Big joker':c===52?'Little joker':RANKS[c%13]+SUITS[Math.floor(c/13)];

// Howard, the Oracle, was sent to teach you a lesson. One per table; the games themselves are unchanged.
const LESSONS={
 blackjack:'Basic strategy is math, not a hunch. Standing on a hard 12 to 16 against a dealer 7 or higher loses more often than hitting. Know the numbers before you trust your gut.',
 poker:'In five-card draw, the cards you throw away tell the table something. Drawing one card says straight or flush; drawing three says one pair. Information is power.',
 baccarat:'Banker wins a little more often than Player because of the drawing rules, which is why real casinos take 5% from Banker wins. The tie pays big because it almost never happens.',
 roulette:'There are 18 red, 18 black and 1 green zero. That one zero is the house edge: 1 in 37, about 2.7%, on every spin, forever.',
 slots:'RTP, return to player, is the share of every coin a machine pays back over millions of spins. A 97.5% machine keeps 2.5 cents of each dollar in the long run.',
 solitaire:'Free the face-down cards first. A move that turns a card over is worth more than a move that only looks good. Open your options before you spend them.',
 tunk:'Tunk rewards knowing your count. Dropping early with a low hand is a calculated risk: you bet that your total is lower than everyone else’s.',
 'pitty-pat':'Pitty Pat is pattern matching. Track which ranks have already been paired, and you know what’s still out there.',
 craps:'The odds bet behind the pass line pays true odds, so the house has no edge on it at all. The best bet on the table is the one with no advertising.',
 dominoes:'A double-six set has 28 tiles and every number appears eight times. Count what’s been played and you know what your opponent is holding.',
 spades:'Spades is a contract. You and your partner promise a number of tricks and get paid for keeping your word. Overtricks pile up as bags, and ten bags costs 100 points. Bid honest.',
 'bid-whist':'Bid Whist teaches reading a hand. Uptown, high cards win; downtown, low cards win. The same twelve cards can be strong or weak depending on the direction you call.',
 holdem:'In hold’em, pot odds decide a call. If calling 20 chips could win a pot of 100, you need to win more than one time in six to come out ahead.',
 'video-poker':'In 9/6 Jacks or Better, perfect play returns about 99.5%. The pay table is the game: an 8/5 machine looks the same and returns about 97.3%.',
 'three-card':'A simple rule plays Three Card Poker well: play queen-six-four or better, fold anything worse. The dealer has to show queen-high to qualify.',
 'pai-gow':'Pai Gow is mostly pushes. Splitting your strength across two hands is a lesson in balance: a monster five-card hand can still lose if your two-card hand is weak.',
 bingo:'Every number has a story. Watch the calls: primes, even numbers, multiples of five. Bingo is luck, but numbers are everywhere.',
 'trucker-bingo':'Everything you see from the road has a reason: weigh stations, runaway ramps, hours-of-service rules. Every call on this card is a true lesson from the people who keep America’s freight moving.'
};
const RULES={
 spades:'Four players, two partnerships; your partner sits across. Everyone bids the tricks they expect to take (0 is nil). Follow suit if you can; spades are trump and can’t be led until one has been played. Making a contract scores 10 per trick bid plus 1 per overtrick (a bag); ten bags cost 100. Missing scores minus 10 per trick bid. Nil scores +100 if you take no tricks, -100 if you do. First partnership to 200, or the leader after six hands, wins.',
 'bid-whist':'Four players, two partnerships, 54 cards with the big and little jokers. Twelve cards each; six go to the kitty. One round of bidding, 3 to 7 books over six, uptown (high cards win), downtown (low cards win) or no-trump. The dealer is stuck with 3 if everyone passes. The winner takes the kitty, discards six (that counts as their first book) and names trump. Jokers are the top trumps; in no-trump they can’t win. Make the bid to score books over six; miss and lose the bid. No-trump counts double. First to 7 wins.',
 holdem:'Heads-up limit Texas Hold’em with 1,000 practice chips each. Blinds 10/20; bets are 20 before the turn and 40 on the turn and river, capped at four bets a round. Make the best five cards from your two and the five on the board. Twelve hands, or until someone is out.',
 'video-poker':'Jacks or Better with the full-pay 9/6 table, 5 credits a hand. Deal, choose the cards to hold, then draw once. Pays per 5 credits: royal flush 4,000, straight flush 250, four of a kind 125, full house 45, flush 30, straight 20, three of a kind 15, two pair 10, jacks or better 5. Ten hands each; most credits wins.',
 'three-card':'Ante 10 is placed for you. See three cards, then play (10 more) or fold. The dealer qualifies with queen-high or better. Dealer doesn’t qualify: ante pays 1:1 and play pushes. Dealer qualifies: beat the dealer and both pay 1:1. Ante bonus when you play: straight 1:1, three of a kind 4:1, straight flush 5:1. In three-card poker, a straight beats a flush.',
 'pai-gow':'Seven cards. Set a five-card high hand and a two-card low hand; the high hand must outrank the low hand. Beat the dealer’s high and low to win (20 chips less the usual 5% commission); win one and lose one to push; lose both to lose. Identical hands go to the dealer. The dealer sets the house way. Played with 52 cards and no joker.',
 bingo:'75-ball bingo with a free center square. Call the balls; every number on your card is marked for you. Five in a row across, down or on a diagonal wins. Play solo against Ezmerelda’s card, or invite a second player.',
 'trucker-bingo':'Trucker Bingo from Truck It Up. Each call is something you see on the road, and it comes with a true trucking lesson. Your card is marked for you; five in a row wins. Free center: Truck It Up.'
};
const DESC={
 spades:['MIDNIGHT SPADES','You and your partner against the table. Bid it, then make it.','card-art'],
 'bid-whist':['THE WHIST PARLOR','Uptown, downtown or no-trump. Take the kitty and run the table.','card-art'],
 holdem:['THE HOLD’EM ROOM','Heads-up limit Texas Hold’em. Two cards yours, five shared.','card-art'],
 'video-poker':['JACKS OR BETTER','Full-pay 9/6 video poker. Hold, draw, get paid.','slot-art'],
 'three-card':['THREE CARD SALON','Play or fold against the dealer’s three cards.','card-art'],
 'pai-gow':['PAI GOW PARLOR','Seven cards, two hands. Beat the dealer at both.','card-art'],
 bingo:['THE BINGO HALL','75-ball bingo. Five in a row wins.','craps-art'],
 'trucker-bingo':['TRUCKER BINGO','Truck It Up’s road bingo. Learn the road while you play.','domino-art']
};
const NAMES={spades:'Spades','bid-whist':'Bid Whist',holdem:'Texas Hold’em','video-poker':'Video poker','three-card':'Three Card Poker','pai-gow':'Pai Gow Poker',bingo:'Bingo','trucker-bingo':'Trucker Bingo'};
if(window.BB)Object.assign(BB.names,NAMES);

function factsOf(n){const f=[];let m=n;for(let d=2;d*d<=m;d++)while(m%d===0){f.push(d);m/=d}if(m>1)f.push(m);
 if(n===1)return '1 is neither prime nor composite.';if(f.length===1)return n+' is prime: only 1 and '+n+' divide it.';return n+' = '+f.join(' × ')+(Math.sqrt(n)%1===0?', a perfect square.':n%2?', an odd number.':', an even number.')}

function bingoStatus(s,p){
 const trucker=s.game==='trucker-bingo',last=s.called.at(-1);
 if(last===undefined)return 'Ready to call. Free center marked. The table marks matches automatically.';
 const label=trucker?s.road[last-1][0]:'BINGO'[Math.floor((last-1)/15)]+'-'+last;
 return 'Call '+s.called.length+': '+label+'. '+(s.card.includes(last)?'Marked on your card.':'Not on your card.')+' '+s.marks.filter(Boolean).length+' of 25 marked.';
}
function render(x){const {s,p,area,ctrl,add,el,group,cards,card,score,button,send,selection,toggle,active,OPP,room}=x,g=s.game,legal=s.legal||[],my=legal.length>0;
 if(g==='spades'||g==='bid-whist'){
  const seatName=q=>q===p?'You':q===(p+2)%4?'Your partner':q<2?(room.solo?'Ezmerelda':'Opponent'):(room.solo?'Ezmerelda’s partner':'Opponent’s partner');
  const myTeam=p%2,their=1-myTeam;
  area.append(score([['Your team',s.scores[myTeam]],['Their team',s.scores[their]],['Hand',s.handNo+' of '+s.maxHands],...(g==='spades'?[['Bags',s.bags[myTeam]+' / '+s.bags[their]]]:[['Bid',s.high?s.high.books+' '+({up:'uptown',down:'downtown',none:'no-trump'})[s.high.mode]:'—']])]));
  if(g==='bid-whist'&&s.trump!==null&&s.trump!==undefined)area.append(el('p','Trump: '+SUITS[s.trump]+' '+SUIT_NAMES[s.trump]+(s.mode==='down'?' · downtown, low cards win':' · uptown'),'hand-label'));
  const table=document.createElement('div');table.className='trick-table';
  for(const [q,pos] of [[(p+2)%4,'north'],[(p+3)%4,'west'],[(p+1)%4,'east'],[p,'south']]){const spot=document.createElement('div');spot.className='trick-spot '+pos+(s.turn===q&&!s.finished?' to-play':'');const t=s.trick.find(t=>t.seat===q);
   const bid=s.bids[q];spot.append(el('small',seatName(q)+(g==='spades'&&bid!==null&&bid!==undefined?' · bid '+(bid===0?'nil':bid):'')+(s.phase==='play'?' · '+s.tricks[q]+' won':'')),t?card(t.card):el('span',s.turn===q&&!s.finished?'…':'','trick-empty'));table.append(spot)}
  area.append(table);
  if(s.lastTrick&&!s.trick.length)area.append(el('p','Last trick went to '+seatName(s.lastTrick.winner).toLowerCase()+': '+s.lastTrick.cards.map(t=>cardName(t.card)).join(' · '),'small-info'));
  const playable=new Set(legal.filter(a=>a.type==='play').map(a=>a.card));
  if(s.phase==='kitty'&&my){area.append(group('Your hand · choose six to discard',[cards(s.hand,i=>toggle(i,true))]));
   if(s.mode!=='none'){const sel=document.createElement('select');sel.setAttribute('aria-label','Trump suit');SUITS.forEach((su,i)=>sel.add(new Option(su+' '+SUIT_NAMES[i],String(i))));sel.value=String(legal[0]?.trump??0);ctrl.append(sel);
    ctrl.append(button('Discard six · name trump',()=>send({type:'discard',cards:selection.map(i=>s.hand[i]),trump:Number(sel.value)}),!active||selection.length!==6,'gold-button'))}
   else ctrl.append(button('Discard six',()=>send({type:'discard',cards:selection.map(i=>s.hand[i])}),!active||selection.length!==6,'gold-button'));
   ctrl.append(button('Let the Oracle choose',()=>send(legal[0]),!active));return}
  const restricted=s.phase==='play'&&my&&s.hand.some(c=>!playable.has(c));
  const handPanel=group(restricted?'Your hand · choose an available card':'Your hand',[cards(s.hand,s.phase==='play'&&my?(i,c)=>{if(playable.has(c))send({type:'play',card:c})}:null)]);
  area.append(handPanel);
  handPanel.querySelectorAll('.playing-card').forEach((b,i)=>{
   if(s.phase==='play'&&my&&!playable.has(s.hand[i])){
    b.classList.add('muted-card');
    b.disabled=true; // A muted, ineligible card must not be a keyboard or touch action.
   }
  });
  if(s.phase==='bid'&&my){
   if(g==='spades'){const sel=document.createElement('select');sel.setAttribute('aria-label','Your bid');for(let n=0;n<=13;n++)sel.add(new Option(n===0?'Nil (0)':String(n),String(n)));sel.value=String(legal[0]?.bid??3);ctrl.append(sel,button('Bid',()=>send({type:'bid',bid:Number(sel.value)}),!active,'gold-button'))}
   else{const books=document.createElement('select'),mode=document.createElement('select');books.setAttribute('aria-label','Books');mode.setAttribute('aria-label','Direction');for(let n=3;n<=7;n++)books.add(new Option(n+' books',String(n)));for(const [v,l] of [['up','Uptown'],['down','Downtown'],['none','No-trump']])mode.add(new Option(l,v));
    const stuck=s.dealerSeat===p&&!s.high;ctrl.append(books,mode,button('Bid',()=>send({type:'bid',books:Number(books.value),mode:mode.value}),!active,'gold-button'),button('Pass',()=>send({type:'pass'}),!active||stuck));if(stuck)x.message('Everyone passed. As dealer, you’re stuck: bid at least 3.')}
  }
  if(s.history?.length){const h=s.history[0];area.append(el('p',g==='spades'?'Last hand: your team '+(h.teams[myTeam].points>=0?'+':'')+h.teams[myTeam].points+', their team '+(h.teams[their].points>=0?'+':'')+h.teams[their].points+'.':'Last hand: '+(h.declarerTeam===myTeam?'your team':'their team')+' bid '+h.bid.books+' and took '+h.books+' books, '+(h.points>=0?'+':'')+h.points+'.','small-info'))}
  return}
 if(g==='holdem'){
  area.append(score([['Your chips',s.chips[p]],[OPP(),s.chips[1-p]],['Pot',s.pot],['Hand',s.handNo+' of '+s.maxHands]]));
  area.append(group('Board · '+['Pre-flop','Flop','Turn','River'][Math.min(s.street,3)],[cards(s.board)]),group(OPP()+(s.button===1-p?' · button':''),[cards([null,null])]),group('Your hand'+(s.button===p?' · button':''),[cards(s.hand||[])]));
  if(!s.board.length)area.querySelector('.hand-panel .cards')?.append(el('span','The flop comes after the first round of betting.','muted'));
  const toCall=s.bets[1-p]-s.bets[p],size=s.street<2?20:40;
  for(const a of legal)ctrl.append(button(a.type==='call'?'Call '+toCall:a.type==='raise'?(toCall?'Raise to '+(s.bets[1-p]+size):'Bet '+size):a.type==='check'?'Check':'Fold',()=>send(a),!active,a.type==='raise'||a.type==='call'||a.type==='check'?'gold-button':'outline-button'));
  const sd=s.showdown;if(sd)area.append(el('p','Hand '+sd.handNo+': '+(sd.folded!==undefined?(sd.folded===p?'you folded':OPP()+' folded')+' — '+sd.pot+' chips to '+(sd.winner===p?'you':OPP()):(sd.winner===null?'split pot':((sd.winner===p?'you win ':OPP()+' wins ')+sd.pot)+' · your '+sd.names[p]+' vs '+sd.names[1-p]+' · they held '+sd.hands[1-p].map(cardName).join(' '))),'small-info'));
  return}
 if(g==='video-poker'){const m=s.machine;area.append(score([['Your credits',m.credits],['Hands',m.played+' of '+s.rounds],[OPP(),s.opponent.credits+' · '+s.opponent.played+' played']]));
  if(m.phase==='draw'){
   const canHold=(x.inputReady??active)&&legal.some(a=>a.type==='draw'),held=selection.length;
   const panel=group('Hold the cards you want to keep · '+held+' of 5 held',[cards(m.hand,canHold?i=>toggle(i,true):null)]);
   panel.classList.add('vp-hold-panel');area.append(panel);
   panel.querySelectorAll('.playing-card').forEach((b,i)=>{const picked=selection.includes(i);b.dataset.vpCard=i+':'+m.hand[i];b.setAttribute('aria-pressed',String(picked));b.classList.toggle('selected',picked);if(picked)b.append(el('span','HELD','held-tag'))});
   const n=5-held;
   ctrl.append(button(n?'Draw · '+n+' new '+(n===1?'card':'cards'):'Draw · keep all 5',()=>send({type:'draw',hold:selection}),!canHold,'gold-button'),button('Oracle’s hold',()=>{x.select(legal.find(a=>a.type==='draw').hold)},!canHold))}
  else{const canDeal=(x.inputReady??active)&&legal.some(a=>a.type==='deal')&&m.played<s.rounds;
   area.append(group(m.last?'Last hand · '+m.last.name+(m.last.win?' · won '+m.last.win:''):(canDeal?'Press deal':'Waiting for the next hand'),[cards(m.last?m.last.hand:[null,null,null,null,null])]));add('Deal · 5 credits',{type:'deal'},!canDeal,'gold-button')}
  return}
 if(g==='three-card'){area.append(score([['Your chips',s.chips[p]],[OPP(),s.chips[1-p]],['Hand',s.round+' of '+s.rounds]]));
  area.append(group('Howard, your dealer',[cards([null,null,null])]),group('Your hand',[cards(s.hand||[])]));
  add('Play · 10',{type:'play'},!my,'gold-button');add('Fold',{type:'fold'},!my);if(!my&&!s.finished)x.message('Locked in. Waiting for the other seat.');
  const l=s.last;if(l){const r=l.results[p];area.append(el('p','Hand '+l.round+': dealer '+l.dealer.map(cardName).join(' ')+' ('+l.dealerName+(l.qualifies?'':', doesn’t qualify')+') · you '+(r.decision==='fold'?'folded':r.name)+' · '+(r.net>=0?'+':'')+r.net,'small-info'))}
  return}
 if(g==='pai-gow'){area.append(score([['Your chips',s.chips[p]],[OPP(),s.chips[1-p]],['Hand',s.round+' of '+s.rounds]]));
  area.append(group('Your seven cards · choose two for the low hand',[cards(s.hand||[],my?i=>{if(selection.includes(i))toggle(i,true);else if(selection.length<2)toggle(i,true)}:null)]));
  ctrl.append(button('Set hands',()=>send({type:'set',low:selection}),!active||!my||selection.length!==2,'gold-button'),button('Set it the house way',()=>send(legal[0]),!active||!my));
  const l=s.last;if(l){const r=l.results[p];area.append(el('p','Hand '+l.round+': dealer '+l.dealerName+' high, '+l.dealerLow.map(cardName).join(' ')+' low · your '+r.highName+' / '+r.low.map(cardName).join(' ')+' · '+(r.net>0?'win +'+r.net:r.net<0?'loss '+r.net:'push'),'small-info'))}
  return}
 if(g==='bingo'||g==='trucker-bingo'){
  const trucker=g==='trucker-bingo',last=s.called.at(-1),total=trucker?s.road.length:75;
  const format=v=>trucker?s.road[v-1][0]:'BINGO'[Math.floor((v-1)/15)]+'-'+v;
  const ready=(x.inputReady??active)&&legal.some(a=>a.type==='call');
  const win=new Set(s.lines?.[p]||[]);
  area.append(score([['Calls',s.called.length+' of '+total],['Your marks',s.marks.filter(Boolean).length+' of 25'],[OPP()+' marks',s.opponentMarks+' of 25']]));
  const current=el('section','','bingo-call');
  current.setAttribute('aria-label','Latest call');
  current.append(el('span','LATEST CALL','bingo-call-kicker'),el('b',last===undefined?'Ready to call':format(last)));
  if(last!==undefined){
   current.append(el('p',trucker?s.road[last-1][1]:factsOf(last)));
   current.append(el('span',s.card.includes(last)?'✓ On your card — marked automatically':'Not on your card','bingo-match-notice'));
  }else current.append(el('p','Your free center is already marked. The table marks matches for you.'));
  area.append(current);
  const table=document.createElement('table');table.className='bingo-card'+(trucker?' trucker':'');
  table.append(el('caption','Your card · automatic marks','bingo-caption'));
  if(!trucker){const head=table.createTHead().insertRow();for(const L of 'BINGO'){const th=el('th',L,'bingo-head');th.scope='col';head.append(th)}}
  const body=table.createTBody();
  for(let r=0;r<5;r++){const row=body.insertRow();for(let col=0;col<5;col++){
   const i=r*5+col,v=s.card[i],marked=Boolean(s.marks[i]);
   const label=v===0?(trucker?'TRUCK IT UP':'FREE'):trucker?s.road[v-1][0]:String(v);
   const td=row.insertCell(),state=win.has(i)?'winning line, marked':marked?'marked':'not marked';
   td.className='bingo-cell'+(marked?' marked':'')+(win.has(i)?' win':'')+(v===0?' free':'')+(v!==0&&v===last?' latest':'');
   td.setAttribute('aria-label',(v===0?'Free center'+(trucker?', Truck It Up':''):trucker?label:format(v))+', '+state+(v!==0&&v===last?', latest call':''));
   const content=el('div','','bingo-tile');content.append(el('span',label,'bingo-tile-label'));
   if(marked){const mark=el('span','✓','bingo-mark');mark.setAttribute('aria-hidden','true');content.append(mark)}
   td.append(content);
  }}
  area.append(table);
  if(s.finished){const outcome=s.winner===p?'You won this practice table.':s.winner===null?'Practice table tied.':OPP()+' won this practice table.';
   area.append(el('p',outcome+(win.size?' Your five-card line is outlined.':'')+' '+s.called.length+' calls · no wager or redeemable prize.','bingo-result'))}
  const history=el('details','','bingo-history');history.open=Boolean(x.bingoHistoryOpen);
  const summary=el('summary','Call history · '+s.called.length+'/'+total);summary.dataset.bingoFocus='history';history.append(summary);
  if(s.called.length){const list=el('ol','','bingo-history-list');
   for(const v of s.called){const item=el('li',format(v));if(v===last)item.setAttribute('aria-current','true');list.append(item)}history.append(list)}
  else history.append(el('p','No calls yet.'));
  area.append(history);
  if(trucker){const links=el('p','','small-info');links.append('From ');const a=document.createElement('a');a.href='https://truckitup.io/';a.textContent='Truck It Up';a.target='_blank';a.rel='noopener';const b=document.createElement('a');b.href='/start-yo-diesel';b.textContent='Start Yo Diesel';links.append(a,' · drive it in 3D: ',b);area.append(links)}
  const call=button(trucker?'Next road call':'Call the next ball',()=>send({type:'call'}),!ready,'gold-button bingo-next');
  call.dataset.bingoFocus='call';ctrl.append(call);current.after(ctrl);return}

}
window.ParlorRoom={games:Object.keys(NAMES),names:NAMES,desc:DESC,rules:RULES,lessons:LESSONS,render,cardName,bingoStatus};
})();
