#!/usr/bin/env python3
"""Build bounded, per-state public Census thematic place reference files; no game activation.
Requires GDAL Python bindings. Input is the pinned Census source ZIP, no network fetch.
"""
import argparse, collections, gzip, hashlib, json, math, pathlib, sys, zipfile
from osgeo import ogr, osr, gdal


def sha(path):
    with open(path,'rb') as f:
        return hashlib.file_digest(f,'sha256').hexdigest()


def main():
    p=argparse.ArgumentParser();p.add_argument('archive',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args();a.output.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(a.archive) as z:
        assert z.testzip() is None
        members={i.filename:{'bytes':i.file_size,'crc32':f'{i.CRC:08x}','archiveTimestamp':str(i.date_time)} for i in z.infolist()}
    ds=ogr.Open('/vsizip/'+str(a.archive.resolve()),0);assert ds is not None;ly=ds.GetLayer(0)
    src=ly.GetSpatialRef();assert src.GetAuthorityCode(None)=='4269';src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
    dst=osr.SpatialReference();dst.ImportFromEPSG(4326);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tr=osr.CoordinateTransformation(src,dst)
    states=collections.defaultdict(list);quarantine=[];seen=set();counts=collections.Counter();gdal.PushErrorHandler('CPLQuietErrorHandler')
    for f in ly:
        fid=f['GEOID'];st=f['STUSPS'];counts[st]+=1
        assert len(fid)==7 and fid.isdigit() and fid[:2]==f['STATEFP'] and fid not in seen;seen.add(fid)
        g=f.GetGeometryRef()
        if g is None or g.IsEmpty() or not g.IsValid():quarantine.append({'id':fid,'state':st,'reason':'empty or invalid source polygon'});continue
        g=g.Clone();assert g.Transform(tr)==0
        if not g.IsValid():quarantine.append({'id':fid,'state':st,'reason':'transformed polygon invalid'});continue
        e=g.GetEnvelope();assert all(map(math.isfinite,e)) and -180<=e[0]<=e[1]<=180 and -90<=e[2]<=e[3]<=90
        geom=json.loads(g.ExportToJson());assert geom['type'] in ('Polygon','MultiPolygon')
        states[st].append({'type':'Feature','id':fid,'geometry':geom,'properties':{k:f[k] for k in ('GEOID','STATEFP','PLACEFP','PLACENS','NAME','NAMELSAD','STUSPS','STATE_NAME','LSAD')}})
    gdal.PopErrorHandler();assert len(seen)==ly.GetFeatureCount() and sum(map(len,states.values()))+len(quarantine)==len(seen)
    regions=[]
    for st,features in sorted(states.items()):
        features.sort(key=lambda f:f['id']);path=a.output/f'{st}.geojson.gz';payload=json.dumps({'type':'FeatureCollection','features':features},separators=(',',':'),ensure_ascii=False).encode()
        with open(path,'wb') as out:
            with gzip.GzipFile(filename='',fileobj=out,mode='wb',mtime=0) as gz:gz.write(payload)
        with gzip.open(path,'rt') as check:
            parsed=json.load(check);assert len(parsed['features'])==len(features)
        regions.append({'state':st,'observed':counts[st],'geometryReady':len(features),'file':path.name,'bytes':path.stat().st_size,'sha256':sha(path),'runtimeMapped':0,'gameplayVerified':0})
    assert set('AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split())<=set(states)
    kc=[f for f in states['MO'] if f['properties']['NAMELSAD']=='Kansas City city'];assert len(kc)==1
    report={'version':1,'datasetId':'cb_2025_us_place_500k','sourceURL':'https://www2.census.gov/geo/tiger/GENZ2025/shp/cb_2025_us_place_500k.zip','metadataURL':'https://www.census.gov/geographies/mapping-files/2025/geo/carto-boundary-file.html','termsURL':'https://www.census.gov/topics/research/research-transparency-public-access/open-data.html','sourceDate':'2025 vintage; archive last modified 2026-04-23; DBF generation 2026-04-10','retrieved':'2026-12-25','sourceCRS':'EPSG:4269','outputCRS':'EPSG:4326 (longitude, latitude)','sourceSHA256':sha(a.archive),'sourceBytes':a.archive.stat().st_size,'sourceMembers':members,'scale':'1:500,000 generalized for thematic mapping, not legal/survey/road geometry','observed':len(seen),'geometryReady':sum(len(x) for x in states.values()),'quarantine':quarantine,'regions':regions,'runtimeMapped':0,'gameplayVerified':0,'newCivicResources':0,'newPlayableStreetIdentities':0,'kcSourcePlaceGEOID':kc[0]['id'],'coverageKind':'offline civic thematic municipal/place boundary reference; no runtime activation','privacy':'official public place boundaries and identifiers only; no address, private person, or player data'}
    (a.output/'manifest.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:report[k] for k in ('observed','geometryReady','runtimeMapped','gameplayVerified','kcSourcePlaceGEOID')},indent=2));print('regions',len(regions),'quarantine',len(quarantine))
if __name__=='__main__':main()
