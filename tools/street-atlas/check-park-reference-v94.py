#!/usr/bin/env python3
"""Independent replay: source records, separate PROJ transform, exact vertex order, exclusions."""
import argparse, collections, gzip, hashlib, json, math, pathlib, zipfile
from osgeo import ogr
from pyproj import Transformer
p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('report',type=pathlib.Path);a=p.parse_args()
m=json.loads((a.out/'manifest.json').read_text()); approved={'K2181','K2184','K2185','K2186','K2187','K2188'}; tx=Transformer.from_crs(4269,4326,always_xy=True)
assert set(m['allowed_mtfcc'])==approved
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def compare(src,dst):
 if isinstance(src[0],(int,float)):
  x,y=tx.transform(*src); return max(abs(x-dst[0]),abs(y-dst[1])),1
 assert len(src)==len(dst);r=[compare(x,y) for x,y in zip(src,dst)];return max(x[0] for x in r),sum(x[1] for x in r)
summary=[];identity=set(); all_coords=0; maxerr=0
for row in m['states']:
 s=row['source'];path=a.source/s['filename'];assert sha(path)==s['sha256']
 with zipfile.ZipFile(path) as z:assert z.testzip() is None
 dest=a.out/row['file'];assert sha(dest)==row['sha256']
 ds=ogr.Open('/vsizip/'+str(path.resolve())+'/'+path.stem+'.shp');layer=ds.GetLayer();assert layer.GetSpatialRef().GetAuthorityCode(None)=='4269'
 features={}
 with gzip.open(dest,'rt') as f:
  for line in f:
   obj=json.loads(line);p=obj['properties'];fid=int(p['source_feature_index'])
   assert fid not in features and obj['type']=='Feature';assert p['MTFCC'] in approved and p['STATEFP']==row['state_fips']
   assert p['status']=='geometry-ready-reference-only' and not p['runtime_mapped'] and not p['gameplay_verified'] and not p['access_verified']
   features[fid]=obj
 accepted=0;eligible=0;maxstate=0;verts=0;missing=0
 for src in layer:
  if src['MTFCC'] not in approved:assert src.GetFID() not in features;continue
  eligible+=1;g=src.GetGeometryRef()
  if not src['AREAID'] or not src['FULLNAME'] or src['STATEFP']!=row['state_fips'] or g is None or g.IsEmpty() or not g.IsValid() or g.GetGeometryName() not in ('POLYGON','MULTIPOLYGON'):
   assert src.GetFID() not in features;missing+=1;continue
  obj=features.pop(src.GetFID());props=obj['properties']
  for k in ['STATEFP','AREAID','ANSICODE','FULLNAME','MTFCC','PARTFLG']:assert props[k]==src[k]
  assert props['source_url']==s['url'] and props['source_date']==s['archive_date']
  raw=json.loads(g.ExportToJson());assert raw['type']==obj['geometry']['type']
  err,n=compare(raw['coordinates'],obj['geometry']['coordinates']);assert math.isfinite(err) and err<1e-8,(row['state_fips'],src.GetFID(),err)
  assert ogr.CreateGeometryFromJson(json.dumps(obj['geometry'])).IsValid()
  accepted+=1;verts+=n;maxstate=max(maxstate,err);identity.add(props['AREAID'])
 assert not features and accepted==row['counts']['accepted_features'] and eligible==accepted+missing==row['counts']['eligible_features']
 assert missing==sum(row['rejected'].values())
 summary.append({'fips':row['state_fips'],'eligible':eligible,'verified':accepted,'excluded_invalid_or_missing':missing,'vertices':verts,'max_abs_coordinate_error_deg':maxstate});all_coords+=verts;maxerr=max(maxerr,maxstate)
 print(row['state_fips'],accepted,verts,flush=True)
assert len(summary)==51 and len(identity)==m['summary']['unique_area_ids']
a.report.write_text(json.dumps({'states':summary,'total_verified':sum(s['verified'] for s in summary),'unique_area_ids':len(identity),'total_vertices':all_coords,'max_abs_coordinate_error_deg':maxerr,'status':'source replay passed; not claimed surveyed accuracy or public access'},indent=2)+'\n')
