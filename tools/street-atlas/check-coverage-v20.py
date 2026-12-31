"""Check that overlapping county packages do not inflate national coverage counts."""
import json,hashlib,collections
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'docs/street-atlas/us-regions'
d=json.loads((root/'coverage-v20.json').read_text());counties={};duplicates=[];associations=0
for key,p in d['countyRoadReferencePacks'].items():
 manifest=root/p.get('repoManifest',p['manifest'])
 g=json.loads(manifest.read_text())
 assert len(g['counties'])==p['countyCount'],key
 if p.get('manifestSha256'):assert hashlib.sha256(manifest.read_bytes()).hexdigest()==p['manifestSha256'],key
 for fips,r in g['counties'].items():
  assert len(fips)==5 and r.get('source_sha256'),(key,fips)
  associations+=1
  if fips in counties:
   assert counties[fips]==r['source_sha256'],(key,fips,'different source revision')
   duplicates.append(fips)
  else:counties[fips]=r['source_sha256']
states={fp[:2] for fp in counties};s=d['countyReferenceCoverageSummary']
assert len(counties)==s['countyArchives'] and associations==s['countyArchiveAssociations']
assert len(duplicates)==s['duplicateCountyArchiveAssociations']==24 and all(x.startswith('24') for x in duplicates)
assert len(states)==s['jurisdictionsWithCountyReferences'] and len(states-{'11'})==s['statesWithCountyReferences']
assert s['missingCountyFIPS']==['32005','40067'] and '40067' not in counties and '32005' not in counties
assert s['jurisdictionsWithAllCountyArchives']==len(states)-2 and s['statesWithAllCountyArchives']==len(states)-3
assert s['runtimeMapped']==s['gameplayVerified']==0
print(json.dumps({'passed':True,'distinct_county_archives':len(counties),'archive_pack_associations':associations,'duplicate_maryland_counties':sorted(duplicates),'jurisdictions':len(states),'complete_at_archive_level':len(states)-2,'playable_identities_added':0},indent=2))
