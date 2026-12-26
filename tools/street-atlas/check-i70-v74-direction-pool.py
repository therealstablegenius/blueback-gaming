"""Join already independently validated MoDOT direction audit to screened I-70 pool, no activation."""
import csv,hashlib,json,sys,collections
from pathlib import Path
pool,offsets,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads((pool/'gate.json').read_text()); assert json.loads((pool/'validation.json').read_text())['passed']
d=json.loads((offsets/'gate.json').read_text());assert g['route_sha256']==d['current_route_sha256']
assert sha(pool/'reference-pool.json')==g['files_sha256']['reference-pool.json']
sources={float(r['game_mile']):r for r in csv.DictReader((offsets/'offsets.csv').open())};assert len(sources)==1002
p=json.loads((pool/'reference-pool.json').read_text());assert len(p)==len({x['id'] for x in p})==505
rows=[];c=collections.Counter()
for x in p:
 r=sources[x['mile']];east=float(r['east_offset_m']);west=float(r['west_offset_m']);avg=float(r['average_offset_m']);sep=float(r['direction_sample_separation_m'])
 assert abs(avg-x['nearest']['mainline']['distance_m'])<.002,(x['mile'],avg,x['nearest']['mainline'])
 flags=[]
 if r['east_census_id']==r['west_census_id']:flags.append('same-nearest-source-id')
 if sep>=50:flags.append('direction-sampling-separation-ge50m-review')
 if max(east,west)>15:flags.append('direction-source-offset-gt15m')
 # Direction sample separation is NOT perpendicular carriageway distance; preserve for review only.
 rows.append(dict(reference_id=x['id'],mile=x['mile'],east_source_id=r['east_census_id'],west_source_id=r['west_census_id'],east_offset_m=east,west_offset_m=west,sample_separation_m=sep,review_flags=flags,runtime_mapped=False,gameplay_verified=False))
 c.update(flags);c['both_offsets_le15m']+=max(east,west)<=15;c['different_source_ids']+=r['east_census_id']!=r['west_census_id'];c['no_review_flags']+=not flags
z=dict(source_pool_sha256=sha(pool/'reference-pool.json'),direction_offsets_sha256=sha(offsets/'offsets.csv'),direction_gate_sha256=sha(offsets/'gate.json'),source_date=d['source_date'],source_id=d['source_id'],source_url=d['modot_source'],census_source=d['census_source'],source_crs=d['distance_crs'],candidate_count=len(rows),counts=dict(c),rows=rows,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Reference membership and offset replay only. Direction sample separation is not carriageway width; the two MoDOT samples may be at different along-road positions. No lane, grade, safe spawn, route integration or access certification.')
out.write_text(json.dumps(z,indent=2)+'\n');print(c)
