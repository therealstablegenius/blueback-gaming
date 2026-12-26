#!/usr/bin/python3
"""Compile pinned outer London OSM ways into 1km UTM30 preview tiles, reference only."""
import csv,gzip,hashlib,json,math,sqlite3,sys,collections
from pathlib import Path
from osgeo import ogr,osr
src,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True);(out/'tiles').mkdir(exist_ok=True)
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def crs(code):
 r=osr.SpatialReference();r.ImportFromEPSG(code);r.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return r
ogr.UseExceptions();osr.UseExceptions();w,m=crs(4326),crs(32630);w2m=osr.CoordinateTransformation(w,m);m2w=osr.CoordinateTransformation(m,w)
def line(points):
 g=ogr.Geometry(ogr.wkbLineString)
 for x,y in points:g.AddPoint_2D(x,y)
 return g
def tile(x,y):
 ring=ogr.Geometry(ogr.wkbLinearRing)
 for a,b in [(x,y),(x+1000,y),(x+1000,y+1000),(x,y+1000),(x,y)]:ring.AddPoint_2D(a,b)
 p=ogr.Geometry(ogr.wkbPolygon);p.AddGeometry(ring);return p
def parts(g):
 if g.IsEmpty():return []
 if g.GetGeometryName()=='LINESTRING':return [g.Clone()] if g.Length()>0 else []
 if g.GetGeometryName() in ('GEOMETRYCOLLECTION','MULTILINESTRING'):return [x for i in range(g.GetGeometryCount()) for x in parts(g.GetGeometryRef(i))]
 return []
db=sqlite3.connect(out/'staging.sqlite');db.execute('create table chunks (tile text, way integer, body text, length real)');cache={};seen=set();names=set();flags=collections.Counter();part_count=0;total_l=0.;max_error=0;assoc=0
with gzip.open(src/'full-source-ways.jsonl.gz','rt') as f,gzip.open(src/'source-node-topology.jsonl.gz','rt') as sf,(out/'way-membership.csv').open('w',newline='') as mem:
 writer=csv.writer(mem);writer.writerow(['source_way_id','normalized_name_group','source_version','tile_count','source_metric_length_m','tile_metric_length_m','borough_codes','reference_only'])
 for ln,side in zip(f,sf,strict=True):
  o=json.loads(ln);p=o['properties'];s=json.loads(side);i=p['source_way_id'];assert i==s['source_way_id'] and i not in seen and p['reference_only']
  seen.add(i);names.add(p['normalized_name_group']);flags.update(p['review_flags'])
  raw=line(o['geometry']['coordinates']);assert raw.Transform(w2m)==0 and raw.Length()>0
  x0,x1,y0,y1=raw.GetEnvelope();rawlen=raw.Length();tilelen=0.;per=0
  for x in range(math.floor(x0/1000)*1000,math.floor(x1/1000)*1000+1000,1000):
   for y in range(math.floor(y0/1000)*1000,math.floor(y1/1000)*1000+1000,1000):
    k=(x,y);t=cache.get(k)
    if t is None:t=tile(x,y);cache[k]=t
    pp=parts(raw.Intersection(t));coords=[];length=0.
    for v in pp:
     # Half-open tile ownership for segments lying exactly on a shared grid edge.
     a,b,c,d=v.GetEnvelope()
     if (abs(a-b)<1e-8 and abs(a-(x+1000))<1e-8) or (abs(c-d)<1e-8 and abs(c-(y+1000))<1e-8):continue
     q=v.Length();assert v.Transform(m2w)==0
     points=[[round(a,7),round(b,7)] for a,b in v.GetPoints()]
     if len(set(map(tuple,points)))<2:
      assert q<.02,(i,q);continue
     coords.append(points);length+=q
    if not coords:continue
    key=f'{x//1000}_{y//1000}';props=dict(source_way_id=i,source_version=p['source_way_version'],source_timestamp=p['source_way_timestamp'],name_group=p['normalized_name_group'],source_url=p['source_url'],source_date=p['source_extract_date'],borough_codes=s['borough_codes'],source_tags=p['tags'],review_flags=p['review_flags'],length_m=round(length,6),reference_only=True,runtime_mapped=False,gameplay_verified=False)
    row=dict(type='Feature',id=i,geometry=dict(type='MultiLineString',coordinates=coords),properties=props)
    db.execute('insert into chunks values(?,?,?,?)',(key,i,json.dumps(row,separators=(',',':')),length));tilelen+=length;part_count+=len(coords);per+=1
  err=abs(rawlen-tilelen);max_error=max(max_error,err);assert err<.10,(i,rawlen,tilelen,err)
  total_l+=rawlen;assoc+=per;writer.writerow([i,p['normalized_name_group'],p['source_way_version'],per,round(rawlen,6),round(tilelen,6),'|'.join(s['borough_codes']),True])
assert len(seen)==124714 and len(names)==34047
db.commit();db.execute('create index ix on chunks(tile,way)');db.commit()
tiles={}
for key,count,length in db.execute('select tile,count(*),sum(length) from chunks group by tile order by tile'):
 p=out/'tiles'/f'{key}.geojsonl.gz'
 with p.open('wb') as dst,gzip.GzipFile(filename='',fileobj=dst,mode='wb',mtime=0,compresslevel=5) as z:
  for (row,) in db.execute('select body from chunks where tile=? order by way',(key,)):z.write((row+'\n').encode())
 tiles[key]=dict(file='tiles/'+p.name,source_way_associations=count,length_m=round(length,6),sha256=sha(p),bytes=p.stat().st_size)
db.close();(out/'staging.sqlite').unlink()
g=dict(version=1,status='outer opt-in reference only; zero playable identities',source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_date='2026-12-24',retrieved='2026-12-26',terms='https://www.openstreetmap.org/copyright',license='ODbL 1.0, OpenStreetMap contributors',source_geometry_sha256=sha(src/'full-source-ways.jsonl.gz'),source_topology_sha256=sha(src/'source-node-topology.jsonl.gz'),source_prior_gate_sha256=sha(src/'topology-gate.json'),source_crs='EPSG:4326 longitude,latitude',tile_crs='EPSG:32630 UTM 30N',tile_size_m=1000,output_crs='EPSG:4326 longitude,latitude',source_way_count=len(seen),normalized_name_groups=len(names),tile_count=len(tiles),tile_associations=assoc,line_parts=part_count,source_length_km=round(total_l/1000,6),max_metric_clip_length_difference_m=round(max_error,8),membership_sha256=sha(out/'way-membership.csv'),review_flag_counts=dict(flags),tiles=tiles,contributes_to_playable_inventory=False,new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Projected clipping only, same source geometry and way identities. Borough codes are source associations, not a legal boundary claim. Full precision source node topology remains in prior package. No access, grade, safe spawn, turn or whole-street verification. Tile edges are not graph junctions.')
(out/'gate.json').write_text(json.dumps(g,indent=2,sort_keys=True)+'\n')
print({k:v for k,v in g.items() if k not in ('tiles','review_flag_counts')})
