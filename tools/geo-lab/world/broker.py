"""Loopback simulation service. Payloads must be sanitized before database ingestion."""
import asyncio, hashlib, json, os
from dataclasses import dataclass, field
from contextlib import asynccontextmanager, suppress
from datetime import datetime, timezone
from pathlib import Path
import asyncpg, h3
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Request, Response, HTTPException
from pydantic import BaseModel, Field, ValidationError, model_validator

SQL = Path(__file__).with_name('snapshot.sql').read_text()
LAYERS = {'airspace_status','incidents','telemetry'}
FLUSH_INTERVAL_S = .15

class Scope(BaseModel):
    bbox: tuple[float,float,float,float]
    layers: list[str] = Field(default_factory=list,max_length=3)
    h3_cells: list[str] = Field(default_factory=list,max_length=256)
    limit: int = Field(default=5000,ge=1,le=5000)

    @model_validator(mode='after')
    def check(self):
        x,y,X,Y = self.bbox
        if not (-180<=x<X<=180 and -90<=y<Y<=90):
            raise ValueError('Split wrapped bounds')
        if set(self.layers)-LAYERS or any(not h3.is_valid_cell(c) or h3.get_resolution(c) not in (6,7) or c!=c.lower() for c in self.h3_cells):
            raise ValueError('Unsupported layer or H3 index')
        self.layers=sorted(set(self.layers))
        self.h3_cells=sorted(set(self.h3_cells))
        return self

    def matches(self,row):
        x,y,X,Y=self.bbox
        return bool(row and x<=row['lon']<=X and y<=row['lat']<=Y
                    and (not self.layers or row['layer'] in self.layers)
                    and (not self.h3_cells or row['h3'] in self.h3_cells))

@dataclass(eq=False)
class ClientSub:
    ws: WebSocket
    scope: Scope
    cursor: int
    queue: asyncio.Queue = field(default_factory=lambda:asyncio.Queue(8))

def delta(scope,events):
    # Include old membership so deletes and moves out of view cannot leave ghosts.
    final={}
    for seq,before,after in events:
        if scope.matches(before):
            final[before['id']]=None
        if scope.matches(after):
            final[after['id']]=after
    return dict(type='delta_batch',max_seq=events[-1][0],server_ts=datetime.now(timezone.utc).isoformat(),
                upserts=[v for v in final.values() if v],tombstones=[k for k,v in final.items() if v is None])

class DeltaBroker:
    def __init__(self,dsn):
        self.dsn=dsn
        self.clients=set()
        self.dirty=asyncio.Event()
        self.listener=None

    async def listen(self):
        self.listener=await asyncpg.connect(self.dsn,statement_cache_size=0,timeout=4)
        await self.listener.add_listener('world_deltas',lambda *_:self.dirty.set())

    async def start(self):
        self.pool=await asyncpg.create_pool(self.dsn,min_size=1,max_size=5,statement_cache_size=0,command_timeout=5)
        await self.listen()
        self.task=asyncio.create_task(self.loop())

    async def stop(self):
        self.task.cancel()
        with suppress(asyncio.CancelledError):
            await self.task
        if self.listener:
            await self.listener.close()
        await self.pool.close()

    async def loop(self):
        while True:
            try:
                with suppress(asyncio.TimeoutError):
                    await asyncio.wait_for(self.dirty.wait(),1)
                await asyncio.sleep(FLUSH_INTERVAL_S)
                self.dirty.clear()
                if self.clients:
                    await self.flush()
                if self.listener.is_closed():
                    await self.listen()
            except (asyncpg.PostgresError,asyncpg.InterfaceError,OSError,asyncio.TimeoutError):
                await asyncio.sleep(1)

    async def flush(self):
        clients=list(self.clients)
        low=min(c.cursor for c in clients)
        records=await self.pool.fetch('SELECT seq,prior,current_row FROM world_events WHERE seq>$1 ORDER BY seq LIMIT 1000',low)
        events=[(r['seq'],json.loads(r['prior'] or 'null'),json.loads(r['current_row'] or 'null')) for r in records]
        if len(events)==1000:
            self.dirty.set()
        for c in clients:
            tail=[e for e in events if e[0]>c.cursor]
            if not tail:
                continue
            if tail[0][0]!=c.cursor+1 or c.queue.full():
                self.clients.discard(c)
                while not c.queue.empty():
                    c.queue.get_nowait()
                c.queue.put_nowait({'type':'resnapshot'})
                continue
            batch=delta(c.scope,tail)
            c.cursor=tail[-1][0]
            if batch['upserts'] or batch['tombstones']:
                c.queue.put_nowait(batch)

@asynccontextmanager
async def lifespan(app):
    app.state.broker=DeltaBroker(os.environ['DATABASE_URL'])
    await app.state.broker.start()
    try:
        yield
    finally:
        await app.state.broker.stop()

app=FastAPI(lifespan=lifespan)

@app.get('/world/snapshot')
async def snapshot(request:Request,min_lon:float,min_lat:float,max_lon:float,max_lat:float,layers:str='',h3_cells:str='',limit:int=5000):
    try:
        scope=Scope(bbox=(min_lon,min_lat,max_lon,max_lat),layers=layers.split(',') if layers else [],
                    h3_cells=h3_cells.split(',') if h3_cells else [],limit=limit)
    except ValidationError:
        raise HTTPException(422,'Invalid scope')
    row=dict(await app.state.broker.pool.fetchrow(SQL,*scope.bbox,scope.layers or None,scope.h3_cells or None,scope.limit))
    row['entities']=json.loads(row['entities'])
    row['cursor_ts']=row['cursor_ts'].isoformat()
    key=hashlib.sha256(scope.model_dump_json().encode()).hexdigest()
    tag=f'W/"{key}:{row["state_digest"]}-{int(row["truncated"])}"'
    headers={'ETag':tag,'Cache-Control':'private, no-cache','X-World-Seq':str(row['max_seq']),'X-World-Time':row['cursor_ts']}
    tags={v.strip().removeprefix('W/') for v in request.headers.get('if-none-match','').split(',')}
    if '*' in tags or tag[2:] in tags:
        return Response(status_code=304,headers=headers)
    return Response(json.dumps(dict(row,scope=scope.model_dump())),media_type='application/json',headers=headers)

@app.websocket('/ws/world')
async def world(ws:WebSocket):
    await ws.accept()
    broker=app.state.broker
    sub=None
    tasks=set()
    try:
        frame=await asyncio.wait_for(ws.receive_json(),10)
        if not isinstance(frame,dict) or frame.get('type')!='subscribe':
            raise ValueError()
        scope=Scope(**frame)
        cursor=frame.get('max_seq')
        if type(cursor)!=int or cursor<0 or frame.get('truncated'):
            await ws.send_json({'type':'resnapshot'})
            return
        head=await broker.pool.fetchval('SELECT seq FROM world_clock')
        if cursor>head:
            await ws.send_json({'type':'resnapshot'})
            return
        sub=ClientSub(ws,scope,cursor)
        broker.clients.add(sub)
        broker.dirty.set()
        await ws.send_json({'type':'subscribed','max_seq':cursor})
        recv=asyncio.create_task(ws.receive())
        tasks.add(recv)
        while True:
            queued=asyncio.create_task(sub.queue.get())
            tasks.add(queued)
            done,_=await asyncio.wait(tasks,return_when=asyncio.FIRST_COMPLETED)
            if recv in done:
                if recv.result()['type']!='websocket.disconnect':
                    await ws.send_json({'type':'resnapshot'})
                return
            tasks.remove(queued)
            msg=queued.result()
            await asyncio.wait_for(ws.send_json(msg),3)
            if msg['type']=='resnapshot':
                return
    except (WebSocketDisconnect,ValueError,asyncio.TimeoutError):
        pass
    finally:
        broker.clients.discard(sub)
        for task in tasks:
            task.cancel()
        await asyncio.gather(*tasks,return_exceptions=True)
        with suppress(RuntimeError,WebSocketDisconnect):
            await ws.close()

from fastapi.staticfiles import StaticFiles
app.mount('/preview', StaticFiles(directory=Path(__file__).with_name('public'),html=True))
