// Civic reserve directory DOM-free regression. Run from repository root.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
function run(read, assert) {
  const ledger=JSON.parse(read('docs/civic-map/sources/civic-district3-transit-housing-reserve-20261228.json'));
  const source=read('axiom0-casino/floor/kc-civic-data.js');
  const logic=read('axiom0-casino/floor/kc-civic.js');
  const strip=s=>s.replace(/^import .*;\s*$/gm,'').replace(/^export /gm,'');
  const newest=JSON.parse(read('docs/civic-map/sources/civic-boulevards-upper-midwest-reserve-20261229.json'));
  const newLedger=JSON.parse(read('docs/civic-map/sources/civic-home-repair-west-south-gis-20261229.json'));
  const newURLs=new Set(newLedger.entries.map(r=>r.url));
  const pacific=JSON.parse(read('docs/civic-map/sources/civic-district3-amenities-pacific-gis-20261229.json'));
  const pacificURLs=new Set(pacific.entries.map(r=>r.url));
  const digital=JSON.parse(read('docs/civic-map/sources/civic-district3-digital-access-national-gis-20261229.json'));
  const digitalUrls=new Set(digital.entries.map(r=>r.url));
  const currentLedger=JSON.parse(read('docs/civic-map/sources/civic-district3-careers-national-gis-20261229.json'));
  const currentUrls=new Set(currentLedger.entries.map(r=>r.url));
  const latestLedger=JSON.parse(read('docs/civic-map/sources/civic-bluford-services-massgis-20261229.json'));
  const latestURLs=new Set(latestLedger.entries.map(r=>r.url));
  const latestComplete=Function(strip(source)+';return RESOURCES')();
  const newestComplete=latestComplete.filter(r=>!latestURLs.has(r.url));
  const south=JSON.parse(read('docs/civic-map/sources/civic-ivanhoe-south-dakota-20261229.json'));
  const sdURLs=new Set(south.entries.map(q=>q.url));
  const expanded=newestComplete.filter(x=>!sdURLs.has(x.url));
  const vt=JSON.parse(read('docs/civic-map/sources/civic-bluford-vermont-20261229.json'));
  const added=new Set(vt.entries.map(x=>x.url));
  const full=expanded.filter(x=>!added.has(x.url));
  const schools=JSON.parse(read('docs/civic-map/sources/civic-bluford-schools-20261229.json'));
  const newSchoolURLs=new Set(schools.entries.map(r=>r.url));
  const stop=schools.existing_stop;
  const currentCandidate=full.filter(r=>!newSchoolURLs.has(r.url)).map(r=>r.url===stop.source.url?{...r,description:r.description.replace(stop.label,'')}:r);
  const newestCandidate=currentCandidate.filter(r=>!currentUrls.has(r.url));
  const completeCandidate=newestCandidate.filter(r=>!digitalUrls.has(r.url));
  const candidate=completeCandidate.filter(r=>!pacificURLs.has(r.url));
  const allCurrent=candidate.filter(r=>!newURLs.has(r.url));
  const qualified=JSON.parse(read('docs/civic-map/sources/civic-library-housing-national-gis-20261229.json'));
  const qualifiedUrls=new Set(qualified.entries.map(r=>r.url));
  const latest=allCurrent.filter(r=>!qualifiedUrls.has(r.url));
  const newestURLs=new Set(newest.entries.map(r=>r.url));
  const extended=latest.filter(r=>!newestURLs.has(r.url));
  const library=JSON.parse(read('docs/civic-map/sources/civic-library-midwest-gis-reserve-2026-12-29.json'));const extraUrls=new Set(library.entries.map(x=>x.url));
  const final=extended.filter(x=>!extraUrls.has(x.url));
  const delta=JSON.parse(read('docs/civic-map/sources/civic-parade-park-national-landmarks-reserve-20261228.json'));const deltaUrls=new Set(delta.entries.map(r=>r.url));const complete=final.filter(r=>!deltaUrls.has(r.url));
  const expansion=JSON.parse(read('docs/civic-map/sources/civic-brush-creek-regional-gis-reserve-20261228.json'));
  const expansionUrls=new Set(expansion.entries.map(r=>r.url));
  const resources=complete.filter(r=>!expansionUrls.has(r.url));
  const gis=JSON.parse(read('docs/civic-map/sources/civic-i70-gis-reserve-20261228.json'));
  const gisUrls=new Set(gis.entries.map(r=>r.url));
  const allEntries=resources.filter(r=>!gisUrls.has(r.url));
  const water=JSON.parse(read('docs/civic-map/sources/civic-midwest-water-reserve-20261228.json'));
  const waterUrls=new Set(water.entries.map(r=>r.url));
  const entries=allEntries.filter(r=>!waterUrls.has(r.url));
  const urls=new Set(ledger.entries.map(r=>r.url));
  const parks=new Set(ledger.existing_park_metadata.map(r=>r.url));
  assert(entries.length===324&&urls.size===65,'unexpected directory counts');
  assert(new Set(entries.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size===entries.length,'duplicate link');
  const old=entries.filter(r=>!urls.has(r.url)).map(r=>parks.has(r.url)?{...r,description:r.description.replace(/; Council District 3 \(publisher reference\)$/,'')}:r);
  assert(old.length===259);
  class Node {constructor(tag){this.tagName=tag;this.children=[];this.textContent=''} append(...n){this.children.push(...n)} replaceChildren(...n){this.children=n} get childElementCount(){return this.children.length}}
  const doc={createElement:tag=>new Node(tag)};
  function find(rows,query){
    const CivicMap=Function('RESOURCES','document',strip(logic)+';return CivicMap')(rows,doc);
    const obj=Object.create(CivicMap.prototype);obj.results=new Node('div');obj.list(query);
    const walk=[obj.results],out=[];while(walk.length){const n=walk.shift();if(n.tagName==='a')out.push([n.href,n.target,n.rel]);walk.unshift(...n.children)}return out;
  }
  const baseline=query=>{const q=query.trim().toLowerCase();const out=[];for(const group of [...new Set(old.map(r=>r.group))])for(const r of old.filter(r=>r.group===group&&(r.group+' '+r.name+' '+r.description).toLowerCase().includes(q)))out.push(r.url);return out;};
  const aliases=['District 3','Council District 3','Third District','Third Council District','3rd District','3rd Council District','  3rD   CoUnCiL District   '];
  const first=find(entries,aliases[0]).map(r=>r[0]);assert(first.length===37);assert([...parks].every(u=>first.includes(u)));
  for(const alias of aliases)assert(JSON.stringify(find(entries,alias).map(r=>r[0]))===JSON.stringify(first),'inconsistent district alias');
  let titles=0,controls=0;
  for(const r of ledger.entries){assert(find(entries,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1,'missing link or unsafe anchor '+r.url);titles++}
  for(const q of [...old.map(r=>r.name),'public','Census','KC Parks','HUD','RideKC','Housing','public health','jobs','closure','federal','','District 30','District 31','Third Districtwide']){
    if(aliases.some(a=>a.trim().toLowerCase()===q.trim().toLowerCase()))continue;
    assert(JSON.stringify(baseline(q))===JSON.stringify(find(entries,q).filter(x=>!urls.has(x[0])).map(x=>x[0])),'existing result changed '+q);controls++;
  }
  const synthetic=[...entries,{group:'City / regional',name:'District 30',description:'',url:'https://example.invalid/30'},{group:'City / regional',name:'District 31',description:'',url:'https://example.invalid/31'},{group:'City / regional',name:'Third Districtwide',description:'',url:'https://example.invalid/third'},{group:'Federal',name:'District 3',description:'',url:'https://example.invalid/federal'}];
  assert(!find(synthetic,'3rd Council District').some(r=>r[0].startsWith('https://example.invalid/')));
  assert(find(entries,'RideKC route').length===14&&find(entries,'HUD housing directory').length===51);
  assert(allEntries.length===335&&waterUrls.size===11);
  assert(new Set(allEntries.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size===allEntries.length);
  const main=JSON.parse(read('docs/civic-map/sources/civic-main-259-baseline-20261228.json'));
  assert(JSON.stringify(main.entries)===JSON.stringify(old),'baseline URL, name, group or description changed');
  let waterTitles=0,waterControls=0;
  for(const r of water.entries){
    assert(find(allEntries,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);
    assert(r.publisher&&r.source_id&&r.terms&&r.review_date&&r.geographic_extent&&!r.geometry_ready&&!r.gameplay_verified&&!r.live_integrated);
    waterTitles++;
  }
  for(const r of water.held)assert(!allEntries.some(x=>x.url===r.url),'held resource prematurely integrated');
  for(const q of [...entries.map(r=>r.name),'','water','Missouri','Kansas','federal','HUD','RideKC',...aliases]){
    assert(JSON.stringify(find(entries,q))===JSON.stringify(find(allEntries,q).filter(x=>!waterUrls.has(x[0]))),'previous results changed: '+q);
    waterControls++;
  }
  assert(resources.length===349&&gisUrls.size===14);
  assert(new Set(resources.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size===resources.length);
  let gisTitles=0,gisControls=0;
  for(const r of gis.entries){assert(find(resources,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher&&r.source_id&&r.terms&&r.review_date&&r.geographic_extent&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified&&r.imported_records===0);gisTitles++;}
  for(const r of gis.held)assert(!resources.some(x=>x.url===r.url));
  for(const q of [...allEntries.map(r=>r.name),'','water','GIS','Missouri','Kansas','federal','HUD','RideKC',...aliases]){assert(JSON.stringify(find(allEntries,q))===JSON.stringify(find(resources,q).filter(x=>!gisUrls.has(x[0]))),'old query changed '+q);gisControls++;}
  assert(complete.length===359&&expansionUrls.size===10);
  assert(new Set(complete.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size===359);
  for(const r of expansion.entries){assert(find(complete,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher&&r.source_id&&r.terms&&r.review_date&&r.geographic_extent&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);}
  for(const q of [...resources.map(x=>x.name),'','water','Missouri','GIS',...aliases])assert(JSON.stringify(find(resources,q))===JSON.stringify(find(complete,q).filter(x=>!expansionUrls.has(x[0]))),'previous result changes '+q);
  for(const q of aliases)assert.equal(find(complete,q).length,41);
  assert.equal(final.length,364);assert.equal(deltaUrls.size,5);assert.equal(new Set(final.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,364);
  for(const r of delta.entries){assert(find(final,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher&&r.source_id&&r.terms&&r.crs&&r.review_date&&r.geographic_extent&&r.imported_records===0&&!r.geometry_ready&&!r.gameplay_verified&&!r.live_integrated);}
  for(const r of delta.held)assert(!final.some(x=>x.url===r.url));
  for(const q of [...complete.map(x=>x.name),'','Parade','Missouri','GIS',...aliases])assert(JSON.stringify(find(complete,q))===JSON.stringify(find(final,q).filter(x=>!deltaUrls.has(x[0]))),'old search result changed '+q);
  for(const q of aliases)assert.equal(find(final,q).length,44);
  assert.equal(extended.length,370);assert.equal(extraUrls.size,6);assert.equal(new Set(extended.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,370);
  for(const r of library.entries){assert(find(extended,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher&&r.terms&&r.crs&&r.source_id&&!r.geometry_ready&&!r.live_integrated&&r.imported_records===0);}
  for(const q of [...final.map(x=>x.name),'','GIS','library',...aliases])assert(JSON.stringify(find(final,q))===JSON.stringify(find(extended,q).filter(x=>!extraUrls.has(x[0]))),'old search result changed '+q);
  for(const q of aliases)assert.equal(find(extended,q).length,45);
  assert.equal(latest.length,373);assert.equal(newestURLs.size,3);assert.equal(new Set(latest.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,373);
  for(const r of newest.entries){assert(find(latest,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher&&r.terms&&r.crs&&r.source_id&&!r.geometry_ready&&!r.live_integrated&&r.imported_records===0);}
  for(const q of [...extended.map(x=>x.name),'','GIS','parks',...aliases])assert(JSON.stringify(find(extended,q))===JSON.stringify(find(latest,q).filter(x=>!newestURLs.has(x[0]))),'old search result changed '+q);
  for(const q of aliases)assert.equal(find(latest,q).length,45);
  for(const r of newest.held)assert(!latest.some(x=>x.url===r.url));
  assert.equal(allCurrent.length,380);assert.equal(qualifiedUrls.size,7);assert.equal(new Set(allCurrent.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,380);
  for(const r of qualified.entries){assert(find(allCurrent,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher_http.ok&&r.terms_http.ok&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);}
  for(const q of [...latest.map(x=>x.name),'','housing','library','GIS',...aliases])assert.deepEqual(find(allCurrent,q).filter(x=>!qualifiedUrls.has(x[0])),find(latest,q),'prior directory changed '+q);
  for(const q of aliases)assert.equal(find(allCurrent,q).length,46);
  for(const r of qualified.held)assert(!allCurrent.some(x=>x.url===r.url));
  assert.equal(candidate.length,387);assert.equal(newURLs.size,7);
  assert.equal(new Set(candidate.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,387);
  for(const r of newLedger.entries){
    assert(find(candidate,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);
    assert(r.publisher_http.ok&&r.terms_http.ok&&r.source_id&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);
  }
  for(const r of newLedger.held)assert(!candidate.some(x=>x.url===r.url),'held source prematurely integrated');
  for(const q of [...allCurrent.map(r=>r.name),'','housing','GIS',...aliases])assert.deepEqual(find(candidate,q).filter(x=>!newURLs.has(x[0])),find(allCurrent,q),'prior directory changed '+q);
  for(const q of aliases)assert.equal(find(candidate,q).length,46);
  assert.equal(completeCandidate.length,393);assert.equal(pacificURLs.size,6);
  assert.equal(new Set(completeCandidate.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,393);
  for(const r of pacific.entries){assert(find(completeCandidate,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher_http.ok&&r.terms_http.ok&&r.source_id&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);}
  for(const r of pacific.held)assert(!completeCandidate.some(x=>x.url===r.url));
  for(const q of [...candidate.map(r=>r.name),'','GIS',...aliases])assert.deepEqual(find(completeCandidate,q).filter(x=>!pacificURLs.has(x[0])),find(candidate,q),'prior directory changed '+q);
  for(const q of aliases)assert.equal(find(completeCandidate,q).length,46);
  assert.equal(newestCandidate.length,393+digitalUrls.size);
  assert.equal(new Set(newestCandidate.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,newestCandidate.length);
  for(const r of digital.entries){assert(find(newestCandidate,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher_http.ok&&r.terms_http.ok&&r.source_id&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);}
  for(const r of digital.held)assert(!newestCandidate.some(x=>x.url===r.url));
  for(const q of [...completeCandidate.map(r=>r.name),'','GIS','library','housing',...aliases])assert.deepEqual(find(newestCandidate,q).filter(x=>!digitalUrls.has(x[0])),find(completeCandidate,q),'prior directory changed '+q);
  const actualDistrictMatches=46+digital.entries.filter(r=>r.category==='City / regional'&&/district 3/i.test(r.name+' '+r.description)).length;
  for(const q of aliases)assert.equal(find(newestCandidate,q).length,actualDistrictMatches);
  assert.equal(newestCandidate.length,400);assert.equal(currentCandidate.length,400+currentUrls.size);assert.equal(new Set(currentCandidate.map(r=>r.url.toLowerCase().replace(/\/$/,''))).size,currentCandidate.length);
  for(const r of currentLedger.entries){assert(find(currentCandidate,r.name).filter(x=>x[0]===r.url&&x[1]==='_blank'&&x[2]==='noopener noreferrer').length===1);assert(r.publisher_http.ok&&r.terms_http.ok&&r.source_id&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);}
  for(const r of currentLedger.held)assert(!currentCandidate.some(x=>x.url===r.url));
  for(const q of [...newestCandidate.map(r=>r.name),'','GIS','career','library','housing',...aliases])assert.deepEqual(find(currentCandidate,q).filter(x=>!currentUrls.has(x[0])),find(newestCandidate,q),'prior directory changed '+q);
  for(const q of aliases)assert.equal(find(currentCandidate,q).length,actualDistrictMatches+1);
  assert.equal(full.length,418);
  for(const a of aliases){
    const matches=find(full,a).map(x=>x[0]);
    assert.equal(matches.length,49);
    assert(matches.includes(stop.source.url));
    assert.deepEqual(matches.filter(x=>x!==stop.source.url),find(currentCandidate,a).map(x=>x[0]));
  }
  for(const r of schools.entries){
    assert(r.publisher_http.ok&&r.terms_http.ok&&r.publisher_http.status===200&&r.terms_http.status===200);
    assert.deepEqual(find(full,r.name).filter(x=>x[0]===r.url),[[r.url,'_blank','noopener noreferrer']]);
  }
  assert.equal(expanded.length,423);
  assert.equal(new Set(expanded.map(x=>x.url.toLowerCase().replace(/\/$/,''))).size,423);
  for(const x of vt.entries){
    assert(x.publisher_http.ok&&x.terms_http.ok&&!x.geometry_ready&&!x.live_integrated);
    assert.deepEqual(find(expanded,x.name).filter(y=>y[0]===x.url),[[x.url,'_blank','noopener noreferrer']]);
    if(x.description.includes('District 3'))assert(vt.branch_evidence.public_links.includes(new URL(x.url).pathname));
  }
  for(const a of aliases){
    const got=find(expanded,a);assert.equal(got.length,51);
    assert.deepEqual(got.filter(x=>!added.has(x[0])),find(full,a));
  }
  assert.equal(new Set(vt.state_archive_listing_only.map(x=>x.state)).size,51);
  assert.equal(newestComplete.length,425);
  assert.equal(sdURLs.size,2);
  assert.equal(new Set(newestComplete.map(x=>x.url.toLowerCase().replace(/\/$/,''))).size,425);
  for(const r of south.entries){
    assert(r.publisher_http.ok&&r.terms_http.ok&&r.publisher_http.status===200&&r.terms_http.status===200);
    assert.equal(r.imported_records,0);assert(!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);
    assert.deepEqual(find(newestComplete,r.name).filter(y=>y[0]===r.url),[[r.url,'_blank','noopener noreferrer']]);
  }
  for(const r of south.held) assert(!newestComplete.some(x=>x.url===r.url));
  for(const q of [...expanded.map(r=>r.name),'','GIS',...aliases]) assert.deepEqual(find(newestComplete,q).filter(x=>!sdURLs.has(x[0])),find(expanded,q),'prior directory changed '+q);
  for(const q of aliases) assert.equal(find(newestComplete,q).length,51);
  assert.equal(latestComplete.length,430);assert.equal(latestURLs.size,5);
  assert.equal(new Set(latestComplete.map(x=>x.url.toLowerCase().replace(/\/$/,''))).size,430);
  for(const r of latestLedger.entries){
    assert(r.publisher_http.ok&&r.terms_http.ok&&r.publisher_http.status===200&&r.terms_http.status===200&&r.publisher_http.sha256&&r.terms_http.sha256);
    assert(r.source_id&&r.crs&&r.imported_records===0&&!r.geometry_ready&&!r.live_integrated&&!r.gameplay_verified);
    assert.deepEqual(find(latestComplete,r.name).filter(y=>y[0]===r.url),[[r.url,'_blank','noopener noreferrer']]);
    if(r.description.includes('District 3'))assert(latestLedger.branch_evidence.public_links.includes(new URL(r.url).pathname));
    if(r.supersedes_hold)assert(digital.held.some(x=>x.url===r.url&&x.publisher_http.status===403&&x.terms_http.status===403));
  }
  for(const r of latestLedger.held)assert(!latestComplete.some(q=>q.url===r.url));
  for(const q of [...newestComplete.map(r=>r.name),'','GIS','library',...aliases])assert.deepEqual(find(latestComplete,q).filter(x=>!latestURLs.has(x[0])),find(newestComplete,q),'prior directory changed '+q);
  for(const q of aliases)assert.equal(find(latestComplete,q).length,53);
  return {total:latestComplete.length,blufordServicesMassGISLinks:latestURLs.size,districtResultsCurrent:53,priorTotal:newestComplete.length,southDakotaLinks:sdURLs.size,blufordVermontLinks:added.size,districtResultsExpanded:51,schoolAndLibraryLinks:newSchoolURLs.size,districtMatchesWithBluford:49,newLinksThisPass:currentUrls.size,currentDistrictMatchesThisPass:actualDistrictMatches+1,digitalLinks:digitalUrls.size,digitalDistrictMatches:actualDistrictMatches,pacificLinks:pacificURLs.size,previousTotal:candidate.length,newLinks:newURLs.size,prior:allCurrent.length,qualifiedLinks:qualifiedUrls.size,currentDistrictMatches:46,latest:latest.length,newestLinks:newestURLs.size,latestDistrictMatches:45,extended:extended.length,libraryLinks:extraUrls.size,extendedDistrictMatches:45,final:final.length,deltaTitles:deltaUrls.size,finalDistrictMatches:44,complete:complete.length,expansionTitles:expansionUrls.size,resources:resources.length,gisTitles,gisControls,priorReserveLinks:urls.size,newWaterLinks:waterUrls.size,districtAliases:aliases.length,districtResults:first.length,parkMetadata:parks.size,titles,controls,waterTitles,waterControls};
}
console.log(JSON.stringify(run(path=>readFileSync(path,'utf8'),assert),null,2));
