#!/usr/bin/env python3
"""Append one new county package and reference-only London/I70 evidence to v23."""
import hashlib,json,sys
from pathlib import Path
root,pack,archive,library_id,london,london_zip,london_id,i70,i70_zip,i70_id=sys.argv[1:]
root,pack,archive,london,london_zip,i70,i70_zip=map(Path,(root,pack,archive,london,london_zip,i70,i70_zip))
def sha(p):
 with p.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def read(p):return json.loads(p.read_text())
g=read(pack/'gate.json');v=read(pack/'validation.json');assert v['passed'] and g['county_count']==v['county_count']==36 and not g['missing_counties']
d=read(root/'coverage-v23.json');d['version']=24
prior=d['countyReferenceCoverageSummary'];assert prior['uniqueEligibleCountySourceLINEARIDs']==g['prior_unique_county_geometry_ids']==10657881
name='or-county-roads-v1';manifest=f'{name}-manifest.json';validation=f'{name}-validation.json'
(root/manifest).write_bytes((pack/'gate.json').read_bytes());(root/validation).write_bytes((pack/'validation.json').read_bytes())
d['countyRoadReferencePacks'][name]={'states':['OR'],'status':'geometry-ready-reference-only','contributesToPlayableInventory':False,'countyCount':g['county_count'],'expectedCountyCount':g['expected_county_count'],'sourceArchiveCount':g['county_count'],'missingCountyFIPS':g['missing_counties'],'uniqueSourceIDs':g['unique_source_ids'],'uniqueGeometryIDs':g['unique_geometry_ids'],'additionalVsAllPriorReferenceIDs':g['unique_additional_vs_prior_reference'],'stateUniqueGeometryIDs':{'OR':g['unique_geometry_ids']},'sharedAcrossStates':0,'countyAssociations':v['county_associations'],'lineParts':v['line_parts'],'sourceLengthKm':v['source_length_km'],'sourceCRS':g['sourceCRS'],'outputCRS':g['outputCRS'],'sourceDirectory':g['archive_index_url'],'sourceDate':g['source_date'],'sourceTerms':g['terms'],'runtimeMapped':0,'gameplayVerified':0,'manifest':manifest,'validation':validation,'manifestSha256':sha(root/manifest),'validationSha256':sha(root/validation),'archiveFilename':archive.name,'archiveSHA256':sha(archive),'libraryFileId':library_id,'libraryFileVersion':0}
prior.update(countMethod='Exact union of eighteen county reference-status LINEARID memberships using streamed prior intersection for v24; excludes highway-only and corridor-only IDs; not named street identities.',countyArchiveAssociations=prior['countyArchiveAssociations']+36,countyArchives=prior['countyArchives']+36,jurisdictionsWithAllCountyArchives=prior['jurisdictionsWithAllCountyArchives']+1,jurisdictionsWithCountyReferences=prior['jurisdictionsWithCountyReferences']+1,statesWithAllCountyArchives=prior['statesWithAllCountyArchives']+1,statesWithCountyReferences=prior['statesWithCountyReferences']+1,uniqueEligibleCountySourceLINEARIDs=g['cumulative_county_geometry_ids'])
for key,location,zipfile,lid,stem,folder in [('londonPlayableBoxEdgeReference',london,london_zip,london_id,'london-v73-edge-reference',root.parent/'sources'),('missouriI70StartReferenceV2',i70,i70_zip,i70_id,'mo-i70-start-reference-v2',root)]:
 x=read(location/'gate.json');y=read(location/'validation.json');assert y['passed'] and x['runtime_mapped']==x['gameplay_verified']==x['new_playable_identities']==0
 m=folder/(stem+'-manifest.json');val=folder/(stem+'-validation.json')
 m.write_bytes((location/'gate.json').read_bytes());val.write_bytes((location/'validation.json').read_bytes())
 d[key]={**x,'archiveFilename':zipfile.name,'archiveSHA256':sha(zipfile),'libraryFileId':lid,'libraryFileVersion':0,'repoManifest':str(m.relative_to(root)) if folder==root else '../sources/'+m.name,'repoValidation':str(val.relative_to(root)) if folder==root else '../sources/'+val.name,'repoValidationSHA256':sha(val),'contributesToPlayableInventory':False}
(root/'coverage-v24.json').write_text(json.dumps(d,indent=2,sort_keys=True)+'\n');print(prior)
