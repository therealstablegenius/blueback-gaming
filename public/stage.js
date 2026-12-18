(()=>{
 const $=id=>document.getElementById(id),cab=$('reels'),body=document.body;
 const nav=document.createElement('nav');
 nav.className='deck';nav.setAttribute('aria-label','Machine and display');
 nav.innerHTML='<a href="/#rooms">◆ Lobby</a><select aria-label="Switch machine"></select><button type="button" id="focus">Focus</button><button id="voice" aria-pressed="false">Voice off</button>';
 body.prepend(nav);
 const select=nav.querySelector('select'),mode=$('game-select');
 const machines={classic:'Classic 777',single:'5 reels · 1 line',five:'5 reels · 5 lines',slots:'777 duel',blackjack:'Blackjack',poker:'Five-card draw',baccarat:'Baccarat',roulette:'Roulette',dominoes:'Dominoes',craps:'Craps',solitaire:'Solitaire',tunk:'Tunk','pitty-pat':'Pitty Pat'};
 const isMachine=k=>['classic','single','five'].includes(k);
 for(const [key,label] of Object.entries(machines))select.add(new Option(label,key));
 let focused=false,voice=false,frame,renderer,lastLine='',lastGame='',lastVersion='',isActive=false;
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
  const sync=()=>{select.disabled=mode.disabled;for(const o of mode.options)select.querySelector('[value="'+o.value+'"]').disabled=o.disabled};
  new MutationObserver(sync).observe(mode,{attributes:true,subtree:true});sync();
 }
 const stage=document.createElement('div');stage.className='stage';stage.setAttribute('aria-hidden','true');
 if(cab)cab.after(stage);else $('room-setup').before(stage);
 const guide=document.createElement('div');guide.className='guide';
 guide.innerHTML='<b>EZMERELDA</b><span></span>';const line=guide.lastElementChild;
 (cab?document.querySelector('.canvas-frame'):stage).after(guide);
 function speak(){
  if(!voice||!lastLine||!window.speechSynthesis)return;
  const local=speechSynthesis.getVoices().find(v=>v.localService&&/^en/i.test(v.lang));
  if(!local){$('voice').textContent='Text only';return}
  const msg=new SpeechSynthesisUtterance(lastLine);msg.voice=local;speechSynthesis.cancel();speechSynthesis.speak(msg);
 }
 if(cab){
  const sound=$('sound-toggle');
  new MutationObserver(()=>{$('voice').textContent=sound.textContent;$('voice').setAttribute('aria-pressed',sound.getAttribute('aria-pressed'))}).observe(sound,{attributes:true,childList:true});
  $('voice').textContent='Sound off';$('voice').onclick=()=>sound.click();
 }
 else $('voice').onclick=()=>{voice=!voice;$('voice').textContent=voice?'Voice on':'Voice off';$('voice').setAttribute('aria-pressed',String(voice));if(voice)speak();else window.speechSynthesis?.cancel()};
 function say(text){if(text!==lastLine){line.textContent=lastLine=text;speak()}}
 const tips={poker:'Select the cards you want to replace, then lock your draw.',dominoes:'Select a tile, then play a matching end. Draw if nothing fits.',blackjack:'Hit, stand or double on your opening hand.',slots:'Spin five times. The higher total wins.',roulette:'Predict red, black or green zero.',baccarat:'Choose Player, Banker or Tie.',solitaire:'Build down in alternating colors. Move aces to the foundations.',craps:'Place practice chips and mark ready before the shooter rolls.',tunk:'Draw first, then meld or discard. Drop before drawing.', 'pitty-pat':'Match the upcard or turn the next stock card.'};
 window.stageWelcome=(w,game)=>{
  if(frame?.game===game&&!frame.room&&tips[game])say((w.friendly?'Welcome to the table. ':'')+tips[game]);
 };
 function paint(){
  if(!renderer||!frame)return;
  try{renderer(frame);body.classList.add('rendered')}
  catch(err){console.warn('3D unavailable',err);renderer=null;body.classList.remove('rendered');stage.hidden=true}
 }
 window.stageFrame=data=>{
  frame=data;const {game,room}=data,s=room?.state,p=room?.seat;
  if(!game){select.selectedIndex=-1;stage.hidden=true;say('Join this table to see the game.');return}
  stage.hidden=false;
  if(game!==lastGame){select.value=lastGame=game}
  if(!cab){
   const active=room?.status==='active';
   if(active&&!isActive)focus(true);
   isActive=active;
   const ver=game+':'+room?.id+':'+room?.version;
   if(ver!==lastVersion){
    lastVersion=ver;
    say(!room?tips[game]:room.status==='waiting'?'Copy your invite link to seat a second player.':
     s?.finished?(s.winner===null?'Draw.':s.winner===p?'You won.':'Opponent won.')+' '+(s.message||''):
     s?.locked?.[p]||s?.rounds?.[p]===5?'Waiting for the other seat.':
     s?.turn!=null&&s.turn!==p?'The other player is up.':s?.phase==='discard'?'Choose a card to discard or make a meld.':tips[game]);
   }
  }
  paint();
 };
 if(cab){focus(true);say('Select a machine above. Play credits only.')}
 const script=document.createElement('script');script.src='/blueback3d.js';
 script.onload=()=>{try{renderer=window.mountBlueback(stage);paint()}catch(e){stage.hidden=true;console.warn(e)}};
 script.onerror=()=>{stage.hidden=true};document.head.append(script);
})();
