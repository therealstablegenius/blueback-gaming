const valid=s=>/^[0-9A-Z]{6}$/.test(s);
const idOK=i=>Number.isInteger(i)&&i>0&&i<5;
function clean({stage,phase,progress,lane}){
  return {stage:stage==='den'?'den':'route',
    phase:['ready','play','pause','lost','won','quiz'].includes(phase)?phase:'pause',
    progress:Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0,lane:[0,1,2].includes(lane)?lane:1};
}
export function crew({act,onKill,onSignal,onCover}){
  const menu=document.createElement('button'),box=document.createElement('dialog'),bar=document.createElement('aside');
  menu.id='crew';menu.setAttribute('aria-haspopup','dialog');
  document.getElementById('map').before(menu);
  box.id='crew-room';box.setAttribute('aria-labelledby','crew-title');
  box.innerHTML=`<div class="crew-row"><h2 id="crew-title">Co-op radio</h2><button id="crew-back">Close</button></div>
    <p class="crew-band">ACT ${act} &nbsp; / &nbsp; UP TO 4 PLAYERS</p>
    <div id="crew-lobby">
      <button id="crew-host" class="primary">Host a room</button>
      <form><label for="crew-code">Or join with a room code</label>
      <div class="crew-row"><input id="crew-code" required placeholder="ABC123" minlength="6" maxlength="6" pattern="[a-zA-Z0-9]{6}" spellcheck="false" autocomplete="off" autocapitalize="characters"><button>Join</button></div></form>
    </div>
    <div id="crew-invite"><strong></strong>
      <div class="crew-row"><input aria-label="Invite link" readonly><button>Copy link</button></div>
      <div id="crew-team"></div>
    </div>
    <p role="status"></p>
    <button id="crew-leave">Leave room</button>
    <div class="crew-help">Start when you’re ready. Each player moves and retries independently. Collect signals together in Act I. In the same cave, each kill helps the team.<br><br>
      Tap <b>Cover</b> or press <b>C</b> every 6 seconds. Send a pulse on the street or covering fire in caves. On other routes, Cover clears threats, repairs damage or buys teammates time.</div>`;
  bar.id='crew-bar';bar.setAttribute('aria-label','Teammates');
  bar.innerHTML='<div id="crew-peers"></div><button aria-keyshortcuts="C">Cover · C</button>';
  document.body.append(box);document.getElementById('hud').append(bar);
  const $=s=>box.querySelector(s),status=$('[role=status]'),code=$('#crew-code'),leave=$('#crew-leave');
  const invite=$('#crew-invite input'),key=bar.querySelector('button'),peers=new Map();
  let ws=null,me=0,room='',pending,cool=0,previous=-Infinity,waiting=0;
  let local=clean({phase:'ready'}),sent=null;
  function cooldown(){
    const left=Math.max(0,Math.ceil((cool-performance.now())/1000));
    if(waiting!==left){key.textContent=left?'Cover '+left+'s':'Cover · C';waiting=left}
    key.disabled=!!left||!peers.size;
  }
  function display(){
    menu.textContent=me?'P'+me+' +'+peers.size:ws?'Link…':'Co-op';
    menu.classList.toggle('on',!!me);
    menu.setAttribute('aria-label',me?'Co-op room, player '+me+' and '+peers.size+' teammates':'Co-op');
    $('#crew-lobby').hidden=!!ws;$('#crew-invite').hidden=!me;leave.hidden=!ws;
    leave.textContent=me?'Leave room':'Cancel';bar.hidden=!me;
    if(!me)return;
    $('#crew-invite strong').textContent='Room '+room+'   /   You’re P'+me;
    roster();
  }
  function roster(){
    const lines=[];
    for(const [id,p] of peers){
      lines.push('P'+id+' '+(p.stage==='den'?'Cave':'Route')+' '+p.phase+' '+Math.round(100*p.progress)+'% '+['L','M','R'][p.lane]);
    }
    const text=lines.join('\n')||'Waiting for teammates';
    for(const el of [$('#crew-team'),bar.firstChild])if(el.textContent!==text)el.textContent=text;
    cooldown();
  }
  function show(){
    if(document.body.dataset.phase==='play')document.getElementById('pause').click();
    if(!box.open)box.showModal();
  }
  function disconnect(msg=''){
    clearTimeout(pending);
    if(ws){ws.onmessage=ws.onclose=ws.onerror=null;ws.close();ws=null}
    room='';me=0;peers.clear();sent=null;cool=0;
    status.textContent=msg;display();
  }
  function send(msg){
    if(!me||ws?.readyState!==1)return false;
    try{ws.send(JSON.stringify(msg));return true}catch{failed();return false}
  }
  function sync(now){
    if(!me)return;
    if(sent&&sent.phase===local.phase&&sent.stage===local.stage&&now-previous<250)return;
    if(send({t:'state',...local})){previous=now;sent=local}
  }
  function failed(){
    const wasJoined=!!me;
    disconnect(wasJoined?'Room disconnected. Join again or keep playing solo.':'Could not connect. Check the code, act and room capacity, then retry.');
    if(!box.open){
      menu.textContent='Offline';menu.setAttribute('aria-label','Co-op offline, retry');
      if(!wasJoined)show();
    }
  }
  function addPeer(p){
    if(idOK(p.id)&&p.id!==me)peers.set(p.id,clean({phase:'ready',...p}));
  }
  function receive(e){
    let m;
    try{m=JSON.parse(e.data)}catch{return}
    if(!m||typeof m!=='object')return;
    if(m.t==='welcome'&&!me){
      if(!valid(m.room)||!idOK(m.id)||!Array.isArray(m.peers))return failed();
      clearTimeout(pending);room=m.room;me=m.id;
      for(const p of m.peers)if(p)addPeer(p);
      const url=new URL(location.pathname,location.origin);
      url.searchParams.set('act',act);url.searchParams.set('room',room);
      invite.value=url.href;code.value=room;status.textContent='Connected. Close this panel to play.';
      sync(performance.now());display();return;
    }
    if(!me||!idOK(m.id)||m.id===me)return;
    if(m.t==='join'||m.t==='state'){
      addPeer(m);if(m.t==='join')display();else roster();
    }else if(m.t==='leave'){
      peers.delete(m.id);display();
    }else if(peers.has(m.id)&&local.phase==='play'&&document.body.dataset.phase==='play'){
      if(m.t==='cover')onCover?.(m.id);
      else if(Number.isInteger(m.index)&&m.index>=0){
        if(m.t==='kill'&&m.index<32&&local.stage==='den')onKill?.(m.index,m.id);
        if(m.t==='signal'&&m.index<11&&local.stage==='route'&&act===1)onSignal?.(m.index,m.id);
      }
    }
  }
  function connect(value){
    if(ws)return;
    const url=new URL('/slaughterhouse9/ws',location.href);
    url.protocol=location.protocol==='https:'?'wss:':'ws:';
    url.searchParams.set('act',act);if(value)url.searchParams.set('room',value);
    status.textContent='Connecting…';
    try{ws=new WebSocket(url.href)}catch{return failed()}
    ws.onmessage=receive;ws.onclose=ws.onerror=failed;
    pending=setTimeout(failed,10000);display();
  }
  function state(s){
    local=clean(s);
    if(me){sync(performance.now());if(waiting)cooldown()}
  }
  function event(t,index){
    if(!me||local.phase!=='play')return false;
    if(t==='kill'&&local.stage!=='den'||t==='signal'&&(act!==1||local.stage!=='route'))return false;
    if(t!=='cover'&&(!Number.isInteger(index)||index<0||index>(t==='kill'?31:10)))return false;
    sync(performance.now());return send({t,index});
  }
  function cover(){
    if(!peers.size||document.body.dataset.phase!=='play'||cool>performance.now()||!event('cover'))return;
    cool=performance.now()+6000;cooldown();
  }
  function keyboard(e){
    if(box.open){e.stopPropagation();return}
    if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey)cover();
  }
  menu.onclick=show;key.onclick=cover;
  $('#crew-back').onclick=()=>box.close();
  leave.onclick=()=>disconnect('Disconnected. You can keep playing solo.');
  $('#crew-host').onclick=()=>connect('');
  $('form').onsubmit=e=>{e.preventDefault();const v=code.value.trim().toUpperCase();if(valid(v))connect(v)};
  $('#crew-invite button').onclick=async()=>{
    try{await navigator.clipboard.writeText(invite.value);status.textContent='Invite link copied.'}
    catch{invite.focus();invite.select();status.textContent='Select Copy to share the highlighted link.'}
  };
  window.addEventListener('keydown',keyboard,true);display();
  const query=new URLSearchParams(location.search),invited=query.get('room')?.toUpperCase();
  if(invited&&Number(query.get('act'))===act){
    show();
    if(valid(invited)){code.value=invited;connect(invited)}
    else status.textContent='Check the six-character invite code.';
  }
  return {state,kill:i=>event('kill',i),signal:i=>event('signal',i),cover,
    dispose(){disconnect();window.removeEventListener('keydown',keyboard,true);box.close();menu.remove();box.remove();bar.remove()}};
}
