#!/usr/bin/env python3
"""Record exact incremental county reference totals; source roads are not named streets."""
import collections,csv,hashlib,json,sys
from pathlib import Path
root,pack,archive,library_id,raw_junction,raw_junction_validation,junction_archive,junction_library_id= sys.argv[1:]
root,pack,archive,raw_junction,raw_junction_validation,junction_archive=map(Path,(root,pack,archive,raw_junction,raw_junction_validation,junction_archive))
def sha(x):
 with x.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
g=json.loads((pack/'gate.json').read_text());v=json.loads((pack/'validation.json').read_text())
assert v['passed'] and v['county_count']==g['county_count']==103 and not g['missing_counties']
assert v['unique_geometry_ids']==g['unique_geometry_ids']
d=json.loads((root/'coverage-v22.json').read_text());d['version']=23
prior=d['countyReferenceCoverageSummary'];assert prior['uniqueEligibleCountySourceLINEARIDs']==g['prior_unique_county_geometry_ids']==10071635
state=collections.Counter();both=0
for row in csv.DictReader((pack/'source-membership.csv').open()):
 if not row['status'].startswith('reference'):continue
 ss={ {'22':'LA','53':'WA'}[x[:2]] for x in row['county_overlap'].split('|') if x}
 state.update(ss);both+=len(ss)>1
assert sum(state.values())-both==g['unique_geometry_ids']
key='la-wa-county-roads-v1';manifest=f'{key}-manifest.json';validation=f'{key}-validation.json'
(root/manifest).write_bytes((pack/'gate.json').read_bytes());(root/validation).write_bytes((pack/'validation.json').read_bytes())
d['countyRoadReferencePacks'][key]={'states':['LA','WA'],'status':'geometry-ready-reference-only','contributesToPlayableInventory':False,'countyCount':g['county_count'],'expectedCountyCount':g['expected_county_count'],'sourceArchiveCount':g['county_count'],'missingCountyFIPS':g['missing_counties'],'uniqueSourceIDs':g['unique_source_ids'],'uniqueGeometryIDs':g['unique_geometry_ids'],'additionalVsAllPriorReferenceIDs':g['unique_additional_vs_prior_reference'],'stateUniqueGeometryIDs':dict(state),'sharedAcrossStates':both,'countyAssociations':v['county_associations'],'lineParts':v['line_parts'],'sourceLengthKm':v['source_length_km'],'sourceCRS':g['sourceCRS'],'outputCRS':g['outputCRS'],'sourceDirectory':g['archive_index_url'],'sourceDate':g['source_date'],'sourceTerms':g['terms'],'runtimeMapped':0,'gameplayVerified':0,'manifest':manifest,'validation':validation,'manifestSha256':sha(root/manifest),'validationSha256':sha(root/validation),'archiveFilename':archive.name,'archiveSHA256':sha(archive),'libraryFileId':library_id,'libraryFileVersion':0}
prior.update(countMethod='Exact union of seventeen county reference-status LINEARID memberships, using streamed prior intersection for v23. Excludes highway-only and corridor-only IDs. Not named street identities.',countyArchiveAssociations=prior['countyArchiveAssociations']+103,countyArchives=prior['countyArchives']+103,jurisdictionsWithAllCountyArchives=prior['jurisdictionsWithAllCountyArchives']+2,jurisdictionsWithCountyReferences=prior['jurisdictionsWithCountyReferences']+2,statesWithAllCountyArchives=prior['statesWithAllCountyArchives']+2,statesWithCountyReferences=prior['statesWithCountyReferences']+2,uniqueEligibleCountySourceLINEARIDs=g['cumulative_county_geometry_ids'])
j=json.loads(raw_junction.read_text());jv=json.loads(raw_junction_validation.read_text());assert jv['passed'] and jv['graph_sha256']==sha(raw_junction)
d['londonPlayableBoxJunctionReference']={**j['summary'],'status':'geometry-reference-only; existing boxes; no legal turns, runtime geometry or new street identities','archiveFilename':junction_archive.name,'archiveSHA256':sha(junction_archive),'libraryFileId':junction_library_id,'libraryFileVersion':0,'repoValidation':'../sources/london-v72-junction-validation.json','repoValidationSHA256':sha(raw_junction_validation)}
(root/'coverage-v23.json').write_text(json.dumps(d,indent=2,sort_keys=True)+'\n')
print(prior);print(dict(state),both)
