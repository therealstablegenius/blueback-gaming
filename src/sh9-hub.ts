// One private room per six-character invite. Room state lives exclusively on
// accepted WebSocket attachments, surviving Durable Object hibernation.
// Peers exchange presence and assists only. Saves remain local to each player.
import {actWindow} from './sh9-release.ts';

type Socket = WebSocket & {serializeAttachment(v:Peer):void; deserializeAttachment():Peer|null};
type Context = {acceptWebSocket(ws:WebSocket,tags:string[]):void; getWebSockets(tag:string):WebSocket[]};
type Stage='route'|'den';
type Phase='ready'|'play'|'pause'|'lost'|'won'|'quiz';
type Presence={id:number;stage:Stage;phase:Phase;progress:number;lane:number};
type Peer=Presence & {hub:'sh9';act:number;room:string;since:number;messages:number;coverAt:number;left:boolean};
const phases=new Set(['ready','play','pause','lost','won','quiz']);
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function invite(){
 const bytes=crypto.getRandomValues(new Uint8Array(6));
 return Array.from(bytes,n=>alphabet[n&31]).join('');
}
function visible(p:Peer):Presence{
 return {id:p.id,stage:p.stage,phase:p.phase,progress:p.progress,lane:p.lane};
}
function send(ws:Socket,data:object){try{ws.send(JSON.stringify(data));}catch{/* peer is leaving */}}
export class Sh9Hub {
 ctx:Context; now:()=>number;
 constructor(ctx:Context,now=()=>Date.now()){this.ctx=ctx;this.now=now;}
 peers(room:string,exclude?:Socket){
  const list:{ws:Socket;p:Peer}[]=[];
  for(const ws of this.ctx.getWebSockets('sh9:'+room) as Socket[]){
   if(ws===exclude)continue;
   const p=ws.deserializeAttachment();
   if(p?.hub==='sh9'&&!p.left&&p.room===room)list.push({ws,p});
  }
  return list;
 }
 // The Azure adapter checks this before upgrading. accept() checks it again
 // synchronously before assigning a seat so each room has at most four players.
 check(url:URL){
  const q=url.searchParams,act=q.get('act')||'',room=q.get('room')||'';
  if(q.getAll('act').length!==1||q.getAll('room').length>1||!/^[1-9]$/.test(act)||
     (room!==''&&!/^[A-Z0-9]{6}$/.test(room)))return 400;
  if(Number(act)>actWindow(this.now()).open)return 404;
  if(room){
   const others=this.peers(room);
   if(!others.length||others.some(x=>x.p.act!==Number(act)))return 404;
   if(others.length>=4)return 409;
  }
  if(this.ctx.getWebSockets('sh9').length>=192)return 503;
  return 0;
 }
 accept(req:Request){
  const url=new URL(req.url);
  if(req.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('WebSocket required',{status:426});
  if(req.headers.get('Origin')!==url.origin)return new Response('Same-origin only',{status:403});
  const status=this.check(url);
  if(status)return new Response('Room unavailable',{status});
  const act=Number(url.searchParams.get('act'));
  let room=url.searchParams.get('room')||'';
  if(!room){
   for(let i=0;i<12;i++){const code=invite();if(!this.peers(code).length){room=code;break;}}
   if(!room)return new Response('No room available',{status:503});
  }
  const others=this.peers(room),id=[1,2,3,4].find(n=>!others.some(member=>member.p.id===n));
  if(!id)return new Response('Room full',{status:409});
  const pair=new WebSocketPair(),server=pair[1] as Socket;
  this.ctx.acceptWebSocket(server,['sh9','sh9:'+room]);
  server.serializeAttachment({hub:'sh9',room,id,act,stage:'route',phase:'ready',progress:0,lane:1,
    since:this.now(),messages:0,coverAt:0,left:false});
  send(server,{t:'welcome',id,room,peers:others.map(x=>visible(x.p))});
  for(const {ws} of others)send(ws,{t:'join',id});
  return new Response(null,{status:101,webSocket:pair[0]});
 }
 message(ws:WebSocket,raw:string|ArrayBuffer){
  const s=ws as Socket,p=s.deserializeAttachment();
  if(!p||p.hub!=='sh9'||p.left||typeof raw!=='string'||raw.length>320)return;
  const now=this.now();
  if(now-p.since>=1000){p.since=now;p.messages=0;}
  if(++p.messages>16)return;
  s.serializeAttachment(p);
  let m;
  try{m=JSON.parse(raw);}catch{return;}
  if(!m||typeof m!=='object'||Array.isArray(m))return;
  let payload:object;
  switch(m.t){
   case 'state':
    if((m.stage!=='route'&&m.stage!=='den')||(p.act===9&&m.stage==='den')||!phases.has(m.phase)||
       !Number.isFinite(m.progress)||m.progress<0||m.progress>1||!Number.isInteger(m.lane)||m.lane<0||m.lane>2)return;
    p.progress=m.progress;p.stage=m.stage;p.lane=m.lane;p.phase=m.phase;
    s.serializeAttachment(p);payload={t:'state',...visible(p)};break;
   case 'kill':
   case 'signal':{
    const kill=m.t==='kill';
    if(p.phase!=='play'||(kill?p.stage!=='den':p.act!==1||p.stage!=='route'))return;
    if(!Number.isInteger(m.index)||m.index<0||m.index>(kill?31:10))return;
    payload={t:m.t,id:p.id,index:m.index};break;
   }
   case 'cover':
    if(now<p.coverAt)return;
    p.coverAt=now+6000;s.serializeAttachment(p);payload={t:'cover',id:p.id};break;
   default:return;
  }
  for(const other of this.peers(p.room,s))if(other.p.act===p.act)send(other.ws,payload);
 }
 close(ws:WebSocket){
  const s=ws as Socket,p=s.deserializeAttachment();
  if(!p||p.hub!=='sh9'||p.left)return;
  p.left=true;
  try{s.serializeAttachment(p);}catch{/* The runtime may already have removed a closed socket. */}
  for(const other of this.peers(p.room,s))if(other.p.act===p.act)send(other.ws,{t:'leave',id:p.id});
 }
}
