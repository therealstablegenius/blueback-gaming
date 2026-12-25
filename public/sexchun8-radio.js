import {radioApi as api,validatePublicQueue} from './radio-queue-client.js';
const $=id=>document.getElementById(id);
const el=(tag,text)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;return node;};
const state={queue:null,offset:0,monitor:true,kind:'request',loading:false,reviewing:false,adminKey:''};
const displayTime=()=>Math.floor(Date.now()/1000)+state.offset;
function list(target,rows,format,empty){
  const nodes=rows.map(row=>{const item=el('li');format(item,row);return item;});
  target.replaceChildren(...(nodes.length?nodes:[el('li',empty)]));
}
let airId=undefined, activeAnnouncement=null;
let slot=null,scheduledName='Loading lineup…';
function clearAnnouncementScreen(){
  $('source-label').textContent='STATION SCHEDULE';
  $('scheduled-artist').textContent=scheduledName;
}
function renderQueue(){
  if(!state.monitor||!state.queue)return;
  const now=displayTime(),q=state.queue;
  const all=[...(q.active?[q.active]:[]),...q.upcoming];
  const active=all.find(x=>x.starts_at<=now&&x.ends_at>now);
  if((active?.id||null)!==airId){
    airId=active?.id||null;activeAnnouncement=active||null;
    $('onair').replaceChildren(...(active?[el('strong',active.name),el('p',active.message)]:[el('span','No approved shout-out on air.')]));
  }
  list($('shout-list'),all.filter(x=>x.starts_at>now),(li,x)=>li.append(el('strong',x.name),el('div',x.message)),'No approved shout-outs waiting.');
  list($('request-list'),q.requests,(li,x)=>li.append(el('strong',x.message)),'No approved requests waiting.');
}
// Never continue displaying cached moderated content after a failed poll or
// intentional pause. Schedule metadata and local DJ decks remain independent.
let queueEpoch=0,pageHidden=false,networkOffline=globalThis.navigator?.onLine===false;
const queueAvailable=()=>state.monitor&&!pageHidden&&!document.hidden&&!networkOffline;
function clearQueue(message){
  state.queue=null;airId=undefined;activeAnnouncement=null;
  $('onair').textContent=message;
  $('shout-list').replaceChildren(el('li',message));
  $('request-list').replaceChildren(el('li',message));
}
// Invalidate in-flight reads before clearing the screen. Lifecycle events
// are independent of the user's queue pause and must never resume the mixer.
function suspendQueue(message,connection){
  ++queueEpoch;state.loading=false;
  clearQueue(message);
  $('connection').textContent=connection;
  clearAnnouncementScreen();
}
function syncQueueLifecycle(){
  if(!state.monitor){suspendQueue('Queue paused.','QUEUE PAUSED');return;}
  if(pageHidden||document.hidden){suspendQueue('Queue hidden. Reconnecting when visible.','QUEUE HIDDEN');return;}
  if(networkOffline){suspendQueue('Queue offline. Waiting for a connection.','QUEUE OFFLINE');return;}
  if(!state.queue)$('connection').textContent='CONNECTING TO QUEUE';
  void refresh();
}
async function refresh(){
  if(state.loading||!queueAvailable())return;
  const epoch=++queueEpoch;
  state.loading=true;
  try{
    const next=validatePublicQueue(await api('/api/radio/queue'));
    if(epoch!==queueEpoch||!queueAvailable())return;
    state.queue=next;
    state.offset=state.queue.serverTime-Math.floor(Date.now()/1000);
    $('connection').textContent='QUEUE CONNECTED';
    renderQueue();
  }catch(e){
    if(epoch!==queueEpoch||!queueAvailable())return;
    clearQueue('Queue unavailable. Waiting for a fresh connection.');
    $('connection').textContent='QUEUE OFFLINE · RETRYING';
    // Clear the schedule screen promptly; don't leave a withdrawn shout-out visible.
    clearAnnouncementScreen();
  }finally{if(epoch===queueEpoch)state.loading=false;}
}
$('monitor').addEventListener('click',()=>{
  state.monitor=!state.monitor;
  $('monitor').textContent=state.monitor?'Pause queue':'Resume queue';
  $('monitor').setAttribute('aria-pressed',String(state.monitor));
  $('refresh').disabled=!state.monitor;
  syncQueueLifecycle();
});
$('refresh').addEventListener('click',refresh);
let schedule=null;
// Directory metadata may be slow or unavailable. Never block queue controls,
// moderation, or local DJ mixing on the optional schedule import.
async function loadLineup(){
try{
  // These modules provide schedule metadata only. The HTML opt-out prevents
  // the game's existing radio from constructing its media player on this page.
  const [{onAir,STATION_ARTIST_NAMES},{FEATURED_ARTIST_LINKS}]=await Promise.all([import('/casino-floor/sexchun8.js'),import('/casino-floor/bb-music.js')]);
  schedule=onAir;
  const root=$('lineup-content');const groups=new Map([['Existing rotation',STATION_ARTIST_NAMES]]);
  for(const entry of FEATURED_ARTIST_LINKS){
    const group=entry.feature||entry.region||'Other upcoming artists';
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(entry.name);
  }
  let favorites=new Set(),favoritesOnly=false;
  try{const saved=JSON.parse(localStorage.getItem('mandingo-wave-favorites')||'[]');if(Array.isArray(saved))favorites=new Set(saved.filter(x=>typeof x==='string').slice(0,1000));}catch{}
  const results=[];
  for(const [name,names] of groups){
    const section=el('section'),ul=el('ul');ul.className='artists';section.append(el('h3',name),ul);
    for(const artist of names){
      const li=el('li'),button=el('button',favorites.has(artist)?'★':'☆');button.type='button';button.className='favorite-star';button.setAttribute('aria-label','Favorite '+artist);button.setAttribute('aria-pressed',String(favorites.has(artist)));
      button.addEventListener('click',()=>{
        if(favorites.has(artist))favorites.delete(artist);else favorites.add(artist);
        button.textContent=favorites.has(artist)?'★':'☆';button.setAttribute('aria-pressed',String(favorites.has(artist)));
        try{localStorage.setItem('mandingo-wave-favorites',JSON.stringify([...favorites]));}catch{}
        filterArtists();
      });
      li.append(el('span',artist),button);ul.append(li);results.push({li,artist,group:name,section});
    }
    root.append(section);
  }
  function filterArtists(){
    const query=$('artist-search').value.trim().toLowerCase();let count=0;
    for(const item of results){const show=(!favoritesOnly||favorites.has(item.artist))&&(!query||(item.artist+' '+item.group).toLowerCase().includes(query));item.li.hidden=!show;if(show)count++;}
    for(const section of root.children)section.hidden=!Array.from(section.querySelectorAll('li')).some(li=>!li.hidden);
    $('artist-match-count').textContent=count+' artist entries shown';
  }
  $('artist-search').addEventListener('input',filterArtists);
  $('favorites-only').addEventListener('click',()=>{favoritesOnly=!favoritesOnly;$('favorites-only').setAttribute('aria-pressed',String(favoritesOnly));$('favorites-only').textContent=favoritesOnly?'Show all artists':'Show favorites';filterArtists();});
  filterArtists();
  $('lineup-count').textContent=(STATION_ARTIST_NAMES.length+FEATURED_ARTIST_LINKS.length)+' ENTRIES';
}catch{scheduledName='Schedule unavailable';$('lineup-content').textContent='Lineup is temporarily unavailable.';}
}
function tick(){
  const d=new Date(displayTime()*1000);
  $('kc-clock').textContent=d.toLocaleTimeString('en-US',{timeZone:'America/Chicago',hour:'numeric',minute:'2-digit'});
  $('local-clock').textContent=d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
  if(schedule){
    const n=Math.floor(d.getTime()/240000);
    if(n!==slot){slot=n;scheduledName=schedule(d.getTime()).name;}
    const left=240-Math.floor(d.getTime()/1000)%240;$('slot-time').textContent='NEXT SLOT '+Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  }
  if(state.monitor)renderQueue();
  const a=state.monitor&&activeAnnouncement;
  $('source-label').textContent=a?'APPROVED SHOUT-OUT':'STATION SCHEDULE';
  $('scheduled-artist').textContent=a?a.name+': '+a.message:scheduledName;
}
const dialog=$('submit-dialog');
let opener=null,formEpoch=0,pendingSubmission=null;
const submissionLabel=kind=>kind==='request'?'request':'shout-out';
function syncSubmissionControls(){
  // At most one listener write is in flight. Keep a new dialog editable,
  // but freeze the form actually being sent until its acknowledgement.
  const sendingThisForm=pendingSubmission?.epoch===formEpoch;
  $('send').disabled=!!pendingSubmission;
  for(const id of ['listener','message','request-link'])$(id).readOnly=sendingThisForm;
}
function openForm(kind,button){
  ++formEpoch;state.kind=kind;opener=button;$('submit-form').reset();
  $('submit-status').textContent=pendingSubmission?'Previous '+submissionLabel(pendingSubmission.kind)+' is still sending. You can prepare this form while you wait.':'';
  $('form-title').textContent=kind==='request'?'Request a song':'Send a shout-out';
  $('message-label').textContent=kind==='request'?'Artist and song title':'Your shout-out';
  $('form-intro').textContent=kind==='request'?'Send a song request to the DJ.':'Send a message for the station’s approved announcement queue.';
  $('message').maxLength=kind==='request'?160:200;$('link-field').hidden=kind!=='request';
  $('request-link').disabled=kind!=='request';syncSubmissionControls();dialog.showModal();$('listener').focus();
}
$('request-open').addEventListener('click',()=>openForm('request',$('request-open')));
$('shout-open').addEventListener('click',()=>openForm('shoutout',$('shout-open')));
$('form-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('close',()=>{if(!dialog.open)opener?.focus();});
$('submit-form').addEventListener('submit',async e=>{
  e.preventDefault();if(pendingSubmission||!dialog.open)return;
  const sending={epoch:formEpoch,kind:state.kind};
  const label=submissionLabel(sending.kind);
  const payload={kind:sending.kind,name:$('listener').value,message:$('message').value,url:sending.kind==='request'?$('request-link').value:''};
  pendingSubmission=sending;syncSubmissionControls();
  $('submit-status').textContent='Sending…';
  $('submission-result').textContent='Sending '+label+'…';
  let result,received=false;
  try{
    const data=await api('/api/radio/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    // A proxy or stale service response with HTTP 2xx is not a receipt.
    if(data?.kind!==sending.kind||data.status!=='pending'||typeof data.id!=='string'||!data.id||data.id.length>80){
      throw Error('Station response unavailable. The submission may have been received; check before retrying.');
    }
    received=true;
    result=label+' received! Your '+label+' is in the DJ review queue.';
  }catch(e){result=label+': '+e.message;}
  finally{
    const sameForm=dialog.open&&sending.epoch===formEpoch;
    pendingSubmission=null;syncSubmissionControls();
    $('submission-result').textContent=result;
    if(dialog.open){
      $('submit-status').textContent=sameForm?result:'Previous '+result;
      if(sameForm&&received)$('submit-form').reset();
    }
    if(received)void refresh();
  }
});
// An inbox is a distinct, in-memory authorization session. Even when the
// same key is re-entered, responses from a previous session must never
// repopulate private rows, change the new session's status, or unlock it.
let inboxEpoch=0,inboxLoading=false;
const currentInbox=epoch=>epoch===inboxEpoch&&!!state.adminKey;
function lock(){
  ++inboxEpoch;inboxLoading=false;state.reviewing=false;state.adminKey='';
  $('dj-key').value='';$('dj-rows').replaceChildren();
  $('dj-close').hidden=true;$('dj-refresh').hidden=true;$('dj-refresh').disabled=true;
}
$('dj-close').addEventListener('click',()=>{lock();$('dj-status').textContent='DJ inbox locked.';});
window.addEventListener('pagehide',()=>{pageHidden=true;syncQueueLifecycle();lock();$('dj-status').textContent='DJ inbox locked.';});
$('dj-refresh').addEventListener('click',()=>{if(!state.reviewing)loadDJ(inboxEpoch);});
async function loadDJ(epoch){
  if(!currentInbox(epoch)||inboxLoading)return;
  const key=state.adminKey;inboxLoading=true;
  $('dj-refresh').disabled=true;$('dj-rows').replaceChildren();
  $('dj-status').textContent='Checking DJ inbox…';
  try{
    const r=await api('/api/admin/radio/queue',{headers:{'x-admin-key':key}});
    if(!currentInbox(epoch))return;
    const rows=r.rows.map(row=>{
      const item=el('article');item.className='review-row';
      item.append(el('strong',row.kind==='request'?'Song request':'Shout-out'),el('p',row.name+': '+row.message),el('p','Status: '+row.status));
      if(row.url)item.append(el('p','Submitted link: '+row.url));
      const actions=el('div');actions.className='actions';
      for(const action of row.status==='pending'?['approve','reject']:row.status==='approved'?['remove']:[]){
        const b=el('button',action[0].toUpperCase()+action.slice(1));b.type='button';
        b.addEventListener('click',()=>review(row.id,action,epoch));actions.append(b);
      }
      item.append(actions);return item;
    });
    $('dj-rows').replaceChildren(...(rows.length?rows:[el('p','No submissions yet.')]));
    $('dj-status').textContent=r.rows.filter(x=>x.status==='pending').length+' awaiting review';
    $('dj-refresh').hidden=false;
  }catch(e){
    if(!currentInbox(epoch))return;
    lock();$('dj-status').textContent=e.message;
  }finally{
    if(currentInbox(epoch)){inboxLoading=false;$('dj-refresh').disabled=state.reviewing;}
  }
}
async function review(id,action,epoch){
  if(!currentInbox(epoch)||state.reviewing||inboxLoading)return;
  const key=state.adminKey;state.reviewing=true;
  $('dj-refresh').disabled=true;$('dj-rows').replaceChildren();
  $('dj-status').textContent='Sending review…';
  try{
    await api('/api/admin/radio/queue',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':key},body:JSON.stringify({id,action})});
    if(currentInbox(epoch))await loadDJ(epoch);
    void refresh(); // public queue only; never opens or refreshes a different private inbox
  }catch(e){
    if(currentInbox(epoch))$('dj-status').textContent=e.message+' Refresh the inbox before another review.';
  }finally{
    if(currentInbox(epoch)){
      state.reviewing=false;$('dj-refresh').disabled=inboxLoading;
    }
  }
}
$('dj-form').addEventListener('submit',e=>{
  e.preventDefault();const key=$('dj-key').value;
  lock();if(!key)return;
  state.adminKey=key;$('dj-close').hidden=false; // lock is available even during the first request
  loadDJ(inboxEpoch);
});
const shareAddress=$('station-address');
$('share-station').addEventListener('click',async()=>{
  const url=shareAddress.value;
  try{
    if(typeof navigator.share==='function'){await navigator.share({title:'Mandingo Wave Radio',text:'DJ SEXCHUN8 · Every world. One frequency.',url});$('share-status').textContent='Station shared.';return;}
    if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);$('share-status').textContent='Station link copied.';return;}
  }catch(e){if(e?.name==='AbortError')return;}
  shareAddress.focus();shareAddress.select();$('share-status').textContent='Copy the selected station address.';
});
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;$('install-station').hidden=false;});
$('install-station').addEventListener('click',async()=>{
  if(!installPrompt)return;const prompt=installPrompt;installPrompt=null;$('install-station').hidden=true;
  try{await prompt.prompt();}catch{$('share-status').textContent='Use your browser menu to add the radio to your Home Screen.';}
});
window.addEventListener('appinstalled',()=>{$('install-station').hidden=true;});
window.addEventListener('offline',()=>{networkOffline=true;syncQueueLifecycle();});
window.addEventListener('online',()=>{networkOffline=false;syncQueueLifecycle();});
window.addEventListener('pageshow',event=>{
  if(event.persisted){pageHidden=false;networkOffline=globalThis.navigator?.onLine===false;syncQueueLifecycle();}
});
document.addEventListener('visibilitychange',syncQueueLifecycle);
syncQueueLifecycle();tick();void loadLineup();setInterval(tick,1000);
setInterval(refresh,5000);
