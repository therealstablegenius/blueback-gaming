from osgeo import gdal
from pathlib import Path
import json,hashlib,sys
pbf,config,out_path=map(Path,sys.argv[1:])
sha=hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()
assert sha=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
gdal.SetConfigOption('OSM_CONFIG_FILE',str(config.resolve()))
gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
ds=gdal.OpenEx(str(pbf),gdal.OF_VECTOR)
target=(-.1045713,51.5022339);found=[]
while True:
 f,l=ds.GetNextFeature()
 if f is None:break
 if l.GetName()!='lines' or not f['highway']:continue
 points=[list(p)[:2] for p in f.GetGeometryRef().GetPoints()]
 if list(target) not in points:continue
 row=f.items();found.append(dict(source_way_id=int(f['osm_id']),url='https://www.openstreetmap.org/way/'+str(f['osm_id']),name=f['name'],tags=row,geometry=points))
print([(x['source_way_id'],x['name']) for x in found])
assert {'Blackfriars Road','Surrey Row','Boundary Row'}=={x['name'] for x in found}
out=dict(source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_sha256=sha,license='https://www.openstreetmap.org/copyright',junction_lon_lat=target,ways=found,verification='shared exact source vertex; no inferred projected line crossing; grade and legal turns not validated')
out_path.write_text(json.dumps(out,indent=2)+'\n')
