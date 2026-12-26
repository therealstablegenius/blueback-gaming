#!/usr/bin/python3
"""Replay geometry for established v29/v30 metro identities only, using pinned TIGER archives.
Same original grid and 5e-5-degree inward place buffer. Does not expand boundaries or activate roads."""
import csv,gzip,hashlib,json,math,re,sys
from pathlib import Path
from collections import defaultdict,Counter
from osgeo import ogr,osr
atlas=Path(__file__).resolve().parents[2]/'docs/street-atlas'
cache,mo,ks,out=map(Path,sys.argv[1:]);out.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
m=json.loads((atlas/'kc-metro-v29/manifest.json').read_text())
m30=json.loads((atlas/'kc-metro-v30/manifest.json').read_text())
assert m['sources']==m30['sources'] and m['grid_wgs84']==m30['grid_wgs84']
sources={}
for s in m['sources']:
 id=s['id'];p=cache/(id+'.zip') if id.startswith('place-') else (mo if id.startswith('29') else ks)/f'tl_2026_{id}_roads.zip'
 assert sha(p)==s['sha256'],id;sources[id]=p
grid=ogr.CreateGeometryFromWkt('POLYGON ((-94.784 38.82,-94.344 38.82,-94.344 39.4,-94.784 39.4,-94.784 38.82))')
wgs=osr.SpatialReference();wgs.ImportFromEPSG(4326);wgs.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
def transform(layer):
 s=layer.GetSpatialRef().Clone();s.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);return osr.CoordinateTransformation(s,wgs)
def open_layer(p):
 d=ogr.Open('/vsizip/'+str(p.resolve()));l=d.GetLayer();assert l.GetSpatialRef().GetAuthorityCode(None)=='4269';return d,l,transform(l)
munis={};inc=None
for state in ('20','29'):
 d,l,tx=open_layer(sources['place-'+state])
 for f in l:
  if f['LSAD'] not in ('25','43','47'):continue
  g=f.GetGeometryRef().Clone();g.Transform(tx)
  if not g.IsValid():g=g.MakeValid()
  if not g.Intersects(grid):continue
  g=g.Intersection(grid);inc=g.Clone() if inc is None else inc.Union(g)
  g=g.Buffer(-.00005)
  if not g.IsEmpty():munis[f['GEOID']]=g
uninc=grid.Difference(inc).Buffer(-.00005)
suffix={'street':'st','avenue':'ave','boulevard':'blvd','road':'rd','drive':'dr','place':'pl','court':'ct','terrace':'ter','lane':'ln','parkway':'pkwy','trafficway':'trfy','circle':'cir','highway':'hwy','trail':'trl','north':'n','south':'s','east':'e','west':'w','northeast':'ne','northwest':'nw','southeast':'se','southwest':'sw','square':'sq','plaza':'plz','crescent':'cres','aven':'ave','av':'ave','blv':'blvd','ctr':'ct','terr':'ter'}
def norm(s):
 s=s.lower().replace('’','').replace("'",'').replace('&',' and ')
 return ' '.join(suffix.get(w,re.sub(r'^(\d+)(st|nd|rd|th)$',r'\1',w)) for w in re.findall('[a-z0-9]+',s))
def lines(g):
 if g.GetGeometryName()=='LINESTRING':yield g
 elif g.GetGeometryCount():
  for i in range(g.GetGeometryCount()):yield from lines(g.GetGeometryRef(i))
def dist(a,b):return math.hypot((a[0]-b[0])*111195*math.cos(math.radians((a[1]+b[1])/2)),(a[1]-b[1])*111195)
def nearest(p,a,b):
 x,y=(a[0]-p[0])*111195*math.cos(math.radians(p[1])),(a[1]-p[1])*111195
 u,v=(b[0]-p[0])*111195*math.cos(math.radians(p[1])),(b[1]-p[1])*111195
 dx,dy=u-x,v-y;q=dx*dx+dy*dy;t=max(0,min(1,-(x*dx+y*dy)/q)) if q else 0
 return math.hypot(x+t*dx,y+t*dy)
rows={};needed=defaultdict(set);allids={}
for ver in (29,30):
 for p in sorted((atlas/f'kc-metro-v{ver}').glob('identities-*.csv')):
  for r in csv.DictReader(p.open()):
   k=r['street_key'];assert k not in rows;rows[k]=r
   ids={tuple(x.split(':',1)) for x in re.split(r'\s*\|\s*',r['all_source_ids'])}
   assert all(len(c)==5 and i.isdigit() for c,i in ids)
   for c,i in ids:needed[c].add(i)
   allids[k]=ids
assert len(rows)==4235
alias_record=json.loads((atlas/'sources/kc-olathe-carriage-v45-2026-12-25.json').read_text());aliases={alias_record['aliasKey']:alias_record['canonicalKey']}
assert set(aliases)<=set(rows) and set(aliases.values())<=set(rows)
assert len({aliases.get(k,k) for k in rows})==4234
raw={}
for c,ids in sorted(needed.items()):
 d,l,tx=open_layer(sources[c])
 for f in l:
  i=f['LINEARID']
  if i not in ids:continue
  g=f.GetGeometryRef().Clone();g.Transform(tx)
  raw[c,i]=(f['FULLNAME'],f['MTFCC'],g)
 print(c,'requested',len(ids),'found',sum((c,i) in raw for i in ids),flush=True)
stats=Counter();municipal=Counter();held=[];membership=[];used=set();maxoff=0
with (out/'geometry.geojsonl.gz').open('wb') as rawout,gzip.GzipFile(filename='',fileobj=rawout,mode='wb',mtime=0,compresslevel=5) as stream:
 for k,r in sorted(rows.items()):
  geo=r.get('jurisdiction_id') or r['municipality_geoid']
  p=uninc if geo.startswith('uninc-') else munis[geo]
  ref=[float(r['longitude']),float(r['latitude'])]
  primary=(r['source_url'].rsplit('_',2)[-2],r['source_id'])
  selected=[];errors=[];offset=math.inf
  for c,i in sorted(allids[k]):
   data=raw.get((c,i))
   if not data or data[1]!='S1400' or norm(data[0])!=norm(r['street']) or geo.startswith('uninc-') and geo!='uninc-'+c:
    errors.append([c,i,'source or exact normalized name/jurisdiction mismatch']);continue
   n,cls,g=data
   if not g.Intersects(p):errors.append([c,i,'no original jurisdiction overlap']);continue
   points=[];length=0
   for l in lines(g.Intersection(p)):
    pts=[[round(x,7),round(y,7)] for x,y,*_ in l.GetPoints()]
    if len(pts)<2:continue
    L=sum(dist(a,b) for a,b in zip(pts,pts[1:]))
    if L<19.99:continue
    length+=L;points.append(pts)
    if (c,i)==primary:offset=min(offset,min(nearest(ref,a,b) for a,b in zip(pts,pts[1:])))
   if points:selected.append((c,i,n,points,length))
   else:errors.append([c,i,'no original eligible >=20m segment'])
  if not math.isfinite(offset) or offset>1 or not selected:
   held.append(dict(street_key=k,status='held: primary checkpoint not recovered within 1m',available_source_ids=[[x[0],x[1]] for x in selected],errors=errors));continue
  maxoff=max(maxoff,offset);municipal[r['municipality']]+=1
  for c,i,n,points,length in selected:
   stats['source_associations']+=1;stats['line_parts']+=len(points);stats['length_m']+=length;used.add((c,i))
   obj={'type':'Feature','geometry':{'type':'MultiLineString','coordinates':points},'properties':{'street_key':k,'canonical_street_key':aliases.get(k,k),'street':r['street'],'municipality':r['municipality'],'jurisdiction_id':geo,'game_spaces':r['game_spaces'],'source_id':i,'county_fips':c,'source_url':f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_{c}_roads.zip','source_date':'2026-10-14','source_name':n,'primary_checkpoint_offset_m':round(offset,6),'clipped_length_m':round(length,6),'reference_only':True,'access_verified':False}}
   stream.write((json.dumps(obj,sort_keys=True,separators=(',',':'))+'\n').encode())
  membership.append(dict(street_key=k,canonical_street_key=aliases.get(k,k),source_associations=len(selected),source_ids=' | '.join(c+':'+i for c,i,*_ in selected),primary_checkpoint_offset_m=round(offset,6),status='exact source geometry reference only',prior_mapping=r['mapping'],municipality=r['municipality'],jurisdiction_id=geo,game_spaces=r['game_spaces']))
  if errors:held.append(dict(street_key=k,status='partial: companion shape held',errors=errors))
with (out/'membership.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=list(membership[0]));w.writeheader();w.writerows(membership)
gate=dict(version=63,source_date='2026-10-14',source_terms=m['source_terms_url'],source_crs='EPSG:4269',output_crs='EPSG:4326 longitude,latitude',grid=m['grid_wgs84'],original_place_inward_buffer_degrees=.00005,source_archives=m['sources'],historical_identity_rows=len(rows),recovered_historical_rows=len(membership),canonical_identity_count=len({r['canonical_street_key'] for r in membership}),known_alias_rows=len(aliases),canonical_aliases=aliases,unique_county_source_associations=len(used),unique_source_linearids=len({i for c,i in used}),source_associations=stats['source_associations'],line_parts=stats['line_parts'],source_association_length_km=round(stats['length_m']/1000,6),max_primary_checkpoint_offset_m=round(maxoff,6),municipalities=dict(municipal),held=held,geometry_sha256=sha(out/'geometry.geojsonl.gz'),membership_sha256=sha(out/'membership.csv'),new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Repeat the original v29/v30 pinned-source overlap, not an independent field survey or new street identity. Geometry is clipped to conservative original grid/jurisdiction; companion aliases, access, grade, direction, lanes, runtime and gameplay are unverified.')
(out/'gate.json').write_text(json.dumps(gate,indent=2,sort_keys=True)+'\n');print({k:v for k,v in gate.items() if k not in ('held','source_archives','municipalities')})
