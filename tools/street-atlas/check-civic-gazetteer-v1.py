"""Validate official 2026 Gazetteer national table archives as reference coordinates only."""
import csv,hashlib,io,json,math,sys,zipfile
from collections import Counter
from pathlib import Path
src,out=map(Path,sys.argv[1:]);out.parent.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
urls=(src/'urls.txt').read_text().splitlines();assert len(urls)==len(set(urls))==16
assert all(u.startswith('https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2026_Gazetteer/') and u.endswith('_national.zip') for u in urls)
seen=set();files=[];total=0;kc=None;school=set();bytype={}
for u in urls:
 p=src/u.rsplit('/',1)[1];typ=p.stem.split('_')[2]
 with zipfile.ZipFile(p) as z:
  assert z.testzip() is None and len(z.namelist())==1
  data=z.read(z.namelist()[0]).decode('utf-8-sig')
  rows=list(csv.DictReader(io.StringIO(data),delimiter='|'))
 ids=set();states=Counter();west,east,south,north=180,-180,90,-90
 for r in rows:
  k=r['GEOIDFQ'];assert k and k not in ids and k not in seen and r['GEOID'];ids.add(k);seen.add(k)
  lat,lon=float(r['INTPTLAT']),float(r['INTPTLONG'])
  assert math.isfinite(lat) and math.isfinite(lon) and -90<=lat<=90 and -180<=lon<=180
  assert int(r['ALAND'])>=0 and int(r['AWATER'])>=0
  west,east,south,north=min(west,lon),max(east,lon),min(south,lat),max(north,lat)
  if 'USPS' in r:states[r['USPS']]+=1
  if typ=='place' and r['GEOID']=='2938000':kc={k:r[k] for k in ('GEOID','GEOIDFQ','NAME','INTPTLAT','INTPTLONG')}
  if typ in ('elsd','scsd','sdadm','unsd'):school.add(k)
 total+=len(rows);bytype[typ]=len(rows)
 files.append({'type':typ,'sourceID':p.stem,'sourceURL':u,'sha256':sha(p),'bytes':p.stat().st_size,'rows':len(rows),'uniqueGEOIDFQ':len(ids),'postalJurisdictionCounts':dict(sorted(states.items())),'referenceCoordinateBounds':[west,south,east,north],'referenceOnly':True})
assert kc and sum(f['rows'] for f in files)==total==len(seen) and len(school)==sum(bytype[k] for k in ('elsd','scsd','sdadm','unsd'))
unified=next(f for f in files if f['type']=='unsd')
assert len(unified['postalJurisdictionCounts'])==52 and 'DC' in unified['postalJurisdictionCounts'] and 'PR' in unified['postalJurisdictionCounts']
source=src/'gazetteer.html';layout=src/'layout.html';terms=src/'census-open.html';citation=src/'census-citation.html'
assert '2025_Gaz_sldl_national.zip' in source.read_text()
manifest={'version':1,'publisher':'U.S. Census Bureau','retrieved':'2026-12-25','sourcePageURL':'https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2026.html','sourcePageSha256':sha(source),'sourcePageRevision':'2026-09-04','sourceLayoutURL':'https://www.census.gov/programs-surveys/geography/technical-documentation/records-layout/gaz-record-layouts.html','sourceLayoutSha256':sha(layout),'termsURL':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','termsSha256':sha(terms),'citationURL':'https://www.census.gov/about/policies/citation.html','citationSha256':sha(citation),'coordinateSystem':'Publisher decimal-degree geographic internal/reference coordinates; datum not explicitly documented in retrieved record-layout page. Do not relabel as precision WGS84 or use as entrances.','files':files,'archives':len(files),'referenceRecords':total,'uniqueFullyQualifiedGeographicIDs':len(seen),'recordCountsByType':bytype,'schoolDistrictRecords':len(school),'unifiedSchoolDistrictPostalJurisdictions':52,'kcPlaceReference':kc,'sourceDiscrepancy':{'label':'State Legislative Districts - Lower Chamber','pageAdvertises':'2026 election cycle','actualLinkedFile':'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2025_Gazetteer/2025_Gaz_sldl_national.zip','status':'held; source link is 2025, not counted as 2026'},'runtimeMapped':0,'gameplayVerified':0,'newCivicResources':0,'newPlayableStreetIdentities':0,'coverageStatus':'source-cached reference coordinates and geographic identities only; no new polygons, school locations, legal boundaries, residency/eligibility, service availability or game map stops'}
out.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
print('validated',len(files),total,len(school),'school district records',kc)
