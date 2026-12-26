#!/usr/bin/env python3
"""Exact shared OSM node evidence for London bridge/approach review.
Requires osmium 4.2.0. Does not activate geometry or assert legal routing."""
import collections,gzip,hashlib,json,sys
from pathlib import Path
import osmium
pbf,ref,out=map(Path,sys.argv[1:])
def sha(p):
 with p.open('rb') as f: return hashlib.file_digest(f,'sha256').hexdigest()
assert sha(pbf)=='e9750eb6b42d05d3e6ebd79e572cbf4813fede1adf73f12a57694b309f11c289'
features={int(f['properties']['osm_way_id']):f for f in map(json.loads,gzip.open(ref,'rt'))}
assert len(features)==3034
box=[-.1295,51.499,-.073,51.514]
# The source screen already excluded restricted private ways. Retain only road
# name and public transportation geometry/tag evidence, not OSM editors/addresses.
tags_keep={'name','highway','bridge','tunnel','layer','covered','oneway','access','vehicle','motor_vehicle','motorcar','junction','width','lanes','ref','alt_name','official_name','old_name','name:en'}
class Ways(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.ways={}
 def way(self,w):
  if w.id not in features:return
  t={k:v for k,v in w.tags if k in tags_keep or 'conditional' in k}
  assert t.get('name')==features[w.id]['properties']['name']
  self.ways[w.id]={'id':w.id,'name':t['name'],'source_url':f'https://www.openstreetmap.org/way/{w.id}','source_version':w.version,'source_timestamp':str(w.timestamp),'tags':t,'nodes':[n.ref for n in w.nodes]}
w=Ways();w.apply_file(str(pbf));assert len(w.ways)==len(features)
structure={i for i,f in features.items() if 'structure_or_grade' in f['properties']['review_flags']}
assert len(structure)==158
members=collections.defaultdict(set)
for i,row in w.ways.items():
 for n in row['nodes']:members[n].add(i)
eligible={n for n,ids in members.items() if len(ids)>1 and ids&structure}
class Nodes(osmium.SimpleHandler):
 def __init__(self):super().__init__();self.coords={}
 def node(self,n):
  if n.id in eligible and n.location.valid():self.coords[n.id]=[n.location.lon,n.location.lat]
ns=Nodes();ns.apply_file(str(pbf));assert set(ns.coords)==eligible
junctions=[];support=set()
for n,p in sorted(ns.coords.items()):
 lon,lat=p
 if not (box[0]<=lon<=box[2] and box[1]<=lat<=box[3]):continue
 ids=sorted(members[n]);names=sorted({w.ways[i]['name'] for i in ids},key=str.casefold)
 support.update(ids)
 junctions.append(dict(osm_node_id=n,source_url=f'https://www.openstreetmap.org/node/{n}',coordinates=p,ways=ids,structured_ways=sorted(set(ids)&structure),names=names,name_change=len(names)>1,verification='shared source node only; not grade/access/turn verified or gameplay certified'))
def geom_row(i):
 row=w.ways[i].copy();f=features[i]
 row['existing_street_keys']=f['properties']['existing_street_keys'];row['reference_geometry']=f['geometry'];row['source_flags']=f['properties']['review_flags'];row['structured']=i in structure
 return row
out.write_text(json.dumps(dict(version=1,source='https://download.geofabrik.de/europe/united-kingdom/england/greater-london/greater-london-261224.osm.pbf',source_sha256=sha(pbf),screened_reference_sha256=sha(ref),source_date='2026-12-24',reviewed='2026-12-26',terms='https://www.openstreetmap.org/copyright',license='ODbL 1.0',play_box=box,screened_way_count=len(features),structure_way_count=len(structure),junction_count=len(junctions),name_change_junction_count=sum(x['name_change'] for x in junctions),junctions=junctions,ways=[geom_row(i) for i in sorted(support|structure)],new_playable_identities=0,runtime_mapped=0,gameplay_verified=0,limitations='Exact OSM node membership, not grade, turn, access, elevation or safe navigation evidence. Scope clips existing playable box; no new boundary or runtime activation.'),indent=2)+'\n')
print('structured ways',len(structure),'shared exact in-box junctions',len(junctions),'names change',sum(x['name_change'] for x in junctions),'support ways',len(support|structure))
