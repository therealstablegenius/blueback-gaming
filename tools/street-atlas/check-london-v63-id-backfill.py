#!/usr/bin/env python3
"""Check the reference-only London backfill independently of the OSM ingest."""
import collections,csv,json,math,sys
from pathlib import Path
atlas=Path(__file__).resolve().parents[2]/'docs/street-atlas'
d=json.loads((atlas/'sources/london-v63-id-backfill.json').read_text())
p=json.loads((atlas/'sources/london-v62-reference-backfill.json').read_text())
old={r['street_key'] for r in p['backfills']}
rows={r['street_key']:r for r in csv.DictReader((atlas/'ldn.csv').open())}
assert len(rows)==976
assert len(d['rows'])==113 and not old&{r['street_key'] for r in d['rows']}
assert d['gate']['unchanged_query_box']==[-.13,51.4985,-.0725,51.5145]
assert d['gate']['unchanged_offline_box']==[-.1295,51.499,-.073,51.514]
seen=set();states=collections.Counter();ways=collections.Counter();parts=0
def valid(lines,b):
 global parts
 for line in lines:
  assert len(line)>=2 and len(set(map(tuple,line)))>=2
  for x,y in line:assert math.isfinite(x) and math.isfinite(y) and b[0]-1e-9<=x<=b[2]+1e-9 and b[1]-1e-9<=y<=b[3]+1e-9
  parts+=1
for r in d['rows']:
 base=rows[r['street_key']];assert base['mapping']=='Identified only' and base['street']==r['street']
 assert not r['runtime_mapped'] and not r['gameplay_verified']
 expected={int(i) for i in {base['source_id'],*base['all_source_ids'].split(' | ')} if i.isdigit()}
 assert expected=={w['source_id'] for w in r['ways']}
 assert not seen&expected;seen|=expected
 for w in r['ways']:
  ways[w['status']]+=1
  assert w['source_url']==f"https://www.openstreetmap.org/way/{w['source_id']}"
  assert w['source_way_version']>0 and w['source_way_timestamp']<='2026-12-24 23:59:59+00:00'
  if w['status']=='dated reference geometry only':
   assert w['query_overlap'] and w['query_geometry'] and w['offline_overlap']==bool(w['offline_geometry'])
   valid(w['query_geometry'],d['gate']['unchanged_query_box']);valid(w['offline_geometry'],d['gate']['unchanged_offline_box'])
   if w['tags'].get('area')=='yes':assert 'not centerline' in w['geometry_type']
  else:assert 'query_geometry' not in w and 'offline_geometry' not in w
 matches=[w for w in r['ways'] if w['status']=='dated reference geometry only']
 state='offline overlap reference' if any(w.get('offline_overlap') for w in matches) else 'query-only overlap reference' if matches else 'held, no dated in-bounds geometry'
 assert state==r['status'];states[state]+=1
assert len(seen)==188 and dict(states)==d['gate']['identity_status_counts'] and dict(ways)==d['gate']['source_way_status_counts']
assert states=={'offline overlap reference':69,'query-only overlap reference':14,'held, no dated in-bounds geometry':30}
assert ways=={'dated reference geometry only':149,'explicit access restriction; held':39}
assert d['gate']['new_playable_identities']==d['gate']['runtime_mapped']==d['gate']['gameplay_verified']==0
print(f"London v63: {len(seen)} exact existing OSM way IDs, {parts} bounded reference line parts; {dict(states)}; {dict(ways)}; zero activation")
