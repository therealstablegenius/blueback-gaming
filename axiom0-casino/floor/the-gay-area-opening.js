(()=>{
 const stage=document.getElementById('opening-film');
 const clip=document.getElementById('committee');
 const play=document.getElementById('play-film');
 function finish(){
  if(!stage.isConnected)return;
  stage.remove();clip.pause();clip.removeAttribute('src');clip.load();
  document.querySelector('#panel button')?.focus();
 }
 function begin(){
  clip.play().catch(()=>{play.hidden=false});
 }
 clip.onplaying=()=>{play.hidden=true};
 clip.onended=finish;
 clip.onerror=()=>{play.hidden=true;document.getElementById('skip-film')?.replaceChildren('Film unavailable · Continue')};
 play.onclick=begin;
 document.getElementById('skip-film').onclick=finish;
 stage.onkeydown=e=>{if(e.key==='Escape')finish()};
 begin();
})();
