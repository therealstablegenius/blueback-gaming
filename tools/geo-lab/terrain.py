from osgeo import ogr,osr,gdal
import json,numpy as np,hashlib
from pathlib import Path
gdal.UseExceptions()
ogr.UseExceptions()
for file,digest in [('class.zip','f1853fe928bb25df346d170d2fdcc1422aaacc58ba9e741e25285e12f349e61c'),('kc.tif','5e89bec5a4a12ed558be73365d53ddab04aea24e835d974b7bc0bf2d99e690e6')]:
 with open('/tmp/'+file,'rb') as stream:assert hashlib.file_digest(stream,'sha256').hexdigest()==digest
db=ogr.Open('/vsizip//tmp/class.zip/Shape_Files/Class_Airspace.shp')
l=db.GetLayer()
l.SetAttributeFilter("IDENT='MCI' AND CLASS='B'")
for airport in json.load(open('airports.json')):
 code=airport['id']
 if code not in ['MCI','MKC']:continue
 x,y=airport['point']
 proj=f'+proj=aeqd +lon_0={x} +lat_0={y} +datum=NAD83 +units=m'
 dest=osr.SpatialReference();dest.ImportFromProj4(proj)
 transform=osr.CoordinateTransformation(l.GetSpatialRef(),dest)
 for runway in airport['runways'].values():
  for key,(lon,lat,z) in runway['ends'].items():
   runway['ends'][key]=[*transform.TransformPoint(lon,lat)[:2],float(z)*.3048]
 airport['proj']=proj
 airport['sectors']=[]
 if code=='MCI':
  for f in l:
   g=f.GetGeometryRef().Clone();g.FlattenTo2D();g.Transform(transform)
   assert f['UPPER_UOM']==f['LOWER_UOM']=='FT' and f['UPPER_CODE']=='MSL' and f['EXCLUSION']=='0'
   airport['sectors'].append(dict(name=f['SECTOR'],base=f['LOWER_CODE'],bottom=float(f['LOWER_VAL'])*.3048,top=float(f['UPPER_VAL'])*.3048,shape=json.loads(g.ExportToJson())))
  print([(s['name'],s['base']) for s in airport['sectors']])
 dem=gdal.Warp('', '/tmp/kc.tif',format='MEM',dstSRS=proj,outputBounds=(-3205,-3205,3205,3205),width=641,height=641,resampleAlg='bilinear')
 arr=dem.ReadAsArray()
 assert np.isfinite(arr).all() and arr.min()>0
 print(code,arr.min(),arr.max())
 np.save('/tmp/'+code+'.npy',arr)
 Path('/tmp/'+code+'.json').write_text(json.dumps(airport))
