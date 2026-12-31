"""Build small offline preview windows from checksum-pinned local Census ZIPs."""
from osgeo import ogr,osr
from pathlib import Path
import sys,json,hashlib
root=Path(sys.argv[1])
manifest=json.loads(Path('../../docs/street-atlas/us-regions/mo-county-roads-v1-manifest.json').read_text())
out=[]
for city,fips,x,y in [('Kansas City','29095',-94.562,39.093),('Columbia','29019',-92.329,38.965),('Jefferson City','29051',-92.174,38.577),('St. Louis','29510',-90.203,38.635)]:
 m=manifest['counties'][fips]
 p=root/m['source_url'].split('/')[-1]
 if hashlib.sha256(p.read_bytes()).hexdigest()!=m['source_sha256']:raise ValueError(p)
 db=ogr.Open('/vsizip/'+str(p.resolve()))
 layer=db.GetLayer()
 src=layer.GetSpatialRef()
 assert src.GetAuthorityCode(None)=='4269'
 dst=osr.SpatialReference()
 dst.ImportFromEPSG(4326)
 dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
 tr=osr.CoordinateTransformation(src,dst)
 window=ogr.CreateGeometryFromWkt(f'POLYGON (({x-.016} {y-.012},{x+.016} {y-.012},{x+.016} {y+.012},{x-.016} {y+.012},{x-.016} {y-.012}))')
 layer.SetSpatialFilterRect(x-.017,y-.013,x+.017,y+.013)
 roads=[]
 for f in layer:
  if f['MTFCC'] not in ('S1100','S1200','S1400','S1630','S1640','S1710'):continue
  g=f.GetGeometryRef().Clone()
  assert g.Transform(tr)==0
  g=g.Intersection(window)
  for l in ([g] if g.GetGeometryName()=='LINESTRING' else g):
   if l.GetGeometryName()!='LINESTRING' or l.IsEmpty():continue
   pts=[[round(a,7),round(b,7)] for a,b,*_ in l.GetPoints()]
   if len(set(map(tuple,pts)))>1:roads.append([f['FULLNAME'] or '',f['LINEARID'],f['MTFCC'],pts])
 out.append(dict(city=city,center=[x,y],source=m['source_url'],sha256=m['source_sha256'],roads=roads))
 print(city,len(roads))
Path('roads.json').write_text(json.dumps(out,separators=(',',':')))
