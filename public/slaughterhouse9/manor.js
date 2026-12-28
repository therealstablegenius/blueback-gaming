// Howard Rice Estate • after the Act IX radio check.
import {Vector4,VideoTexture,SRGBColorSpace} from '/casino-floor/three.module.js';
import {account,buyRoom,rooms,saveKeys,fmt} from './estate-ledger.js';
import {channels,periods,programming,saveProgram,tvKey,onAir,exportLineup} from './manor-tv.js';
import {houseFilm} from './manor-lineup.js';
import {roads,stops,itinerary,turns} from './manor-roads.js';
import {manorWorld} from './manor-world.js';

const tabs=[['house','Mansion'],['farm','Farm'],['sky','Roads'],['rooms','Rooms'],['tv','TV']];
const icons={
  house:'M2 8L12 2L22 8ZM4 10V18M9 10V18M15 10V18M20 10V18M2 21H22',
  farm:'M3 21V10L6 5L12 2L18 5L21 10V21ZM8 21V12H16V21M8 12L16 21M16 12L8 21M10 7H14',
  sky:'M2 6L9 3L15 6L22 3V18L15 21L9 18L2 21ZM9 3V18M15 6V21',
  rooms:'M3 19V6M3 14H21V19M8 14V9H17Q21 9 21 14M3 10H8M3 16H21',
  tv:'M2 4H22V18H2ZM8 21H16M12 18V21M10 8L15 11L10 14Z',
  reset:'M5 8A8 8 0 1 1 5 16M5 3V8H10',
  full:'M9 3H3V9M15 3H21V9M21 15V21H15M9 21H3V15',
  left:'M15 5L8 12L15 19',right:'M9 5L16 12L9 19',plus:'M5 12H19M12 5V19',minus:'M5 12H19'
};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
const press=(action,label,cls='',attr='')=>'<button type="button" class="'+cls+'" data-act="'+action+'" '+attr+'>'+label+'</button>';
const btn=(key,label)=>press(key,icon(key),'mh-ic','aria-label="'+label+'" title="'+label+'"');
const farmPlaces={farm:'Farmstead',horses:'Horses',cattle:'Angus cattle',yard:'Goats & hens'};
const labels={house:'Howard’s Mansion',farm:'The farmstead',horses:'Horse paddock',cattle:'Black Angus pasture',yard:'Goats & hens',sky:'The estate roads'};
const kicker={house:'95th Street   /   Kansas City',farm:'19 animals   /   4 species',horses:'Quarter horse, Arabian & Clydesdale',cattle:'Five head   /   Pasture Road',yard:'Four goats   /   Seven chickens',sky:'Six roads   /   Private grounds'};
const liveName=id=>channels.find(([key])=>key===id)?.[1]||'';
const options=(list,value)=>list.map(([id,label])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+label+'</option>').join('');
const control=(a,title,on)=>press(a,title,'','aria-pressed="'+on+'"');
function mapView(){
  return '<svg class="mh-plan" viewBox="-80 -56 248 183" role="img" aria-label="The six roads run from the gate to the mansion, around the livestock pens and back past the orchard.">'+
    '<path d="M-80 77H168" stroke="#195661" stroke-width="23"/>'+
    roads.map(({points},i)=>'<polyline id="mh-r'+i+'" points="'+points.map(a=>a.join(',')).join(' ')+'" />').join('')+
    Object.entries(stops).map(([k,{p:[x,z]}])=>'<circle cx="'+x+'" cy="'+z+'" r="3.3"/><text x="'+x+'" y="'+(z<0?z-8:z+15)+'">'+({gate:'Gate',house:'Mansion',stable:'Barn',field:'Pens',mill:'Mill',orchard:'Orchard'})[k]+'</text>').join('')+
    '<circle id="mh-pin" cx="0" cy="103" r="5.5"/></svg>';
}

export function openManor({renderer,exit,store,preview=false}){
  if(!account(store).open)throw Error('Act IX is required');
  store??=localStorage;
  const world=manorWorld(renderer);
  const root=document.createElement('div'),prior=document.activeElement;
  const abort=new AbortController();
  const listen=(el,k,fn,opts={})=>el.addEventListener(k,fn,{...opts,signal:abort.signal});
  root.id='manor';root.setAttribute('role','region');root.setAttribute('aria-label','Howard Rice Estate');
  root.innerHTML=`
    <div class="mh-stage" tabindex="0" role="img" aria-label="Estate view. Drag to orbit or use the arrow keys."></div>
    <div class="mh-bar">
      <div class="mh-stamp" aria-hidden="true">HR</div>
      <div class="mh-brand">Slaughterhouse <b>9</b><small>Howard Rice Estate</small></div>
      <span class="mh-bal"></span>${press('exit',preview?'Title screen':'Back to game')}
    </div>
    <div class="mh-tools">${btn('left','Rotate left')+btn('right','Rotate right')+btn('minus','Zoom out')+btn('plus','Zoom in')+btn('reset','Reset view')+btn('full','Toggle clear view')}</div>
    <div class="mh-bottom"><div><small class="mh-zone"></small><h2></h2></div><div class="mh-actions"></div></div>
    <div class="mh-side" hidden><div class="mh-content"></div><span class="mh-alert" role="status"></span></div>
    <div class="mh-nav" role="group" aria-label="Estate destinations">${tabs.map(([key,label])=>press(key,icon(key)+label)).join('')}</div>`;
  document.body.append(root);
  const el=sel=>root.querySelector(sel),stage=el('.mh-stage'),side=el('.mh-side'),content=el('.mh-content');
  const focus=a=>el('[data-act="'+a+'"]')?.focus({preventScroll:true});
  const notify=s=>el('.mh-alert').textContent=s;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let tab='house',place='house',chosen=rooms[0],entered=false,confirming=false,busy=false,dead=false,clear=false;
  let tv,air='off',ride=null,metres=0,moving=false,at='gate',clock=0,last=0,drag;
  let state=account(store),dirty=true,wasTime=0;
  const invalidate=()=>{dirty=true;};
  listen(window,'resize',invalidate);
  listen(renderer.domElement,'webglcontextrestored',invalidate);
  listen(document,'visibilitychange',invalidate);
  const owns=r=>state.complete&&state.keys.includes(r.id);
  const current=()=>entered&&owns(chosen)?chosen:null;
  function viewText(title,line,actions=''){
    el('h2').textContent=title;el('.mh-zone').textContent=line;
    el('.mh-actions').innerHTML=actions;
    stage.setAttribute('aria-label',title+'. Drag to look around. Use plus and minus to zoom.');
  }
  function frontDesk(){
    const r=chosen,paid=owns(r);
    viewText(entered?r.name:'Guest rooms',entered?'Checked in  /  Room '+r.number:'Howard Rice Estate');
    if(entered){
      return `<small>Room ${r.number} &nbsp; / &nbsp; Key saved</small><h3>${r.name}</h3><p>${r.view}</p>
        ${press('tv','Watch TV','mh-primary')}${press('leave','Back to guest rooms','mh-wide')}
        <p class="mh-muted">Return any time on this save. You won’t be charged again.</p>`;
    }
    const menu=rooms.map(q=>control('room-'+q.id,'<span>'+q.number+' &nbsp; '+q.name+'</span><b>'+(owns(q)?'Key held':fmt(q.price)+' CR')+'</b>',r===q)).join('');
    const message=state.complete?'Buy a permanent key with earned game credits.':('Clear all nine acts to buy a key. You have '+state.count+' of 9.');
    const action=confirming?
      `<p class="mh-question">Spend ${r.price} CR on this key? You’ll have ${fmt(state.credits-r.price)} CR left.</p><div class="mh-row">${press('cancel','Cancel')}${press('confirm','Confirm key','mh-primary')}</div>`:
      press('buy',paid?'Enter room':!state.complete?'Rooms locked':state.credits<r.price?'Insufficient credits':'Buy key · '+r.price+' CR','mh-primary',!paid&&(!state.complete||state.credits<r.price)?'disabled':'');
    return `<small>Front desk &nbsp; / &nbsp; ${state.count} of 9</small><h3>Stay at the mansion</h3><p>${message}</p>
      <div class="mh-list">${menu}</div><p>${r.view}</p>${action}
      <p class="mh-muted">Virtual rooms only. No cash value. ${preview?'Demo keys belong to this preview.':'Keys stay in this browser.'}</p>`;
  }
  const stations=channels.filter(([id])=>id!=='film'||preview||houseFilm);
  let film,filmMap,localURL,fileName='',failedFilm=false;
  function removeFilm(){
    if(film){
      film.onerror=film.onloadeddata=null;film.pause();
      film.removeAttribute('src');film.load();film=null;
    }
    if(localURL)URL.revokeObjectURL(localURL);
    filmMap?.dispose();filmMap=null;localURL=null;fileName='';
  }
  function loadFilm(file){
    removeFilm();failedFilm=false;
    const video=document.createElement('video');
    video.playsInline=true;video.loop=true;video.muted=true;video.preload='auto';
    video.onloadeddata=()=>{
      if(dead||film!==video)return;
      filmMap=new VideoTexture(video);filmMap.colorSpace=SRGBColorSpace;filmMap.needsUpdate=true;
      dirty=true;
      if(file)notify('Film ready on this device. Select House film in any time block.');
    };
    video.onerror=()=>{
      if(dead||film!==video)return;
      failedFilm=true;dirty=true;notify('Video unavailable. Showing the Blueback guide.');
    };
    film=video;
    if(file){fileName=file.name;localURL=URL.createObjectURL(file);}
    video.src=file?localURL:'./manor-program.mp4';
    video.load();
  }
  function television(){
    tv=programming(store,chosen.id);air=onAir(tv);
    viewText('Room '+chosen.number,liveName(air));
    return `<small>Room ${chosen.number} &nbsp; / &nbsp; Television</small><h3>Now showing</h3>
      <label for="mh-mode">Channel</label><select id="mh-mode">${options([['auto','Follow schedule'],...stations],tv.mode)}</select>
      ${preview?'<label class="mh-file">Preview a video locally (muted)<input type="file" id="mh-film" accept="video/mp4,video/webm"></label><span id="mh-file-name"></span>':''}
      <h4>Daily schedule</h4><p class="mh-muted">Kansas City time. Saving starts this schedule on the room TV.</p>
      ${periods.map((period,i)=>'<label class="mh-period"><span>'+period+'</span><select data-slot="'+i+'">'+options(stations,tv.plan[i])+'</select></label>').join('')}
      ${press('schedule','Save schedule','mh-primary')}
      ${preview?press('export','Export all TV schedules','mh-wide')+'<p class="mh-muted">Exports saved schedules for all three rooms. Video files stay on your device.</p>':''}
      ${press('backroom','Back to room','mh-wide')}`;
  }
  function roadDesk(){
    const go=turns(at).map(({index,reverse,to})=>press('road-'+index+(reverse?'-r':''),'<span>'+roads[index].name+'</span><b>'+stops[to].label+'</b>')).join('');
    viewText(ride?ride.name:'The estate roads',ride?stops[ride.start].label+' to '+stops[ride.dest].label:kicker.sky);
    const paths=ride?`<h3>${ride.name}</h3><p>To ${stops[ride.dest].label}</p><progress id="mh-progress" aria-label="Distance along road" value="${metres}" max="${ride.length}"></progress>
       <div class="mh-row">${press('move',moving?'Pause':'Continue','mh-primary')}${press('arrive','Go to stop')}</div>
       <p class="mh-muted">Drag to look around. Pause and use W or S to move along the road.</p>`:
       '<h3>'+stops[at].label+'</h3><p>Take a road from this stop.</p><div class="mh-list">'+go+'</div>'+
       (at==='house'?press('house','Visit mansion','mh-primary'):at==='stable'?press('farm-horses','See horses','mh-primary'):at==='field'?press('farm-yard','Visit stock pens','mh-primary'):'');
    return '<small>Private grounds &nbsp; / &nbsp; 6 roads</small>'+mapView()+paths+
      '<label for="mh-stop">Jump to a junction</label><select id="mh-stop">'+options(Object.entries(stops).map(([id,q])=>[id,q.label]),at)+'</select>';
  }
  function pin(){
    const {x,z}=ride?ride.sample(metres):{x:stops[at].p[0],z:stops[at].p[1]};
    const node=el('#mh-pin');
    node.setAttribute('cx',x);node.setAttribute('cy',z);
    if(ride){
      el('#mh-progress').value=metres;
      el('#mh-r'+roads.findIndex(r=>r.name===ride.name)).classList.add('mh-route');
    }
  }
  function render(action){
    dirty=true;state=account(store);notify('');
    if(!state.open){exit();return;}
    if(entered&&!owns(chosen)){entered=false;tab='rooms';}
    if(tab==='tv'&&!entered)tab='rooms';
    el('.mh-bal').textContent=(preview?'Preview · ':'')+state.count+'/9  ·  '+fmt(state.credits)+' CR';
    for(const b of root.querySelectorAll('.mh-nav button'))b.setAttribute('aria-pressed',String(b.dataset.act===tab));
    const tray=['sky','rooms','tv'].includes(tab);
    side.hidden=!tray;root.classList.toggle('mh-split',tray);
    if(tab==='sky'){content.innerHTML=roadDesk();pin();}
    else if(tab==='rooms')content.innerHTML=frontDesk();
    else if(tab==='tv'){
      content.innerHTML=television();
      if(preview)el('#mh-file-name').textContent=fileName||'Local file for this visit only';
    }
    else {
      content.textContent='';
      const actions=tab==='farm'?Object.entries(farmPlaces).map(([id,name])=>control('farm-'+id,name,place===id)).join(''):
        press('farm','Visit farm')+press('rooms','Choose a room','mh-primary');
      viewText(labels[place],kicker[place],actions);
    }
    if(action)focus(action);
  }
  function change(dest){
    confirming=false;moving=false;ride=null;world.reset();
    if(dest==='tv'&&!entered){
      const key=rooms.find(owns);
      if(!key){change('rooms');notify('You need a room key to watch TV.');return;}
      chosen=key;entered=true;
    }
    if(dest!=='tv'&&dest!=='rooms')entered=false;
    tab=dest;
    place=dest==='farm'?'farm':dest==='sky'?'sky':'house';
    side.scrollTop=0;render(dest);
  }
  function arrive(){
    at=ride.dest;ride=null;moving=false;metres=0;world.reset();
    render();side.scrollTop=0;stage.focus();
  }
  function setClear(on){
    dirty=true;clear=on;root.classList.toggle('mh-clear',clear);
    el('[data-act="full"]').setAttribute('aria-pressed',String(clear));
    if(on)stage.focus({preventScroll:true});
  }
  async function handle(a){
    if(dead||busy)return;
    dirty=true;
    if(a==='exit'){exit();return;}
    if(a==='full')return setClear(!clear);
    if(a==='left'||a==='right')return world.orbit(a==='left'?-.24:.24);
    if(a==='plus'||a==='minus')return world.zoom(a==='plus'?.89:1.13);
    if(a==='reset')return world.reset();
    if(tabs.some(([key])=>a===key))return change(a);
    if(a.startsWith('farm-')){
      place=a.slice(5);tab='farm';ride=null;moving=false;entered=false;world.reset();return render(a);
    }
    if(a.startsWith('road-')){
      const [,index,rev]=a.split('-');
      ride=itinerary(Number(index),!!rev);metres=0;moving=!motion.matches;
      world.reset();render();stage.focus();return;
    }
    if(a==='move'&&ride){moving=!moving;el('[data-act="move"]').textContent=moving?'Pause':'Continue';return;}
    if(a==='arrive'&&ride)return arrive();
    if(a.startsWith('room-')){
      chosen=rooms.find(r=>r.id===a.slice(5));confirming=false;return render(a);
    }
    if(a==='leave'){entered=false;return change('rooms');}
    if(a==='cancel'){confirming=false;return render('buy');}
    if(a==='buy'){
      if(!owns(chosen)){confirming=state.complete&&state.credits>=chosen.price;return render('cancel');}
      entered=true;world.reset();return render('leave');
    }
    if(a==='confirm'&&confirming){
      busy=true;
      try{
        const result=await buyRoom(chosen.id,store,()=>!dead&&confirming);
        if(dead)return;
        entered=result==='owned'||result==='bought';confirming=false;world.reset();render(entered?'leave':'buy');
        notify(entered?'Key saved for room '+chosen.number+'.':'Check your progress and balance. No charge.');
      }catch{if(!dead){confirming=false;render();notify('Could not verify that save. Check your keys before retrying.');}}
      finally{busy=false;}
    }
    if(a==='export'&&preview&&current()){
      const url=URL.createObjectURL(new Blob([exportLineup(store)],{type:'text/javascript'}));
      const link=document.createElement('a');link.href=url;link.download='manor-lineup.js';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),5000);
      notify('Saved lineup exported. Keep the house film separate.');return;
    }
    if(a==='backroom')return change('rooms');
    if(a==='schedule'&&current()){
      const plan=[...root.querySelectorAll('[data-slot]')].map(n=>n.value);
      try{saveProgram(store,chosen.id,'auto',plan);render('schedule');notify('Daily schedule saved on this device.');}
      catch{notify('Could not save this schedule. Check browser storage.');}
    }
  }
  listen(root,'click',e=>{
    const a=e.target.closest('[data-act]')?.dataset.act;
    if(a)handle(a);
  });
  listen(root,'change',e=>{
    dirty=true;
    if(e.target.id==='mh-stop'){at=e.target.value;return change('sky');}
    if(e.target.id==='mh-film'&&preview&&current()){
      const file=e.target.files[0];
      if(!file)return;
      if(!['video/mp4','video/webm'].includes(file.type)){notify('Choose an MP4 or WebM file.');return;}
      loadFilm(file);el('#mh-file-name').textContent=fileName;
      el('#mh-mode').value='film';el('#mh-mode').dispatchEvent(new Event('change',{bubbles:true}));
      return;
    }
    if(e.target.id==='mh-mode'&&current()){
      try{
        saveProgram(store,chosen.id,e.target.value,tv.plan);tv=programming(store,chosen.id);
        notify('Channel saved for room '+chosen.number+'.');
      }catch{e.target.value=tv.mode;notify('Unable to save the channel on this device.');}
    }
  });
  listen(root,'keydown',e=>{
    e.stopPropagation();
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'){
      if(clear)setClear(false);
      else if(confirming)handle('cancel');
      else if(tab==='tv')handle('backroom');
      else if(entered)handle('leave');
      else if(tab!=='house')change('house');
      else handle('exit');
      e.preventDefault();return;
    }
    if(e.target.tagName==='SELECT')return;
    if(ride&&['KeyW','KeyS'].includes(e.code)&&!moving){
      dirty=true;metres=Math.max(0,metres+(e.code==='KeyW'?1.7:-1.7));
      if(metres>=ride.length)arrive();else pin();
      e.preventDefault();return;
    }
    if(e.target!==stage)return;
    const a={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'plus',ArrowDown:'minus','+':'plus','-':'minus',f:'full'}[e.key];
    if(a){e.preventDefault();handle(a);}
  });
  listen(stage,'pointerdown',e=>{
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};stage.setPointerCapture(e.pointerId);
  });
  listen(stage,'pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    dirty=true;world.orbit((drag.x-e.clientX)*.006,(drag.y-e.clientY)*.004);
    drag.x=e.clientX;drag.y=e.clientY;
  });
  listen(stage,'lostpointercapture',()=>drag=null);
  listen(stage,'wheel',e=>{e.preventDefault();dirty=true;world.zoom(e.deltaY>0?1.065:.94);},{passive:false});
  if(!preview)listen(window,'storage',e=>{
    if(e.key===null||saveKeys.includes(e.key)||e.key===tvKey){
      confirming=false;render();if(!dead)notify('Updated from another tab.');
    }
  });
  const viewport=new Vector4();
  const canvas=renderer.domElement;
  function draw(){
    if(dead||document.hidden)return;
    const minute=Math.floor(Date.now()/60000);
    if(!dirty&&motion.matches&&!moving&&minute===wasTime&&!(film&&!film.paused))return;
    wasTime=minute;
    const now=performance.now(),dt=last?Math.min(.1,(now-last)/1000):0;last=now;
    if(!motion.matches)clock+=dt;
    if(ride&&moving&&!document.hidden){
      metres=Math.min(ride.length,metres+dt*10.6);
      if(metres>=ride.length)arrive();else pin();
    }
    const room=current();
    if(room){
      if(dirty&&tab!=='tv')tv=programming(store,room.id);
      let next=onAir(tv);
      if(next==='film'){
        if(!preview&&houseFilm&&!film)loadFilm(null);
        if(!film||failedFilm){
          if(tab==='tv')notify(preview?'Choose a video to preview House film. The guide plays until a file is available.':'House film unavailable. Showing the guide.');
          next='guide';
        }else if(filmMap&&film.paused){
          film.play().catch(()=>{failedFilm=true;dirty=true;});
        }
      }
      if(next!==air&&tab==='tv')el('.mh-zone').textContent=liveName(next);
      air=next;
    }
    if((!room||air!=='film')&&film&&!film.paused)film.pause();
    dirty=false;
    const rect=stage.getBoundingClientRect(),full=canvas.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0||!full.width||!full.height)return;
    const sx=canvas.width/renderer.getPixelRatio()/full.width,sy=canvas.height/renderer.getPixelRatio()/full.height;
    renderer.getViewport(viewport);
    try{
      renderer.setViewport((rect.left-full.left)*sx,(full.bottom-rect.bottom)*sy,rect.width*sx,rect.height*sy);
      world.draw({aspect:rect.width/rect.height,place,room,t:clock,air,road:ride?.sample(metres),watch:tab==='tv',film:filmMap});
    }finally{renderer.setViewport(viewport.x,viewport.y,viewport.z,viewport.w);}
  }
  function dispose(){
    if(dead)return;
    dead=true;abort.abort();removeFilm();root.remove();world.dispose();
    if(prior?.isConnected)prior.focus({preventScroll:true});
  }
  render();focus('exit');
  return {draw,dispose};
}
