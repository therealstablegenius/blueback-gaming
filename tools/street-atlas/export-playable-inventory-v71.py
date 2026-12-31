"""Preserve v65 canonical identities and annotate reference-only v70 Anchorage/v71 London evidence.
Arguments: output base-main kc-membership-csv london-reference-dir anchorage-recheck-json.
No counts, runtime mapping, existing verification or alias keys are promoted."""
import csv,json,subprocess,sys
from pathlib import Path
out=Path(sys.argv[1]);base=sys.argv[2];reference=Path(sys.argv[4]);anc=Path(sys.argv[5])
subprocess.run([sys.executable,str(Path(__file__).with_name('export-playable-inventory-v65.py')),*sys.argv[1:4]],check=True)
london={r['street_key']:r for r in json.loads((reference/'existing-identities.json').read_text())}
anchorage={r['street_key']:r for r in json.loads(anc.read_text())['identity_summary']}
columns=['v71_london_reference_status','v71_london_exact_osm_way_ids','v71_london_same_name_candidate_way_ids','v71_london_source_date','v71_london_reference_package','v70_anchorage_query_overlap','v70_anchorage_offline_overlap','v70_anchorage_source_ids_rechecked']
src=out/'playable-street-inventory-v65.csv';dst=out/'playable-street-inventory-v71.csv'
counts={}
with src.open(newline='') as f,dst.open('w',newline='') as o:
 rd=csv.DictReader(f);wr=csv.DictWriter(o,fieldnames=rd.fieldnames+columns);wr.writeheader()
 for row in rd:
  k=row['street_key']
  if k in london:
   x=london[k];row.update(v71_london_reference_status=x['status'],v71_london_exact_osm_way_ids=' | '.join(map(str,x['source_ids_qualified'])),v71_london_same_name_candidate_way_ids=' | '.join(map(str,x['additional_same_normalized_name_way_ids'])),v71_london_source_date='2026-12-24',v71_london_reference_package='Blueback-London-Playable-Box-Reference-v71.zip')
   counts[x['status']]=counts.get(x['status'],0)+1
  if k in anchorage:
   x=anchorage[k];row.update(v70_anchorage_query_overlap=x['query_overlap'],v70_anchorage_offline_overlap=x['offline_overlap'],v70_anchorage_source_ids_rechecked=' | '.join(x['source_ids']))
  wr.writerow(row)
assert sum(counts.values())==976
src.unlink()
c=out/'inventory-counts.json';d=json.loads(c.read_text());d.update(version=71,london_v71_reference_status=counts,london_v71_new_playable=0)
c.write_text(json.dumps(d,indent=2)+'\n')
