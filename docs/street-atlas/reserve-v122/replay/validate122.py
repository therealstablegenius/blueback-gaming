"""Independent raw-source readback of every delivered geometry and exact source association."""
import argparse,csv,gzip,json,pathlib,zipfile,math
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
import shapefile,osmium
from pyproj import Transformer,Geod
from shapely.geometry import LineString,box
from pack import sha,require,dump,feature_rows
from london_offsets import SOURCE_PIN,BOX
def load(p):return json.loads(p.read_text())
def london(cache,out):
 m=load(out/'london120-summary.json');f=out/m['files'][0]['path'];require(sha(f)==m['files'][0]['sha256'],'London output checksum')
 src={r['id']:r for r in feature_rows(f,True)};require(len(src)==m['source_ways'],'London source count')
 class Replay(osmium.SimpleHandler):
  def __init__(self):super().__init__();self.seen=set();self.vertices=0
  def way(self,w):
   i=str(w.id)
   if i not in src:return
   r=src[i];coords=[[n.lon,n.lat] for n in w.nodes]
   require(coords==r['coordinates'] and [n.ref for n in w.nodes]==r['nodes'],'OSM coordinate/node mismatch')
   require(all(w.tags[k]==v for k,v in r['tags'].items()),'OSM tag mismatch')
   require(str(w.timestamp)==r['timestamp'] and w.tags.get('highway')!='corridor' and w.tags.get('indoor')!='yes','OSM source date/outdoor')
   require(LineString(coords).intersection(BOX).length>0,'source overlap')
   self.seen.add(i);self.vertices+=len(coords)
 p=cache/'london.pbf';require(sha(p)==SOURCE_PIN,'PBF checksum')
 h=Replay();h.apply_file(str(p),locations=True);require(h.seen==set(src),'raw source coverage')
 for rec in m['files']:require(sha(out/rec['path'])==rec['sha256'],'file pin')
 return dict(raw_verified_source_ways=len(h.seen),exact_source_vertices=h.vertices,output_files=len(m['files']),status='pass')
def county(rec,m,cache,names,out,excluded):
 c=rec['fips'];p=cache/f'tl_2026_{c}_edges.zip';require(sha(p)==rec['source_sha256'],'EDGES pin')
 name=next(x for x in m['name_relation_sources'] if x['fips']==c)
 p2=names/'raw'/f'tl_2026_{c}_featnames.zip';require(sha(p2)==name['source_sha256'],'FEATNAMES raw pin')
 rel=defaultdict(set)
 with zipfile.ZipFile(p2) as z:
  rr=shapefile.Reader(dbf=z.open(p2.stem+'.dbf'),encoding='latin1')
  for x in rr.iterRecords():
   a=x.as_dict();t=tuple(str(a[k] or '').strip() for k in ('TLID','LINEARID','FULLNAME','MTFCC'))
   if t[0].isdigit() and t[1] and t[2] and t[3].startswith('S1'):rel[t[0]].add(t[1:])
 f=out/rec['geometry']['path'];require(sha(f)==rec['geometry']['sha256'],'county output pin')
 rows={r['id']:r for r in feature_rows(f,True)};require(len(rows)==rec['counts']['geometry_ready_associations'],'county row count')
 heldfile=out/rec['held']['path'];require(sha(heldfile)==rec['held']['sha256'],'held output pin');held={r['TLID'] for r in feature_rows(heldfile,True)};raw_eligible=raw_excluded=raw_held=0
 rtf=Transformer.from_crs(4269,4326,always_xy=True);g=Geod(ellps='WGS84');seen=set();vertices=0
 with zipfile.ZipFile(p) as z:
  rr=shapefile.Reader(shp=z.open(p.stem+'.shp'),shx=z.open(p.stem+'.shx'),dbf=z.open(p.stem+'.dbf'),encoding='latin1')
  for x in rr.iterShapeRecords():
   a=x.record.as_dict();i=str(a['TLID'])
   cl=str(a.get('MTFCC') or '')
   if str(a.get('ROADFLG') or '').upper()!='Y' and not cl.startswith('S1'):continue
   raw_eligible+=1
   if i not in rows:
    if i in excluded:raw_excluded+=1;continue
    require(i in held,'unaccounted raw eligible association');raw_held+=1;continue
   y=rows[i];s=x.shape;pp=list(s.parts)+[len(s.points)]
   coords=[]
   for j,k in zip(pp,pp[1:]):
    lon,lat=rtf.transform(*zip(*s.points[j:k]));coords.append([list(pt) for pt in zip(lon,lat)])
   expected=coords[0] if len(coords)==1 else coords
   require(y['geometry']['coordinates']==expected and y['MTFCC']==str(a['MTFCC']),'raw geometry/class')
   require({tuple(x) for x in y['exact_name_relationships']}==rel[i],'raw exact name relations')
   if len(coords)==1:require(y['TNIDF']==str(a['TNIDF']) and y['TNIDT']==str(a['TNIDT']),'raw source nodes')
   length=sum(g.line_length(*zip(*v)) for v in coords);require(abs(round(length,3)-y['full_geometry_length_m'])<.001,'geodesic length')
   vertices+=sum(map(len,coords));seen.add(i)
 require(seen==set(rows),'raw ID coverage');require(raw_eligible==rec['counts']['road_source_associations'] and raw_excluded==rec['counts'].get('excluded_existing_corridor',0) and raw_eligible==len(rows)+raw_held+raw_excluded,'raw disposition/duplicate check')
 return dict(fips=c,rows=len(rows),vertices=vertices,raw_eligible=raw_eligible,raw_excluded=raw_excluded,raw_held=raw_held,sha256=sha(f),status='pass')
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for a in ('cache','names','out'): p.add_argument(a,type=pathlib.Path)
 p.add_argument('--mode',choices=['london','mo'],required=True);p.add_argument('--band',type=pathlib.Path,default=None);a=p.parse_args()
 if a.mode=='london':r=london(a.cache,a.out)
 else:
  m=load(a.out/'mo122-summary.json');excluded=set()
  if a.band:
   bm=load(a.band/'manifest.json')
   for r in bm['county_records']:
    p=a.band/r['output'];require(sha(p)==r['output_sha256'],'band pin');excluded.update(str(x['id']) for x in feature_rows(p,True))
  with ThreadPoolExecutor(max_workers=2) as ex:rr=list(ex.map(lambda x:county(x,m,a.cache,a.names,a.out,excluded),m['new_county_records']))
  r=dict(counties=rr,raw_verified_associations=sum(x['rows'] for x in rr),raw_verified_vertices=sum(x['vertices'] for x in rr),status='pass')
 (a.out/('validation-'+a.mode+'122.json')).write_text(dump(r)+'\n');print(dump(r),flush=True)
