"""Export one canonical row per playable street; retain source and mapping evidence separately."""
import csv,json,collections,sys,io,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'docs/street-atlas';out=Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
def rows(p):return list(csv.DictReader(p.open(newline='')))
alias={r['alias_key']:r['canonical_key'] for r in rows(root/'v28-kc-ordinal-aliases.csv')};x=json.loads((root/'sources/kc-olathe-carriage-v45-2026-12-25.json').read_text());alias[x['aliasKey']]=x['canonicalKey']
allrows={};counts=collections.Counter();files=('ldn','kc','stl','como','jc','i70','anc','cpt','dxb','tyo')
for city in files:
 candidates=[(root/(city+'.csv'),r) for r in rows(root/(city+'.csv'))]
 if city=='kc':
  for v in (29,30):
   for p in sorted((root/f'kc-metro-v{v}').glob('identities-*.csv')):candidates.extend((p,r) for r in rows(p))
 for p,r in candidates:
  k=r['street_key'];
  if 'hold' in r['mapping'].lower() or k in alias:continue
  assert k not in allrows;allrows[k]=dict(r,identity_source=str(p.relative_to(root)),atlas_city=city);counts[city]+=1
base=sys.argv[2] if len(sys.argv)>2 else '75d8405d7b66024785711b1bd57c13818139bf9f'
baseline_london={r['street_key']:r for r in csv.DictReader(io.StringIO(subprocess.check_output(['git','-C',str(root.parents[1]),'show',base+':docs/street-atlas/ldn.csv'],text=True)))}
assert len(baseline_london)==976
assert counts==dict(ldn=976,kc=7672,stl=168,como=149,jc=115,i70=1,anc=61,cpt=224,dxb=132,tyo=83) and len(allrows)==9581
aliases=collections.defaultdict(list)
for k,c in alias.items():aliases[c].append(k)
mapping=collections.defaultdict(list);game=collections.defaultdict(list)
for d in sorted(root.glob('kc-metro-v*'),key=lambda d:int(d.name.rsplit('v',1)[1])):
 for f,table in [('mapping-updates.csv',mapping),('gameplay-samples.csv',game)]:
  p=d/f
  if p.exists():
   for r in rows(p):
    k=alias.get(r['street_key'],r['street_key']);
    if k in allrows:table[k].append(dict(r,evidence_path=str(p.relative_to(root)),canonical_key=k))
refdata=json.loads((root/'sources/missouri-v59-reference-2026-12-26.json').read_text());refs={r['street_key']:r for r in refdata['rows'] if r['status'].startswith('matched')}
assert len(refs)==44 and set(refs)<=set(allrows)
review=json.loads((root/'sources/london-v60-road-review-2026-12-26.json').read_text())
selected=collections.defaultdict(list)
for w in review['ways']:
 if not w['hold']:selected[w['street_key']].append(w)
assert len(selected)==7 and sum(map(len,selected.values()))==32 and set(selected)<=set(allrows)
v61=collections.defaultdict(list)
for w in json.loads((root/'sources/london-v61-road-review-2026-12-26.json').read_text())['ways']:
 if not w['hold']:v61[w['street_key']].append(w)
assert len(v61)==48 and sum(map(len,v61.values()))==53 and set(v61)<=set(allrows)
v62=json.loads((root/'sources/london-v62-reference-backfill.json').read_text())
backfills={r['street_key']:r for r in v62['backfills']}
assert len(backfills)==72 and set(backfills)<=set(allrows)
for k,r in allrows.items():
 live=baseline_london[k] if r['atlas_city']=='ldn' else r
 r['baseline_main_commit']=base;r['baseline_main_mapping']=live['mapping'];r['baseline_main_verification']=live['verification']
 r['alias_keys']=' | '.join(sorted(aliases.get(k,[])));r['source_mapping_status']=r['mapping'];r['source_verification_status']=r['verification']
 if mapping[k]:
  u=mapping[k][-1];r['latest_mapping_overlay']=u['mapping'];r['latest_mapping_evidence']=u['evidence_path'];r['latest_mapping_verification']=u['verification'];r['latest_mapping_offset_m']=u.get('offset_m','');r['latest_mapping_reference_latitude']=u.get('latitude','');r['latest_mapping_reference_longitude']=u.get('longitude','')
 if game[k]:r['gameplay_sample_evidence']=' | '.join(sorted({x['evidence_path'] for x in game[k]}))
 if k in refs:
  u=refs[k];r.update(reference_geometry_status='TIGER2026 reference only, not runtime mapped',reference_2026_source_id=u['source_2026_id'],reference_2026_source_url=u['source_2026_archive'],reference_2026_offset_m=u['offset_m'],reference_2026_lon_lat=','.join(map(str,u['nearest_source_lon_lat'])),reference_2026_evidence='sources/missouri-v59-reference-2026-12-26.json')
 if k in selected:
  ws=selected[k];r.update(v60_source_ids=' | '.join(str(w['source_id']) for w in ws),v60_source_urls=' | '.join(w['source_url'] for w in ws),v60_source_dates=' | '.join(w['source_date'] for w in ws),v60_geometry_evidence='sources/london-v60-road-review-2026-12-26.json',v60_reference_lon_lat=' | '.join(','.join(map(str,w['reference'])) for w in ws))
 if k in v61:
  ws=v61[k];r.update(v61_source_ids=' | '.join(str(w['source_id']) for w in ws),v61_source_urls=' | '.join(w['source_url'] for w in ws),v61_source_dates=' | '.join(w['source_date'] for w in ws),v61_geometry_evidence='sources/london-v61-road-review-2026-12-26.json',v61_clipped_reference_lon_lat=' | '.join(','.join(map(str,w['geometry'][0])) for w in ws))
 if k in backfills:
  b=backfills[k];ws=[w['properties'] for w in b['ways']]
  r.update(v62_reference_status=b['mapping'],v62_reference_offline_overlap=b['offline_overlap'],v62_reference_source_ids=' | '.join(str(w['osm_way_id']) for w in ws),v62_reference_source_urls=' | '.join(w['source_url'] for w in ws),v62_reference_source_dates=' | '.join(w['source_date'] for w in ws),v62_reference_geometry='sources/london-v62-reference-backfill.json')
 if k=='ldn-whites_grounds':
  r.update(v62_runtime_geometry_source_id='11523986',v62_runtime_geometry_source_url='https://www.openstreetmap.org/way/11523986',v62_runtime_geometry_source_date='2026-12-24',v62_runtime_geometry_evidence='sources/london-v62-whitegrounds-junction.json',v62_runtime_verification='70/70 simulated sample labels per desktop and touch, exact junction transition; candidate only')
 r['gameplay_limitation']='Local sample evidence only where recorded; no full-street, direction, lane, grade, full-route, spawn or physical GPS claim.'
fields=list(dict.fromkeys(k for r in allrows.values() for k in r));
with (out/'playable-street-inventory-v62.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(allrows[k] for k in sorted(allrows))
for name,table in [('kc-mapping-evidence-v62.jsonl',mapping),('kc-gameplay-evidence-v62.jsonl',game)]:
 with (out/name).open('w') as f:
  for k in sorted(table):
   for r in table[k]:f.write(json.dumps(r,separators=(',',':'))+'\n')
(out/'inventory-counts.json').write_text(json.dumps({'version':62,'baseline_main_commit':base,'baseline_bundled':986,'baseline_bundled_or_sampled':6499,'baseline_locally_gameplay_sampled':1014,'candidate_not_live':True,'distinct_identified':9581,'next_10000_gap':419,'major_20000_gap':10419,'per_city':counts,'candidate_bundled':1047,'candidate_bundled_or_sampled':6560,'candidate_locally_gameplay_sampled':1075,'new_playable_identities':0,'missouri_reference_backfills':44,'outer_london_candidates_excluded':34047,'london_reference_only_backfills':72,'london_reference_offline_overlap':35,'london_newly_verified_existing_junctions':1},indent=2)+'\n')
print('verified',len(allrows),'canonical rows',counts)
