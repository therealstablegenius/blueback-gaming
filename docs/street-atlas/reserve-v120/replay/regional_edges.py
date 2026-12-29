"""Retain full official road geometries outside previously accepted I-70 band.
Catalog-only package, not runtime assets. Exports no address range attributes."""
import argparse, csv, gzip, hashlib, json, math, pathlib, zipfile
from collections import Counter,defaultdict
from concurrent.futures import ThreadPoolExecutor
import shapefile
from pyproj import CRS,Transformer,Geod
from shapely.geometry import shape,mapping
from shapely.ops import transform
from pack import require,sha,dump,lines,geomkey,emit,feature_rows
from source_nodes import PINS, ROOT,TERMS
from corridor import PILOT
GEOD=Geod(ellps='WGS84')
WGS=Transformer.from_crs(4269,4326,always_xy=True).transform

def county(c,meta,cache,names,out,excluded):
    source=cache/f'tl_2026_{c}_edges.zip'
    require(source.exists() and sha(source)==PINS[c],'archive pin')
    namefile=names/'relations'/meta['output'];require(sha(namefile)==meta['output_sha256'],'FEATNAMES relation pin')
    rel=defaultdict(set)
    with gzip.open(namefile,'rt',encoding='utf-8') as f:
        for r in csv.DictReader(f):rel[r['TLID']].add((r['LINEARID'],r['FULLNAME'],r['MTFCC']))
    counters=Counter();holds=[];seen=set()
    def rows():
        with zipfile.ZipFile(source) as z:
            require(len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None,'ZIP cap/integrity')
            st=source.stem;crs=CRS.from_wkt(z.read(st+'.prj').decode('ascii'));require(crs.equals(CRS.from_epsg(4269),ignore_axis_order=True),'source CRS')
            rr=shapefile.Reader(shp=z.open(st+'.shp'),shx=z.open(st+'.shx'),dbf=z.open(st+'.dbf'),encoding='latin1')
            for r in rr.iterShapeRecords():
                a=r.record.as_dict();cl=str(a.get('MTFCC') or '')
                if str(a.get('ROADFLG') or '').upper()!='Y' and not cl.startswith('S1'):continue
                i=str(a.get('TLID') or '');counters['road_source_associations']+=1
                if not i.isdigit() or i in seen:
                    counters['held_invalid_duplicate_id']+=1;holds.append(dict(TLID=i,reason='invalid or duplicate TLID'));continue
                seen.add(i)
                if i in excluded:counters['excluded_existing_corridor']+=1;continue
                try:
                    g=shape(r.shape.__geo_interface__);require(g.is_valid,'invalid source shape')
                    geo=json.loads(dump(mapping(transform(WGS,g))));parts=lines(geo);length=sum(GEOD.line_length(*zip(*p)) for p in parts);require(math.isfinite(length) and length>0,'nonpositive length')
                except Exception as exc:
                    counters['held_invalid_geometry']+=1;holds.append(dict(TLID=i,reason='invalid line geometry'));continue
                n1,n2=str(a.get('TNIDF') or ''),str(a.get('TNIDT') or '')
                valid_nodes=len(parts)==1 and all(n.isdigit() and int(n)>0 for n in (n1,n2))
                refs=sorted(rel.get(i,set()));counters['geometry_ready_associations']+=1
                counters['named_associations']+=int(bool(refs));counters['singlepart_node_reference_associations']+=int(valid_nodes)
                yield dict(id=i,geometry=geo,country='US',state='MO',county_fips=c,MTFCC=cl,exact_name_relationships=refs,TNIDF=n1 if valid_nodes else None,TNIDT=n2 if valid_nodes else None,full_geometry_length_m=round(length,3),reference_only=True)
    metaout=emit(out,c+'-regional-edges.jsonl.gz',rows())
    heldout=emit(out,c+'-regional-held.jsonl.gz',holds)
    require(counters['road_source_associations']==sum(counters[k] for k in ('excluded_existing_corridor','geometry_ready_associations','held_invalid_duplicate_id','held_invalid_geometry')),'county dispositions')
    return dict(fips=c,counts=dict(counters),source_url=ROOT+source.name,source_sha256=sha(source),source_date='2026 TIGER/Line release',feature_name_sha256=meta['output_sha256'],geometry=metaout,held=heldout)

def run_all(src,cache,names,out,offline):
    out.mkdir(parents=True,exist_ok=True)
    m=json.loads((src/'manifest.json').read_text());nm=json.loads((names/'manifest.json').read_text())
    ns={r['fips']:r for r in nm['county_records'] if 'held' not in r}
    excluded=set()
    for r in m['county_records']:
        p=src/r['output'];require(sha(p)==r['output_sha256'],'corridor source hash')
        excluded.update(str(x['id']) for x in feature_rows(p,True))
    require(len(excluded)==m['summary']['unique_band_TLIDs'],'excluded union')
    fips=sorted(set(PINS)-set(PILOT))
    with ThreadPoolExecutor(max_workers=2) as pool:
        county_rows=list(pool.map(lambda c:county(c,ns[c],cache,names,out,excluded),fips))
    # Validate immutable readback, preserve county associations, and count exact IDs once.
    groups=defaultdict(list);conflicts=set();all_names=set();total=Counter()
    for c in county_rows:
        total.update(c['counts']);p=out/c['geometry']['path'];require(sha(p)==c['geometry']['sha256'],'archive output hash');seen=set()
        for r in feature_rows(p,True):
            i=r['id'];require(i not in seen and i not in excluded,'duplicate county/corridor ID')
            seen.add(i);g=geomkey(r['geometry']);key=hashlib.sha256(dump(g).encode()).hexdigest()
            require(r['county_fips']==c['fips'],'county association')
            if groups[i] and groups[i][0]['geometry_sha256']!=key: conflicts.add(i)
            groups[i].append(dict(county_fips=c['fips'],geometry_file=c['geometry']['path'],geometry_sha256=key,full_geometry_length_m=r['full_geometry_length_m'],LINEARIDs=sorted({v[0] for v in r['exact_name_relationships']})))
        require(len(seen)==c['counts']['geometry_ready_associations'],'readback count')
    kept=[]
    for i,g in sorted(groups.items()):
        if i in conflicts:continue
        all_names.update(v for r in g for v in r['LINEARIDs']);kept.append(dict(TLID=i,county_associations=g,reference_only=True))
    files=[emit(out,'regional-deduplicated-id-index.jsonl.gz',kept),emit(out,'regional-conflicting-id-index.jsonl.gz',(dict(TLID=i,county_associations=groups[i],reason='repeated TLID differing geometry') for i in sorted(conflicts)))]
    require(len(kept)+len(conflicts)==len(groups),'ID dispositions')
    require(sum(len(g) for g in groups.values())==total['geometry_ready_associations'],'association count')
    summary=dict(county_records=county_rows,source='US Census 2026 TIGER/Line All Lines (EDGES) and FEATNAMES',terms=TERMS,source_crs='EPSG:4269',output_crs='EPSG:4326',county_count=len(county_rows),inventory_class='catalog-only geometry reference; no approved playable boundary overlap or activation tested',source_counts=dict(total),prior_corridor_unique_TLIDs_excluded=len(excluded),accepted_exact_unique_TLIDs=len(kept),held_conflicting_unique_TLIDs=len(conflicts),distinct_LINEARIDs_associated=len(all_names),full_unique_geometry_km=round(sum(r['county_associations'][0]['full_geometry_length_m'] for r in kept)/1000,3),source_manifests={'corridor':sha(src/'manifest.json'),'names':sha(names/'manifest.json')},files=files,new_playable=0,runtime_mapped=0,gameplay_verified=0)
    dest=out/'regional-geometry-summary.json'
    if offline:require(json.loads(dest.read_text())==summary,'offline byte-identical replay mismatch')
    else:dest.write_text(dump(summary)+'\n')
    print('REGIONAL118 '+dump({k:v for k,v in summary.items() if k not in ('county_records','files')}))
    return summary

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('cache',type=pathlib.Path);p.add_argument('names',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('--offline',action='store_true');a=p.parse_args();run_all(a.source,a.cache,a.names,a.out,a.offline)
