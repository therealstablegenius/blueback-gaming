'use strict';
const $=id=>document.getElementById(id),query=new URLSearchParams(location.search),descriptions={
 poker:['EMERALD DRAW','Select any cards to replace once. Highest five-card poker hand wins.','card-art'],
 baccarat:['ROUGE SALON','Pick Player, Banker or Tie. Single-deck punto banco.','card-art'],
 roulette:['THE GOLD WHEEL','Single zero. Both seats predict the color before the spin.','craps-art'],
 slots:['SAPPHIRE LOUNGE','Five classic 777 spins each. Highest practice award score wins.','slot-art'],
 blackjack:['EMERALD BLACKJACK','Two hands against a shared dealer. Decide to hit, stand or double.','card-art'],
 solitaire:['SILVER SOLITAIRE','Play classic Klondike alone, race Ezmerelda, or invite a friend.','card-art'],
 tunk:['GOLD TUNK TABLE','Draw, form sets or suited runs, discard, or drop with low points.','card-art'],
 'pitty-pat':['VIOLET PITTY PAT','Match the upcard rank and discard your pairs. First empty hand wins.','card-art'],
 craps:['RUBY DICE ROOM','A shared shooter table with classic casino payouts and 3–4–5× odds.','craps-art'],
 dominoes:['COPPER DOMINO CLUB','Double-six draw dominoes. Match either open end.','domino-art'],
 ...(window.ParlorRoom?.desc||{})
};
let game=BB.names[query.get('game')]?query.get('game'):null,roomId=query.get('id'),room=null,user=null,pending=null,sending=false,selection=[],source=null,betKey='pass',stake=60,parent=null,crapsRules=[],refreshing=false,paused=false,seating=false;const seenLive=new Set(),cheered=new Set(),pendingCreates=new Map();
const OPP=()=>room&&room.solo?'Ezmerelda (AI)':'Opponent';
function message(text,error=false){$('game-status').textContent=text;$('game-status').classList.toggle('error',error)}
function solitaireModes(){
 const single=$('single-player');
 if(!single)return; // tolerate a stale cached room shell during a release
 const modes=game==='solitaire'&&!roomId;
 const wasChoice=document.body.classList.contains('solitaire-choice');
 const setup=$('room-setup'),main=$('room-main');
 if(modes&&!wasChoice)main.prepend(setup);
 else if(!modes&&wasChoice)main.insertBefore(setup,$('room-play'));
 document.body.classList.toggle('solitaire-choice',modes);
 setup.querySelector('h2').textContent=modes?'Choose how to play Solitaire':'Take a seat';
 single.hidden=!modes;
 $('solo-table').textContent=modes?'Play the system · Ezmerelda (AI)':'Play solo now · vs Ezmerelda (AI)';
 $('create-table').textContent=modes?'Play a friend':'Invite a second player';
 $('mode-note').textContent=modes?'Play alone on your own board with no account or opponent. Choose the system or a friend for the existing two-board race. Practice only — no wagers or redeemable credits.':'Ezmerelda’s house seat is an AI dealer — labeled as AI at every table. Practice points and chips only: nothing is wagered, bought or redeemed.';
}
function title(g){if(!g||!descriptions[g])return;game=g;document.body.dataset.game=g;$('room-kicker').textContent=descriptions[g][0];$('room-title').textContent=g==='solitaire'&&!roomId?'Solitaire':BB.names[g];$('room-description').textContent=descriptions[g][1];$('room-art').className='art '+descriptions[g][2];document.title=BB.names[g]+' | Blueback Gaming';solitaireModes()}
title(game);window.stageFrame?.({game});
function button(label,fn,disabled=false,cls='outline-button'){const b=BB.button(label,fn,cls);b.disabled=disabled||sending;return b}
function group(label,children){const e=document.createElement('div');e.className='hand-panel';e.append(BB.text('div',label,'hand-label'),...children);return e}
function card(c,fn,selected=false){const suits=['♠','♥','♦','♣'],names=['spades','hearts','diamonds','clubs'],ranks=['A',2,3,4,5,6,7,8,9,10,'J','Q','K'],words=['Ace',2,3,4,5,6,7,8,9,10,'Jack','Queen','King'];const b=document.createElement('button');b.type='button';b.className='playing-card';if(c===null||c===undefined){b.classList.add('back');b.append(BB.text('span','B◆','back-mark'));b.disabled=true;b.setAttribute('aria-label','Face down card');return b}
 const corner=(r,su)=>{const e=document.createElement('span');e.className='card-index';e.setAttribute('aria-hidden','true');e.append(BB.text('b',String(r)),BB.text('i',su));return e};
 if(c>=52){b.classList.add('joker');if(c===53)b.classList.add('red');b.append(corner('J','★'),BB.text('span','★','card-pip'));b.setAttribute('aria-label',c===53?'Big joker':'Little joker')}
 else{const suit=Math.floor(c/13),rank=c%13;b.classList.toggle('red',suit===1||suit===2);b.append(corner(ranks[rank],suits[suit]),BB.text('span',suits[suit],'card-pip'));b.setAttribute('aria-label',words[rank]+' of '+names[suit])}
 b.classList.toggle('selected',selected);if(fn)b.onclick=fn;else b.disabled=true;return b}
function cards(list,fn){const e=document.createElement('div');e.className='cards';list.forEach((c,i)=>e.append(card(c,fn?()=>fn(i,c):null,selection.includes(i)&&Boolean(fn))));return e}
function score(data){const e=document.createElement('div');e.className='scoreboard';for(const [label,val] of data){const cell=document.createElement('div');cell.append(BB.text('small',label),BB.text('b',String(val)));e.append(cell)}return e}
window.stagePick=index=>{
 if(paused)return;
 if(!room?.state||room.status!=='active'||sending||pending)return;
 if(game==='dominoes')document.querySelectorAll('#game-area .cards .domino')[index]?.click();
 if(['poker','pitty-pat','tunk'].includes(game))document.querySelectorAll('#game-area .hand-panel .cards .playing-card:not(:disabled)')[index]?.click();
};
function toggle(i,multi=false){selection=multi?(selection.includes(i)?selection.filter(x=>x!==i):[...selection,i]):[i];render()}
const selected=()=>selection[0];
function showRules(box=$('rules-content')){box.replaceChildren();const texts={
 poker:'Each seat receives five cards. Replace up to five once or stand pat. Standard high poker ranking with ace-low straights and split ties. No betting rounds.',
 baccarat:'Both seats predict the winning side or tie. Totals use the last digit. Faces and tens count zero. The house applies punto banco third-card rules. One point per correct pick.',
 roulette:'One shared European wheel, 0–36. Choose red, black or green zero. A correct pick scores one point. Equal scores draw.',
 slots:'Each player gets five independent one-point Classic 777 outcomes. Awards follow the original classic paytable, but these duel scores are separate from the cabinet progressive ledger and cannot be redeemed.',
 blackjack:'One standard deck, two player hands, dealer stands on soft 17. Natural blackjack 3:2, win 1:1, tie push. Double on first two cards; no splits, insurance, or surrender in this version. Higher net points wins the table.',
 solitaire:'Play alone for classic Klondike with Draw 1 or Draw 3, hints and undo. In the system or friend mode: parallel draw-one Klondike race using the same shuffle: move alternating-color descending sequences, kings to empty columns, ace-to-king same-suit foundations. Build from stock/waste or tableau. Unlimited stock recycles. First to 52 foundation cards wins.',
 tunk:'Five-card Tunk variant: opening 49/50 points wins; draw stock or discard, lay a book (3–4 equal ranks) or same-suit sequence of at least 3; lay off on current melds; discard to end turn. Drop before drawing to compare unmatched card points (ace 1, face cards 10); a tie defeats the dropper. Empty hand wins.',
 'pitty-pat':'Five cards per player. Match the upcard rank, then discard any second card. If you have no match, turn one stock card; match it if possible or pass automatically. First empty hand wins. If stock and recycle are exhausted, fewest cards wins.',
 dominoes:'Double-six set, seven tiles per player. First player may start with any tile, then match either chain end. Draw if no tile fits; pass if stock exhausted. Empty hand wins; blocked table is resolved by lowest remaining pip count.',
 craps:'Shared two-seat practice table; 6,000 chips each, stakes of 60–600 chips. Both ready up, shooter rolls. Standard flat contracts and 3–4–5× true odds (against odds capped at 6× stake); place, buy, lay and hardways off on come-out. Come odds off on come-out; don’t-come odds work. Buy vig = 5% stake, lay vig = 5% potential profit, rounded up and charged only on wins. Place/buy/lay/hardway resolved bets are removed. Field 2 pays double and 12 triple. 30-roll session; unresolved stakes returned at end. House variants differ; points never represent money.'
 ,...(window.ParlorRoom?.rules||{})};box.append(BB.text('p',texts[game]||'Practice only.'));
 const lesson=window.ParlorRoom?.lessons[game];if(lesson){const d=document.createElement('div');d.className='oracle-lesson';d.append(BB.text('span','THE ORACLE’S LESSON','eyebrow'),BB.text('p',lesson));box.prepend(d)}
 if(game==='craps'&&crapsRules.length){const t=document.createElement('table');t.className='payout-table';const head=document.createElement('tr');head.append(BB.text('th','Bet'),BB.text('th','Profit odds'));t.append(head);for(const x of crapsRules){const tr=document.createElement('tr');tr.append(BB.text('td',x.label),BB.text('td',x.odds));t.append(tr)}box.append(t)}
}
// Local presentation only. Inspect the publicly projected board; never
// infer hidden tiles, alter selections, rules, scores or send an action.
const dominoView={roomId:null,detail:false,scroll:0,anchor:'left'};
function captureDominoScroll(chain){
 const max=chain.scrollWidth-chain.clientWidth;
 dominoView.scroll=chain.scrollLeft;
 if(max>2)dominoView.anchor=chain.scrollLeft<2?'left':max-chain.scrollLeft<2?'right':null;
}
function rememberDominoView(area){
 if(game!=='dominoes')return null;
 if(dominoView.roomId!==room.id){Object.assign(dominoView,{roomId:room.id,detail:false,scroll:0,anchor:'left'});return null;}
 const previous=area.querySelector('.domino-chain');
 if(previous&&dominoView.detail)captureDominoScroll(previous);
 return game==='dominoes'&&area.contains(document.activeElement)?document.activeElement.dataset.tableView:null;
}
function dominoInspector(chain,board){
 const panel=document.createElement('div');panel.className='domino-inspector';
 const summary=BB.text('p',board.length?'Left end '+board[0][0]+' · '+board.length+' placed · Right end '+board.at(-1)[1]:'Empty chain · both ends open','domino-inspector-summary');
 const controls=document.createElement('div');controls.className='domino-view-controls';controls.setAttribute('role','group');controls.setAttribute('aria-label','Table view controls');
 const control=(label,key,fn)=>{const b=document.createElement('button');b.type='button';b.className='outline-button';b.textContent=label;b.dataset.tableView=key;b.addEventListener('click',fn);controls.append(b);return b;};
 const overview=control('Overview','overview',()=>setView(false));
 const detail=control('Inspect chain','inspect',()=>setView(true));
 const left=control('Left end','left',()=>{dominoView.anchor='left';chain.scrollLeft=0;});
 const right=control('Right end','right',()=>{dominoView.anchor='right';chain.scrollLeft=chain.scrollWidth;});
 summary.id='domino-chain-summary';chain.setAttribute('aria-describedby',summary.id);chain.setAttribute('role','region');chain.setAttribute('aria-label','Public domino chain, left to right');chain.dataset.tableView='chain';
 function setView(on){
  if(dominoView.detail&&!on)captureDominoScroll(chain);
  dominoView.detail=on;chain.classList.toggle('domino-inspect',on);
  overview.setAttribute('aria-pressed',String(!on));detail.setAttribute('aria-pressed',String(on));
  left.hidden=right.hidden=!on;chain.tabIndex=on?0:-1;
  if(on)chain.scrollLeft=dominoView.anchor==='right'?chain.scrollWidth:dominoView.anchor==='left'?0:dominoView.scroll;
 }
 panel.append(summary,controls);return {panel,setView};
}
function render(){if(!room)return;title(room.game);window.stageFrame?.({game,room,selection});$('room-setup').hidden=true;$('room-play').hidden=false;$('table-name').textContent=BB.names[room.game]+' · Table '+room.id.slice(0,8);$('table-status').textContent=room.status==='waiting'?'WAITING FOR SECOND PLAYER':room.status==='active'?(room.solo?'YOU VS THE SYSTEM':'TWO PLAYERS CONNECTED'):room.status.toUpperCase();$('invite').hidden=!!room.solo;flowState();
 const seats=$('seats');seats.replaceChildren();for(let i=0;i<2;i++){const e=document.createElement('div');e.className='seat'+(room.state?.turn===i||i===room.seat?' active':'');const av=BB.text('span',room.players[i]?.slice(0,1).toUpperCase()||'–','avatar'),txt=document.createElement('div');txt.append(BB.text('b',room.players[i]||'Open seat'),BB.text('small',i===room.seat?'You':room.solo?'AI dealer · same rules, own cards only':room.players[i]?(OPP()+''):'Share invite'));e.append(av,txt);seats.append(e)}
 const area=$('game-area'),ctrl=$('game-controls');const tableFocus=rememberDominoView(area);const holdFocus=game==='video-poker'&&area.contains(document.activeElement)?document.activeElement.dataset.vpCard:null;area.replaceChildren();ctrl.replaceChildren();showRules();const s=room.state,p=room.seat;
 if(!s){area.append(BB.text('div','Waiting for your second player…','waiting'));message('Share the invite link or ask another logged-in player to join this table.');return}
 const turn=s.turn===undefined||s.turn===p,active=room.status==='active'&&!s.finished,play=(a)=>send(a),add=(label,a,disabled=false,cls)=>ctrl.append(button(label,()=>play(a),!active||disabled,cls));
 message(s.finished?(s.winner===null?'Draw.':s.winner===p?'You won this practice table.':(OPP()+' won.'))+' '+(s.message||''):s.message||'');if(s.finished)$('table-status').textContent='SESSION COMPLETE';
 if(window.ParlorRoom?.games.includes(game)){
  ParlorRoom.render({s,p,area,ctrl,add,room,active,inputReady:active&&!paused&&!sending&&!pending,selection,OPP,group,cards,card,score,button,send,message,el:(t,x,c)=>BB.text(t,x,c),toggle:(i,multi)=>toggle(i,multi),select:list=>{selection=[...list];render()}});
 }
 else if(s.picks){
   const locked=s.locked[p];
   if(game==='poker'){
    area.append(group('Your hand',[cards(s.hand,!locked&&active?i=>toggle(i,true):null)]));
    if(s.hands)area.append(group((OPP()+''),[cards(s.hands[1-p])]));
    add(selection.length?'Replace '+selection.length:'Stand pat',{type:'draw',indices:selection},locked,'gold-button');
   }else{
    if(s.player)area.append(group('Player · '+s.totals[0],[cards(s.player)]),group('Banker · '+s.totals[1],[cards(s.banker)]));
    for(const choice of game==='roulette'?['red','black','zero']:['player','banker','tie'])
      add(choice.toUpperCase(),{type:'pick',choice},locked,'gold-button');
    area.append(score([['Your pick',s.picks[p]||'Open'],[(OPP()+''),s.picks[1-p]||(s.locked[1-p]?'Locked':'Open')]]));
   }
   if(locked&&!s.finished)message('Choice locked. Waiting for the other seat.');
 }
 else if(game==='blackjack'){
  area.append(group('Howard, your dealer',[cards(s.dealer||[])]));if(s.finished&&s.hands){area.append(group((OPP()+' hand'),[cards(s.hands[1-p])]),group('Your hand',[cards(s.hands[p])]),score([['You',s.results?.[p]??0],[(OPP()+''),s.results?.[1-p]??0]]))}else{area.append(group((OPP()+' · ')+s.opponentCount+' hidden cards',[cards(Array(s.opponentCount).fill(null))]),group('Your hand',[cards(s.hand||[])]));add('Hit',{type:'hit'},!turn,'gold-button');add('Stand',{type:'stand'},!turn);add('Double',{type:'double'},!turn||s.hand?.length!==2)}}
 else if(game==='slots'){area.append(score([['You · '+s.rounds[p]+'/5 spins',s.scores[p]],[(OPP()+' · ')+s.rounds[1-p]+'/5 spins',s.scores[1-p]]]));const row=document.createElement('div');row.className='slot-row';for(const c of s.last[p]?.grid||[['SEVEN'],['BAR'],['CHERRY']]){const sym=c[0],el=BB.text('div',({TENX7:'7',SEVEN:'7',BAR:'BAR',CHERRY:'🍒',BELL:'🔔'})[sym]||sym,'slot-symbol');if(sym==='TENX7')el.append(BB.text('small','10×'));row.append(el)}const receipt=document.createElement('section');receipt.className='duel-receipt';receipt.append(BB.text('strong','LAST COMPLETED SPIN'),BB.text('p',s.last[p]?'Round '+s.rounds[p]+' of 5 · '+s.last[p].win+' points awarded':'No spin recorded'),BB.text('small','Score-only match · no wager'));area.append(row,receipt);add('Spin the reels',{type:'spin'},s.rounds[p]>=5,'gold-button')}
 else if(game==='solitaire'){
  const b=s.board,found=b.foundations.reduce((n,x)=>n+x.length,0);
  area.append(score([['Your foundations',found+'/52'],[OPP(),s.opponentFoundations+'/52'],['Moves',b.moves]]));
  const enabled=active&&!paused&&!sending&&!pending, rank=c=>c%13+1, suit=c=>Math.floor(c/13), red=c=>suit(c)===1||suit(c)===2;
  const run=(from)=>{
   if(!from)return [];
   if(from.from==='waste')return b.waste.length?[b.waste.at(-1)]:[];
   const t=b.tableau[Number(from.from.slice(1))];
   if(!t||from.index<t.cards.length-t.open)return [];
   const cs=t.cards.slice(from.index);
   return cs.length&&cs.every((c,i)=>c!==null&&(!i||(rank(cs[i-1])===rank(c)+1&&red(cs[i-1])!==red(c))))?cs:[];
  };
  const legal=to=>{
   const cs=run(source);if(!cs.length||source.from===to)return false;
   const c=cs[0],i=Number(to.slice(1));
   if(to[0]==='f')return cs.length===1&&suit(c)===i&&rank(c)===b.foundations[i].length+1;
   const top=b.tableau[i].cards.at(-1);
   return top===undefined?rank(c)===13:top!==null&&rank(top)===rank(c)+1&&red(top)!==red(c);
  };
  const select=from=>{if(!enabled)return;source=source?.from===from.from&&source?.index===from.index?null:from;render()};
  const destination=to=>{if(enabled&&legal(to))play({type:'move',...source,to})};
  const target=(el,to)=>{if(enabled&&legal(to))el.classList.add('sol-legal');return el};
  const head=document.createElement('div');head.className='sol-head';
  const deck=document.createElement('div');deck.className='deck-area';
  deck.append(button(b.stockCount?'Stock '+b.stockCount:b.waste.length?'Recycle stock':'Stock empty',()=>play({type:'stock'}),!enabled||(!b.stockCount&&!b.waste.length)),card(b.waste.at(-1)??null,enabled?()=>select({from:'waste'}):null,source?.from==='waste'));
  const foundations=document.createElement('div');foundations.className='foundations';
  for(let i=0;i<4;i++){const f=b.foundations[i],to='f'+i,sign=['♠','♥','♦','♣'][i],btn=button(f.length?(['A',2,3,4,5,6,7,8,9,10,'J','Q','K'][f.length-1])+sign:sign,()=>destination(to),!enabled||!legal(to),'foundation');btn.setAttribute('aria-label','Foundation '+sign+' · '+f.length+' cards');foundations.append(target(btn,to))}
  head.append(deck,foundations);area.append(head);
  const tableau=document.createElement('div');tableau.className='tableau';
  b.tableau.forEach((t,i)=>{
   const to='t'+i,col=document.createElement('div');col.className='tableau-col';
   const dest=enabled&&legal(to);
   col.append(target(button('Column '+(i+1),()=>destination(to),!dest,'column-target'),to));
   t.cards.forEach((c,j)=>{
    const from={from:to,index:j},top=j===t.cards.length-1;
    const el=card(c,enabled&&c!==null&&(top&&dest||run(from).length)?()=>top&&dest?destination(to):select(from):null,source?.from===to&&j>=source.index);
    if(top&&dest)target(el,to);
    col.append(el);
   });
   if(!t.cards.length)col.append(target(button('K',()=>destination(to),!dest,'sol-empty'),to));
   tableau.append(col);
  });area.append(tableau);
  ctrl.append(button('Clear selection',()=>{source=null;render()},!enabled||!source),BB.text('span',source?'Tap a highlighted destination card, column or foundation.':'Tap a face-up card or stock to begin.','muted'));
 }
 else if(game==='tunk'||game==='pitty-pat'){const deck=document.createElement('div');deck.className='deck-area';deck.append(group('Stock · '+s.stockCount,[card(null)]),group('Upcard',[card(s.upcard)]));area.append(deck,group((OPP()+' · ')+s.opponentCount+' cards',[cards(Array(s.opponentCount).fill(null))]),group('Your hand',[cards(s.hand,(i)=>toggle(i,game==='tunk'&&s.phase==='discard'))]));
 if(game==='tunk'){const melds=document.createElement('div');melds.className='tunk-melds';s.melds.forEach((m,i)=>{const g=group('Meld '+(i+1),[cards(m.cards),button('Lay selected card',()=>play({type:'layoff',meld:i,index:selected()}),!active||!turn||s.phase!=='discard'||selection.length!==1)]);g.classList.add('meld');melds.append(g)});area.append(melds);add('Draw stock',{type:'draw',source:'stock'},!turn||s.phase!=='draw');add('Take upcard',{type:'draw',source:'discard'},!turn||s.phase!=='draw');add('Drop',{type:'drop'},!turn||s.phase!=='draw');add('Meld selected',{type:'meld',cards:selection.map(i=>s.hand[i])},!turn||s.phase!=='discard'||selection.length<3);add('Discard',{type:'discard',index:selected()},!turn||s.phase!=='discard'||selection.length!==1,'gold-button')}
 else{
   // Pitty Pat must use an available rank before turning stock. Card 0 is an ace.
   const matches=c=>Number.isInteger(s.upcard)&&Number.isInteger(c)&&c%13===s.upcard%13;
   add('Match selected rank',{type:'pair',index:selected()},!turn||s.phase==='finish-pair'||selection.length!==1||!matches(s.hand[selected()]),'gold-button');
   add('Discard second card',{type:'discard',index:selected()},!turn||s.phase!=='finish-pair'||selection.length!==1);
   add('Turn stock card',{type:'turn'},!turn||s.phase!=='draw'||s.hand.some(matches));
 }}
 else if(game==='dominoes'){const chain=document.createElement('div');chain.className='domino-chain';const tile=(t,fn,sel=false)=>{const b=document.createElement('button');b.type='button';b.className='domino'+(sel?' selected':'');b.setAttribute('aria-label','Domino '+t[0]+' and '+t[1]);for(const n of t){const half=document.createElement('span');half.className='domino-half';half.setAttribute('aria-hidden','true');for(const position of [[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n]){const pip=document.createElement('span');pip.className='domino-pip';pip.style.gridArea=(Math.floor(position/3)+1)+' / '+(position%3+1);half.append(pip)}b.append(half)}b.disabled=!fn;if(fn){b.setAttribute('aria-pressed',String(sel));b.onclick=()=>{const focused=document.activeElement===b;const index=[...b.parentElement.children].indexOf(b);fn();if(focused)$('game-area').querySelectorAll('.cards .domino')[index]?.focus({preventScroll:true})}}return b};s.board.forEach(t=>chain.append(tile(t)));if(!s.board.length)chain.append(BB.text('span','Open table — place any tile.','muted'));const inspect=dominoInspector(chain,s.board);area.append(score([['Stock',s.stockCount],[(OPP()+' tiles'),s.opponentCount]]),inspect.panel,chain);inspect.setView(dominoView.detail);const hand=document.createElement('div');hand.className='cards';s.hand.forEach((t,i)=>hand.append(tile(t,()=>toggle(i),selection.includes(i))));area.append(group('Your tiles',[hand]));const fits=(t,end)=>!s.board.length||t.includes(end==='left'?s.board[0][0]:s.board.at(-1)[1]);
 const canPlay=s.hand.some(t=>fits(t,'left')||fits(t,'right'));
 for(const end of ['left','right'])add('Play '+end,{type:'play',end,index:selected()},!turn||selection.length!==1||!fits(s.hand[selected()],end),'gold-button');
 add('Draw tile',{type:'draw'},!turn||canPlay||!s.stockCount);add('Pass',{type:'pass'},!turn||canPlay||!!s.stockCount)}
 else if(game==='craps'){
 area.append(score([['Your practice chips',s.bank[p]],[(OPP()+''),s.bank[1-p]],['Roll',s.rolls+'/30'],['Shooter',s.shooter===p?'You':(OPP()+'')]]));
 const d=document.createElement('div');d.className='dice-area';for(const n of s.dice||[1,1])d.append(BB.text('span',['⚀','⚁','⚂','⚃','⚄','⚅'][n-1],'die'));area.append(d,BB.text('p',s.point?'POINT '+s.point:'COME OUT · OFF','hand-label'));
 const layout=document.createElement('div');layout.className='craps-layout';for(const n of [4,5,6,8,9,10])layout.append(BB.text('div',String(n),'craps-number'+(s.point===n?' point':'')));area.append(layout);const contract=document.createElement('div');contract.className='contracts';contract.append(BB.text('div','PASS LINE'),BB.text('div','DON’T PASS'));area.append(contract);
 const list=document.createElement('div');list.className='bet-list';for(const b of s.bets){const row=document.createElement('div');row.className='bet-row';row.append(BB.text('span',(b.p===p?'You':(OPP()+''))+' · '+(crapsRules.find(x=>x.key===b.kind)?.label||b.kind)+(b.point?' · '+b.point:'')+' · '+b.stake));if(b.p===p){row.append(button('Remove',()=>play({type:'remove',id:b.id}),!active||s.ready[p]));}list.append(row)}area.append(list);if(s.history.length)area.append(BB.text('p','Recent roll totals: '+s.history.map(x=>x.total).join(' · '),'small-info'));
 const select=document.createElement('select');select.setAttribute('aria-label','Bet type');for(const b of crapsRules){const o=new Option(b.label+' · '+b.odds,b.key);select.add(o)}select.value=betKey;select.onchange=()=>{betKey=select.value;render()};const amount=document.createElement('select');amount.setAttribute('aria-label','Practice stake');for(let n=60;n<=600;n+=60)amount.add(new Option(n+' chips',String(n)));amount.value=String(stake);amount.onchange=()=>{stake=Number(amount.value)};ctrl.append(select,amount);
 if(betKey==='odds'){const pf=document.createElement('select');pf.setAttribute('aria-label','Attach odds to contract');const available=s.bets.filter(b=>b.p===p&&['pass','dont','come','dontcome'].includes(b.kind)&&b.point);for(const b of available)pf.add(new Option(b.kind+' '+b.point+' #'+b.id,b.id));if(!available.some(b=>b.id===parent))parent=available[0]?.id||null;pf.value=String(parent);pf.onchange=()=>{parent=Number(pf.value)};ctrl.append(pf)}
 ctrl.append(button('Place practice bet',()=>play({type:'bet',kind:betKey,stake,parent}),!active||s.ready[p]||!crapsRules.length,'gold-button'));add(s.ready[p]?'Unready':'Ready to roll',{type:s.ready[p]?'unready':'ready'},s.ready.every(Boolean));add('Roll dice',{type:'roll'},s.shooter!==p||!s.ready.every(Boolean),'gold-button');area.append(BB.text('p','Ready: '+(s.ready[p]?'You ✓':'You —')+' · '+(s.ready[1-p]?(OPP()+' ✓'):(OPP()+' —')),'small-info'))
 }
 if(sending)$('game-controls').querySelectorAll('button').forEach(b=>b.disabled=true);
 cheer(s,p);veil();
 if(tableFocus&&!paused)Array.from(area.querySelectorAll('[data-table-view]')).find(e=>e.dataset.tableView===tableFocus&&!e.hidden)?.focus({preventScroll:true});
 if(holdFocus)Array.from(area.querySelectorAll('[data-vp-card]:not(:disabled)')).find(b=>b.dataset.vpCard===holdFocus)?.focus({preventScroll:true});
}
// Pause / Restart / Stop for every table game. Slots duel does not need them.
function flowOn(){return !!room&&room.game!=='slots'}
function flowState(){const on=flowOn();$('game-flow').hidden=!on;$('leave-table').hidden=on;if(!on)return;const live=room.status==='active'&&!room.state?.finished;
 $('pause-game').hidden=!live;$('pause-game').textContent=paused?'Resume':'Pause';$('pause-game').setAttribute('aria-pressed',String(paused));
 $('restart-game').hidden=room.status==='waiting';$('restart-game').textContent=room.state?.finished?'New game':'Restart';if(!live&&paused)paused=false}
function veil(){const area=$('game-area');area.querySelector('.pause-veil')?.remove();if(!paused)return;$('game-controls').querySelectorAll('button,select,input').forEach(b=>b.disabled=true);
 const v=document.createElement('div');v.className='pause-veil';v.append(BB.text('b','PAUSED'),BB.text('p',room?.solo?'The table is on hold. The system only moves after you do.':'Your seat is on hold. Nothing is sent from your side until you resume.'));v.append(button('Resume',()=>setPaused(false),false,'gold-button'));area.append(v)}
function setPaused(on){if(on&&!(room?.status==='active'&&!room.state?.finished))return;paused=on;selection=[];source=null;render();message(on?'Game paused.':'Welcome back. Your move when ready.')}
function cheer(s,p){if(!room||!s)return;if(!s.finished){seenLive.add(room.id);return}if(s.winner===p&&seenLive.has(room.id)&&!cheered.has(room.id)){cheered.add(room.id);window.EzCheckin?.win()}}
async function quit(){if(room?.status==='active'&&!room.state?.finished)return BB.api('/rooms/'+room.id+'/leave','POST',{})}
$('pause-game').onclick=()=>setPaused(!paused);
$('restart-game').onclick=async()=>{if(!room||sending||pending||seating)return;const solo=!!room.solo;if(room.status==='active'&&!room.state?.finished&&!confirm('Restart this game? The current game counts as a forfeit and a fresh table opens.'))return;
 // Keep the old table (or the confirmed leave result) until creation succeeds.
 // A rejected create must not mark the table fresh or discard the retry target.
 await withSeat(async()=>{const ended=await quit();if(ended){room=ended;paused=false;render()}await createRoom(solo,true);message(solo?'Fresh table. New shuffle, same rules.':'Fresh table opened. Copy the invite link for your second player.')},e=>message(e.message,true))};
$('stop-game').onclick=async()=>{if(!room||seating)return;if(room.status==='active'&&!room.state?.finished&&!confirm('Stop this game? It counts as a forfeit and you return to the table menu.'))return;
 try{await quit();location.assign('/room?game='+encodeURIComponent(room.game))}catch(e){message(e.message,true)}};
async function send(action){if(paused||sending||seating||!room||pending)return;pending={key:BB.key(),version:room.version,action};await retry()}
async function retry(){if(!pending||sending)return;sending=true;$('retry-action').hidden=true;render();try{room=await BB.api('/rooms/'+room.id+'/action','POST',pending);pending=null;selection=[];source=null;render()}catch(e){if(e.status&&e.status<500&&e.status!==429){pending=null;sending=false;await pollRoom();message(e.message,true)}else{message('Connection interrupted. Retry the same action.',true);$('retry-action').hidden=false}}finally{sending=false;const m=$('game-status').textContent,err=$('game-status').classList.contains('error');render();message(m,err)}}
$('retry-action').onclick=retry;window.bluebackCabinetBusy=()=>sending||!!pending||room?.status==='active';
// Opponent-only room updates must not silently discard an in-progress video poker hold.
function keepVideoPokerHold(old,next){
 const a=old?.state?.machine,b=next?.state?.machine;
 return old?.game==='video-poker'&&next.game==='video-poker'&&old.id===next.id&&old.seat===next.seat&&old.status==='active'&&next.status==='active'&&!old.state?.finished&&!next.state?.finished&&a?.phase==='draw'&&b?.phase==='draw'&&a.played===b.played&&a.hand?.length===5&&b.hand?.length===5&&a.hand.every((c,i)=>c===b.hand[i]);
}
async function pollRoom(){if(!user||!roomId||refreshing||sending||pending)return;refreshing=true;
 // Versions are comparable only within the same table and signed-in session.
 const requestedId=roomId,requestedUser=user,stillCurrent=()=>roomId===requestedId&&user===requestedUser;
 try{const r=await BB.api('/rooms/'+requestedId);if(stillCurrent()&&r.id===requestedId&&!sending&&!pending&&(!room||room.version<r.version)){const keepSource=game==='solitaire'&&room?.id===r.id&&r.status==='active'&&JSON.stringify(room?.state?.board)===JSON.stringify(r.state?.board);const keepHold=keepVideoPokerHold(room,r);room=r;if(!keepHold)selection=[];if(!keepSource)source=null;if(game==='craps'||r.game==='craps'){if(!crapsRules.length)crapsRules=(await BB.api('/craps-rules')).bets}render()}}catch(e){if(!stillCurrent())return;if(!room&&e.status===403){$('room-play').hidden=true;$('room-setup').hidden=false;$('join-table').hidden=false;$('setup-message').textContent='Join the second seat at this table.'}else if(e.status!==401){$('setup-message').textContent=e.message}}finally{refreshing=false}}
async function loadTables(){if(!user||roomId)return;const box=$('available-tables');try{const d=await BB.api('/rooms');box.replaceChildren();for(const r of d.rooms.filter(r=>!game||r.game===game)){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.players.filter(Boolean).join(' · ')+' · '+r.status));const a=BB.text('a',r.mine?'Open →':'Join →','room-button');a.href='/room?id='+r.id;card.append(left,a);box.append(card)}if(!box.children.length)box.append(BB.text('p','No tables yet. Create one and invite another player.','muted'))}catch(e){box.replaceChildren(BB.text('p',e.message,'error'))}}
let autoSolo=query.get('play')==='solo'&&!!game&&!roomId,booted=false;
const auth=BB.auth(async u=>{if(user?.id!==u?.id)pendingCreates.clear();user=u;if(game&&descriptions[game])showRules($('setup-rules-content'));$('setup-rules').hidden=!game||!!roomId;
 solitaireModes();
 if(!u){if(document.body.classList.contains('focused'))$('focus').click();room=null;pending=null;selection=[];$('game-area').replaceChildren();window.stageFrame?.({game});$('room-play').hidden=true;$('room-setup').hidden=false;
  $('solo-table').hidden=$('create-table').hidden=!game||!!roomId;$('join-table').hidden=!roomId;$('setup-message').textContent=roomId?'Take the second seat — no account needed.':game==='solitaire'?'Choose how to play — no account needed.':game?'Play instantly — no account needed. One tap and Ezmerelda deals.':'Choose a game from the casino floor.';loadOpen();if(autoSolo&&!booted){booted=true;openTable(true)}return}
 $('setup-message').textContent=u.guest?'Playing as a guest. Save your progress any time from the top bar.':game==='solitaire'?'Choose to play alone, against the system, or with a friend.':'Choose: play against the AI house, or open a table and invite a second player.';$('create-table').hidden=$('solo-table').hidden=!!roomId||!game;if(roomId)await pollRoom();else loadTables();
 if(autoSolo&&!booted&&!roomId){booted=true;openTable(true)}
 if(game)BB.api('/host','POST',{game}).then(w=>window.stageWelcome?.(w,game)).catch(()=>{})});
/** Open tables are visible before signing in. */
async function loadOpen(){if(roomId)return;const box=$('available-tables');try{const d=await BB.api('/open');box.replaceChildren();const c=game&&d.counts?.games[game];if(c)box.append(BB.text('p',`${c.playing} playing ${BB.names[game]} now · ${c.waiting} waiting for a second player`,'live-line'));const list=d.tables.filter(r=>!game||r.game===game);for(const r of list){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.host+' is waiting for a second player'));const a=BB.text('a','Join →','room-button');a.href='/room?id='+r.id;card.append(left,a);box.append(card)}if(!list.length)box.append(BB.text('p',game==='solitaire'?'No friend matches waiting. Play alone, challenge Ezmerelda, or invite a friend.':'No one is waiting at this game right now — play Ezmerelda solo, or open a table and share the invite.','muted'))}catch(e){box.replaceChildren(BB.text('p',e.message,'error'))}}
/** No sign-in wall: a guest seat is made on the first click that needs one. */
async function ensureUser(){if(user)return user;$('setup-message').textContent='Seating you as a guest…';return await auth.guest()}
// The first seating intent owns the guest and table requests until they finish.
async function withSeat(work,onError=e=>{$('setup-message').textContent=e.message}){if(seating)return;seating=true;const controls=['solo-table','create-table','join-table','restart-game','stop-game','pause-game'].map($);
 const busy=$('room-play').hidden?$('room-setup'):$('room-play');
 controls.forEach(b=>b.disabled=true);busy.setAttribute('aria-busy','true');
 try{await work()}catch(e){onError(e)}
 finally{seating=false;controls.forEach(b=>b.disabled=false);busy.removeAttribute('aria-busy')}}
async function createRoom(solo,restarting=false){
 const u=await ensureUser(),scope=JSON.stringify([u.id,game,solo,restarting?roomId:null]);
 // The server already deduplicates by account and request key. Keep the
 // exact create envelope until a definite response, including after a timeout
 // or lost response to a committed create. Never reuse it for another intent.
 let request=pendingCreates.get(scope);
 if(!request){request={game,key:BB.key(),solo};pendingCreates.set(scope,request)}
 let r;
 try{r=await BB.api('/rooms','POST',request)}
 catch(e){if(e.status&&e.status<500&&e.status!==429)pendingCreates.delete(scope);throw e}
 pendingCreates.clear();
 if(restarting){paused=false;pending=null;selection=[];source=null}room=r;roomId=r.id;history.replaceState(null,'','/room?id='+roomId);if(game==='craps')crapsRules=(await BB.api('/craps-rules')).bets;render()
}
async function openTable(solo){return withSeat(()=>createRoom(solo))}
$('create-table').onclick=()=>openTable(false);$('solo-table').onclick=()=>openTable(true);
$('join-table').onclick=()=>withSeat(async()=>{await ensureUser();const r=await BB.api('/rooms/'+roomId+'/join','POST',{});room=r;if(r.game==='craps')crapsRules=(await BB.api('/craps-rules')).bets;render()});
$('invite').onclick=async()=>{const url=location.origin+'/room?id='+room.id;try{await navigator.clipboard.writeText(url);message('Invite link copied. Share it with another Blueback player.')}catch{message('Invite: '+url)}};
$('leave-table').onclick=async()=>{if(!confirm('Leave this table? Active games count as forfeited.'))return;try{await BB.api('/rooms/'+room.id+'/leave','POST',{});location.assign('/#tables')}catch(e){message(e.message,true)}};
setInterval(()=>{if(user&&!document.hidden){if(roomId)pollRoom();else loadTables()}},1250);
window.EzCheckin?.start({onBreak:()=>setPaused(true),isBusy:()=>sending||!!pending});
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
