"""Extend full county source edges; compare by official TNID/TLID using immutable v119 and v120 evidence."""
import argparse,csv,gzip,hashlib,json,pathlib,math
from collections import defaultdict,Counter
from concurrent.futures import ThreadPoolExecutor
from pack import require,sha,dump,emit,lines,geomkey,feature_rows
from regional_edges import county,PINS,TERMS
from atlas119 import keyedge,components
def load(p):return json.loads(p.read_text())
def put(p,x):p.write_text(dump(x)+'\n')
def keygeometry(x):return hashlib.sha256(dump(geomkey(x)).encode()).hexdigest()
def assemble(band,prior,delta,prev120,prevdir,prev122dir,prev123dir,new,county_rows,prev):
 pm=load(prior/'mo/corridor-node-summary.json');rm=load(prior/'regional/regional-geometry-summary.json');bm=load(band/'manifest.json')
 require(sha(band/'manifest.json')==pm['input_manifests']['v116'],'band pin')
 nodep=prior/'mo/global-node-edge-reference.jsonl.gz';require(sha(nodep)==next(x['sha256'] for x in pm['files'] if x['path']==nodep.name),'node pin')
 bandmeta={}
 for rec in bm['county_records']:
  p=band/rec['output'];require(sha(p)==rec['output_sha256'],'band geometry pin')
  for r in feature_rows(p,True):
   i=str(r['id']);a=r['properties'];x=bandmeta.setdefault(i,dict(keys=set(),classes=set(),names=set(),county=set()))
   x['keys'].add(keygeometry(r['geometry']));x['classes'].add(a['MTFCC']);x['names'].update(n[0] for n in a['exact_name_relationships']);x['county'].add(rec['fips'])
 edges={};conflicts=set();priorids=set();newids=set()
 for r in feature_rows(nodep,True):
  i=r['TLID'];m=bandmeta[i];require(len(m['keys'])==len(m['classes'])==1,'band disagreement')
  edges[i]=dict(key=keyedge(r['TNIDF'],r['TNIDT'],r['from_wgs84'],r['to_wgs84']),g=next(iter(m['keys'])),cl=next(iter(m['classes'])),names=m['names'],county=m['county'],length=r['full_geometry_length_m'],i70=r['i70_exact_name_class'])
 require(set(edges)==set(bandmeta),'band ID set')
 def add(rec,where,isnew):
  p=where/rec['geometry']['path'];require(sha(p)==rec['geometry']['sha256'],'county output pin')
  for r in feature_rows(p,True):
   i=r['id'];(newids if isnew else priorids).add(i)
   ps=lines(r['geometry']);require(len(ps)==1,'multipart graph edge')
   k=keyedge(r['TNIDF'],r['TNIDT'],ps[0][0],ps[0][-1]);g=keygeometry(r['geometry']);n={x[0] for x in r['exact_name_relationships']}
   a=edges.get(i)
   if a:
    if a['key']!=k or a['g']!=g or a['cl']!=r['MTFCC']:conflicts.add(i)
    a['names'].update(n);a['county'].add(rec['fips'])
   else:edges[i]=dict(key=k,g=g,cl=r['MTFCC'],names=n,county={rec['fips']},length=r['full_geometry_length_m'],i70=False)
 for r in rm['county_records']:add(r,prior/'regional',False)
 for r in load(delta/'missouri-summary.json')['new_counties']:add(r,delta,False)
 for r in load(prev120/'mo120-summary.json')['new_county_records']:add(r,prev120,False)
 for r in load(prevdir/'mo121-summary.json')['new_county_records']:add(r,prevdir,False)
 for r in load(prev122dir/'mo122-summary.json')['new_county_records']:add(r,prev122dir,False)
 for r in prev['new_county_records']:add(r,prev123dir,False)
 old=set(edges);require(len(old)==prev['graph']['combined_distinct_TLIDs'] and not conflicts,'v123 graph reconstruction')
 for r in county_rows:add(r,new,True)
 coords=defaultdict(set)
 for i,r in edges.items():
  if i in conflicts:continue
  a,b,p,q=r['key'];coords[a].add(p);coords[b].add(q)
 bad={n for n,ps in coords.items() if len(ps)>1}
 held=conflicts|{i for i,r in edges.items() if set(r['key'][:2])&bad}
 valid={i:r for i,r in edges.items() if i not in held}
 cs=components([r['key'][:2] for r in valid.values()]);require(sum(cs)==len(valid),'source graph count')
 inc=defaultdict(set)
 for i,r in valid.items():
  for n in r['key'][:2]:inc[n].add(i)
 i70={i for i,r in valid.items() if r['i70']};adj=set()
 for i in i70:
  for n in valid[i]['key'][:2]:adj.update(inc[n])
 refs=[dict(TLID=i,classification=valid[i]['cl'],county_fips=sorted(valid[i]['county']),shared_source_I70_TLIDs=sorted(set.union(*(inc[n] for n in valid[i]['key'][:2]))&i70),source_adjacency_only=True) for i in sorted(adj-i70)]
 files=[emit(new,'i70-exact-source-adjacencies-v124.jsonl.gz',refs),emit(new,'topology-holds-v124.jsonl.gz',(dict(TLID=i,reason='source-coordinate or duplicate disagreement') for i in sorted(held)))]
 oldnames=set().union(*(edges[i]['names'] for i in old))
 names=set().union(*(r['names'] for r in valid.values()))
 counties=sorted(set().union(*(r['county'] for r in edges.values())))
 result=dict(prior_accepted=len(old),new_county_associations=sum(r['counts']['geometry_ready_associations'] for r in county_rows),new_distinct_TLIDs=len(newids),new_unique_TLIDs_vs_v123=len(newids-old),new_accepted_TLIDs=len((newids-old)&valid.keys()),new_overlap_TLIDs=len(newids&old),combined_distinct_TLIDs=len(edges),graph_accepted_TLIDs=len(valid),held_TLIDs=len(held),previously_accepted_now_held=len(old&held),duplicate_geometry_conflicts=len(conflicts),conflicting_nodes=len(bad),exact_source_nodes=len(inc),components=len(cs),largest_component_edges=cs[0],graph_km=round(sum(r['length'] for r in valid.values())/1000,3),I70_mainline_edges=len(i70),I70_direct_adjacent_edges=len(refs),I70_adjacent_ramps=sum(r['classification']=='S1630' for r in refs),I70_adjacent_frontage=sum(r['classification']=='S1640' for r in refs),distinct_associated_LINEARIDs=len(names),previous_graph_distinct_LINEARIDs=prev['graph']['distinct_associated_LINEARIDs'],new_counties=len(county_rows),combined_counties=len(counties),by_county=dict(sorted(Counter(c for r in valid.values() for c in r['county']).items())),files=files)
 return result
def run(pin,cache,names,prior,band,delta,prev120,prevdir,prev122dir,prev123dir,out):
 prev=load(prev123dir/'mo123-summary.json');pins=[r for r in load(pin) if r['kind']=='EDGES'];PINS.update({r['fips']:r['sha256'] for r in pins})
 source_names=load(names/'manifest.json');nm={r['fips']:r for r in source_names['county_records'] if 'held' not in r}
 oldcounties=set(prev['graph']['by_county']);targets=[r['fips'] for r in pins if 'sha256' in r and r['fips'] in nm and r['fips'] not in oldcounties];require(len(targets)==len(set(targets)),'targets')
 # Previously accepted band IDs are intentionally not emitted a second time.
 bm=load(band/'manifest.json');excluded={str(r['id']) for rec in bm['county_records'] for r in feature_rows(band/rec['output'],True)}
 with ThreadPoolExecutor(max_workers=2) as pool:
  rows=list(pool.map(lambda c:county(c,nm[c],cache,names,out,excluded),sorted(targets)))
 g=assemble(band,prior,delta,prev120,prevdir,prev122dir,prev123dir,out,rows,prev)
 summary=dict(source='US Census 2026 TIGER/Line EDGES + FEATNAMES',terms=TERMS,source_crs='EPSG:4269',output_crs='EPSG:4326',new_county_records=rows,source_archive_pins=pins,name_relation_sources=[nm[c] for c in sorted(targets)],previous_summary_sha256=sha(prev123dir/'mo123-summary.json'),graph=g,new_playable=0,runtime_mapped=0,gameplay_verified=0,scope='Reference-only full county road geometries and undirected official source-node graph. No legal direction, lane, grade, access, route or spawn validation. No playable map activation.')
 put(out/'mo124-summary.json',summary);print(dump(g),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for x in ('pin','cache','names','prior','band','delta','prev120','prevdir','prev122dir','prev123dir','out'):p.add_argument(x,type=pathlib.Path)
 a=p.parse_args();a.out.mkdir(parents=True,exist_ok=True);run(a.pin,a.cache,a.names,a.prior,a.band,a.delta,a.prev120,a.prevdir,a.prev122dir,a.prev123dir,a.out)
