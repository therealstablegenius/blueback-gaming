"""Exact official LINEARID crosswalk: existing Missouri inventory vs statewide candidate reference, no new playable credits."""
import csv,gzip,json,re,unicodedata,collections,hashlib,pathlib
p=pathlib.Path('v98/inventory');p.mkdir(exist_ok=True)
base=pathlib.Path('v97/inventory/playable-street-inventory-v97.csv');candidate=pathlib.Path('v91/mo/reference/candidate-groups.jsonl.gz')
def digest(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
suffix={'st':'street','rd':'road','ave':'avenue','av':'avenue','blvd':'boulevard','dr':'drive','ln':'lane','ct':'court','pl':'place','pkwy':'parkway','ter':'terrace','trl':'trail','cir':'circle','hwy':'highway','way':'way','sq':'square','aly':'alley','rte':'route','cr':'county road','cres':'crescent','expy':'expressway','fwy':'freeway','xing':'crossing'}
directions={'n':'north','s':'south','e':'east','w':'west','ne':'northeast','nw':'northwest','se':'southeast','sw':'southwest'}
def norm(name):
 a=re.sub(r'[^\w\s]',' ',unicodedata.normalize('NFKC',name).casefold()).split()
 if not a:return ''
 if a[0] in directions:a[0]=directions[a[0]]
 if a[-1] in directions:a[-1]=directions[a[-1]];i=-2
 else:i=-1
 if len(a)>=abs(i):a[i]=suffix.get(a[i],a[i])
 return ' '.join(a)
def municipality(name):
 return re.sub(r',\s*mo$','',name.strip(),flags=re.I).casefold().removeprefix('unincorporated ')
def scope_name(scope):
 name=municipality(scope[2])
 return re.sub(r' (?:city|town|village|cdp)$','',name) if scope[0] in {'incorporated_place','census_designated_place'} else name
def source_ids(r):
 if 'census.gov' not in r['source_url']:return set()
 return {m.group(1) for s in r['all_source_ids'].split('|')+[r['source_id']] if (m:=re.fullmatch(r'(?:TIGERweb 8:)?(\d{10,15})',s.strip()))}
rows=[r for r in csv.DictReader(base.open()) if r['atlas_city'] in {'stl','como','jc','i70'} or (r['atlas_city']=='kc' and not r['municipality'].endswith(', KS'))]
assert len(rows)==7014 and len({r['street_key'] for r in rows})==len(rows)
id_to_streets=collections.defaultdict(list)
for r in rows:
 for s in source_ids(r):id_to_streets[s].append(r['street_key'])
association=pathlib.Path('v91/mo/reference/associations.csv.gz')
scoped_id_names=collections.defaultdict(set)
with gzip.open(association,'rt') as f:
 for a in csv.DictReader(f):
  if a['linearid'] in id_to_streets:
   scoped_id_names[a['linearid']].add((scope_name((a['scope_type'],a['scope_geoid'],a['scope_name'])),norm(a['source_name'])))
targets=collections.defaultdict(list);candidate_count=0
with gzip.open(candidate,'rt') as f:
 for l in f:
  g=json.loads(l);candidate_count+=1
  ids=set(g['source_linearids'])&id_to_streets.keys()
  if not ids:continue
  for key in {k for i in ids for k in id_to_streets[i]}:
   targets[key].append(g)
assert candidate_count==203276
strict_for={}
for r in rows:
 ids=source_ids(r); matches=targets.get(r['street_key'],[])
 strict_for[r['street_key']]=[g for g in matches if any((municipality(r['municipality']),norm(r['street'])) in scoped_id_names[i] for i in ids&set(g['source_linearids']))]
strict_group_owners=collections.defaultdict(list)
for key,groups in strict_for.items():
 for g in groups:strict_group_owners[g['candidate_id']].append(key)
collisions={g:keys for g,keys in strict_group_owners.items() if len(keys)>1}
fields=['street_key','municipality','street','game_spaces','historical_tiger_linearids','matched_linearids','candidate_ids_exact_source','candidate_ids_exact_name_municipality','status','source_urls','source_date','candidate_reference_wgs84','playable_count_delta']
counts=collections.Counter();by_city=collections.defaultdict(collections.Counter);matched_groups=set();strict_groups=set()
with (p/'mo-playable-reference-crosswalk-v98.csv').open('w') as out:
 w=csv.DictWriter(out,fieldnames=fields);w.writeheader()
 for r in rows:
  ids=source_ids(r);matches=targets.get(r['street_key'],[])
  strict=strict_for[r['street_key']]
  if any(g['candidate_id'] in collisions for g in strict):status='shared candidate across historical identities; hold deduplication'
  elif len(strict)==1:status='one exact source/name/municipality candidate'
  elif len(strict)>1:status='multiple exact source/name/municipality candidates; review'
  elif matches:status='source ID overlap only; name or scope mismatch'
  elif ids:status='no matching 2026 candidate LINEARID'
  else:status='no eligible historical TIGER LINEARID'
  counts[status]+=1;by_city[r['atlas_city']][status]+=1
  matched_groups.update(g['candidate_id'] for g in matches);strict_groups.update(g['candidate_id'] for g in strict)
  w.writerow(dict(street_key=r['street_key'],municipality=r['municipality'],street=r['street'],game_spaces=r['game_spaces'],historical_tiger_linearids='|'.join(sorted(ids)),matched_linearids='|'.join(sorted(ids&{i for g in matches for i in g['source_linearids']})),candidate_ids_exact_source='|'.join(sorted(g['candidate_id'] for g in matches)),candidate_ids_exact_name_municipality='|'.join(sorted(g['candidate_id'] for g in strict)),status=status,source_urls='|'.join(f'https://www2.census.gov/geo/tiger/TIGER2026/ROADS/tl_2026_{c}_roads.zip' for c in sorted({c for g in matches for c in g['counties']})),source_date='2026-10-14' if matches else '',candidate_reference_wgs84=json.dumps({g['candidate_id']:g['reference_wgs84'] for g in matches},separators=(',',':')),playable_count_delta=0))
manifest=dict(version=98,existing_missouri_playable_area_identities=len(rows),statewide_candidate_groups=candidate_count,source_id_overlap_existing_identities=len(targets),source_id_overlap_candidate_groups=len(matched_groups),strict_name_scope_candidate_groups=len(strict_groups),statuses=dict(counts),by_city={k:dict(v) for k,v in by_city.items()},source_inventory_sha256=digest(base),source_candidate_sha256=digest(candidate),source_association_sha256=digest(association),shared_candidate_collision_groups=collisions,output_sha256=digest(p/'mo-playable-reference-crosswalk-v98.csv'),new_playable_identities=0,limitations='Exact qualified TIGER ID join, within old ledger scope only; no segment/lane, geometry overlap, continuity, municipal alias or whole-street assertion; candidate source representative points are not runtime coordinates.')
(p/'mo-crosswalk-manifest-v98.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(manifest,indent=2))
