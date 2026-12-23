// Live multiplayer on a plain Node server. The hubs (Oracle world, Truth
// Ave, Killa City Arena, drag strip) are written for Cloudflare's Durable Object WebSockets;
// this gives them the same small surface, so the game rules stay in one place.
import {WebSocketServer} from 'ws';
import {WorldHub} from '../src/world.ts';
import {TruthAveHub} from '../src/truth-ave-hub.ts';
import {ArenaHub} from '../src/arena-hub.ts';
import {Sh9Hub} from '../src/sh9-hub.ts';
import {DragHub} from '../src/drag-hub.ts';
import {TourHub} from '../src/tour-hub.ts';
import {ChessHall} from '../src/chess.ts';
import {tenantForHost} from '../src/tenancy.ts';

const MAX_MESSAGE=16*1024,PING_MS=30000,MAX_BUFFERED=1024*1024;

class HubSocket{
 #ws;#data=null;
 constructor(ws){this.#ws=ws;}
 // A client that stops reading is dropped instead of filling this server's memory.
 send(data){if(this.#ws.readyState!==1)throw Error('Socket is not open');if(this.#ws.bufferedAmount>MAX_BUFFERED){this.#ws.terminate();return;}this.#ws.send(data);}
 close(code,reason){this.#ws.close(code,reason);}
 // Durable Objects hand out copies; the hubs rely on that until they save.
 serializeAttachment(v){this.#data=structuredClone(v);}
 deserializeAttachment(){return structuredClone(this.#data);}
}
class HubContext{
 #tags=new Map();
 acceptWebSocket(ws,tags=[]){this.#tags.set(ws,tags);}
 getWebSockets(tag){return [...this.#tags].filter(([,t])=>!tag||t.includes(tag)).map(([ws])=>ws);}
 remove(ws){this.#tags.delete(ws);}
}
// accept() is synchronous in every hub, so these Workers-only globals exist
// just for that call and never leak into other requests.
function acceptWith(hub,ws,url,headers){
 const socket=new HubSocket(ws),Native=globalThis.Response,priorPair=globalThis.WebSocketPair;
 globalThis.WebSocketPair=function(){return {0:{},1:socket};};
 globalThis.Response=class extends Native{constructor(body,init){super(init?.status===101?null:body,init?.status===101?{status:200}:init);}};
 try{const out=hub.accept({url,headers});if(hub instanceof Sh9Hub&&out?.status>=400)ws.close(1008,'Room unavailable');}finally{globalThis.Response=Native;if(priorPair)globalThis.WebSocketPair=priorPair;else delete globalThis.WebSocketPair;}
 return socket;
}
const refuse=(socket,status,text)=>socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);

export function attachRealtime(server,{tenants,storeById}){
 const wss=new WebSocketServer({noServer:true,maxPayload:MAX_MESSAGE}),rooms=new Map();
 for(const t of tenants.values()){
  const store=storeById.get(t.id),ctx=new HubContext();
  rooms.set(t.id,{ctx,hubs:{'/slaughterhouse9/ws':new Sh9Hub(ctx),'/world/ws':new WorldHub(ctx,new ChessHall(store)),'/truth-ave/ws':new TruthAveHub(ctx,store),'/arena/ws':new ArenaHub(ctx,store),'/drag/ws':new DragHub(ctx),'/tour/ws':new TourHub(ctx,store)}});
 }
 const report=e=>console.error('Multiplayer message failed:',e?.message||e);
 server.on('upgrade',(req,socket,head)=>{
  socket.on('error',()=>socket.destroy());
  const tenant=tenantForHost(req.headers.host,tenants);
  if(!tenant)return refuse(socket,421,'Unknown tenant');
  let url;try{url=new URL(req.url,tenant.origin);}catch{return refuse(socket,400,'Bad Request');}
  const room=rooms.get(tenant.id),hub=url.origin===tenant.origin&&Object.hasOwn(room.hubs,url.pathname)?room.hubs[url.pathname]:null;
  if(!hub)return refuse(socket,404,'Not Found');
  if(req.headers.origin!==tenant.origin)return refuse(socket,403,'Same-origin only');
  if(hub instanceof Sh9Hub){
   const status=hub.check(url);
   if(status)return refuse(socket,status,'Room unavailable');
  }
  wss.handleUpgrade(req,socket,head,ws=>{
   const headers=new Headers({Upgrade:'websocket',Origin:req.headers.origin});
   let peer;
   try{peer=acceptWith(hub,ws,url.href,headers);}catch(e){report(e);ws.close(1011);return;}
   ws.alive=true;ws.on('pong',()=>{ws.alive=true;});
   ws.on('message',(data,binary)=>{
    if(binary)return;
    try{hub.start?.();Promise.resolve(hub.message(peer,data.toString())).catch(report);}catch(e){report(e);}
   });
   ws.on('error',()=>ws.terminate());
   ws.on('close',()=>{try{hub.close(peer);}catch(e){report(e);}finally{room.ctx.remove(peer);}});
  });
 });
 const ping=setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}},PING_MS);ping.unref();
 return {clients:()=>wss.clients.size,close(){clearInterval(ping);for(const r of rooms.values())r.hubs['/arena/ws'].stop();for(const ws of wss.clients)ws.terminate();wss.close();}};
}
