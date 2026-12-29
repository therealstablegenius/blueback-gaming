"""Independent readback of every selected canonical reference and exact source association.
No runtime or new identity promotion."""
import argparse,csv,pathlib,json,re,math
from collections import defaultdict
from shapely.geometry import shape,Point
from shapely.ops import transform
from pyproj import Proj
from pack import require,sha,dump,feature_rows
def main(ledger,band,prior,v119,v120,v121,out):
 s=json.loads((out/'mo-121-existing-identity-summary.json').read_text());f=out/s['files'][0]['path'];require(sha(f)==s['files'][0]['sha256'] and sha(ledger)==s['ledger_sha256'],'artifact pins')
 canon={r['street_key']:r for r in csv.DictReader(ledger.open())}
 root={'v116-band':band,'v118':prior/'regional','v119':v119,'v120':v120,'v121':v121};refs=defaultdict(list);seen=set()
 for x in feature_rows(f,True):
  k=x['street_key'];require(k in canon and k not in seen,'canonical ID');seen.add(k);r=canon[k]
  require(x['mapping']==r['mapping'] and x['verification']==r['verification'] and x['reference_wgs84']==[float(r['longitude']),float(r['latitude'])],'canonical evidence unchanged')
  v=x['source_LINEARID'];q=[r['source_id'],*r['all_source_ids'].split('|')]
  acceptable=any(p.strip()==f'TIGER LINEARID {v}' or re.fullmatch(r'TIGERweb\s+\d+:'+v,p.strip(),re.I) or re.fullmatch(r'29\d{3}:'+v,p.strip()) or ('census.gov' in r['source_url'].lower() and p.strip()==v) for p in q)
  require(acceptable,'exact canonical ID provenance')
  require(' '.join(x['source_name'].casefold().split()) in [' '.join(n.casefold().split()) for n in [r['street'],*r['source_spellings'].split('|')]],'exact name evidence')
  refs[(x['package'],x['archive'],x['archive_sha256'])].append(x)
 proj=Proj('EPSG:26915');total=near=0
 for (label,archive,pin),rr in refs.items():
  p=root[label]/archive;require(sha(p)==pin,'selected source pin');by=defaultdict(list)
  for r in rr:by[r['source_TLID']].append(r)
  visited=set()
  for q in feature_rows(p,True):
   i=str(q['id'])
   if i not in by:continue
   prop=q['properties'] if label=='v116-band' else q
   names={tuple(v) for v in prop['exact_name_relationships']}
   g=transform(proj,shape(q['geometry']))
   for x in by[i]:
    require((x['source_LINEARID'],x['source_name'],x['source_name_class']) in names,'actual source association')
    d=round(g.distance(Point(*proj(*x['reference_wgs84']))),3)
    require(abs(d-x['reference_distance_m'])<.002,'selected geometry distance')
    require((d<=20)==(x['status']=='exact_id_name_near_reference'),'distance disposition')
    total+=1;near+=d<=20;visited.add(x['street_key'])
  require(visited=={r['street_key'] for r in rr},'source reference missing')
 require(total==s['exact_id_name_matches'] and near==s['near_reference_rows'],'summaries')
 data=dict(status='pass',verified_selected_references=total,near_verified=near,held_far=total-near,source_files=len(refs),scope='Exact selected raw-derived source reference verification and metric distance; no independent assertion that play bounds or roadway use are valid.')
 (out/'validation-mo-ledger121.json').write_text(dump(data)+'\n');print(dump(data))
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for k in ('ledger','band','prior','v119','v120','v121','out'):p.add_argument(k,type=pathlib.Path)
 a=p.parse_args();main(a.ledger,a.band,a.prior,a.v119,a.v120,a.v121,a.out)
