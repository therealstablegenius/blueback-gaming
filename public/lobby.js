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
async function refresh(){const box=$('lobby-tables');if(!current){try{const d=await BB.api('/open');box.replaceChildren();
 const solo=document.createElement('div');solo.className='solo-grid';for(const g of Object.keys(BB.names)){const c=d.counts&&d.counts.games[g],a=document.createElement('a');a.className='room-button';a.href='/room?game='+g+'&play=solo';a.textContent='Play '+BB.names[g]+' solo →'+(c&&c.playing+c.waiting?' · '+(c.playing+c.waiting)+' live':'');solo.append(a)}
 box.append(BB.text('p',(d.counts?d.counts.online+' playing now · '+d.counts.tables+' tables open':''),'muted'));
 box.append(BB.text('p','No account needed: play any table solo against Ezmerelda (AI house), or join someone waiting below. Practice credits only.','muted'),solo);
 for(const r of d.tables){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.host+' · waiting for a second player'));const a=document.createElement('a');a.className='room-button';a.href='/room?id='+encodeURIComponent(r.id);a.textContent='Join table →';card.append(left,a);box.append(card)}
 }catch(e){box.replaceChildren(BB.text('p',e.message,'error'))}return}try{const d=await BB.api('/rooms');box.replaceChildren();if(!d.rooms.length)box.append(BB.text('p','No open tables yet. Choose a room to create one.','muted'));for(const r of d.rooms){const card=document.createElement('div');card.className='open-table';const left=document.createElement('div');left.append(BB.text('b',BB.names[r.game]),BB.text('small',r.players.filter(Boolean).join(' · ')+' · '+(r.status==='waiting'?'1 of 2 seats':r.status)));const a=document.createElement('a');a.className='room-button';a.href='/room?id='+encodeURIComponent(r.id);a.textContent=r.mine?'Open table →':'Join table →';card.append(left,a);box.append(card)}}catch(e){box.replaceChildren(BB.text('p',e.message,'error'))}}
const auth=BB.auth(u=>{current=u;refresh()});$('refresh-tables').onclick=refresh;setInterval(()=>{if(current&&!document.hidden)refresh()},15000);
window.bluebackCabinetBusy=()=>false;
if('serviceWorker'in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
// Your London, kept on this device by the game (london-chapter-core.js): stages, horse, bell, curse.
try{const r=(JSON.parse(localStorage.getItem('bb-truth-ave-v1')||'{}')||{}).ldn,el=$('london-curse');if(el&&r&&(r.stage||r.horse||r.bell))el.textContent='STAGES '+Math.max(0,Math.min(9,Number(r.stage)||0))+'/9 · HORSE '+(r.horse?'STOLEN':'NOT YET')+' · BELL '+(r.bell?'RUNG':'SILENT')+' · CURSE: '+(r.curse==='broken'?'BROKEN '+String(r.date||'').slice(0,20):'ACTIVE')}catch{}
