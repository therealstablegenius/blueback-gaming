'use strict';
// The earlier floor used root hash routes; preserve saved bookmarks.
if (/^#\/(hallway|floor|dominoes|tv|studio|walk)$/.test(location.hash)) {
  location.replace('/casino-floor/'+location.hash);
}
const $=id=>document.getElementById(id),video=$('opening-video'),intro=$('opening');
BBAudio.banter($('ez-lobby'));
let replaySource=null,openerSeen=false;try{openerSeen=sessionStorage.getItem('blueback-intro')==='1'}catch{}
function closeOpening(){video.pause();intro.hidden=true;
 if(replaySource){replaySource.focus({preventScroll:true});replaySource=null}
 BBAudio.speak("Welcome to Blueback Gaming. I'm Ezmerelda. Choose a door, and I'll show you around.",'welcome');try{sessionStorage.setItem('blueback-intro','1')}catch{}}
video.addEventListener('ended',closeOpening);video.addEventListener('error',closeOpening);
$('opening-skip').onclick=closeOpening;BBAudio.bindVoice($('lobby-host'));BBAudio.bind($('lobby-sound'));BBAudio.media($('opening-sound'),video);
function replayIntro(event){
 replaySource=event.currentTarget;BBAudio.stop();intro.hidden=false;
 video.muted=!BBAudio.enabled;video.currentTime=0;
 $('opening-skip').focus({preventScroll:true});
 video.play().catch(()=>{if(!intro.hidden){video.muted=true;video.play().catch(closeOpening)}});
}
$('hrm-preview').onclick=$('replay-opening').onclick=replayIntro;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!intro.hidden)closeOpening()});
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(openerSeen||reduce)closeOpening();else video.play().catch(()=>{});
if(!reduce){let queued=false;addEventListener('scroll',()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{const h=document.querySelector('.hero-bg');h.style.transform='translate3d(0,'+Math.min(scrollY*.14,60)+'px,0) scale(1.03)';queued=false})},{passive:true})}
let current=null;
let refreshing=false,refreshAfter=0;
async function refresh(){
 if(refreshing)return;
 const player=current,box=$('lobby-tables');
 refreshing=true;
 try{
  const d=await BB.api(player?'/rooms':'/open');
  if(player!==current)return;
  refreshAfter=0;
  box.replaceChildren();
  if(!player){
 const solo=document.createElement('div');solo.className='solo-grid';for(const g of Object.keys(BB.names)){const c=d.counts&&d.counts.games[g],a=document.createElement('a');a.className='room-button';a.href='/room?game='+g+'&play=solo';a.textContent='Play '+BB.names[g]+' solo →'+(c&&c.playing+c.waiting?' · '+(c.playing+c.waiting)+' live':'');solo.append(a)}
 box.append(BB.text('p',(d.counts?d.counts.online+' playing now · '+d.counts.tables+' tables open':''),'muted'));
 box.append(BB.text('p','No account needed: play any table solo against Ezmerelda (AI house), or join someone waiting below. Practice credits only.','muted'),solo);
 for(const r of d.tables){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.host+' · waiting for a second player'));const a=document.createElement('a');a.className='room-button';a.href='/room?id='+encodeURIComponent(r.id);a.textContent='Join table →';card.append(left,a);box.append(card)}
  return;
  }
  if(!d.rooms.length)box.append(BB.text('p','No open tables yet. Choose a room to create one.','muted'));for(const r of d.rooms){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.players.filter(Boolean).join(' · ')+' · '+(r.status==='waiting'?'1 of 2 seats':r.status)));const a=document.createElement('a');a.className='room-button';a.href='/room?id='+encodeURIComponent(r.id);a.textContent=r.mine?'Open table →':'Join table →';card.append(left,a);box.append(card)}
 }catch(e){
  if(player!==current)return;
  refreshAfter=Date.now()+(e.retryMs||0);
  box.replaceChildren(BB.text('p',e.message,'error'));
 }finally{
  refreshing=false;
  if(player!==current)refresh();
 }
}
const refreshButton=$('refresh-tables');
const auth=BB.auth(u=>{
 current=u;
 refreshButton.textContent='Refresh';
 refreshButton.onclick=refresh;
 refresh();
},e=>{
 const notice=BB.text('p',e.limited?e.message:'We couldn’t connect to the table service.','error');
 notice.setAttribute('role','status');
 $('lobby-tables').replaceChildren(notice);
 refreshButton.textContent='Retry connection';
 refreshButton.onclick=()=>auth.checkSession();
});
setInterval(()=>{if(current&&!document.hidden&&Date.now()>=refreshAfter)refresh()},15000);
window.bluebackCabinetBusy=()=>false;
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
