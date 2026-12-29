"""Acquire official Missouri TIGER/Line 2026 FEATNAMES relationships.
No geometry in these tables. TLID exact join to all-lines geometry is a later gate.
Only source name/edge/class relationship columns retained, no addresses.
"""
import csv, gzip, hashlib, io, json, pathlib, re, sys, time, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
from collections import defaultdict, Counter
import shapefile
from dbfread import DBF
O=pathlib.Path(sys.argv[1]);O.mkdir(parents=True,exist_ok=True)
cache=O/'raw';cache.mkdir(exist_ok=True);out=O/'relations';out.mkdir(exist_ok=True)
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/FEATNAMES/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
priority=['29095','29107','29195','29053','29019','29027','29139','29219','29183','29189','29510','29089']
cap=5_000_000; MAX_TOTAL=575_000_000
def sha(b):return hashlib.sha256(b).hexdigest()
def get(url,limit):
    for attempt in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'BluebackGIS/1.0 public bulk reference'}),timeout=30) as r:
                b=r.read(limit+1);assert len(b)<=limit,'bounded download exceeded';return b
        except Exception:
            if attempt:raise
            time.sleep(2)
def acquire(fips):
    filename=f'tl_2026_{fips}_featnames.zip';p=cache/filename;url=ROOT+filename
    try:
        b=p.read_bytes() if p.exists() else get(url,cap);assert len(b)<=cap
        with zipfile.ZipFile(io.BytesIO(b)) as z:
            assert z.testzip() is None
            ns=[n for n in z.namelist() if n.lower().endswith('.dbf')];assert len(ns)==1
            info=z.getinfo(ns[0]);assert info.file_size<=70_000_000
            dbf=z.read(ns[0])
        reader=shapefile.Reader(dbf=io.BytesIO(dbf),encoding='latin1')
        fields=[f[0] for f in reader.fields[1:]]
        required=['TLID','LINEARID','FULLNAME','MTFCC'];assert all(k in fields for k in required),fields
        tmp=out/(fips+'.dbf');tmp.write_bytes(dbf)
        alternate=DBF(str(tmp),encoding='latin1',char_decode_errors='strict',load=False)
        assert len(alternate)==reader.numRecords
        pairs=set();by_edge=defaultdict(set);classes=Counter();total=0
        for a,other in zip(reader.iterRecords(),alternate,strict=True):
            total+=1;v=dict(zip(fields,a));record=tuple(str(v[k] if v[k] is not None else '').strip() for k in required)
            check=tuple(str(other[k] if other[k] is not None else '').strip() for k in required)
            assert record==check,(fips,record,check)
            tlid,linear,name,cls=record
            if not cls.startswith('S1') or not tlid.isdigit() or not linear or not name:continue
            pairs.add(record);by_edge[tlid].add(name);classes[cls]+=1
        tmp.unlink()
        dst=out/(fips+'.csv.gz')
        with dst.open('wb') as fp,gzip.GzipFile(fileobj=fp,filename='',mtime=0,mode='wb') as gz,io.TextIOWrapper(gz,encoding='utf-8',newline='') as text:
            wr=csv.writer(text);wr.writerow(required);wr.writerows(sorted(pairs))
        p.write_bytes(b)
        return dict(fips=fips,source_url=url,source_sha256=sha(b),source_bytes=len(b),dbf_records=total,road_name_relations=len(pairs),distinct_edge_ids=len(by_edge),multi_name_edges=sum(len(v)>1 for v in by_edge.values()),distinct_linear_ids=len({x[1] for x in pairs}),classes=dict(classes),output=dst.name,output_sha256=sha(dst.read_bytes()))
    except Exception as e:
        return dict(fips=fips,source_url=url,held=str(e))
index=cache/'official-index.html';raw=index.read_bytes() if index.exists() else get(ROOT,2_000_000);index.write_bytes(raw)
fips=sorted(set(re.findall(r'tl_2026_(29\d{3})_featnames\.zip',raw.decode('utf-8'))))
assert len(fips)==115,(len(fips),fips)
# Missouri corridor-county context first, including Howard nearby; not a route intersection claim.
order=priority+[x for x in fips if x not in priority]
assert len(set(order))==115 and len(order)*cap<=MAX_TOTAL
results=[]
# Priority batch completes before statewide remainder, four bounded archive requests at a time.
with ThreadPoolExecutor(max_workers=4) as pool:
    for batch in [priority,order[len(priority):]]:
        for row in pool.map(acquire,batch):
            results.append(row);print('NAME115 '+json.dumps({k:row[k] for k in row if k in ('fips','held','road_name_relations','multi_name_edges')}),flush=True)
good=[r for r in results if 'held' not in r];bad=[r for r in results if 'held' in r]
global_pairs=set();edges=defaultdict(set);linear=set()
for r in good:
    with gzip.open(out/r['output'],'rt',encoding='utf-8',newline='') as fp:
        for x in csv.DictReader(fp):
            key=(x['TLID'],x['LINEARID'],x['FULLNAME'],x['MTFCC']);global_pairs.add(key);edges[key[0]].add(key[2]);linear.add(key[1])
summary=dict(source='US Census Bureau 2026 TIGER/Line FEATNAMES',source_index=ROOT,terms=TERMS,source_index_sha256=sha(raw),geometry='none; requires TLID join to EDGES, LINEARID is not a physical street identity',crs='not applicable: relationship table',counties_targeted=len(order),archives_valid=len(good),held=len(bad),priority_valid=sum(r['fips'] in priority for r in good),road_name_relations_distinct=len(global_pairs),distinct_edge_ids=len(edges),multi_name_edges=sum(len(v)>1 for v in edges.values()),distinct_linear_ids=len(linear),raw_bytes=sum(r['source_bytes'] for r in good),new_playable=0,runtime_mapped=0,gameplay_verified=0)
manifest=dict(summary=summary,county_records=results)
(O/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print('MISSOURI115 '+json.dumps(summary),flush=True)
assert good,'all sources unavailable'
