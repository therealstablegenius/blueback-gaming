#!/usr/bin/env python3
"""Bounded independent TfL red-route same-name centerline comparison; no routing claim."""
import collections,datetime,hashlib,json,math,statistics,sys
from pathlib import Path
review,layer,features,out=map(Path,sys.argv[1:])
r=json.loads(review.read_text());m=json.loads(layer.read_text());d=json.loads(features.read_text())
assert m['serviceItemId']=='6a758705f48c4b6c95af28c5a828109e' and m['id']==19
assert not d.get('exceededTransferLimit') and len(d['features'])==845
assert d['spatialReference']['wkid']==4326
byname=collections.defaultdict(list)
def norm(s):return ' '.join(s.upper().split())
def distance(p,a,b):
 x,y=(a[0]-p[0])*69200,(a[1]-p[1])*111132;u,v=(b[0]-p[0])*69200,(b[1]-p[1])*111132
 dx,dy=u-x,v-y;q=dx*dx+dy*dy;t=max(0,min(1,-(x*dx+y*dy)/q)) if q else 0
 return math.hypot(x+t*dx,y+t*dy)
for f in d['features']:
 a=f['attributes'];n=a.get('ROADLABEL')
 if not n:continue
 for path in f['geometry']['paths']:
  for x,y in zip(path,path[1:]):byname[norm(n)].append((x,y,a['OBJECTID'],a['TOID']))
results=[]
for w in r['ways']:
 if w['hold']:continue
 matches=byname[norm(w['street'])]
 checkpoints=[]
 for a,b in zip(w['geometry'],w['geometry'][1:]):
  if math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)<1:continue
  for f in (.25,.5,.75):
   p=[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
   if matches:
    nearest=min((distance(p,x,y),oid,toid) for x,y,oid,toid in matches)
    checkpoints.append(dict(coordinates=p,offsetM=round(nearest[0],4),tflObjectId=nearest[1],tflTOID=nearest[2],within12M=nearest[0]<=12,comparisonStatus='corroborated' if nearest[0]<=12 else 'potential local discrepancy' if nearest[0]<=50 else 'same name only on remote TLRN section; local coverage unconfirmed'))
   else:checkpoints.append(dict(coordinates=p,status='no same-name TLRN reference'))
 vals=[c['offsetM'] for c in checkpoints if 'offsetM' in c]
 results.append(dict(street=w['street'],sourceOsmWayId=w['source_id'],sourceOsmUrl=w['source_url'],samples=len(checkpoints),sameNameSamples=len(vals),within12M=sum(c.get('within12M',False) for c in checkpoints),medianM=round(statistics.median(vals),4) if vals else None,maxM=max(vals) if vals else None,checkpoints=checkpoints))
vals=[c['offsetM'] for w in results for c in w['checkpoints'] if 'offsetM' in c]
near=[x for x in vals if x<=12]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
g=dict(source='https://gis-tfl.opendata.arcgis.com/datasets/TfL::transport-for-london-road-network-tlrn-1/explore',layer='https://services1.arcgis.com/YswvgzOodUvqkoCN/arcgis/rest/services/Transport_for_London_Road_Network__TLRN_/FeatureServer/19',datasetId=m['serviceItemId'],license='https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/',terms='https://tfl.gov.uk/corporate/terms-and-conditions/transport-data-service',attribution='Transport for London',layerLastEdit=datetime.datetime.fromtimestamp(m['editingInfo']['lastEditDate']/1000,datetime.timezone.utc).isoformat(),retrieved='2026-12-26 CST',boundsWgs84=r['play_box'],sourceCRS='EPSG:27700; returned EPSG:4326',featuresRetrieved=len(d['features']),layerSHA256=sha(layer),featuresSHA256=sha(features),method='For each 25%, 50%, 75% point on qualifying OSM source legs, local metric point-to-segment distance to nearest exact case-normalized same-name TfL TLRN centerline. 12m comparison threshold, not survey or lane/grade accuracy. TLRN omits non-red-route roads; unmatched checkpoints are not failures.',ways=results,summary=dict(ways=len(results),sampleCount=sum(w['samples'] for w in results),sameNameSampleCount=len(vals),within12M=sum(w['within12M'] for w in results),sameNameRemoteBeyond50M=sum(x>50 for x in vals),potentialLocalDiscrepancy12To50M=sum(12<x<=50 for x in vals),noSameNameSampleCount=sum(w['samples'] for w in results)-len(vals),corroboratedMedianM=round(statistics.median(near),4) if near else None,corroboratedMaxM=max(near) if near else None))
out.write_text(json.dumps(g,indent=2)+'\n');print(g['summary'])
for w in results:
 if w['sameNameSamples'] and w['within12M']!=w['sameNameSamples']:print('review',w['street'],w['sourceOsmWayId'],w['sameNameSamples'],w['within12M'],w['maxM'])
