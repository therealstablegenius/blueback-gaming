import zipfile,hashlib,json,csv,io
from pathlib import Path
p=Path('/tmp/faa.zip')
assert hashlib.sha256(p.read_bytes()).hexdigest()=='9acfd0b70ccf8759cf0a03a38d9b1fcc665c948683a67b16e16f07788d196e5b'
z=zipfile.ZipFile(p)
assert z.testzip() is None
def rows(name):
 for r in csv.DictReader(io.TextIOWrapper(z.open(name+'.csv'),encoding='latin1')):
  assert r['EFF_DATE']=='2026/12/24'
  yield r
def pos(r):
 x,y=float(r['LONG_DECIMAL']),float(r['LAT_DECIMAL'])
 assert -180<=x<=180 and -90<=y<=90
 return [x,y]
a={r['SITE_NO']:dict(id=r['ARPT_ID'],name=r['ARPT_NAME'],city=r['CITY'],state=r['STATE_CODE'],point=pos(r),runways={}) for r in rows('APT_BASE') if r['COUNTRY_CODE']=='US' and r['FACILITY_USE_CODE']=='PU' and r['SITE_TYPE_CODE']=='A' and r['ARPT_STATUS']=='O'}
for r in rows('APT_RWY'):
 if r['SITE_NO'] in a:
  a[r['SITE_NO']]['runways'][r['RWY_ID']]=dict(widthFt=r['RWY_WIDTH'],lengthFt=r['RWY_LEN'],ends={})
for r in rows('APT_RWY_END'):
 if r['SITE_NO'] in a and r['LAT_DECIMAL'] and r['LONG_DECIMAL']:
  a[r['SITE_NO']]['runways'][r['RWY_ID']]['ends'][r['RWY_END_ID']]=pos(r)+[r['RWY_END_ELEV']]
print(len(a),sum(len(x['runways']) for x in a.values()),sum(len(v['ends'])==2 for x in a.values() for v in x['runways'].values()))
Path('airports.json').write_text(json.dumps(sorted(a.values(),key=lambda x:x['id']),separators=(',',':')))
