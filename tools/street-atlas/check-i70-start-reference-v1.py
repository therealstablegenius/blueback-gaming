#!/usr/bin/env python3
"""Independent GDAL metric comparison of I-70 game reference candidates; not safe-spawn or road-access certification."""
import collections,gzip,hashlib,json,re,sys,math
from pathlib import Path
from osgeo import ogr,osr
root=Path(__file__).resolve().parents[2];fl=root/'axiom0-casino/floor';co=root/'docs/street-atlas/us-regions/mo-i70-corridor-v1';p=Path(sys.argv[1]);out=Path(sys.argv[2]);d=json.loads(p.read_text());g=json.loads((co/'gate.json').read_text())
sha=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
assert d['route_module_sha256']==sha(fl/'i70-route.js') and d['exit_module_sha256']==sha(fl/'i70-exits.js') and d['corridor_gate_sha256']==sha(co/'gate.json')
route=json.loads(re.sub(r',\s*]',']',re.search(r'export const I70_ROUTE = Object.freeze\((\[.*?\])\);',(fl/'i70-route.js').read_text(),re.S)[1]));route={r[0]:r[1:] for r in route}
ex=[float(x) for x in re.findall(r'\[(\d+(?:\.\d+)?),\s*[\'\"]',(fl/'i70-exits.js').read_text().split('export const EXITS = [',1)[1].split('];',1)[0])]
assert len(d['candidates'])==25 and len(ex)>60 and not d['held_bins']
src=osr.SpatialReference();src.ImportFromEPSG(4326);src.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);dst=osr.SpatialReference();dst.ImportFromEPSG(26915);dst.SetAxisMappingStrategy(osr.OAMS_TRADITIONAL_GIS_ORDER);tx=osr.CoordinateTransformation(src,dst)
geom=collections.defaultdict(list); wanted={(r['county_fips'],r['source_linearid']) for r in d['candidates']}
for c in g['chunks']:
 f=co/c['file'];assert sha(f)==c['sha256']
 for r in json.load(gzip.open(f,'rt'))['features']:
  q=r['properties'];key=(c['countyFips'],q['LINEARID'])
  if key not in wanted:continue
  assert q['MTFCC']=='S1100' and re.sub(r'[^A-Z0-9]','',q['FULLNAME'].upper())=='I70';line=ogr.CreateGeometryFromJson(json.dumps(r['geometry']));line.Transform(tx);geom[key].append(line)
assert set(geom)==wanted
rows=[]
for a in d['candidates']:
 assert a['source_reference_only'] and not a['genine_runtime_mapped'] and not a['gameplay_verified']
 assert route[a['mile']]==[a['lon'],a['lat']]
 assert min(abs(a['mile']-x) for x in ex)>=.55
 pt=ogr.Geometry(ogr.wkbPoint);pt.AddPoint_2D(a['lon'],a['lat']);pt.Transform(tx)
 distance=min(pt.Distance(line) for line in geom[a['county_fips'],a['source_linearid']]);assert 0<=distance<=20,(a,distance)
 rows.append({'id':a['id'],'mile':a['mile'],'metric_offset_m':round(distance,5),'offset_delta_m':round(abs(distance-a['nearest_tiger_named_mainline_offset_m']),5)})
assert len({int(a['mile']//10) for a in rows})==25
v={'passed':True,'candidate_count':len(rows),'source_and_game_route_hashes_matched':True,'metric_crs':'EPSG:26915','max_source_centerline_offset_m':max(a['metric_offset_m'] for a in rows),'max_distance_method_delta_m':max(a['offset_delta_m'] for a in rows),'genine_runtime_mapped':0,'gameplay_verified':0,'new_playable_identities':0,'rows':rows,'limitations':'Same TIGER source reprojected independently; no road access or grade validation, no safe spawn or live route certification.'};out.write_text(json.dumps(v,indent=2)+'\n');print({k:v for k,v in v.items() if k!='rows'})
