#!/usr/bin/python3
import csv,collections,gzip,hashlib,json,sys,math,zipfile
from pathlib import Path
from osgeo import ogr,osr
ogr.UseExceptions();root=Path(sys.argv[1]);m=json.loads((root/'manifest.json').read_text())
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(root/'inventory.csv')==m['inventory_sha256'];assert sha(root/'source/cb_2020_us_state_500k.zip')==m['state_source_sha256']
source=root/'source/cb_2020_us_ua20_corrected_500k.zip';assert sha(source)==m['source_sha256'] and zipfile.ZipFile(source).testzip() is None
d=ogr.Open('/vsizip/'+str(source));l=d.GetLayer();original={f['UACE20']:f['NAME20'] for f in l}
rows={r['UACE20']:r for r in csv.DictReader((root/'inventory.csv').open())};assert set(rows)==set(original) and len(rows)==2644
path=root/'geometry/urban-areas.geojsonl.gz';assert sha(path)==m['geometry_sha256'];seen=set();state=collections.Counter()
for line in gzip.open(path,'rt'):
 o=json.loads(line);p=o['properties'];i=p['UACE20'];assert i not in seen and i in original and original[i]==p['NAME20'] and p['reference_only'] is True;seen.add(i)
 g=ogr.CreateGeometryFromJson(json.dumps(o['geometry']));assert g.IsValid() and g.GetArea()>0
 b=g.GetEnvelope();assert all(math.isfinite(x) for x in b) and -180<=b[0]<=b[1]<=180 and -90<=b[2]<=b[3]<=90
 assert set(p['state_overlap_confirmed'])==set(p['source_name_state_codes']) and rows[i]['state_codes']=='|'.join(p['state_overlap_confirmed']);state.update(p['state_overlap_confirmed'])
assert seen==set(rows) and dict(state)==m['state_coverage'] and len(state)==56 and not m['held'] and not m['quality_flags']
assert set(state)==set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA PR RI SC SD TN TX UT VT VA WA WV WI WY AS GU MP VI'.split())
assert rows['43912']['NAME20']=='Kansas City, MO--KS' and rows['43912']['state_codes']=='MO|KS'
v=dict(passed=True,unique_geometry_ids=len(seen),states_50_and_dc=True,additional_territories=['AS','GU','MP','PR','VI'],missouri=state['MO'],kansas_city='43912',runtime_integrated=0,gameplay_verified=0,held=0,quality_flags=0);(root/'validation.json').write_text(json.dumps(v,indent=2)+'\n');print(v)
