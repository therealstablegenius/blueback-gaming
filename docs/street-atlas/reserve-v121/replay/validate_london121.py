"""Independent full source scan to verify selection, tags, shared node pairs and restrictions.
Use native osmium handler rather than the export iterator; independent intersection via bbox
polygon clipping and exact source-node incidence counts. This is not traffic validation."""
import argparse, pathlib, json
from collections import defaultdict
from itertools import combinations
import osmium
from shapely.geometry import LineString, box
from pack import require,sha,dump,feature_rows
from london_offsets import SOURCE_PIN
def main(p,out):
 m=json.loads((out/'london121-summary.json').read_text());require(sha(p)==SOURCE_PIN,'source pin')
 for f in m['files']:require(sha(out/f['path'])==f['sha256'],'output pin')
 ways={r['id']:r for r in feature_rows(out/'london121-all-source-ways.jsonl.gz',True)}
 poly=box(*m['bbox']);lo,la,hi,ha=m['bbox'];nodes=defaultdict(dict)
 class Scan(osmium.SimpleHandler):
  def __init__(self):super().__init__();self.seen=set();self.vertices=0;self.restrictions={}
  def way(self,w):
   t=w.tags
   if not t.get('highway') or t.get('indoor')=='yes' or t.get('highway')=='corridor' or t.get('area')=='yes':return
   if len(w.nodes)<2 or not all(n.location.valid() for n in w.nodes):return
   xy=[[n.lon,n.lat] for n in w.nodes]
   g=LineString(xy)
   minx,miny,maxx,maxy=g.bounds
   if maxx<lo or minx>hi or maxy<la or miny>ha:return
   if g.intersection(poly).length<=0:return
   i=str(w.id);require(i in ways and i not in self.seen,'missing/duplicate source selection')
   v=ways[i];require(v['coordinates']==xy and v['nodes']==[n.ref for n in w.nodes] and all(t[k]==val for k,val in v['tags'].items()) and v['timestamp']==str(w.timestamp),'raw source/metadata mismatch')
   for j,(n,(x,y)) in enumerate(zip(v['nodes'],xy)):
    if lo<=x<=hi and la<=y<=ha:
     nodes[n].setdefault(i,[]).append(j)
   self.seen.add(i);self.vertices+=len(xy)
  def relation(self,r):
   if not r.tags.get('type','').startswith('restriction'):return
   members=[dict(type=m.type,ref=str(m.ref),role=m.role) for m in r.members]
   if not any(x['type']=='w' and x['ref'] in ways for x in members):return
   self.restrictions[str(r.id)]=dict(members=members,tags={k:v for k,v in r.tags if k=='type' or k=='except' or k.startswith('restriction')},timestamp=str(r.timestamp))
 h=Scan();h.apply_file(str(p),locations=True)
 require(h.seen==set(ways),'source selection completeness')
 junctions={r['node']:r for r in feature_rows(out/'london121-source-junctions.jsonl.gz',True)}
 expected={n:d for n,d in nodes.items() if len(d)>1};require(set(junctions)==set(expected),'junction source membership')
 for n,d in expected.items():
  j=junctions[n];records={(r['way'],r['vertex_index']) for r in j['incidences']};require(records=={(i,k) for i,ks in d.items() for k in ks},'junction occurrence mismatch')
  for i,ix in records:
   require(ways[i]['coordinates'][ix]==j['coordinate'],'junction coordinate')
   z=next(o for o in j['incidences'] if (o['way'],o['vertex_index'])==(i,ix))
   require(z['endpoint']==(ix==0 or ix==len(ways[i]['nodes'])-1),'endpoint bit')
 def structured(i):
  return any(ways[i]['tags'].get(k) not in (None,'','no') for k in ('bridge','tunnel'))
 approaches=set();transitions=set()
 for n,d in expected.items():
  for a,b in combinations(sorted(d),2):
   if structured(a)!=structured(b):approaches.add((n,a,b))
   x,y=[ways[i]['tags'].get('name','') for i in (a,b)]
   if x and y and ' '.join(x.lower().split())!=' '.join(y.lower().split()):transitions.add((n,a,b))
 for path,exp in [('london121-structure-approaches.jsonl.gz',approaches),('london121-named-node-transitions.jsonl.gz',transitions)]:
  rs=list(feature_rows(out/path,True));obs={(r['node'],*r['ways']) for r in rs}
  require(obs==exp and len(obs)==len(rs),'exact pair completeness')
  require(all(r['turn_or_grade_verified'] is False for r in rs),'unverified turn policy')
 rs={r['id']:r for r in feature_rows(out/'london121-turn-restriction-references.jsonl.gz',True)}
 require(set(rs)==set(h.restrictions),'restriction IDs')
 for i,v in rs.items():
  require(all(v[k]==val for k,val in h.restrictions[i].items()),'restriction raw data')
  require(v['turn_verified'] is False,'turn claim')
  pieces=[o for o in v['members'] if o['role'] in ('from','via','to')]
  found_roles={o['role'] for o in pieces}
  actual=found_roles=={'from','via','to'} and all((o['type']=='w' and o['ref'] in ways) or (o['type']=='n' and int(o['ref']) in nodes) for o in pieces)
  require(v['complete_member_references']==actual,'restriction member completeness')
 result=dict(raw_verified_ways=len(h.seen),raw_verified_vertices=h.vertices,exact_shared_nodes=len(junctions),structure_pairs=len(approaches),named_transitions=len(transitions),restrictions=len(rs),output_files=len(m['files']),status='pass')
 (out/'validation-london121.json').write_text(dump(result)+'\n');print(dump(result))
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('pbf',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);a=p.parse_args();main(a.pbf,a.out)
