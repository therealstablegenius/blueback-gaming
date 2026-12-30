// Actual browser, production CivicMap class and styles, isolated host (not 3D integration).
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {MachineCore} from '../src/machine.ts';
import {localServer,openStore} from '../local.mjs';
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=process.argv[2]||'civic-i70-component-evidence';mkdirSync(out,{recursive:true});
const ledgerNames=['civic-district3-transit-housing-reserve-20261228','civic-midwest-water-reserve-20261228','civic-i70-gis-reserve-20261228','civic-brush-creek-regional-gis-reserve-20261228','civic-parade-park-national-landmarks-reserve-20261228','civic-library-midwest-gis-reserve-2026-12-29','civic-boulevards-upper-midwest-reserve-20261229','civic-library-housing-national-gis-20261229','civic-home-repair-west-south-gis-20261229','civic-district3-amenities-pacific-gis-20261229','civic-district3-digital-access-national-gis-20261229','civic-district3-careers-national-gis-20261229','civic-bluford-schools-20261229','civic-bluford-vermont-20261229','civic-ivanhoe-south-dakota-20261229','civic-bluford-services-massgis-20261229'];
const entries=ledgerNames.flatMap(n=>JSON.parse(readFileSync('docs/civic-map/sources/'+n+'.json')).entries);
const additional=['civic-district3-digital-access-national-gis-20261229','civic-district3-careers-national-gis-20261229','civic-bluford-schools-20261229','civic-bluford-vermont-20261229','civic-ivanhoe-south-dakota-20261229','civic-bluford-services-massgis-20261229'].flatMap(k=>JSON.parse(readFileSync('docs/civic-map/sources/'+k+'.json')).entries);
const newCount=134+additional.length,totalCount=393+additional.length;
const districtCount=47+additional.filter(r=>r.category==='City / regional'&&/district 3/i.test(r.name+' '+r.description)).length;
const gisCount=34+additional.filter(r=>r.category==='State / regional GIS').length;
assert.equal(entries.length,newCount);
const server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino'});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const report=[];
const html='<!doctype html><html lang="en"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/casino-floor/kc-3d.css"><link rel="stylesheet" href="/casino-floor/kc-civic.css"><button id="open">Open civic resources</button><dialog id="civic-map" aria-labelledby="civic-title"></dialog><script type="module">import {CivicMap} from "/casino-floor/kc-civic.js";let c=new CivicMap(document.querySelector("#civic-map"),{where:()=>({lat:39.077,lon:-94.5522}),toggleTerrain:()=>false});document.querySelector("#open").onclick=()=>c.show();window.ready=true;</script></html>';
try{
 for(const mobile of [false,true]){
  const kind=mobile?'mobile':'desktop';
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:720},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  await ctx.addInitScript(()=>{window.geoCalls=0;for(const key of ['getCurrentPosition','watchPosition'])Object.defineProperty(navigator.geolocation,key,{value:()=>{window.geoCalls++;throw Error('physical location forbidden')}})});
  const page=await ctx.newPage(),errors=[],external=[];
  page.on('pageerror',x=>errors.push(x.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin){external.push(u.href);return r.abort();}if(u.pathname==='/casino-floor/civic-module-harness.html')return r.fulfill({contentType:'text/html',body:html});return r.continue()});
  await page.goto(origin+'/casino-floor/civic-module-harness.html');await page.waitForFunction(()=>window.ready===true);
  const dialog=page.getByRole('dialog',{name:'Civic map & services'});
  const open=page.getByRole('button',{name:'Open civic resources'});if(mobile)await open.tap();else{await open.focus();await page.keyboard.press('Enter');}
  await dialog.waitFor({state:'visible'});assert.equal(await dialog.locator('.civic-links li').count(),totalCount);
  const box=await dialog.boundingBox();assert.ok(box.width<=page.viewportSize().width+1&&box.height<=page.viewportSize().height+1,'dialog overflows viewport');
  const search=dialog.getByRole('searchbox',{name:'Search public resources'});
  for(const r of entries){await search.fill(r.name);const a=dialog.getByRole('link',{name:r.name,exact:true});assert.equal(await a.count(),1);assert.equal(await a.getAttribute('href'),r.url);assert.equal(await a.getAttribute('rel'),'noopener noreferrer');assert.equal(await a.getAttribute('target'),'_blank');}
  await ctx.setOffline(true);
  let expected;for(const q of ['District 3','Council District 3','Third District','Third Council District','3rd District','3rd Council District','  3rD   CoUnCiL District   ']){
   await search.fill(q);const actual=await dialog.locator('.civic-links a').evaluateAll(a=>a.map(x=>x.href));assert.equal(actual.length,districtCount);assert(actual.includes('https://kclibrary.org/locations/bluford'));if(expected)assert.deepEqual(actual,expected);else expected=actual;
  }
  await search.fill('not a real public resource zz999');assert.ok(await dialog.getByText('No matching resources.').isVisible());
  await search.fill('State / regional GIS');assert.equal(await dialog.locator('.civic-links li').count(),gisCount);
  await search.fill('');assert.equal(await dialog.locator('.civic-links li').count(),totalCount);
  await search.fill('Missouri Spatial Data Information Service');const a=dialog.getByRole('link',{name:'Missouri Spatial Data Information Service',exact:true});await a.scrollIntoViewIfNeeded();await a.focus();assert.ok(await a.evaluate(n=>document.activeElement===n));
  await page.screenshot({path:out+'/'+kind+'.png'});
  if(mobile)await dialog.getByRole('button',{name:'Close',exact:true}).tap();else await page.keyboard.press('Escape');
  await dialog.waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>window.geoCalls),0);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
  report.push({kind,links:totalCount,exactNewAnchors:newCount,districtAliases:7,districtMatches:districtCount,externalRequests:external.length,geolocationCalls:0,errors});
  console.log(kind,'actual CivicMap module:',totalCount,'resources,',newCount,'exact new anchors; district aliases, dismissal and no external/physical GPS requests passed');
  await ctx.close();
 }
}finally{writeFileSync(out+'/result.json',JSON.stringify(report,null,2));await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
