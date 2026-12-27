"""Independent GDAL/GEOS replay of emitted boundary edges, including no-vertex crossings."""
import hashlib,json,sys,math
from collections import defaultdict
from pathlib import Path
from osgeo import ogr,gdal
pbf,conf,root=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
g=json.loads((root/'boundary-gate.json').read_text());f=root/'boundary-crossings.jsonl'
assert sha(pbf)==g['source_sha256'] and sha(f)==g['output_sha256']
rows={(r['way_id'],r['edge_index']):r for r in map(json.loads,f.open())}
assert len(rows)==g['counts']['edges']
xmin,ymin,xmax,ymax=g['bounds']
poly=ogr.CreateGeometryFromWkt(f'POLYGON(({xmin} {ymin},{xmax} {ymin},{xmax} {ymax},{xmin} {ymax},{xmin} {ymin}))')
def inside(p):return xmin<=p[0]<=xmax and ymin<=p[1]<=ymax
def dist(a,b):
 x,y=map(math.radians,a);u,v=map(math.radians,b)
 return 12742017.6*math.asin(min(1,math.sqrt(math.sin((v-y)/2)**2+math.cos(y)*math.cos(v)*math.sin((u-x)/2)**2)))
gdal.SetConfigOption('OSM_CONFIG_FILE',str(conf.resolve()));gdal.UseExceptions()
ds=gdal.OpenEx(str(pbf),gdal.OF_VECTOR,open_options=['CONFIG_FILE='+str(conf.resolve()),'INTERLEAVED_READING=YES'])
layer=ds.GetLayerByName('lines');assert layer.GetSpatialRef().GetAuthorityCode(None)=='4326'
layer.SetAttributeFilter("name IS NOT NULL AND highway IS NOT NULL AND (area IS NULL OR area <> 'yes') AND (indoor IS NULL OR indoor <> 'yes') AND (access IS NULL OR access NOT IN ('private','no')) AND highway NOT IN ('proposed','construction','corridor')")
# Use exact per-edge intersection. No provider call or dependence on original clipping algorithm.
for i in range(ds.GetLayerCount()):
 l=ds.GetLayer(i)
 if l.GetName()!='lines':l.SetAttributeFilter('0=1')
seen=set();unexpected=[];max_error=0
while True:
 item,lyr,*_=ds.GetNextFeature()
 if item is None:break
 if lyr.GetName()!='lines':continue
 sid=int(item['osm_id']);geom=item.GetGeometryRef();env=geom.GetEnvelope()
 if env[1]<xmin or env[0]>xmax or env[3]<ymin or env[2]>ymax:continue
 pts=[[x,y] for x,y,*_ in geom.GetPoints()]
 for i,(a,b) in enumerate(zip(pts,pts[1:])):
  if a==b or (inside(a) and inside(b)):continue
  line=ogr.Geometry(ogr.wkbLineString);line.AddPoint_2D(*a);line.AddPoint_2D(*b)
  inter=line.Intersection(poly)
  if inter.GetGeometryName()!='LINESTRING' or inter.IsEmpty():continue
  got=[[x,y] for x,y,*_ in inter.GetPoints()]
  if len(got)<2 or dist(got[0],got[-1])<.001:continue
  key=(sid,i)
  if key not in rows:
   unexpected.append([sid,i,item['name']]);continue
  r=rows[key];assert r['tags']['name']==item['name'] and r['tags']['highway']==item['highway']
  assert r['source_coordinates']==[a,b]
  e=min(max(dist(p,q) for p,q in zip(got,r['inside_coordinates'])),max(dist(p,q) for p,q in zip(got[::-1],r['inside_coordinates'])))
  assert e<.001;max_error=max(max_error,e);assert key not in seen;seen.add(key)
assert seen==set(rows),(len(seen),len(rows),sorted(set(rows)-seen))
assert not unexpected,unexpected
result=dict(passed=True,independent_ogr_ways=len({sid for sid,_ in seen}),independently_clipped_edges=len(seen),unaccounted_edges=len(unexpected),max_clip_coordinate_error_m=max_error,runtime_mapped=0,gameplay_verified=0)
(root/'boundary-validation.json').write_text(json.dumps(result,indent=2)+'\n');print(result)
