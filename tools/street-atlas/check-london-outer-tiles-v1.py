#!/usr/bin/python3
"""Independent source membership, tile bounds, point-to-source and length validation."""
import csv,gzip,hashlib,json,sys,collections,math
from pathlib import Path
from osgeo import ogr,osr
p,src=map(Path,sys.argv[1:]);g=json.load((p/'gate.json').open());ogr.UseExceptions();osr.UseExceptions()
def sha(f):return hashlib.file_digest(f.open('rb'),'sha256').hexdigest()
def crs(e):
 s=osr.SpatialReference();s.ImportFromEPSG(e);s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return s
tx=osr.CoordinateTransformation(crs(4326),crs(32630))
def line(coords):
 r=ogr.Geometry(ogr.wkbLineString)
 for a,b in coords:r.AddPoint_2D(a,b)
 assert r.Transform(tx)==0;return r
assert sha(src/'full-source-ways.jsonl.gz')==g['source_geometry_sha256'] and sha(src/'source-node-topology.jsonl.gz')==g['source_topology_sha256'] and sha(p/'way-membership.csv')==g['membership_sha256']
orig={}
with gzip.open(src/'full-source-ways.jsonl.gz','rt') as a,gzip.open(src/'source-node-topology.jsonl.gz','rt') as s:
 for ln,side in zip(a,s,strict=True):
  o=json.loads(ln);q=o['properties'];t=json.loads(side);i=q['source_way_id'];assert i==t['source_way_id'] and i not in orig
  orig[i]=(line(o['geometry']['coordinates']),q['normalized_name_group'],q['source_way_version'],q['review_flags'],t['borough_codes'])
members={int(r['source_way_id']):r for r in csv.DictReader((p/'way-membership.csv').open())};assert set(members)==set(orig)
tot=collections.Counter();counts=collections.Counter();partcount=0;maxoffset=0.;maxbounds=0.;maxrow=0.;maxway=0.;maxbyte=0
for k,v in sorted(g['tiles'].items()):
 f=p/v['file'];assert sha(f)==v['sha256'] and f.stat().st_size==v['bytes'];maxbyte=max(maxbyte,f.stat().st_size);x,y=map(lambda a:int(a)*1000,k.split('_'))
 seen=set();length=0
 with gzip.open(f,'rt') as h:
  for ln in h:
   o=json.loads(ln);q=o['properties'];i=q['source_way_id'];assert i not in seen and i in orig and q['reference_only'] and not q['runtime_mapped'] and not q['gameplay_verified'];seen.add(i)
   raw,name,version,flags,borough=orig[i];assert (q['name_group'],q['source_version'],q['review_flags'],q['borough_codes'])==(name,version,flags,borough)
   L=0
   assert o['geometry']['type']=='MultiLineString'
   for coords in o['geometry']['coordinates']:
    part=line(coords);assert part.Length()>0
    for a,b in part.GetPoints():
     pt=ogr.Geometry(ogr.wkbPoint);pt.AddPoint_2D(a,b);off=raw.Distance(pt);maxoffset=max(maxoffset,off)
     bound=max(0,x-a,a-x-1000,y-b,b-y-1000);maxbounds=max(maxbounds,bound)
    L+=part.Length();partcount+=1
   rowdiff=abs(L-q['length_m']);maxrow=max(maxrow,rowdiff);assert rowdiff<.15,(i,rowdiff)
   tot[i]+=L;counts[i]+=1;length+=q['length_m']
 assert len(seen)==v['source_way_associations'] and abs(length-v['length_m'])<.01
assert set(tot)==set(orig) and len(orig)==g['source_way_count'] and sum(counts.values())==g['tile_associations'] and partcount==g['line_parts']
for i,(raw,*_) in orig.items():
 assert counts[i]==int(members[i]['tile_count'])
 err=abs(raw.Length()-tot[i]);maxway=max(maxway,err);assert err<.20,(i,err)
assert maxoffset<.025 and maxbounds<.025,(maxoffset,maxbounds)
v=dict(passed=True,source_ways=len(orig),tiles=len(g['tiles']),tile_associations=sum(counts.values()),line_parts=partcount,max_projected_vertex_source_offset_m=round(maxoffset,8),max_tile_boundary_rounding_m=round(maxbounds,8),max_way_length_error_m=round(maxway,8),max_association_length_error_m=round(maxrow,8),max_tile_compressed_bytes=maxbyte,reference_only=True,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
(p/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
