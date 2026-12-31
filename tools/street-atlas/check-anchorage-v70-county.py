#!/usr/bin/python3
"""Reacquire original Anchorage county source, independently clip to unchanged query and offline bounds.
Geometry audit only: no runtime changes or new identity promotion."""
import csv, hashlib, json, re, sys
from pathlib import Path
from osgeo import ogr,osr,gdal
archive,root,out=map(Path,sys.argv[1:])
gdal.UseExceptions(); osr.UseExceptions()
old=json.loads((root/'sources/anchorage-tiger2026.geojson').read_text())
rows=list(csv.DictReader((root/'anc.csv').open()))
assert old['playableBoundsWgs84']==[-149.91,61.211,-149.868,61.225]
old_by={f['properties']['LINEARID']:f for f in old['features']}
ids={i for r in rows for i in r['all_source_ids'].split('|')}
assert set(old_by)==ids and len(ids)==100
def box(w,s,e,n):
 return ogr.CreateGeometryFromWkt(f'POLYGON(({w} {s},{e} {s},{e} {n},{w} {n},{w} {s}))')
query=box(*old['playableBoundsWgs84'])
offline=box(-149.909,61.2115,-149.869,61.2245)
src=ogr.Open('/vsizip/'+str(archive.resolve()));layer=src.GetLayer()
assert layer.GetSpatialRef().GetAuthorityCode(None)=='4269'
src_ref=layer.GetSpatialRef();src_ref.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
target=osr.SpatialReference();target.ImportFromEPSG(32606);target.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER)
tx=osr.CoordinateTransformation(src_ref,target)
def metric(g):
 g=g.Clone();g.Transform(tx);return g
def lines(g):
 if not g or g.IsEmpty():return []
 if g.GetGeometryName()=='LINESTRING':
  return [g] if g.Length()>0 else []
 return [a for j in range(g.GetGeometryCount()) for a in lines(g.GetGeometryRef(j))] if g.GetGeometryName() in ('MULTILINESTRING','GEOMETRYCOLLECTION') else []
def length(g):return sum(metric(a).Length() for a in lines(g))
def max_vertex_distance(a,b):return max((metric(ogr.CreateGeometryFromWkt(f'POINT({x} {y})')).Distance(b) for l in lines(a) for x,y,*_ in l.GetPoints()),default=None)
actual={};candidates=[];all_named=0
for f in layer:
 g=f.GetGeometryRef();oid=f['LINEARID'];name=f['FULLNAME'];cls=f['MTFCC']
 if not g.Intersects(query):continue
 clipped=g.Intersection(query);ql=length(clipped)
 if not ql:continue
 ol=length(g.Intersection(offline))
 if name:all_named+=1
 if oid not in ids:
  if name and cls in ('S1400','S1200'):candidates.append({'LINEARID':oid,'FULLNAME':name,'MTFCC':cls,'query_length_m':round(ql,3),'offline_length_m':round(ol,3)})
  continue
 o=old_by[oid];og=ogr.CreateGeometryFromJson(json.dumps(o['geometry']));a,b=metric(clipped),metric(og)
 actual[oid]={'LINEARID':oid,'FULLNAME':name,'MTFCC':cls,'name_match':name==o['properties']['FULLNAME'],'class_match':cls==o['properties']['MTFCC'],'query_length_m':round(ql,3),'offline_length_m':round(ol,3),'prior_query_length_m':round(length(og),3),'max_vertex_source_to_prior_m':round(max_vertex_distance(clipped,b),6),'max_vertex_prior_to_source_m':round(max_vertex_distance(og,a),6)}
assert set(actual)==ids
summary=[]
for r in rows:
 rr=[actual[i] for i in r['all_source_ids'].split('|')]
 summary.append({'street_key':r['street_key'],'street':r['street'],'existing_mapping':r['mapping'],'source_ids':[i['LINEARID'] for i in rr],'offline_overlap':any(i['offline_length_m']>0 for i in rr),'query_overlap':all(i['query_length_m']>0 for i in rr),'names_and_classes_match':all(i['name_match'] and i['class_match'] for i in rr)})
ranked=[a for a in summary if a['existing_mapping']!='Identity hold']
assert len(ranked)==61 and len(summary)==64
worst=max(max(a['max_vertex_source_to_prior_m'],a['max_vertex_prior_to_source_m']) for a in actual.values())
d={'source_url':old['source'],'source_date':old['sourceDate'],'source_archive_sha256':hashlib.file_digest(archive.open('rb'),'sha256').hexdigest(),'metric_CRS':'EPSG:32606','query_bounds_wgs84':old['playableBoundsWgs84'],'offline_bounds_wgs84':[-149.909,61.2115,-149.869,61.2245],'source_archive_feature_count':layer.GetFeatureCount(),'source_named_query_features':all_named,'existing_identity_count':61,'held_identity_count':3,'matched_source_ids':len(actual),'existing_identities_with_offline_overlap':sum(a['offline_overlap'] for a in ranked),'existing_name_class_matches':sum(a['names_and_classes_match'] for a in ranked),'maximum_bidirectional_vertex_offset_m':worst,'unreviewed_source_candidates':candidates,'identified_new':0,'runtime_new':0,'gameplay_verified_new':0,'identity_summary':summary,'source_matches':list(actual.values()),'limitations':'Metric vertex-to-opposite-line checks compare the pinned local dataset to the newly reacquired same-source county archive, not an independent ground survey. Query and offline boundaries differ. No unreviewed names added; no gameplay promotion.'}
out.write_text(json.dumps(d,indent=2)+'\n')
print({k:v for k,v in d.items() if k not in ('identity_summary','source_matches','unreviewed_source_candidates')})
print('candidate count',len(candidates), 'worst distance',worst)
