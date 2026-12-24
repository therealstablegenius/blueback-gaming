from osgeo import ogr
from collections import defaultdict,Counter
from pathlib import Path
import re,json,math,sys
if len(sys.argv)<2: raise SystemExit('usage: dedup-kc-metro-v29.py SOURCE_CACHE_DIR [OUTPUT]')
root=Path(sys.argv[1])
out=Path(sys.argv[2]) if len(sys.argv)>2 else root/'final-candidates.json'
rows=json.loads((root/'adjacent-candidates-full.json').read_text())
# reuse identical name normalization from extractor, including directionals.
suffix={'street':'st','avenue':'ave','boulevard':'blvd','road':'rd','drive':'dr','place':'pl','court':'ct','terrace':'ter','lane':'ln','parkway':'pkwy','trafficway':'trfy','circle':'cir','highway':'hwy','trail':'trl','north':'n','south':'s','east':'e','west':'w','northeast':'ne','northwest':'nw','southeast':'se','southwest':'sw','way':'way','square':'sq','plaza':'plz','crescent':'cres','aven':'ave','av':'ave','blv':'blvd','ter':'ter','ctr':'ct','terr':'ter'}
dirs={'n','s','e','w','ne','nw','se','sw'}
types={'st','ave','blvd','rd','dr','pl','ct','ter','ln','pkwy','trfy','cir','trl','way','sq','plz','cres'}
def norm(s):
 s=s.lower().replace('’','').replace("'",'').replace('&',' and ')
 return ' '.join(suffix.get(w,re.sub(r'^(\d+)(st|nd|rd|th)$',r'\1',w)) for w in re.findall('[a-z0-9]+',s))
def low(s):
 # direction-insensitive guard only; do not alter stored identities.
 return ' '.join(w for w in norm(s).split() if w not in dirs)

keys={r['key'] for r in rows}
segments=defaultdict(set); line_keys=defaultdict(set)
def edges(f):
 g=f.GetGeometryRef(); pts=[(round(x,6),round(y,6)) for x,y,*_ in g.GetPoints()]; 
 for a,b in zip(pts,pts[1:]):
  if not (-94.785<=a[0]<=-94.343 and 38.819<=a[1]<=39.401 and -94.785<=b[0]<=-94.343 and 38.819<=b[1]<=39.401):continue
  if math.hypot((a[0]-b[0])*86e3,(a[1]-b[1])*111e3)<10:continue
  yield tuple(sorted((a,b)))
for county in ('29095','29047','29165','29037','20209','20091'):
 src=ogr.Open('/vsizip/'+str(root/f'{county}.zip'))
 for f in src.GetLayer():
  n=f.GetField('FULLNAME'); k=norm(n or '')
  if not k:continue
  for edge in edges(f): segments[edge].add(k)
# Hold candidate identity if any >10m source edge is identically shared with a different named source.
aliases=defaultdict(set)
for names in segments.values():
 if len(names)>1:
  for k in names & keys: aliases[k].update(names-{k})
# Also detect near-coincidence with another accepted same-stem name in same municipality.
def stem(k):
 l=[w for w in k.split() if w not in dirs]
 while len(l)>1 and l[-1] in types:l.pop()
 return ' '.join(l)
def dist(p,ln):
 def xy(v):return ((v[0]-p[0])*111195*math.cos(math.radians(p[1])),(v[1]-p[1])*111195)
 d=1e99
 for v,w in zip(ln,ln[1:]):
  x,y=xy(v);u,v=xy(w);dx=u-x;dy=v-y;t=max(0,min(1,-(x*dx+y*dy)/(dx*dx+dy*dy or 1)));d=min(d,math.hypot(x+t*dx,y+t*dy))
 return d
same=defaultdict(list)
for r in rows:same[(r['geoid'],stem(r['key']))].append(r)
for rs in same.values():
 for i,a in enumerate(rs):
  for b in rs[i+1:]:
   if dist(a['point'],b['geometry'])<10 and dist(b['point'],a['geometry'])<10:
    aliases[a['key']].add(b['key']);aliases[b['key']].add(a['key'])
held=[]; kept=[]
for r in rows:
 if r['key'] in aliases:held.append(dict(r,alternateNames=sorted(aliases[r['key']])))
 else:kept.append(r)
out.write_text(json.dumps(kept,separators=(',',':'))+'\n');(out.parent/'metro-alias-holds.json').write_text(json.dumps(held,separators=(',',':'))+'\n')
print('kept',len(kept),'alias holds',len(held),'municipalities',len(set(r['geoid'] for r in kept)));print(Counter(r['municipality'] for r in kept))
