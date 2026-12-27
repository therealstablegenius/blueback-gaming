#!/usr/bin/env python3
"""Review every inactive London candidate group from separately licensed source packs.
Does not assign playable street IDs, change boundaries, or certify navigation."""
import csv,gzip,hashlib,io,json,math,sys,zipfile
from collections import Counter,defaultdict
from pathlib import Path
from osgeo import osr
candidate,tile,topology,alias,pbf,out=map(Path,sys.argv[1:])
out.mkdir(parents=True,exist_ok=True)
def digest(b):return hashlib.sha256(b).hexdigest()
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def rows(z,n):return list(csv.DictReader(io.StringIO(z.read(n).decode('utf-8-sig'))))
expected=['73c3ab3dd351759ea6860efcd778f616fd3545dbaf5a34ea62f0cafebff0937c','0ca33bd9548dfba2903e462c32ffa1392c17e31443addca2e2896943d8e3b1f8','54c128b62d1c89d8e75b3247884f1047e970f76ea121f24ab07039ca2b2aa7a1','06a0ce2742783eb7336fef5c0b1e74944833e9ad2e6be0408d4f47a34cdf0b0d','e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289']
assert [sha(p) for p in (candidate,tile,topology,alias,pbf)]==expected
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
utm=osr.SpatialReference();utm.ImportFromEPSG(32630);utm.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx=osr.CoordinateTransformation(wgs,utm)
with zipfile.ZipFile(candidate) as z:
 cg=json.loads(z.read('candidate-gate.json'));assert digest(z.read(cg['catalog_file']))==cg['catalog_sha256']
 cr={r['normalized_name_group']:r for r in rows(z,cg['catalog_file'])}
box=cg['existing_offline_play_box'];assert len(cr)==34047
with zipfile.ZipFile(topology) as z:
 tg=json.loads(z.read('topology-gate.json'))
 fn='cross-borough-name-components.csv';assert digest(z.read(fn))==tg[fn+'_sha256']
 components={r['normalized_name_group']:r for r in rows(z,fn)}
 assert set(components)==set(cr)
with zipfile.ZipFile(alias) as z:
 ag=json.loads(z.read('data/gate.json'));b=z.read('data/alias-observations.jsonl');assert digest(b)==ag['file_sha256']
 aliases=set()
 for r in map(json.loads,b.splitlines()):aliases.update([r['primary_group'],r['alias_group']])
groups=defaultdict(set);boroughs=defaultdict(set);flags=defaultdict(set);seen=defaultdict(set);counts=Counter()
with zipfile.ZipFile(tile) as z:
 g=json.loads(z.read('gate.json'));assert g['source']==cg['source'] and g['source_date']==cg['extract_date']
 assert g['source_topology_sha256']==tg['source-node-topology.jsonl.gz_sha256']
 assert digest(z.read('way-membership.csv'))==g['membership_sha256']
 membership={int(r['source_way_id']):r for r in rows(z,'way-membership.csv')}
 assert len(membership)==124714
 for i,r in membership.items():
  k=r['normalized_name_group'];groups[k].add(i);boroughs[k].update(filter(None,r['borough_codes'].split('|')))
 assert set(groups)==set(cr)
 for key,r in sorted(g['tiles'].items()):
  blob=z.read(r['file']);assert digest(blob)==r['sha256']
  ix,iy=map(int,key.split('_'));batch=list(map(json.loads,gzip.decompress(blob).splitlines()));assert len(batch)==r['source_way_associations']
  counts['tiles']+=1
  for f in batch:
   p=f['properties'];i=p['source_way_id'];k=p['name_group']
   assert i in groups[k] and key not in seen[i];seen[i].add(key)
   assert p['reference_only'] and not p['runtime_mapped'] and not p['gameplay_verified']
   flags[k].update(p['review_flags']);counts['tile_way_associations']+=1
   for line in f['geometry']['coordinates']:
    assert len(line)>=2;counts['line_parts']+=1
    for lon,lat in line:
     assert math.isfinite(lon) and math.isfinite(lat) and not (box[0]<=lon<=box[2] and box[1]<=lat<=box[3])
     x,y,*_=tx.TransformPoint(lon,lat)
     assert ix*1000-.05<=x<=(ix+1)*1000+.05 and iy*1000-.05<=y<=(iy+1)*1000+.05
     counts['vertices']+=1
 assert set(seen)==set(membership) and all(len(seen[i])==int(r['tile_count']) for i,r in membership.items())
 assert counts['tiles']==g['tile_count'] and counts['line_parts']==g['line_parts'] and counts['tile_way_associations']==g['tile_associations']
result=[];reasons=Counter()
for k,ids in sorted(groups.items()):
 c=cr[k];n=int(components[k]['exact_shared_node_components'])
 assert len(ids)==int(components[k]['source_way_count'])==int(c['source_ways_in_group'])
 assert int(c['osm_way_id']) in ids
 hold=set(flags[k])
 if k in aliases:hold.add('known alias observation')
 if n!=1:hold.add('multiple exact source-node components')
 if len(boroughs[k])!=1:hold.add('multiple/unknown boroughs')
 reasons.update(hold)
 result.append(dict(normalized_name_group=k,source_name=c['source_name'],representative_way_id=c['osm_way_id'],source_url=c['source_url'],source_date=c['source_extract_date'],source_way_count=len(ids),source_way_ids='|'.join(map(str,sorted(ids))),borough_codes='|'.join(sorted(boroughs[k])),exact_node_components=n,reference_lon=c['longitude'],reference_lat=c['latitude'],screening_status='geometry group review-ready, not approved' if not hold else 'held for identity/policy review',review_flags='|'.join(sorted(hold)),playable=False,runtime_mapped=False,gameplay_verified=False))
p=out/'candidate-review-v82.csv'
with p.open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=result[0]);w.writeheader();w.writerows(result)
counts.update(name_groups=len(result),source_ways=len(seen),review_ready=sum(not r['review_flags'] for r in result),held=sum(bool(r['review_flags']) for r in result))
gate=dict(version=82,source=cg['source'],source_date=cg['extract_date'],source_sha256=expected[-1],osm_license=cg['attribution'],osm_terms=cg['terms'],borough_source=tg['borough_source'],borough_license=tg['borough_license'],borough_terms=tg['borough_terms'],borough_boundary_sha256=tg['borough_boundary_sha256'],input_sha256=dict(zip([p.name for p in (candidate,tile,topology,alias)],expected)),counts=dict(counts),hold_reasons=dict(reasons),review_csv_sha256=sha(p),offline_box=box,output_crs='WGS84 lon,lat; source tiles UTM 30N',new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Full cached screened source group coverage. Review-ready means single borough association and exact-node component and no known flag in prior evidence; not resolved legal street identity, permitted access, safe spawn, grade, collision, navigation, or activation. Pinned extract hash verified, prior independently source-validated geometry reused; not a fresh ground survey.')
(out/'gate.json').write_text(json.dumps(gate,indent=2)+'\n');print(json.dumps(gate,indent=2))
