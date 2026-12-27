#!/usr/bin/env python3
"""Exact per-state increment from v31 source membership; national union held until all states replayed."""
import csv,json,zipfile,io,hashlib,sys
from pathlib import Path
from collections import defaultdict
root,batch,registry,coverage,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
reg=json.loads(registry.read_text());v31={r['state']:r for r in csv.DictReader(coverage.open())}
states={'37':'NC','48':'TX','51':'VA'}
prior=defaultdict(set);counties=defaultdict(set);new=defaultdict(set);new_counties=defaultdict(set);hashes={}
for a in reg['assets']:
 if not set(a.get('countyLedgerStates','').split()).intersection(states.values()):continue
 f=root/a['archiveFilename'];assert sha(f)==a['archiveSHA256'];hashes[f.name]=sha(f)
 with zipfile.ZipFile(f) as z:
  n=[n for n in z.namelist() if n.endswith('source-membership.csv')];assert len(n)==1
  for row in csv.DictReader(io.TextIOWrapper(z.open(n[0]),encoding='utf-8')):
   if not row['status'].startswith('reference'):continue
   for fp in row['county_overlap'].split('|'):
    if fp[:2] in states:prior[fp[:2]].add(row['LINEARID']);counties[fp[:2]].add(fp)
for row in csv.DictReader((batch/'source-membership.csv').open()):
 if not row['status'].startswith('reference'):continue
 for fp in row['county_overlap'].split('|'):
  if fp[:2] in states:new[fp[:2]].add(row['LINEARID']);new_counties[fp[:2]].add(fp)
result={}
for k,s in states.items():
 base=v31[s];assert len(prior[k])==int(base['distinct_state_eligible_LINEARIDs']) and len(counties[k])==int(base['acquired_unique_county_archives']);assert not counties[k]&new_counties[k]
 result[s]=dict(prior_state_ids=len(prior[k]),prior_counties=len(counties[k]),batch_ids=len(new[k]),batch_state_overlap=len(new[k]&prior[k]),net_new_state_ids=len(new[k]-prior[k]),state_total=len(new[k]|prior[k]),new_counties=sorted(new_counties[k]),county_archive_total=len(counties[k]|new_counties[k]))
g=dict(version=82,prior_registry_sha256=sha(registry),prior_coverage_sha256=sha(coverage),prior_membership_packages=hashes,states=result,previous_confirmed_national_ids=11911234,new_distinct_county_archives=sum(len(s) for s in new_counties.values()),county_archive_total=2674+sum(len(s) for s in new_counties.values()),national_distinct_id_union='not recomputed; across-state prior memberships not scanned',new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
out.write_text(json.dumps(g,indent=2)+'\n');print(json.dumps(g,indent=2))
