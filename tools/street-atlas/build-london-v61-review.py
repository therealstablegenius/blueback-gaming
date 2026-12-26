#!/usr/bin/python3
"""Broad in-bounds London surface centerline screening using pinned regional OSM extract, no requests."""
import csv,gzip,hashlib,json,math,re,sys,tempfile,subprocess
from pathlib import Path
from osgeo import gdal,ogr
root=Path(__file__).resolve().parents[2]
pbf,ref,conf,out=map(Path,sys.argv[1:])
digest=hashlib.file_digest(pbf.open('rb'),'sha256').hexdigest()
assert digest=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
box=(-.1295,51.499,-.073,51.514)
rows={r['street_key']:r for r in csv.DictReader((root/'docs/street-atlas/ldn.csv').open())}
runtime=(root/'axiom0-casino/floor/truth-ave-atlas.js').read_text()
# Replay on either v60 or the v61 candidate; don't exclude the candidate itself.
runtime=re.sub(r'const londonV61Ways = \[\n.*?\n\];','',runtime,flags=re.S)
used={int(i) for i in re.findall(r'^\s*\[(\d+),"',runtime,re.M)}
for p in (root/'docs/street-atlas/sources').glob('london-v*-road-review*.json'):
 if p.name.startswith('london-v61-'):continue
 for w in json.loads(p.read_text())['ways']:used.add(int(w['source_id']))
crossing_ids={int(i) for i in re.findall(r'^\s*\[(\d+),"',(root/'axiom0-casino/floor/london-crossings.js').read_text(),re.M)}
selected={}
for line in gzip.open(ref,'rt'):
 f=json.loads(line);p=f['properties'];i=int(p['osm_way_id'])
 if i in used or i in crossing_ids or p['review_flags'] or len(p['existing_street_keys'])!=1:continue
 r=rows[p['existing_street_keys'][0]]
 if r['street'].casefold()!=p['name'].casefold():continue
 pts=f['geometry']['coordinates']
 if len(pts)!=1:continue
 selected[i]=r
print('selected',len(selected),flush=True)
# Include all tags on line features, including notes, to permit explicit conservative review.
cfg=conf.read_text().replace('ignore=created_by,converted_by,source,time,ele,note,todo,openGeoDB:,fixme,FIXME','ignore=created_by,converted_by,source,time,ele,openGeoDB:')
cfg=cfg.replace('#tags_format=json','tags_format=json')
with tempfile.NamedTemporaryFile('w',suffix='.ini') as file:
 file.write(cfg);file.flush()
 gdal.SetConfigOption('OSM_CONFIG_FILE',file.name);gdal.SetConfigOption('OGR_INTERLEAVED_READING','YES')
 ds=gdal.OpenEx(str(pbf),gdal.OF_VECTOR);result=[]
 while True:
  feat,layer=ds.GetNextFeature()
  if feat is None:break
  if layer.GetName()!='lines':continue
  i=int(feat['osm_id'])
  if i not in selected:continue
  r=selected[i]; fields=feat.items()
  other=fields.pop('other_tags',None) or '{}'
  try:tags=json.loads(other)
  except json.JSONDecodeError:tags={k:v for k,v in re.findall(r'"((?:[^"\\]|\\.)*)"=>"((?:[^"\\]|\\.)*)"',other)}
  for k,v in fields.items():
   if v is not None and not k.startswith('osm_'):tags[k]=str(v)
  assert tags['name'].casefold()==r['street'].casefold()
  pts=[list(p)[:2] for p in feat.GetGeometryRef().GetPoints()]
  assert len(pts)>1
  # Clip only to the already approved offline play box; intersection
  # vertices are interpolated on the real source line, never extrapolated.
  source_pts=pts
  clip=ogr.CreateGeometryFromWkt(f'POLYGON (({box[0]} {box[1]}, {box[2]} {box[1]}, {box[2]} {box[3]}, {box[0]} {box[3]}, {box[0]} {box[1]}))')
  cut=feat.GetGeometryRef().Intersection(clip)
  if cut.GetGeometryName()=='LINESTRING':
   pts=[[max(box[0],min(box[2],x)),max(box[1],min(box[3],y))] for x,y,*_ in (cut.GetPoints() or [])]
  else:pts=[]
  # Do not concatenate disconnected pieces or use non-line intersections.
  if len(set(map(tuple,pts)))<2:pts=[]
  reasons=[]
  # Preserve the primary name only, never mint an alias identity. Screen
  # translations and punctuation variants; all other historic/alternative
  # names remain reference-only until their exact identities resolve.
  alias_tags={k:v for k,v in tags.items() if k in ('alt_name','official_name','old_name','name:en','name_en')}
  normalize=lambda s:re.sub(r'[^a-z0-9]','',s.casefold())
  if alias_tags and any(k=='old_name' or normalize(v)!=normalize(tags['name']) for k,v in alias_tags.items()):reasons.append('alternate/historic name differs; reference only')
  if len(pts)<2:reasons.append('empty or multi-part playable intersection; reference only')
  elif not any(math.hypot((a[0]-b[0])*69200,(a[1]-b[1])*111132)>=1 for a,b in zip(pts,pts[1:])):reasons.append('sub-meter overlap; no usable runtime segment')

  if 'underpass' in r['street'].casefold():reasons.append('named underpass; deck/layer relationship unverified')
  if any(tags.get(k) not in (None,'no','0') for k in ('layer','bridge','tunnel','covered','area','indoor','ford')):reasons.append('level or structure')
  if any(tags.get(k) not in (None,'yes','designated','permissive') for k in ('access','vehicle','motor_vehicle','motorcar')):reasons.append('access')
  if tags.get('highway') not in ('primary','secondary','tertiary','unclassified','residential') or any(tags.get(k) for k in ('service','junction','note','fixme','FIXME')):reasons.append('road class or source note')
  if any(('conditional' in k or k.startswith(('maxwidth','maxweight','maxheight','minspeed'))) for k in tags):reasons.append('restriction')
  if tags.get('oneway') not in (None,'yes','no'):reasons.append('direction')
  try:width=float(tags.get('width','9'));assert 3<=width<=18
  except (ValueError,AssertionError):width=9.;reasons.append('width')
  # Observed 2 blocked checkpoint samples in the initial local v58 probe.

  if i in crossing_ids and not reasons:reasons.append('already rendered by exact identical source crossing/approach way; do not duplicate')
  result.append(dict(street_key=r['street_key'],street=r['street'],municipality=r['municipality'],game_spaces=r['game_spaces'],source_id=i,source_url=f'https://www.openstreetmap.org/way/{i}',source_date=fields['osm_timestamp'],source_version=fields['osm_version'],reference=[float(r['longitude']),float(r['latitude'])],tags=tags,geometry=pts,full_source_geometry=source_pts,clipped_to_existing_play_box=True,width=width,hold='; '.join(reasons) or None))
  if len(result)==len(selected):break
 assert len(result)==len(selected),(len(result),len(selected))
out.write_text(json.dumps(dict(source_extract='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_sha256=digest,source_terms='https://www.openstreetmap.org/copyright',reviewed='2026-12-26 CST',play_box=box,ways=sorted(result,key=lambda w:w['source_id'])),indent=2)+'\n')
print('eligible',sum(not w['hold'] for w in result),flush=True)
