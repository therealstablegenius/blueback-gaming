import csv,json,sys,hashlib,re
from pathlib import Path
from collections import defaultdict
base,aud,valid,out=map(Path,sys.argv[1:])
rows=list(csv.DictReader(base.open()));assert len(rows)==len({r['street_key'] for r in rows})==9581
a=json.loads(aud.read_text());g=json.loads(valid.read_text());assert g['passed'] and g['bundle_ways_verified_geometry']==294
bykey={r['street_key']:r for r in rows};byname={r['street'].upper():r for r in rows if r['atlas_city']=='ldn'}
groups=defaultdict(list)
for j in a['backfill_joins']:groups[j['canonical_identity']].append(j)
overlay={}
for k,js in groups.items():
 r=bykey[k];new={str(j['source']['id']) for j in js}
 old=set(re.split(r'\s*\|\s*',r['all_source_ids']));assert not old&new
 r['all_source_ids']=' | '.join(sorted(old|new,key=int))
 overlay[k]={'v89_new_existing_source_ids':' | '.join(sorted(new,key=int)),'v89_source_urls':' | '.join(j['source_url'] for j in js),'v89_source_date':a['source_date'],'v89_shared_source_nodes':' | '.join(map(str,sorted({q[0] for j in js for n in j['neighbors'] for q in n['shared_endpoint_nodes']}))),'v89_verification':'Pinned source coordinates and same-name canonical shared nodes; no added street identity'}
for n in g['name_alias_records']:
 r=byname[n['runtime_name']];k=r['street_key']
 data=overlay.setdefault(k,{'v89_source_date':a['source_date'],'v89_source_urls':'','v89_verification':'Exact geometry, source singular vs existing plural label; no rename'})
 data['v89_source_urls']=(data['v89_source_urls']+' | '+f'https://www.openstreetmap.org/way/{n["id"]}').strip(' |')
 data['v89_name_review']=n['pinned_source_name']+' (source) / '+n['runtime_name']+' (existing runtime)'
fields=['v89_new_existing_source_ids','v89_source_urls','v89_source_date','v89_shared_source_nodes','v89_verification','v89_name_review']
for p,subset,keys in [(out/'playable-street-inventory-v89.csv',rows,[*rows[0],*fields]),(out/'v89-london-crossing-overlay.csv',[bykey[k] for k in sorted(overlay)],['street_key',*fields])]:
 with p.open('w',newline='') as f:
  w=csv.DictWriter(f,fieldnames=keys,extrasaction='ignore',lineterminator='\n');w.writeheader()
  for r in subset:w.writerow({**r,**overlay.get(r['street_key'],{})})
print('existing canonical source-ID backfills',sum(len(x) for x in groups.values()),'identities',len(groups),'label reviews',len(overlay)-len(groups),'new identities 0')
