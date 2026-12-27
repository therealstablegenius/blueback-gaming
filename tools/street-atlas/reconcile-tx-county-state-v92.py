#!/usr/bin/env python3
"""Exact same-state source-ID additions, carrying all five v31 packs + v82."""
import csv,json,zipfile,io,hashlib,sys
from pathlib import Path
from collections import defaultdict
root,batch,registry,coverage,prior82,prior82manifest,prior83,prior83manifest,prior85,prior85manifest,prior88,prior88manifest,prior89,prior89manifest,prior90,prior90manifest,out=map(Path,sys.argv[1:])
def sha(p):return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
reg=json.loads(registry.read_text());v32={r['state']:r for r in csv.DictReader(coverage.open())}
states={'48':'TX'}
prior=defaultdict(set);counties=defaultdict(set);new=defaultdict(set);new_counties=defaultdict(set);hashes={}
def use(stream,ids,cs):
 for row in csv.DictReader(stream):
  if not row['status'].startswith('reference'):continue
  for fp in row['county_overlap'].split('|'):
   if fp[:2] in states:ids[fp[:2]].add(row['LINEARID']);cs[fp[:2]].add(fp)
for a in reg['assets']:
 if not set(a.get('countyLedgerStates','').split()).intersection(states.values()):continue
 f=root/a['archiveFilename'];assert sha(f)==a['archiveSHA256'];hashes[f.name]=sha(f)
 with zipfile.ZipFile(f) as z:
  n=[n for n in z.namelist() if n.endswith('source-membership.csv')];assert len(n)==1
  use(io.TextIOWrapper(z.open(n[0]),encoding='utf-8'),prior,counties)
assert sha(prior82)==json.loads(prior82manifest.read_text())['source_membership_sha256']
hashes['v82-source-membership.csv']=sha(prior82)
use(prior82.open(),prior,counties); assert sha(prior83)==json.loads(prior83manifest.read_text())['source_membership_sha256']; hashes['v83-source-membership.csv']=sha(prior83); use(prior83.open(),prior,counties);assert sha(prior85)==json.loads(prior85manifest.read_text())['source_membership_sha256']; hashes['v85-source-membership.csv']=sha(prior85);use(prior85.open(),prior,counties);assert sha(prior88)==json.loads(prior88manifest.read_text())['source_membership_sha256'];hashes['v88-source-membership.csv']=sha(prior88);use(prior88.open(),prior,counties);assert sha(prior89)==json.loads(prior89manifest.read_text())['source_membership_sha256']; hashes['v89-source-membership.csv']=sha(prior89);use(prior89.open(),prior,counties);assert sha(prior90)==json.loads(prior90manifest.read_text())['source_membership_sha256']; hashes['v90-source-membership.csv']=sha(prior90);use(prior90.open(),prior,counties);use((batch/'source-membership.csv').open(),new,new_counties)
result={}
for k,s in states.items():
 base=v32[s];assert len(prior[k])==int(base['distinct_state_eligible_LINEARIDs']) and len(counties[k])==int(base['acquired_unique_county_archives']);assert not counties[k]&new_counties[k]
 result[s]=dict(prior_state_ids=len(prior[k]),prior_counties=len(counties[k]),batch_ids=len(new[k]),batch_state_overlap=len(new[k]&prior[k]),net_new_state_ids=len(new[k]-prior[k]),state_total=len(new[k]|prior[k]),new_counties=sorted(new_counties[k]),county_archive_total=len(counties[k]|new_counties[k]))
g=dict(version=92,prior_registry_sha256=sha(registry),prior_coverage_sha256=sha(coverage),prior_membership_packages=hashes,states=result,previous_confirmed_national_ids=11911234,new_distinct_county_archives=sum(len(s) for s in new_counties.values()),county_archive_total=3044+sum(len(s) for s in new_counties.values()),national_distinct_id_union='not recomputed; across-state prior memberships not scanned',new_playable_identities=0,runtime_mapped=0,gameplay_verified=0)
out.write_text(json.dumps(g,indent=2)+'\n');print(json.dumps(g,indent=2))
