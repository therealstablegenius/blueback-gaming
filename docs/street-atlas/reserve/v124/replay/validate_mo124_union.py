"""Independent cumulative ID/length accounting; source graph count, never route completeness."""
import argparse,json,pathlib
from collections import defaultdict
from pack import sha,require,feature_rows,dump
def load(p):return json.loads(p.read_text())
def run(band,v118,v119,v120,v121,v122,v123,out):
    prior=load(v123/'mo123-summary.json');new=load(out/'mo124-summary.json');g=new['graph']
    ids={};counties=defaultdict(set)
    # Band graph source node table contains deduplicated full-geometry length.
    mb=load(v118/'mo/corridor-node-summary.json');p=v118/'mo/global-node-edge-reference.jsonl.gz'
    require(sha(p)==next(x['sha256'] for x in mb['files'] if x['path']==p.name),'band graph pin')
    for r in feature_rows(p,True):ids[r['TLID']]=r['full_geometry_length_m']
    bm=load(band/'manifest.json')
    for r in bm['county_records']:
        p=band/r['output'];require(sha(p)==r['output_sha256'],'band geometry')
        counties[r['fips']].update(str(x['id']) for x in feature_rows(p,True))
    def read(rs,d):
        observed=set()
        for r in rs:
            path=d/r['geometry']['path'];require(sha(path)==r['geometry']['sha256'],'county hash')
            c=r['fips']
            for x in feature_rows(path,True):
                i=x['id'];length=x['full_geometry_length_m']
                require(i not in ids or abs(ids[i]-length)<0.0011,'cross-county length drift')
                ids.setdefault(i,length);counties[c].add(i);observed.add(i)
        return observed
    read(load(v118/'regional/regional-geometry-summary.json')['county_records'],v118/'regional')
    read(load(v119/'missouri-summary.json')['new_counties'],v119)
    read(load(v120/'mo120-summary.json')['new_county_records'],v120)
    read(load(v121/'mo121-summary.json')['new_county_records'],v121)
    read(load(v122/'mo122-summary.json')['new_county_records'],v122)
    read(prior['new_county_records'],v123)
    old=set(ids);require(len(old)==prior['graph']['combined_distinct_TLIDs'],'prior count')
    added=read(new['new_county_records'],out)
    require(len(added-old)==g['new_unique_TLIDs_vs_v123'] and len(added&old)==g['new_overlap_TLIDs'],'delta count')
    require(len(ids)==g['combined_distinct_TLIDs'] and g['held_TLIDs']==0,'cumulative ID count')
    require({c:len(v) for c,v in counties.items()}==g['by_county'],'county counts')
    require(abs(sum(ids.values())/1000-g['graph_km'])<0.0011,'geometry length sum')
    i70=next(x for x in g['files'] if x['path'].startswith('i70-'))
    prior_i70=next(x for x in prior['graph']['files'] if x['path'].startswith('i70-'))
    require(sha(out/i70['path'])==sha(v123/prior_i70['path'])==i70['sha256'],'I70 adjacency drift')
    result=dict(status='pass',prior_unique=len(old),new_unique=len(added-old),overlapping=len(added&old),combined_unique=len(ids),counties=len(counties),length_km=round(sum(ids.values())/1000,3),i70_adjacent_file_unchanged=True)
    (out/'validation-mo124-union.json').write_text(dump(result)+'\n');print(dump(result))
if __name__=='__main__':
    p=argparse.ArgumentParser()
    for a in ('band','v118','v119','v120','v121','v122','v123','out'):p.add_argument(a,type=pathlib.Path)
    a=p.parse_args();run(a.band,a.v118,a.v119,a.v120,a.v121,a.v122,a.v123,a.out)
