"""Disposable local PGlite fixture only."""
import asyncio,json,asyncpg,httpx,websockets,os
from broker import Scope,delta,ClientSub
dsn='postgresql://postgres@127.0.0.1:55439/postgres'
async def check():
 db=await asyncpg.connect(dsn,statement_cache_size=0,ssl=False)
 await db.execute("DELETE FROM live_entities WHERE id IN ('mock1','mock2')")
 ins="""INSERT INTO live_entities(id,layer,h3_cell,geom,alt_datum)
 VALUES ($1,'telemetry','872656088ffffff',ST_SetSRID(ST_MakePoint(-94.5786,39.0997,1240),4979),$2)"""
 try:
  await db.execute(ins,'mock1','MSL')
 except asyncpg.CheckViolationError:pass
 else: raise AssertionError()
 await db.execute(ins,'mock1','ellipsoid')
 async with httpx.AsyncClient(base_url='http://127.0.0.1:18579',timeout=8,trust_env=False) as client:
  endpoint='/world/snapshot?min_lon=-95&min_lat=39&max_lon=-94&max_lat=40&layers=telemetry&h3_cells=872656088ffffff'
  r=await client.get(endpoint);print(r.status_code,r.text[:100]);r.raise_for_status()
  snap=r.json()
  assert snap['entity_count']==1 and snap['entities'][0]['alt_m']==1240
  cache={'if-none-match':r.headers['etag']}
  assert (await client.get(endpoint,headers=cache)).status_code==304
  assert (await client.get(endpoint+'&limit=2',headers=cache)).status_code==200
  assert (await client.get(endpoint.replace('telemetry','incidents'))).json()['entities']==[]
  assert (await client.get(endpoint.replace('872656088ffffff','872830828ffffff'))).json()['entity_count']==0
  await db.execute(ins,'mock2','ellipsoid')
  assert (await client.get(endpoint+'&limit=1')).json()['truncated']
  await db.execute("UPDATE live_entities SET heading_deg=83 WHERE id='mock1'; UPDATE live_entities SET heading_deg=92 WHERE id='mock1'")
  async with websockets.connect('ws://127.0.0.1:18579/ws/world',proxy=None) as w:
   await w.send(json.dumps(dict(type='subscribe',**snap['scope'],max_seq=snap['max_seq'],since_ts=snap['cursor_ts'])))
   assert json.loads(await w.recv())['type']=='subscribed'
   data=json.loads(await asyncio.wait_for(w.recv(),5))
   print(data)
   assert len(data['upserts'])==2 and next(x for x in data['upserts'] if x['id']=='mock1')['hdg_deg']==92
   await db.execute("UPDATE live_entities SET layer='incidents' WHERE id='mock1'; DELETE FROM live_entities WHERE id='mock2'")
   assert sorted(json.loads(await asyncio.wait_for(w.recv(),5))['tombstones'])==['mock1','mock2']
  assert (await client.get(endpoint,headers=cache)).json()['entity_count']==0
 db.terminate()
 print('PASS')
asyncio.run(check())
