#!/usr/bin/env python3
"""Reconcile every delivered rail feature against source, independent transform and length calculations."""
import argparse,collections,gzip,hashlib,json,math,pathlib,zipfile
from osgeo import ogr,gdal
from pyproj import Geod,Transformer
gdal.UseExceptions()
p=argparse.ArgumentParser();p.add_argument('root',type=pathlib.Path);a=p.parse_args();r=a.root
m=json.loads((r/'rails/manifest.json').read_text())
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def source(key):
 meta=m['sources'][key];f=r/'source'/meta['filename'];assert sha(f)==meta['sha256']
 with zipfile.ZipFile(f) as z:assert z.testzip() is None
 d=ogr.Open('/vsizip/'+str(f.resolve()));l=d.GetLayer();assert l.GetFeatureCount()==meta['records'];assert l.GetSpatialRef().GetAuthorityCode(None)=='4269';return d,l
sd,sl=source('state');rd,rl=source('rail')
states={}
for f in sl:
 g=f.GetGeometryRef().Clone();states[f['STATEFP']]=(g,g.CreatePreparedGeometry(),g.GetEnvelope())
t=Transformer.from_crs(4269,4326,always_xy=True);geod=Geod(ellps='WGS84')
count=0;vertices=0;seen=set();statecounts=collections.Counter();statechunks=collections.defaultdict(set);maxerr=0.;maxlen=0.;length=0.
for c in m['chunks']:
 f=r/'rails'/c['filename'];assert sha(f)==c['sha256'];n=0;v=0;memberships=0
 with gzip.open(f,'rt') as g:
  for line in g:
   item=json.loads(line);p=item['properties'];geom=item['geometry'];i=p['source_index'];assert i==count and i//5000==c['block'];src=rl.GetNextFeature();assert src.GetFID()==i
   assert all(p[k]==src[k] for k in ('LINEARID','FULLNAME','MTFCC'));assert p['LINEARID'] not in seen;seen.add(p['LINEARID']);assert p['MTFCC']=='R1011' and not p['runtime_mapped'] and not p['gameplay_verified']
   orig=src.GetGeometryRef();assert orig.GetGeometryName()=='LINESTRING' and geom['type']=='LineString'
   pts=orig.GetPoints();coords=geom['coordinates'];assert len(pts)==len(coords)
   x,y=t.transform(*zip(*pts));expected=list(zip(x,y));err=max(max(abs(a-b) for a,b in zip(q,w)) for q,w in zip(expected,coords));maxerr=max(maxerr,err);assert err<1e-8
   _,_,ds=geod.inv(x[:-1],y[:-1],x[1:],y[1:]);meters=sum(ds);le=abs(meters-p['length_m']);assert le<=.000501;maxlen=max(maxlen,le);length+=meters
   b=orig.GetEnvelope();mem=[]
   for sf,(s,prep,bb) in states.items():
    if b[0]>bb[1] or b[1]<bb[0] or b[2]>bb[3] or b[3]<bb[2] or not prep.Intersects(orig):continue
    if prep.Contains(orig):mem.append(sf);continue
    inter=s.Intersection(orig)
    if inter and inter.GetDimension()==1 and inter.Length()>0:mem.append(sf)
   assert sorted(mem)==p['state_fips'];statecounts.update(mem)
   for sf in mem:statechunks[sf].add(c['filename'])
   n+=1;v+=len(coords);memberships+=len(mem);count+=1;vertices+=len(coords)
 assert n==c['features'] and v==c['vertices'] and memberships==c['distinct_state_memberships'];print('validated',count,flush=True)
assert rl.GetNextFeature() is None and count==m['summary']['source_records']==m['summary']['distinct_geometry_ready_rail_ids'] and vertices==m['summary']['vertices'] and not m['holds']
assert all(statecounts[s['fips']]==s['associated_source_ids'] and sorted(statechunks[s['fips']])==s['chunks'] for s in m['states'])
assert abs(length/1000-m['summary']['national_unique_source_length_km'])<1e-5
result=dict(result='PASS',verified_source_features=count,vertices=vertices,unique_ids=len(seen),max_coordinate_difference_degrees=maxerr,max_length_rounding_error_m=maxlen,independent_wgs84_length_km=round(length/1000,6),state_memberships=sum(statecounts.values()),sha256_and_zip_crc='pass',chunk_count=len(m['chunks']),runtime_mapped=0,gameplay_verified=0,playable_street_additions=0)
(r/'evidence/rail-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(result,flush=True)
