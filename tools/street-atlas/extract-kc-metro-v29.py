from osgeo import ogr, osr
from pathlib import Path
import csv,json,collections,re,math
import sys
if len(sys.argv)<3: raise SystemExit('usage: extract-kc-metro-v29.py BASE_INVENTORY_DIR SOURCE_CACHE_DIR [OUTPUT]')
BASE=Path(sys.argv[1])
CACHE=Path(sys.argv[2])
TARGET=Path(sys.argv[3]) if len(sys.argv)>3 else CACHE/'adjacent-candidates-full.json'
WGS=osr.SpatialReference();WGS.ImportFromEPSG(4326);WGS.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
def transform(layer):
 srs=layer.GetSpatialRef().Clone();srs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return osr.CoordinateTransformation(srs,WGS)
munis={}
grid=ogr.CreateGeometryFromWkt('POLYGON ((-94.784 38.82,-94.344 38.82,-94.344 39.4,-94.784 39.4,-94.784 38.82))')
for state in ('20','29'):
 places=ogr.Open('/vsizip/'+str(CACHE/f'place-{state}.zip')); layer=places.GetLayer(); conv=transform(layer)
 for f in layer:
  # CDPs are not incorporated municipalities. Include Kansas City MO as a name-overlap guard.
  if f.GetField('LSAD') not in ('25','43','47'):continue
  g=f.GetGeometryRef().Clone();g.Transform(conv)
  if not g.Intersects(grid):continue
  if not g.IsValid():g=g.MakeValid()
  g=g.Intersection(grid)
  if g.IsEmpty():continue
  g=g.Buffer(-.00005)
  if not g.IsEmpty(): munis[f.GetField('GEOID')]=(f.GetField('NAME')+(', KS' if state=='20' else ', MO'),g,g.GetEnvelope())
suffix={'street':'st','avenue':'ave','boulevard':'blvd','road':'rd','drive':'dr','place':'pl','court':'ct','terrace':'ter','lane':'ln','parkway':'pkwy','trafficway':'trfy','circle':'cir','highway':'hwy','trail':'trl','north':'n','south':'s','east':'e','west':'w','northeast':'ne','northwest':'nw','southeast':'se','southwest':'sw','way':'way','square':'sq','plaza':'plz','crescent':'cres','aven':'ave','av':'ave','blv':'blvd','ter':'ter','ctr':'ct','terr':'ter'}
dirs={'n','s','e','w','ne','nw','se','sw'}
types={'st','ave','blvd','rd','dr','pl','ct','ter','ln','pkwy','trfy','cir','trl','way','sq','plz','cres'}
def norm(s):
 s=s.lower().replace('’','').replace("'",'').replace('&',' and ')
 return ' '.join(suffix.get(w,re.sub(r'^(\d+)(st|nd|rd|th)$',r'\1',w)) for w in re.findall('[a-z0-9]+',s))
def low(s):
 # direction-insensitive guard only; do not alter stored identities.
 return ' '.join(w for w in norm(s).split() if w not in dirs)
known=set(); known_low=set()
for p in BASE.glob('*.csv'):
 if p.stem not in ('kc','ldn','stl','como','jc','i70','anc','cpt','dxb','tyo'):continue
 for row in csv.DictReader(p.open()):
  if p.stem not in ('kc','i70'):continue
  for s in [row['street'],*row.get('source_spellings','').split('|')]:
   if s.strip():known.add(norm(s));known_low.add(low(s))
groups=collections.defaultdict(list); counts=collections.Counter(); holds=collections.Counter()
def lines(g):
 if g.GetGeometryName()=='LINESTRING':yield g
 elif g.GetGeometryCount():
  for i in range(g.GetGeometryCount()):yield from lines(g.GetGeometryRef(i))
for county in ('29095','29047','29165','29037','20209','20091'):
 src=ogr.Open('/vsizip/'+str(CACHE/f'{county}.zip')); layer=src.GetLayer();conv=transform(layer)
 for f in layer:
  n=f.GetField('FULLNAME'); k=norm(n or '')
  if f.GetField('MTFCC')!='S1400' or not n:continue
  # restrict to recognizably named ordinary local roads, not state routes, ramps, generic controls.
  words=k.split()
  if not any(w in types for w in words) or re.search(r'\b(ramp|rmp|access|private|unnamed|service|hwy|highway|interstate|route|alley|parking|driveway|connector)\b',k):continue
  if k in known or low(n) in known_low:holds['existing_name_or_direction_variant']+=1;continue
  orig=f.GetGeometryRef().Clone();orig.Transform(conv); box=orig.GetEnvelope()
  for geo,(name,p,b) in munis.items():
   if box[1]<b[0] or box[0]>b[1] or box[3]<b[2] or box[2]>b[3] or not orig.Intersects(p):continue
   hit=orig.Intersection(p)
   for line in lines(hit):
    pts=[[round(x,7),round(y,7)] for x,y,*_ in line.GetPoints()]
    if len(pts)<2:continue
    def dist(a,b):return math.hypot((a[0]-b[0])*111195*math.cos(math.radians((a[1]+b[1])/2)),(a[1]-b[1])*111195)
    length=sum(dist(a,b) for a,b in zip(pts,pts[1:]))
    if length<20:continue
    # actual point in a segment in polygon, rather than averaging whole polyline.
    i=max(range(len(pts)-1),key=lambda i:dist(pts[i],pts[i+1]))
    ref=[round((pts[i][j]+pts[i+1][j])/2,7) for j in (0,1)]
    groups[k].append(dict(name=n,municipality=name,geoid=geo,county=county,linearId=f.GetField('LINEARID'),length=round(length,2),point=ref,geometry=pts))
# conservatively withhold names repeated in multiple municipalities, direction-insensitive aliases in new set.
low_keys=collections.defaultdict(set)
for k in groups:low_keys[low(k)].add(k)
out=[]
for k,rows in sorted(groups.items()):
 cities={r['geoid'] for r in rows}
 if '2938000' in cities:holds['possible_kc_name_overlap']+=1;continue
 if len(cities)!=1:holds['multi_municipality_names']+=1;continue
 if len(low_keys[low(k)])!=1:holds['possible_direction_alias']+=1;continue
 best=max(rows,key=lambda r:r['length'])
 best['key']=k;best['all_ids']=sorted(set((r['county'],r['linearId']) for r in rows));out.append(best);counts[best['municipality']]+=1
print('munis',[(k,x[0]) for k,x in munis.items()]);print('distinct candidates',len(groups),'accepted',len(out),'by place',counts,'holds',holds,flush=True)
TARGET.write_text(json.dumps(out,separators=(',',':'))+'\n')
