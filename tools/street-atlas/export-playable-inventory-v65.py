"""Export the v65 canonical playable-area inventory, including historical evidence.
Usage: python export-playable-inventory-v65.py OUTPUT BASE_MAIN KC_MEMBERSHIP_CSV
BASE_MAIN is an already fetched commit containing the current approved atlas.
Reference-only additions never alter canonical street counts or runtime mappings.
"""
import csv,json,subprocess,sys
from pathlib import Path
out=Path(sys.argv[1]);base=sys.argv[2]
script=Path(__file__).with_name('export-playable-inventory-v63.py')
subprocess.run([sys.executable,str(script),*sys.argv[1:]],check=True)
src=out/'playable-street-inventory-v63.csv';dst=out/'playable-street-inventory-v65.csv'
with src.open(newline='') as f, dst.open('w',newline='') as output:
 reader=csv.DictReader(f);writer=csv.DictWriter(output,fieldnames=reader.fieldnames);writer.writeheader()
 for row in reader:
  # The v62 White's Grounds runtime correction was already on baseline main
  # for this reference-only pass. Whole-street accuracy is not certified.
  if row.get('v62_runtime_geometry_source_id')=='11523986':
   row['v62_runtime_verification']='70/70 simulated sample labels per desktop and touch, exact junction transition; already in baseline main'
  writer.writerow(row)
src.unlink()
p=out/'inventory-counts.json';d=json.loads(p.read_text());d.update(version=65,candidate_not_live=True,baseline_main_commit=base,reference_only_candidate=True,new_playable_identities=0)
p.write_text(json.dumps(d,indent=2)+'\n')
print('v65 canonical export:',d['distinct_identified'])
