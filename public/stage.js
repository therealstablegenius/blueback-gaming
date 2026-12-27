(()=>{
 const $=id=>document.getElementById(id),cab=$('reels'),body=document.body;
 const nav=document.createElement('nav');
 nav.className='deck';nav.setAttribute('aria-label','Machine and display');
 nav.innerHTML='<a href="/#rooms">◆ Lobby</a><select aria-label="Switch machine"></select><button type="button" id="focus">Focus</button><button id="voice" aria-pressed="false">Voice off</button>';
 const aside=document.createElement('button');aside.type='button';aside.id='ez-chat';
 aside.textContent='♥ Ez';aside.setAttribute('aria-label','Ezmerelda after hours');
 nav.append(aside);BBAudio.banter(aside);
 body.prepend(nav);
 // Only cabinet keyboard focus in the independently scrolling deck. Keep the
 // entire focused control and its outline in view without moving the page or
 // reflowing the deck during pointer/touch activation.
 if(cab)nav.addEventListener('focusin',event=>{
  const target=event.target;
  if(target.parentElement!==nav||!target.matches(':focus-visible')||nav.scrollWidth<=nav.clientWidth)return;
  const deckRect=nav.getBoundingClientRect(),rect=target.getBoundingClientRect();
  const left=deckRect.left+nav.clientLeft+4,right=deckRect.left+nav.clientLeft+nav.clientWidth-4;
  if(rect.width>right-left)return;
  if(rect.left<left)nav.scrollLeft+=rect.left-left;
  else if(rect.right>right)nav.scrollLeft+=rect.right-right;
 });
 const select=nav.querySelector('select'),mode=$('game-select');
 const machines={royale:'Blueback Royale · 97.50%',classic:'Classic 777',single:'5 reels · 1 line',five:'5 reels · 5 lines',slots:'777 duel',blackjack:'Blackjack',poker:'Five-card draw',baccarat:'Baccarat',roulette:'Roulette',dominoes:'Dominoes',craps:'Craps',solitaire:'Solitaire',tunk:'Tunk','pitty-pat':'Pitty Pat',spades:'Spades','bid-whist':'Bid Whist',holdem:'Texas Hold’em','video-poker':'Video poker','three-card':'Three Card Poker','pai-gow':'Pai Gow Poker',bingo:'Bingo','trucker-bingo':'Trucker Bingo'};
 const isMachine=k=>['classic','single','five','royale'].includes(k);
 for(const [key,label] of Object.entries(machines))select.add(new Option(label,key));
 let focused=false,frame,renderer,lastLine='',lastGame='',lastVersion='',isActive=false;
 function focus(on){
  focused=on;body.classList.toggle('focused',on);
  $('focus').textContent=on?'Restore':'Focus';$('focus').setAttribute('aria-pressed',String(on));
  window.dispatchEvent(new Event('resize'));
 }
 $('focus').onclick=()=>focus(!focused);
 addEventListener('keydown',e=>{if(e.key==='Escape'&&focused)focus(false)});
 select.onchange=()=>{
  const key=select.value;select.value=lastGame;
  if(mode&&mode.disabled)return;
  if(mode&&isMachine(key)){
   if(!Array.from(mode.options).some(o=>o.value===key&&!o.disabled))return;
   mode.value=key;mode.dispatchEvent(new Event('change'));
   history.replaceState(null,'','/cabinet?mode='+key);return
  }
  location.assign(isMachine(key)?'/cabinet?mode='+key:'/room?game='+key);
 };
 if(mode){
  const sync=()=>{select.disabled=mode.disabled;for(const o of mode.options){const x=select.querySelector('[value="'+o.value+'"]');if(x)x.disabled=o.disabled}};
  new MutationObserver(sync).observe(mode,{attributes:true,subtree:true});sync();
 }
 const stage=document.createElement('div');stage.className='stage';stage.setAttribute('aria-hidden','true');
 if(cab)cab.after(stage);else $('room-setup').before(stage);
 const guide=document.createElement('div');guide.className='guide';
 guide.innerHTML='<b>EZMERELDA</b><span></span>';const line=guide.lastElementChild;
 (cab?document.querySelector('.canvas-frame'):stage).after(guide);
 if(cab){
  BBAudio.bind($('voice'));BBAudio.bind($('sound-toggle'));
  const host=document.createElement('button');host.id='cab-host';nav.append(host);BBAudio.bindVoice(host);
 }else{
  const button=document.createElement('button');button.type='button';button.id='table-audio';
  $('voice').before(button);BBAudio.bind(button);BBAudio.bindVoice($('voice'));
 }
 function say(text,id=lastGame){if(text!==lastLine){line.textContent=lastLine=text;if(!cab)BBAudio.speak(text,id)}}
 const tips={poker:'Select the cards you want to replace, then lock your draw.',dominoes:'Select a tile, then play a matching end. Draw if nothing fits.',blackjack:'Hit, stand or double on your opening hand.',slots:'Spin five times. The higher total wins.',roulette:'Predict red, black or green zero.',baccarat:'Choose Player, Banker or Tie.',solitaire:'Build down in alternating colors. Move aces to the foundations.',craps:'Place practice chips and mark ready before the shooter rolls.',tunk:'Draw first, then meld or discard. Drop before drawing.', 'pitty-pat':'Match the upcard or turn the next stock card.',spades:'Bid your tricks, then follow suit. Spades are trump.','bid-whist':'Bid books over six, uptown or downtown.',holdem:'Check, call, raise or fold. Best five cards wins.','video-poker':'Deal, hold the keepers, then draw.','three-card':'Play or fold. The dealer needs queen-high.','pai-gow':'Pick two cards for your low hand.',bingo:'Call the balls. Five in a row wins.','trucker-bingo':'Call the road. Five in a row wins.'};
 window.stageWelcome=(w,game)=>{
  if(frame?.game===game&&!frame.room&&tips[game])say((w.friendly?'Welcome to the table. ':'')+tips[game]);
 };
 function paint(){
  if(!renderer||!frame)return;
  try{if(renderer(frame)===false)body.classList.remove('rendered');else body.classList.add('rendered')}
  catch(err){console.warn('3D unavailable',err);renderer=null;body.classList.remove('rendered');stage.hidden=true}
 }
 window.stageFrame=data=>{
  const previous=frame?.room;frame=data;const {game,room}=data,s=room?.state,p=room?.seat;
  if(!game){select.selectedIndex=-1;stage.hidden=true;say('Join this table to see the game.');return}
  stage.hidden=false;
  if(game!==lastGame){select.value=lastGame=game;if(cab)BBAudio.speak('Welcome to '+machines[game],game)}
  if(!cab){
   const active=room?.status==='active';
   if(active&&!isActive)focus(true);
   isActive=active;
   const ver=game+':'+room?.id+':'+room?.version;
   if(ver!==lastVersion){
    lastVersion=ver;
    if(s&&previous&&previous.id===room.id&&previous.version<room.version){
     const old=previous.state;
     if(game==='slots'){if(s.rounds[p]>(old?.rounds[p]||0))BBAudio.cue('spin')}
     else if(game==='dominoes'){if(!old||s.board.length!==old.board.length)BBAudio.cue('tile')}
     else if(game==='craps'){if(s.rolls>old?.rolls)BBAudio.cue('dice')}
     else if(game==='roulette'){if(s.number!=null)BBAudio.cue('wheel')}
     else BBAudio.cue('card');
    }
    say(!room?tips[game]:room.status==='waiting'?'Copy your invite link to seat a second player.':
     s?.finished?(s.winner===null?'Draw.':s.winner===p?'You won.':'Opponent won.')+' '+(s.message||''):
     s?.locked?.[p]||s?.rounds?.[p]===5?'Waiting for the other seat.':
     s?.turn!=null&&s.turn!==p?'The other player is up.':s?.phase==='discard'?'Choose a card to discard or make a meld.':tips[game],
     !room?game:room.status==='waiting'?'wait':s?.finished?(s.winner===null?'tie':s.winner===p?'won':'lost'):
     s?.locked?.[p]||s?.rounds?.[p]===5||s?.turn!=null&&s.turn!==p?'other':'turn');
   }
  }
  paint();
 };
 if(cab){focus(true);say('Select a machine above. Play credits only.')}
 const script=document.createElement('script');script.src='/blueback3d.js';
 script.onload=()=>{try{renderer=window.mountBlueback(stage);paint()}catch(e){stage.hidden=true;console.warn(e)}};
 script.onerror=()=>{stage.hidden=true};document.head.append(script);
})();
