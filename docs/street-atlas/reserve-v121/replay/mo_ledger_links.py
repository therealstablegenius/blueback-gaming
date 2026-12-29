"""Exact Census LINEARID/name references to unchanged canonical Missouri rows, no new identity credit.
Never promote names by proximity alone, preserve directionals, only near-reference geometry (no route test).
"""
import argparse,csv,json,pathlib,re
from collections import defaultdict,Counter
from shapely.geometry import shape,Point
from shapely.ops import transform
from pyproj import Transformer
from pack import require,sha,dump,emit,feature_rows
MAP={'kc':26915,'stl':26915,'como':26915,'jc':26915}
def norm(s):return ' '.join(s.casefold().split())
def ids(row):
    a=set()
    for part in [row['source_id'],*row['all_source_ids'].split('|')]:
        v=part.strip()
        q=re.fullmatch(r'TIGER(?:web\s+\d+:|\s+LINEARID\s+)(\d{10,})',v,re.I)
        if q:a.add(q[1]);continue
        q=re.fullmatch(r'(\d{5}):(\d{10,})',v)
        if q and q[1].startswith('29'):a.add(q[2]);continue
        if 'census.gov' in row['source_url'].lower() and re.fullmatch(r'\d{10,}',v):a.add(v)
    return a
def main(ledger,band,prior,v119,v120,v121,out):
    rows=[r for r in csv.DictReader(ledger.open()) if r['atlas_city'] in MAP]
    index=defaultdict(list)
    for r in rows:
        for i in ids(r):index[i].append(r)
    transforms={k:Transformer.from_crs(4326,v,always_xy=True).transform for k,v in MAP.items()}
    refs={r['street_key']:transform(transforms[r['atlas_city']],Point(float(r['longitude']),float(r['latitude']))) for r in rows}
    files=[]
    bm=json.loads((band/'manifest.json').read_text())
    for c in bm['county_records']:files.append(('v116-band',band/c['output'],c['fips'],c['output_sha256'],True))
    for label,d,manifest,key in [('v118',prior/'regional','regional-geometry-summary.json','county_records'),('v119',v119,'missouri-summary.json','new_counties'),('v120',v120,'mo120-summary.json','new_county_records'),('v121',v121,'mo121-summary.json','new_county_records')]:
        m=json.loads((d/manifest).read_text())
        for c in m[key]:files.append((label,d/c['geometry']['path'],c['fips'],c['geometry']['sha256'],False))
    selected={};name_mismatch=set();hits=set()
    for label,p,county,digest,bandmode in files:
        require(sha(p)==digest,'source geometry archive mismatch')
        for rec in feature_rows(p,True):
            prop=rec['properties'] if bandmode else rec
            rel=prop['exact_name_relationships']
            for i,n,k in rel:
                for r in index.get(i,()):
                    hits.add(r['street_key'])
                    if norm(n) not in {norm(r['street']),*(norm(x) for x in r['source_spellings'].split('|'))}:
                        name_mismatch.add(r['street_key']);continue
                    key=(r['street_key'],str(rec['id']))
                    g=transform(transforms[r['atlas_city']],shape(rec['geometry']))
                    dist=round(g.distance(refs[r['street_key']]),3)
                    a=dict(street_key=r['street_key'],street=r['street'],city=r['atlas_city'],mapping=r['mapping'],verification=r['verification'],
                           source_LINEARID=i,source_name=n,source_name_class=k,source_TLID=str(rec['id']),
                           source_county=county,package=label,archive=p.name,archive_sha256=digest,
                           source_url=f'https://www2.census.gov/geo/tiger/TIGER2026/EDGES/tl_2026_{county}_edges.zip',
                           reference_wgs84=[float(r['longitude']),float(r['latitude'])],reference_distance_m=dist,
                           source_reference_only=True)
                    # one best deterministic source reference per canonical row+TLID, retain selected source relation.
                    if key not in selected or (dist,county,i)<(selected[key]['reference_distance_m'],selected[key]['source_county'],selected[key]['source_LINEARID']):selected[key]=a
    by=defaultdict(list)
    for x in selected.values():by[x['street_key']].append(x)
    allrows=[];near=[];held=[];counts=Counter()
    for r in rows:
        k=r['street_key'];a=sorted(by.get(k,[]),key=lambda x:(x['reference_distance_m'],x['source_TLID']))
        if not a: continue
        best=a[0];best['exact_name_id_candidate_edges']=len(a)
        best['status']='exact_id_name_near_reference' if best['reference_distance_m']<=20 else 'hold_reference_over_20m'
        allrows.append(best);(near if best['reference_distance_m']<=20 else held).append(best)
    for x in near:counts[x['city']]+=1
    result=dict(ledger_sha256=sha(ledger),canonical_city_rows=len(rows),source_association_files=len(files),exact_id_hits=len(hits),id_hits_without_exact_name=len(hits-set(by)),exact_id_name_matches=len(by),
       exact_id_name_segment_matches=len(selected),near_reference_rows=len(near),identified_only_near_rows=sum(x['mapping'].startswith('Identified only') for x in near),
       near_by_city=dict(counts),held_far_rows=len(held),threshold_m=20,files=[emit(out,'mo-121-existing-identity-reference-review.jsonl.gz',sorted(allrows,key=lambda x:x['street_key']))],
       scope='Exact official LINEARID and folded source name or documented canonical spelling; nearest matched source TLID projected EPSG:26915 to existing reference, not actual runtime road/geometry selection. No new identity, route, grade/access/lane or gameplay claims.',
       new_playable=0,runtime_mapped=0,gameplay_verified=0)
    (out/'mo-121-existing-identity-summary.json').write_text(dump(result)+'\n');print(dump(result),flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser()
 for k in ('ledger','band','prior','v119','v120','v121','out'):p.add_argument(k,type=pathlib.Path)
 a=p.parse_args();main(a.ledger,a.band,a.prior,a.v119,a.v120,a.v121,a.out)
