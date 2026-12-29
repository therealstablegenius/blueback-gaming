"""Recover official source node identifiers for two priority I-70 counties.
No road direction, turn, grade or safe spawns inferred from Census topology.
"""
import argparse, csv, concurrent.futures, gzip, hashlib, json, pathlib, subprocess, time, zipfile
from collections import defaultdict, Counter
import shapefile
from pyproj import CRS, Transformer
from shapely.geometry import shape, mapping
from shapely.ops import transform
from pack import require, sha, geomkey, lines, feature_rows, emit, dump
ROOT='https://www2.census.gov/geo/tiger/TIGER2026/EDGES/'
TERMS='https://www2.census.gov/geo/pdfs/maps-data/data/tiger/tgrshp2026/TGRSHP2026_TechDoc_Ch1.pdf'
PINS={"29019":"4fcc95c17ac8f3b6a6fe0752a5784b864b22dd93ff9a235d3ef53745d81801e4","29027":"dbcd75925c787fd9b11b0ac346e1d2e39b0ef05159b5973a3a64e1446b658091","29047":"6fa4d94f8a3eb13d4af5dfe1d68ead16d587b119d488c0282546ae30394b14ce","29053":"a4378a5467223e9c70660d55d84cd23ea12d488c04e7f73fc5017419ddc181e4","29095":"b8b3e140c1acc07626214ea814e5c10a9df32d51579fecf218cef465e05fe1b0","29107":"87b6c8aa5320347e41b342f1e691ea24560aa18cd672969d04c69ba677f4f866","29139":"8c1acdb373aea05823c5ab6648552469d13c1d23dab7542a93a5f86a36fa120f","29183":"a39675b3816dbcd7ae686fba91d103ab913fcc25747785544cf9ec231d8bf83a","29189":"c7ebbfb90fb2ee65c3a4b7a5366a6c0f8c87af8338de3ae48754ae23d9728e2b","29195":"3827a4f0283770a547bfd1c8f447c4978db0ece102c6acd33681208e3e5d8fc5","29219":"3f62be75871e90364ae1ae68164f57d937844d84f561b5e2dcd630fe7afc604a","29510":"47d0ba9c10b5c98d1b1868890bad5dbc1ef3c2b1674292855e4c7e894e09e638"}
MAX=20_000_000
def get(c,cache,offline):
    stem='tl_2026_'+c+'_edges';p=cache/(stem+'.zip')
    if not p.exists():
        for attempt in range(2):
            if offline:break
            tmp=p.with_suffix('.partial');tmp.unlink(missing_ok=True)
            r=subprocess.run(['curl','-fLsS','--connect-timeout','12','--max-time','110','--max-filesize',str(MAX),'-o',str(tmp),ROOT+p.name],capture_output=True)
            if r.returncode==0 and tmp.exists() and tmp.stat().st_size<=MAX and sha(tmp)==PINS[c]:
                tmp.rename(p);break
            tmp.unlink(missing_ok=True);time.sleep(2)
    if not p.exists():return None
    require(p.stat().st_size<=MAX and sha(p)==PINS[c],'raw archive pin')
    return p
def run(c,meta,cache,out,offline,src):
    p=get(c,cache,offline)
    if p is None:return dict(fips=c,held='pinned official archive unavailable')
    require(meta['source_sha256']==PINS[c],'v116 checksum mismatch')
    accepted=src/meta['output'];require(sha(accepted)==meta['output_sha256'],'prior edge geometry checksum')
    desired={str(f['id']):f for f in feature_rows(accepted,True)}
    require(len(desired)==meta['counts']['band_edges'],'prior edge count')
    found=set();result=[];positions=defaultdict(set);coordinateids=defaultdict(set);incident=defaultdict(set);held=[]
    with zipfile.ZipFile(p) as z:
        require(len(z.infolist())<=20 and sum(i.file_size for i in z.infolist())<=500_000_000 and z.testzip() is None,'archive integrity')
        stem=p.stem;crs=CRS.from_wkt(z.read(stem+'.prj').decode('ascii'));require(crs.equals(CRS.from_epsg(4269),ignore_axis_order=True),'source CRS')
        xy=Transformer.from_crs(4269,4326,always_xy=True).transform
        rr=shapefile.Reader(shp=z.open(stem+'.shp'),shx=z.open(stem+'.shx'),dbf=z.open(stem+'.dbf'),encoding='latin1')
        fields={f[0] for f in rr.fields[1:]};require({'TLID','TNIDF','TNIDT'}<=fields,'official node columns')
        for f in rr.iterShapeRecords():
            a=f.record.as_dict();i=str(a['TLID'])
            if i not in desired:continue
            require(i not in found,'duplicate raw TLID');found.add(i)
            g=mapping(transform(xy,shape(f.shape.__geo_interface__)))
            require(geomkey(g)==geomkey(desired[i]['geometry']),'raw edge and prior packed geometry differ')
            parts=lines(g);n1=str(a['TNIDF']);n2=str(a['TNIDT'])
            if len(parts)!=1 or not(n1.isdigit() and n2.isdigit() and int(n1)>0 and int(n2)>0):
                held.append(dict(TLID=i,reason='multipart or missing node identity'));continue
            one,two=parts[0][0],parts[0][-1]
            for node,coord in ((n1,one),(n2,two)):
                positions[node].add(coord);coordinateids[coord].add(node);incident[node].add(i)
            result.append(dict(TLID=i,TNIDF=n1,TNIDT=n2,from_wgs84=one,to_wgs84=two,reference_only=True))
    require(found==set(desired),'source edge replay incomplete')
    inconsistent={n for n,coords in positions.items() if len(coords)>1}
    kept=[]
    for row in result:
        if row['TNIDF'] in inconsistent or row['TNIDT'] in inconsistent:held.append(dict(TLID=row['TLID'],reason='node coordinate disagreement'))
        else:kept.append(row)
    require(len(kept)+len(held)==len(desired),'source node dispositions')
    refs=emit(out,c+'-source-node-edges.jsonl.gz',sorted(kept,key=lambda r:r['TLID']))
    holdfile=emit(out,c+'-held.jsonl.gz',sorted(held,key=lambda r:r['TLID']))
    ids=set();coords=defaultdict(set)
    for row in feature_rows(out/refs['path'],True):
        require(row['TLID'] not in ids,'node duplicate');ids.add(row['TLID'])
        for n,xy in [(row['TNIDF'],row['from_wgs84']),(row['TNIDT'],row['to_wgs84'])]:coords[n].add(tuple(xy))
    require(len(ids)==len(kept) and all(len(v)==1 for v in coords.values()),'node replay')
    by_coord=defaultdict(set)
    for n,pts in coords.items():by_coord[next(iter(pts))].add(n)
    return dict(fips=c,source_url=ROOT+p.name,source_sha256=sha(p),source_bytes=p.stat().st_size,
                checked_edges=len(found),node_verified_reference_edges=len(kept),held_edges=len(held),unique_source_nodes=len(coords),
                shared_source_node_candidates=sum(sum(1 for i in es if i in ids)>1 for n,es in incident.items() if n in coords),
                equal_coordinate_multiple_distinct_node_ids=sum(len(v)>1 for v in by_coord.values()),
                node_coherence_holds=len(inconsistent),files=[refs,holdfile])
def main():
    p=argparse.ArgumentParser();p.add_argument('source',type=pathlib.Path);p.add_argument('cache',type=pathlib.Path);p.add_argument('out',type=pathlib.Path);p.add_argument('--offline',action='store_true');a=p.parse_args()
    a.cache.mkdir(parents=True,exist_ok=True);a.out.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((a.source/'manifest.json').read_text());rows={r['fips']:r for r in manifest['county_records']}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        results=list(pool.map(lambda c:run(c,rows[c],a.cache,a.out,a.offline,a.source),sorted(PINS)))
    out=dict(counties=results,source='U.S. Census Bureau 2026 TIGER/Line® All Lines',terms=TERMS,
             source_crs='EPSG:4269',output_crs='EPSG:4326',disclaimer='Census Bureau supplies no positional or attribute accuracy warranty. Statistical reference only. No travel direction or road access inferred.',new_playable=0)
    dest=a.out/'source-node-manifest.json'
    if a.offline:require(json.loads(dest.read_text())==out,'offline identical replay')
    else:dest.write_text(dump(out)+'\n')
    print('NODES117 '+dump(out))
    require(any('checked_edges' in r for r in results),'no usable node archives')
if __name__=='__main__':main()

