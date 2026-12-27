"""Independently classify all non-exact crossing comparisons; no runtime boundary expansion."""
import json,math,sys,csv,re
from pathlib import Path
audit,inv,out=map(Path,sys.argv[1:]); a=json.loads(audit.read_text())
assert a['bundle_count']==294 and a['exact_ways']+len(a['drift'])==294
base={r['street_key']:r for r in csv.DictReader(inv.open())};clips=[];aliases=[];hold=[]
for r in a['drift']:
 w=r['source'];points=[n[1:] for n in w['nodes']];old=r['bundle_points']
 if r['bundle_name']==w['name'].upper():
  boundary=51.4985
  assert sum(p[1]==boundary for p in old)==1
  candidates=[]
  for i,(x,y) in enumerate(zip(points,points[1:])):
   if (x[1]-boundary)*(y[1]-boundary)<0:
    t=(boundary-x[1])/(y[1]-x[1]);q=[x[0]+(y[0]-x[0])*t,boundary]
    candidates.append((i,q))
  assert len(candidates)==1
  i,q=candidates[0];p=next(p for p in old if p[1]==boundary)
  err=abs(p[0]-q[0])*111320*math.cos(math.radians(boundary))
  assert err<.004
  clipped=[x for x in points if x[1]>=boundary]
  if points[0][1]<boundary:clipped.insert(0,p)
  else:clipped.append(p)
  assert clipped==old
  clips.append({'id':r['id'],'name':w['name'],'boundary':boundary,'source_edge_index':i,'computed_boundary_point':q,'bundle_boundary_point':p,'rounding_offset_m':err,'runtime_geometry_change':False})
  if r['id'] in a['identity_missing']:
   assert all(not (-.1295<=p[0]<=-.073 and 51.499<=p[1]<=51.514) for p in old)
   hold.append({'id':r['id'],'reason':'already rendered in outer query fringe but no overlap with conservative offline playable box; no canonical ID backfill or count credit'})
 else:
  assert r['bundle_name']=='GOLDEN JUBILEE BRIDGES' and w['name']=='Golden Jubilee Bridge' and points==old
  aliases.append({'id':r['id'],'runtime_name':r['bundle_name'],'pinned_source_name':w['name'],'name_review':'plural labels pair of pedestrian bridges; singular source label retained as evidence, no automatic rename'})
for j in a['backfill_joins']:
 r=base[j['canonical_identity']];w=j['source'];assert w['name'].upper()==r['street'].upper()
 existing={int(x) for x in re.split(r'\s*\|\s*',r['all_source_ids']) if x.isdigit()}
 assert w['id'] not in existing and j['neighbors']
 assert all(n['id'] in existing and n['name'].upper()==w['name'].upper() for n in j['neighbors'])
 for n in j['neighbors']:assert all(q in w['nodes'] for q in n['shared_endpoint_nodes'])
 assert all(-.1295<=q[1]<=-.073 and 51.499<=q[2]<=51.514 for q in w['nodes'])
g={'passed':True,'bundle_ways_verified_geometry':294,'exact_geometry_and_name':a['exact_ways'],'boundary_clip_records':clips,'name_alias_records':aliases,'max_clip_error_m':max(r['rounding_offset_m'] for r in clips),'canonical_id_backfills':len(a['backfill_joins']),'canonical_identities_affected':len({j['canonical_identity'] for j in a['backfill_joins']}),'held_fringe_id':hold,'new_playable_identities':0,'runtime_geometry_change':False,'grade_access_and_routing_verified':False}
out.write_text(json.dumps(g,indent=2)+'\n');print(json.dumps(g))
