"""Export one canonical row per playable street; retain source and mapping evidence separately."""
import csv,json,collections,sys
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
for k,r in allrows.items():
 r['alias_keys']=' | '.join(sorted(aliases.get(k,[])));r['source_mapping_status']=r['mapping'];r['source_verification_status']=r['verification']
 if mapping[k]:
  u=mapping[k][-1];r['latest_mapping_overlay']=u['mapping'];r['latest_mapping_evidence']=u['evidence_path'];r['latest_mapping_verification']=u['verification'];r['latest_mapping_offset_m']=u.get('offset_m','');r['latest_mapping_reference_latitude']=u.get('latitude','');r['latest_mapping_reference_longitude']=u.get('longitude','')
 if game[k]:r['gameplay_sample_evidence']=' | '.join(sorted({x['evidence_path'] for x in game[k]}))
 r['gameplay_limitation']='Local sample evidence only where recorded; no full-street, direction, lane, grade, full-route, spawn or physical GPS claim.'
fields=list(dict.fromkeys(k for r in allrows.values() for k in r));
with (out/'playable-street-inventory-v56.csv').open('w',newline='') as f:
 w=csv.DictWriter(f,fieldnames=fields);w.writeheader();w.writerows(allrows[k] for k in sorted(allrows))
for name,table in [('kc-mapping-evidence-v56.jsonl',mapping),('kc-gameplay-evidence-v56.jsonl',game)]:
 with (out/name).open('w') as f:
  for k in sorted(table):
   for r in table[k]:f.write(json.dumps(r,separators=(',',':'))+'\n')
(out/'inventory-counts.json').write_text(json.dumps({'version':56,'candidate_not_live':True,'distinct_identified':9581,'next_10000_gap':419,'major_20000_gap':10419,'per_city':counts,'candidate_bundled':995,'candidate_bundled_or_sampled':6508,'candidate_locally_gameplay_sampled':1023,'new_playable_identities':0,'outer_london_candidates_excluded':34047},indent=2)+'\n')
print('verified',len(allrows),'canonical rows',counts)
