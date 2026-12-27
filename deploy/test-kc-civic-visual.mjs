// Discardable local browser test. Terrain, radar/weather responses are fixtures, not provider observations.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {deflateSync,crc32} from 'node:zlib';
import {MachineCore} from '../src/machine.ts';
import {localServer,openStore} from '../local.mjs';
import {fakeSources} from './kc-fixture.mjs';
const civic44=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v44.json'));
const civic45=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v45.json'));
const civic46=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v46.json'));
const civic48=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v48.json'));
const civic47=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v47.json'));
const out=process.argv[2]||'/tmp/kc-civic-shots';mkdirSync(out,{recursive:true});
const raw=Buffer.alloc(256*769);for(let y=0;y<256;y++)for(let x=0;x<256;x++){const i=y*769+1+x*3;raw[i]=129;raw[i+1]=12;raw[i+2]=0;}
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc32(b));return Buffer.concat([l,b,c]);};
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(256);hdr.writeUInt32BE(256,4);hdr[8]=8;hdr[9]=2;
const dem=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]);
const radar=readFileSync('public/nasa-maps/tiles/night-8-60-97.png');
const cache=new Map(),server=localServer(new MachineCore(openStore()),{assetsDir:'dist-casino',kcFetch:fakeSources(),kcCache:{match:async k=>cache.get(k)?.clone(),put:async(k,v)=>cache.set(k,v)}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||process.env.CHROMIUM_PATH||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
try{
 for(const mobile of (process.env.CIVIC_DEVICE==="mobile"?[true]:process.env.CIVIC_DEVICE==="desktop"?[false]:[false,true])){
  const ctx=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1100,height:720},hasTouch:mobile,isMobile:mobile}),page=await ctx.newPage(),errors=[],calls=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(/Content Security Policy/.test(m.text())&&m.text().includes('mapservices.weather.noaa.gov'))errors.push(m.text());});
  let radarFails=false;
  await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===origin){if(u.pathname==='/api/kc-today')return r.fulfill({status:503});return r.continue();}
   if(u.hostname==='mapservices.weather.noaa.gov'){calls.push(u.href);return radarFails?r.abort():r.fulfill({contentType:'image/png',body:radar});}
   if(u.pathname.includes('/terrarium/14/'))return r.fulfill({contentType:'image/png',headers:{'Access-Control-Allow-Origin':'*'},body:dem});
   return r.abort();});
  await page.routeWebSocket('**/*',w=>w.close());
  await page.goto(origin+'/kc-3d?quality=low&at=39.07700,-94.55220'+(mobile?'&tab=civic':''),{waitUntil:'domcontentloaded'});
  const dialog=page.locator('#civic-map');
  // The modal intentionally pauses the 3D frame loop. Deep-link first, check
  // the visible directory, then close it so the initial terrain can render.
  if(mobile){await dialog.waitFor({state:'visible'});assert.equal(await dialog.locator('.civic-links li').count(),412);await dialog.getByRole('button',{name:'Close',exact:true}).click();}
  await page.waitForFunction(()=>window.KC3D&&[...KC3D.city.live.values()].some(e=>e.tile.ground),null,{timeout:120000});
  await page.locator('#civic-btn').click();await dialog.waitFor({state:'visible'});
  for(const r of [53,54].flatMap(v=>JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v'+v+'.json')).references)){
    await dialog.getByRole('searchbox').fill(r.label);
    assert.equal(await dialog.getByRole('link',{name:r.label,exact:true}).getAttribute('href'),r.url);
  }
  await dialog.getByRole('searchbox').fill('');


  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v50.json')).references){
    await dialog.getByRole('searchbox').fill(r.name);
    assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);
  }
  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v30.json')).references){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v33.json')).references){
    await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);
  }
  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v36.json')).references){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v37.json')).references){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  for(const r of JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v38.json')).references){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  for(const r of [40,41].flatMap(v=>JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v'+v+'.json')).references)){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  for(const r of [...civic44.references,...civic45.references,...civic46.references,...civic47.references,...civic48.references]){await dialog.getByRole('searchbox').fill(r.name);assert.equal(await dialog.getByRole('link',{name:r.name,exact:true}).getAttribute('href'),r.url);}
  await dialog.getByRole('searchbox').fill('');
  if(process.env.CIVIC_FOCUSED==='zones'){
    const toggle=page.getByRole('button',{name:/MoDOT work zones/});
    const press=async locator=>mobile?locator.tap():locator.click();
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await press(toggle);
    await press(dialog.getByRole('button',{name:'Close',exact:true}));
    await page.evaluate(()=>KC3D.go(39.09458548,-94.54471172,'Benton Blvd'));
    await page.waitForFunction(()=>KC3D.scene.getObjectByName('MoDOT archive 533982')?.visible);
    assert.equal(await page.evaluate(async()=>{
      const {POP,soul}=await import('/casino-floor/kc-souls.js');
      if(!KC3D.souls||soul(POP)!==null)return 0;
      for(let id=0;id<POP;id++)if(soul(id)?.id!==id)return id;
      return POP;
    }),50000);
    await page.evaluate(()=>KC3D.setMode('drive'));
    await page.waitForFunction(()=>KC3D.cam.mode==='drive'&&KC3D.scene.getObjectByName('MoDOT archive 533982').visible);
    await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'-kc-zones.png'});
    await page.evaluate(()=>KC3D.setMode('orbit'));
    await press(page.locator('#civic-btn'));await press(toggle);
    assert.equal(await page.evaluate(()=>KC3D.scene.children.filter(m=>m.name.startsWith('MoDOT archive')&&m.visible).length),0);
    console.log('KC drive, 50,000 IDs, optional markers and five park links passed',mobile);
    // Inspect the private scene in this test page only.
    await page.route('**/i70.js',async r=>{
      const res=await r.fetch();
      await r.fulfill({response:res,body:(await res.text()).replace('window.I70 = {','window.I70 = { scene,')});
    });
    await page.goto(origin+'/casino-floor/i70.html?quality=low',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.I70);
    await press(page.locator('#i70-go'));
    const openHighway=async()=>{
      if(await page.locator('body.ph-on').count()){
        await press(page.locator('#ph-menu'));
        await press(page.locator('#ph-tabs').getByRole('button',{name:'LIVE',exact:true}));
      }else{
        const music=page.locator('.sx8-dock-tr .sx8-anchor');
        await music.click({trial:true});
        await press(page.locator('#i70-live-btn'));
      }
    };
    await openHighway();
    assert.equal(await toggle.getAttribute('aria-pressed'),'false');
    await press(toggle);
    await press(page.locator('#i70-live-close'));
    await page.waitForFunction(()=>I70.scene.getObjectByName('MoDOT archive 536930')?.visible);
    await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'-i70-zones.png'});
    await page.evaluate(()=>{I70.st.dir=-1;I70.st.s=8*I70.S;});
    await page.waitForFunction(()=>I70.scene.getObjectByName('MoDOT archive 536929').visible&&!I70.scene.getObjectByName('MoDOT archive 536930').visible);
    await openHighway();await press(toggle);
    assert.equal(await page.evaluate(()=>I70.scene.children.some(m=>m.visible&&m.name.startsWith('MoDOT archive'))),false);
    assert.deepEqual(errors,[]);
    console.log('I-70 archive eastbound/westbound, pause/resume and hide passed',mobile);
    await ctx.close();continue;
  }
  if(['1','latest'].includes(process.env.CIVIC_FOCUSED)){
    const latestOnly=process.env.CIVIC_FOCUSED==='latest';
    const civic59=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v59.json'));
    for(const {name,url} of civic59.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic63=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v63.json'));
    for(const {name,url} of civic63.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic62=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v62.json'));
    for(const {name,url} of civic62.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic61=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v61.json'));
    for(const {name,url} of civic61.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic60=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v60.json'));
    for(const {name,url} of civic60.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic58=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v58.json'));
    for(const {name,url} of civic58.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic57=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v57.json'));
    for(const {name,url} of civic57.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    const civic56=JSON.parse(readFileSync('docs/civic-map/sources/civic-reference-v56.json'));
    for(const {name,url} of civic56.references){await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);}
    await dialog.getByRole('searchbox').fill('');
    for(const [name,url] of [["KC Library career and higher education", "https://kclibrary.org/learning/career"], ["KC Library community resources", "https://kclibrary.org/community-resources"], ["KC Library AmeriCorps opportunities", "https://kclibrary.org/jobs/americorps"], ["KC Library JobNow", "https://kclibrary.org/digital/jobnow"], ["KC Library community learning specialists", "https://kclibrary.org/learning"], ["KC Library Tech Access", "https://kclibrary.org/techaccess"], ["KC Library technology help", "https://kclibrary.org/techaccess/learn/tech-help"], ["KC Library legal learning resources", "https://kclibrary.org/learning/legal"], ["KC Library health and well-being resources", "https://kclibrary.org/learning/health"], ["KC Library nonprofit learning resources", "https://kclibrary.org/learning/nonprofit"], ["KC Library civic engagement resources", "https://kclibrary.org/learning/civic-engagement"]]){
      await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('searchbox').fill('');
    for(const [name,url] of [['Palmer Park','https://kcparks.org/places/palmer-park/'],['Skiles Park','https://kcparks.org/places/skiles-park/'],['MARC caregiver support','https://marc.org/aging/aging-and-adult-services/caregiver-support'],['Census urban and rural classification','https://www.census.gov/programs-surveys/geography/guidance/geo-areas/urban-rural.html'],['FTA National Transit Database','https://www.transit.dot.gov/ntd/ntd-data'],['HUD Open Data Portal','https://data.hud.gov/'],['Census geography glossary','https://www.census.gov/programs-surveys/geography/about/glossary.html']]){
      await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('searchbox').fill('');
    assert.equal(await dialog.locator('.civic-links li').count(),412);
    for(const [name,url] of [["KC Parks membership and youth scholarship information", "https://kcparks.org/membership/"], ["KC Parks volunteering information", "https://kcparks.org/volunteering-with-kc-parks/"], ["KC Parks athletic field and court reservations", "https://kcparks.org/field-court-reservations/"], ["KC Parks public department contacts", "https://kcparks.org/contact-us/"], ["KC Parks shelter reservation information", "https://kcparks.org/shelter-reservations/"], ["KC Parks warming and cooling center information", "https://kcparks.org/places/kc-parks-warming-centers/"], ["KC Parks public event permit information", "https://kcparks.org/park-event-permit-info-and-contacts/"], ["Kansas City community gardens information", "https://kcparks.org/places/kansas-city-community-gardens/"], ["Southeast Community Center indoor pool information", "https://kcparks.org/places/southeast-community-center-pool/"], ["KC Parks recreation program catalog", "https://kcparks.org/programs/"]]){
      await dialog.getByRole("searchbox").fill(name);assert.equal(await dialog.getByRole("link",{name,exact:true}).getAttribute("href"),url);
    }
    await dialog.getByRole("searchbox").fill("");
    for(const [name,url] of [["Jackson County assistance programs", "https://www.jacksongov.org/Residents/Assistance-Programs"], ["Jackson County health services", "https://www.jacksongov.org/Residents/Health-Services"], ["Jackson County emergency preparedness", "https://www.jacksongov.org/Our-County/Public-Safety/Emergency-Preparedness"], ["Jackson County household hazardous waste disposal", "https://www.jacksongov.org/Residents/Home-and-Family/Household-Hazardous-Waste-Disposal"], ["Jackson County yard waste collection center", "https://www.jacksongov.org/Residents/Home-and-Family/Yard-Waste-Collection-Center"], ["Jackson County road maintenance requests", "https://www.jacksongov.org/Residents/Solve-a-Problem/Road-Maintenance-Request"], ["Jackson County illegal dumping resources", "https://www.jacksongov.org/Residents/Solve-a-Problem/Illegal-Dumping"], ["Jackson County website accessibility", "https://www.jacksongov.org/Website-Accessibility"], ["Jackson County career opportunities", "https://www.jacksongov.org/Government/Departments/Human-Resources/Careers"], ["Jackson County assessment department", "https://www.jacksongov.org/Government/Departments/Assessment"], ["Jackson County community mental health fund board", "https://www.jacksongov.org/Government/Boards-Commissions/Community-Mental-Health-Fund-Board"], ["Jackson County communities directory", "https://www.jacksongov.org/Our-County/About-Us/County-Communities"]]){
      await dialog.getByRole("searchbox").fill(name);assert.equal(await dialog.getByRole("link",{name,exact:true}).getAttribute("href"),url);
    }
    await dialog.getByRole("searchbox").fill("");
    for(const [name,url] of [["MARC transportation funding", "https://marc.org/transportation/transportation-funding"], ["MARC housing and transportation coordination plan", "https://marc.org/transportation/plans-and-studies/housing-and-transportation-coordination-plan"], ["MARC transportation public participation plan", "https://marc.org/transportation/plans-and-studies/public-participation-plan"], ["MARC transportation public input", "https://marc.org/transportation/metropolitan-planning/transportation-public-input"], ["MARC regional vision", "https://marc.org/about-marc/regional-vision"], ["MARC Complete Streets", "https://marc.org/transportation/plans-and-studies/complete-streets"], ["MARC Limited English Proficiency Plan", "https://marc.org/transportation/plans-and-studies/limited-english-proficiency-plan"], ["MARC Regional Pedestrian Policy Plan", "https://marc.org/transportation/plans-and-studies/regional-pedestrian-policy-plan"], ["MARC enhanced mobility for older adults and people with disabilities", "https://marc.org/transportation/funding/enhanced-mobility-older-adults-and-people-disabilities"], ["MARC guide to transportation decision making", "https://marc.org/transportation/metropolitan-planning/guide-transportation-decision-making"], ["MARC Regional Bikeway Plan", "https://marc.org/transportation/plans-and-studies/regional-bikeway-plan"], ["MARC Regional Wayfinding Plan", "https://marc.org/transportation/plans-and-studies/regional-wayfinding-plan"]]){
      await dialog.getByRole("searchbox").fill(name);assert.equal(await dialog.getByRole("link",{name,exact:true}).getAttribute("href"),url);
    }
    await dialog.getByRole("searchbox").fill("");
    for(const [name,url] of [["MARC climate resilience", "https://marc.org/environment/climate-resilience"], ["MARC energy resources", "https://marc.org/environment/energy"], ["MARC regional water resources", "https://marc.org/environment/water"], ["MARC environmental outreach", "https://marc.org/environment/environmental-outreach"], ["MARC SkyCast and Air Quality Index", "https://marc.org/environment/air-quality/skycast-and-air-quality-index"], ["MARC economic research and analysis", "https://marc.org/economy-housing/economic-research-and-analysis"], ["MARC economic development strategy", "https://marc.org/economy-housing/economic-development"], ["MARC regional prosperity", "https://marc.org/economy-housing/regional-prosperity"], ["MARC broadband and digital needs", "https://marc.org/economy-housing/broadband-and-digital-needs"], ["MARC workforce development", "https://marc.org/economy-housing/workforce-development"], ["MARC monthly workforce indicators", "https://marc.org/economy-housing/workforce-development/regional-monthly-workforce-indicators"]]){
      await dialog.getByRole("searchbox").fill(name);assert.equal(await dialog.getByRole("link",{name,exact:true}).getAttribute("href"),url);
    }
    await dialog.getByRole("searchbox").fill("");
    for(const [name,url] of [["Prepare Metro KC", "https://preparemetrokc.org/"], ["MARC Metropolitan Emergency Managers Committee", "https://marc.org/committees/metropolitan-emergency-managers-committee-memc"], ["MARC Community Disaster Resiliency Network", "https://marc.org/committees/community-disaster-resiliency-network"], ["Missouri SEMA winter weather preparedness", "https://sema.dps.mo.gov/plan_and_prepare/winter_weather.php"], ["Missouri SEMA flooding preparedness", "https://sema.dps.mo.gov/plan_and_prepare/flooding.php"], ["Missouri SEMA earthquake preparedness", "https://sema.dps.mo.gov/earthquake_preparedness/"], ["Missouri SEMA emergency human services", "https://sema.dps.mo.gov/programs/emergency-human-services.php"], ["Missouri SEMA maps and disasters", "https://sema.dps.mo.gov/maps_and_disasters/index.php"], ["Missouri SEMA floodplain management", "https://sema.dps.mo.gov/programs/floodplain/"], ["Missouri SEMA disaster assistance program", "https://sema.dps.mo.gov/programs/mdag/index.html"], ["Missouri SEMA GIS resources", "https://sema.dps.mo.gov/maps_and_disasters/gis.php"]]){
      await dialog.getByRole("searchbox").fill(name);assert.equal(await dialog.getByRole("link",{name,exact:true}).getAttribute("href"),url);
    }
    await dialog.getByRole("searchbox").fill("");
    for(const [name,url] of [["Dunbar Park Playground", "https://kcparks.org/places/dunbar-park-playground/"], ["Vineyard Park Playground", "https://kcparks.org/places/vineyard-park-playground/"], ["Kansas City Public Schools neighborhood school information", "https://www.kcpublicschools.org/o/kcps/page/neighborhood-schools"], ["Kansas City Public Schools enrollment information", "https://www.kcpublicschools.org/o/kcps/page/enrollment-registration"], ["Kansas City Public Schools contact directory", "https://www.kcpublicschools.org/o/kcps/page/contact-us"]]){
      await dialog.getByRole('searchbox').fill(name);assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('searchbox').fill('');
    for(const [name,url] of [["Dr. Johnston Lykins Square Playground", "https://kcparks.org/places/dr-johnston-lykins-square-playground/"], ["Dr. Johnston Lykins Square Soccer Field", "https://kcparks.org/places/dr-johnston-lykins-square-soccer/"], ["Lykins Square Sprayground", "https://kcparks.org/places/lykins-square-sprayground/"], ["Oak Park Playground", "https://kcparks.org/places/oak-park-playground/"], ["Parade Park Playground", "https://kcparks.org/places/parade-park-playground/"], ["Parade Park Sprayground", "https://kcparks.org/places/parade-park-sprayground-2/"], ["Prospect Plaza Park Playground", "https://kcparks.org/places/prospect-plaza-park-playground/"], ["Seven Oaks Park Playground", "https://kcparks.org/places/seven-oaks-park-playground/"], ["Skiles Park Playground", "https://kcparks.org/places/skiles-park-playground/"]]){
      await dialog.getByRole('searchbox').fill(name);
      assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('searchbox').fill('');

    for(const [name,url] of [["Census TIGERweb map viewer", "https://tigerweb.geo.census.gov/tigerweb/"], ["EPA How’s My Waterway", "https://www.epa.gov/waterdata/hows-my-waterway"], ["BTS National Transportation Atlas Database", "https://www.bts.gov/geospatial/national-transportation-atlas-database"]]){
      await dialog.getByRole('searchbox').fill(name);
      assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    for(const [name,url] of [["MARC MetroGreen plan", "https://marc.org/environment/natural-spaces/metrogreen"], ["Missouri Office of Geospatial Information", "https://oa.mo.gov/about-ogi"], ["Missouri local public health agencies", "https://health.mo.gov/local/find-your-local-public-health-agency"], ["MoDOT cycling and walking maps", "https://www.modot.org/road-route-information-cyclists-pedestrians"], ["BTS National Transit Map", "https://www.bts.gov/national-transit-map"]]){
      await dialog.getByRole('searchbox').fill(name);
      assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('searchbox').fill('');
    for(const [name,url] of [["Eastwood Park", "https://kcparks.org/places/eastwood-park/"], ["Concourse Park", "https://kcparks.org/places/the-concourse/"], ["Santa Fe Trail Park", "https://kcparks.org/places/santa-fe-trail-park/"], ["MARC Open Data Portal", "https://opendata-marc-gis.hub.arcgis.com/"], ["MARC regional forecasts", "https://www.marc.org/data-maps/forecasts"], ["MARC community profiles", "https://marc.org/data-maps/community-profiles"], ["USA.gov state governments", "https://www.usa.gov/state-governments/"], ["USA.gov local governments", "https://www.usa.gov/local-governments"], ["USA.gov state attorneys general", "https://www.usa.gov/state-attorney-general"], ["USA.gov state and local tax resources", "https://www.usa.gov/state-taxes"],["KC Parks boundary geometry", "https://data.kcmo.org/d/6mtg-8522"], ["About Open Data KC", "https://data.kcmo.org/stories/s/r6fc-iv6d"], ["GO KC capital projects archive", "https://data.kcmo.org/d/5kdn-nmb7"], ["KC Water drinking water quality", "https://www.kcwater.us/water-quality/"], ["MARC coordinated mobility plan", "https://marc.org/transportation/plans-and-studies/coordinated-public-transit-human-services-transportation-plan"], ["USA.gov state consumer protection offices", "https://www.usa.gov/state-consumer"], ["USA.gov state election offices", "https://www.usa.gov/state-election-office/"], ["USA.gov state motor vehicle services", "https://www.usa.gov/state-motor-vehicle-services"], ["HUD public housing agency directory", "https://www.hud.gov/contactus/public-housing-contacts/"],["Cleveland Park", "https://kcparks.org/places/cleveland-park/"], ["Blue Banks Park", "https://kcparks.org/places/blue-banks-park/"], ["Satchel Paige Memorial Stadium", "https://kcparks.org/places/paige-satchel-stadium/"], ["MARC Destination Safe", "https://marc.org/transportation/transportation-programs/destination-safe"], ["USA.gov state emergency management agencies", "https://www.usa.gov/state-emergency-management"], ["USA.gov state health departments", "https://www.usa.gov/state-health/"], ["USA.gov state social service agencies", "https://www.usa.gov/state-social-services"],['Blues Park','https://kcparks.org/places/blues-park/'],['Blues Park playground','https://kcparks.org/places/blues-park-playground/'],['MARC regional housing partnership','https://marc.org/economy-housing/housing']]){
      await dialog.getByRole('searchbox').fill(name);
      assert.equal(await dialog.getByRole('link',{name,exact:true}).getAttribute('href'),url);
    }
    await dialog.getByRole('button',{name:'Close',exact:true}).click();
    await page.locator('#third-btn').click();
    await page.getByRole('button',{name:'Start district tour'}).click();
    await page.getByText('Stop 1 of 58',{exact:false}).waitFor();
    await page.evaluate(latest=>{const p=KC3D.third,original=p.go;p.go=(lat,lon,label)=>(label.startsWith("Linwood Green Park")||label.startsWith("Oak Park")||label.startsWith("Goin’ to Kansas City Plaza")||label.startsWith("Manheim Green Park")||label.startsWith("Raytown Road Athletic Field")||label.startsWith("Margaret Kemp Park")||label.startsWith("Sanford Brown Plaza")||label.startsWith("West Rock Creek Park")||label.startsWith("Freeway Park")||label.startsWith("Palmer Park")||label.startsWith("Skiles Park")||label.startsWith("Fairview Park")||label.startsWith("Cypress Park")||label.startsWith("Independence Plaza")||(!latest&&(label.startsWith("Bales Lake")||label.startsWith("Santa Fe Trail Park")||label.startsWith("Eastwood Park")||label.startsWith("Cleveland Park")||label.startsWith("Blue Banks Park")||label.startsWith("Satchel Paige Memorial Stadium"))))?original(lat,lon,label):Promise.resolve();},latestOnly);
    const next=page.getByRole('button',{name:'Next stop',exact:true});
    for(let i=2;i<=38;i++){await next.click();await page.getByText('Stop '+i+' of 58',{exact:false}).waitFor();}
    if(latestOnly){
      for(let i=39;i<=41;i++){await next.click();await page.getByText('Stop '+i+' of 58',{exact:false}).waitFor();}
    }else{
    await next.click();await page.getByText("Stop 39 of 58 · Cleveland Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/cleveland-park/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.049361050997))<1e-7&&Math.abs(w.lon-(-94.539991087502))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 40 of 58 · Blue Banks Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/blue-banks-park/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.038099749278))<1e-7&&Math.abs(w.lon-(-94.523342024471))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 41 of 58 · Satchel Paige Memorial Stadium",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/paige-satchel-stadium/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.033456876029))<1e-7&&Math.abs(w.lon-(-94.544528688491))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    }
    await next.click();await page.getByText("Stop 42 of 58 · Eastwood Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://data.kcmo.org/d/6mtg-8522");
    if(!latestOnly){await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.036086707641)<1e-7&&Math.abs(w.lon+94.509916463794)<1e-7;});await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});}
    await next.click();await page.getByText("Stop 43 of 58 · Santa Fe Trail Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/santa-fe-trail-park/");
    if(!latestOnly){await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.075917)<1e-7&&Math.abs(w.lon+94.515662)<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});}
    await next.click();await page.getByText("Stop 44 of 58 · Bales Lake",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/bales-lake/");
    if(!latestOnly){await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.080998)<1e-7&&Math.abs(w.lon+94.515418)<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});}
    for(const [i,name,lat,lon,url] of [[45,'Palmer Park',39.02670623929005,-94.49531331267232,'https://kcparks.org/places/palmer-park/'],[46,'Skiles Park',39.03608139307728,-94.48867121668583,'https://kcparks.org/places/skiles-park/']]){
      await next.click();await page.getByText('Stop '+i+' of 58 · '+name,{exact:false}).waitFor();
      assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),url);
      await page.waitForFunction(([lat,lon])=>{const w=KC3D.third.where();return Math.abs(w.lat-lat)<1e-7&&Math.abs(w.lon-lon)<1e-7;},[lat,lon]);
      await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    }
    for(const [j,p] of [...civic44.newStops,...civic45.newStops,...civic46.newStops,...civic48.newStops].entries()){
      await next.click();await page.getByText('Stop '+(47+j)+' of 58 · '+p.name,{exact:false}).waitFor();
      assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),p.source);
      await page.waitForFunction(([lat,lon])=>{const w=KC3D.third.where();return Math.abs(w.lat-lat)<1e-7&&Math.abs(w.lon-lon)<1e-7;},[p.lat,p.lon]);
      await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    }
    assert.ok(await next.isDisabled());assert.deepEqual(errors,[]);
    await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'-bales-lake.png'});
    console.log((mobile?'Mobile':'Desktop')+' focused civic v68: 412 links, prior and current search targets, 58 tour labels, '+(latestOnly?'fourteen actual map jumps':'twenty actual map jumps')+' and terrain fixtures PASS');
    await ctx.close();continue;
  }
  await dialog.locator('img').first().evaluate(i=>i.decode());
  assert.match(await dialog.innerText(),/Simulated map position: 39\.07700, -94\.55220/);
  assert.equal(await dialog.locator('.civic-links li').count(),412);
  for (const [name,url] of [["Cleveland Park", "https://kcparks.org/places/cleveland-park/"], ["Blue Banks Park", "https://kcparks.org/places/blue-banks-park/"], ["Satchel Paige Memorial Stadium", "https://kcparks.org/places/paige-satchel-stadium/"], ["MARC Destination Safe", "https://marc.org/transportation/transportation-programs/destination-safe"], ["USA.gov state emergency management agencies", "https://www.usa.gov/state-emergency-management"], ["USA.gov state health departments", "https://www.usa.gov/state-health/"], ["USA.gov state social service agencies", "https://www.usa.gov/state-social-services"],["Blues Park", "https://kcparks.org/places/blues-park/"], ["Blues Park playground", "https://kcparks.org/places/blues-park-playground/"], ["MARC regional housing partnership", "https://marc.org/economy-housing/housing"], ["Seven Oaks Park tennis courts", "https://kcparks.org/places/seven-oaks-park-tennis-courts/"], ["MARC interactive data tools", "https://marc.org/data-maps/data-tools-and-interactive-maps"], ["MARC Population Explorer", "https://data.marc.org/populationexplorer/"], ["KC Water wastewater", "https://www.kcwater.us/about-us/wastewater/"], ["KC Water stormwater", "https://www.kcwater.us/about-us/stormwater/"], ["RecycleSpot · MARC", "https://recyclespot.org/"], ["MARC household hazardous waste", "https://marc.org/environment/recycling-and-solid-waste/household-hazardous-waste"], ["KC Water quality reports", "https://www.kcwater.us/about-us/reports/"], ["MARC Emergency Preparedness", "https://marc.org/safety-security/emergency-services-and-homeland-security/emergency-preparedness"], ["MARC Regional Hazard Mitigation Plan", "https://marc.org/safety-security/emergency-services-plans/hazard-mitigation-plan"], ["MARC 2026 Regional Trails and Bikeways Map", "https://marc.org/regional-trails-bikeways-map"], ["Improve I-70 Kansas City", "https://www.modot.org/projects/improvei70kc"], ["MARC Smart Moves KC transit planning", "https://marc.org/transportation/transportation-plans-and-studies/smart-moves"], ["MARC food access", "https://marc.org/aging-health/food-access"], ["Missouri community mental health centers", "https://dmh.mo.gov/behavioral-health/treatment-services/locating-services-treatment/community-mental-health-centers"]]) {
    await dialog.getByRole('searchbox').fill(name);
    const link=dialog.getByRole('link',{name,exact:true});
    assert.equal(await link.getAttribute('href'),url);
  }
  await dialog.getByText('City open-data source terms',{exact:true}).click();assert.equal(await dialog.getByRole('link',{name:'KCMO Open Data terms of use'}).getAttribute('href'),'https://data.kcmo.org/terms');await dialog.getByText('City open-data source terms',{exact:true}).click();
  await dialog.getByRole('searchbox').fill('Bluford');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('MARC');assert.equal(await dialog.locator('.civic-links li').count(),22);await dialog.getByRole('searchbox').fill('GTFS');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('DSS office finder');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Black Archives');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('RideKC Freedom');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Gregg/Klice');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('animal');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Harvesters');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('GeoSTRAT');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Prospect Plaza');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Spring Valley Park');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('veterans service');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Lykins Square');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('RideKC service alerts');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('HRSA');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Dunbar Park');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Missouri WIC');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('FCC broadband map');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Chelsea Park');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('Indiana Park');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('EPA EnviroAtlas');assert.equal(await dialog.locator('.civic-links li').count(),1);await dialog.getByRole('searchbox').fill('vocational rehabilitation');assert.equal(await dialog.locator('.civic-links li').count(),1);
  for(const [query,url] of [['KC Water financial assistance','https://www.kcwater.us/customer-support/financial-assistance-resources/'],['EPA environmental maps','https://www.epa.gov/enviro/maps-visualizations'],['Ashland Square Park','https://kcparks.org/places/ashland-square/'],['Missouri SNAP','https://dss.mo.gov/food-assistance/apply-for-snap'],['Kansas City Housing Authority','https://www.hakc.org/portfolio/how-to-apply-for-public-housing/'],['Kansas City legislation search','https://clerk.kcmo.gov/Legislation.aspx'],['Jackson County assessment mapping','https://www.jacksongov.org/Government/Departments/Assessment/Assessment-Mapping'],['Census Kansas City QuickFacts','https://www.census.gov/quickfacts/kansascitycitymissouri']]){
    await dialog.getByRole('searchbox').fill(query);assert.equal(await dialog.locator('.civic-links li').count(),1);assert.equal(await dialog.locator('.civic-links li a').getAttribute('href'),url);
  }
  await dialog.getByRole('searchbox').fill('');
  await dialog.getByRole('button',{name:'NASA night lights'}).click();await dialog.locator('img').first().evaluate(i=>i.decode());assert.match(await dialog.locator('img').first().getAttribute('src'),/night-8-60-97/);
  await dialog.getByRole('button',{name:'Weather radar overlay'}).click();await dialog.getByText(/base reflectivity retrieved/).waitFor();assert.equal(calls.length,1);assert.ok(await dialog.locator('.civic-map img').nth(1).isVisible());
  await dialog.evaluate(d=>d.scrollTop=0);
  const closeBox=await dialog.getByRole('button',{name:'Close',exact:true}).boundingBox(),reliefBox=await dialog.getByRole('button',{name:'NASA relief',exact:true}).boundingBox();assert.ok(closeBox.y+closeBox.height<=reliefBox.y);
  await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'-menu.png'});
  await dialog.getByRole('button',{name:'Weather radar overlay'}).click();radarFails=true;
  await dialog.getByRole('button',{name:'Weather radar overlay'}).click();await dialog.getByText(/Radar unavailable/).waitFor();assert.equal(calls.length,2);
  const before=await page.evaluate(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z));
  await dialog.getByRole('button',{name:'NASA texture on 3D ground'}).click();await dialog.getByRole('button',{name:'Close',exact:true}).click();
  await page.waitForFunction(()=>[...KC3D.city.live.values()].some(e=>e.tile.ground?.userData.nasa&&e.tile.ground.material.map===e.tile.ground.userData.nasa),null,{timeout:30000});
  assert.equal(await page.evaluate(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)),before);
  await page.locator('#paraglider-btn').click();await page.waitForFunction(()=>KC3D.cam.mode==='ride'&&KC3D.tour.mode==='glide'&&KC3D.tour.wing.visible);
  const p=await page.evaluate(()=>({...KC3D.tour.air}));await page.waitForFunction(q=>Math.hypot(KC3D.tour.air.x-q.x,KC3D.tour.air.z-q.z)>1,p,{timeout:20000});
  await page.locator('#paraglider-btn').click();await page.waitForFunction(()=>KC3D.cam.mode==='walk'&&!KC3D.tour.mode);
  await page.locator('#third-btn').click();await page.getByRole('button',{name:'Start district tour'}).click();await page.getByText('Stop 1 of 58',{exact:false}).waitFor();assert.ok(await page.locator('#third').isVisible());
  // Walk the real accessible tour controls. Stub only intervening travel to avoid loading seven unrelated tile rings,
  // leaving the new public map stop on the actual disposable local go() path.
  await page.evaluate(()=>{const p=KC3D.third,original=p.go;p.go=(lat,lon,label)=>(label.startsWith("Linwood Green Park")||label.startsWith("Oak Park")||label.startsWith("Goin’ to Kansas City Plaza")||label.startsWith("Manheim Green Park")||label.startsWith("Raytown Road Athletic Field")||label.startsWith("Margaret Kemp Park")||label.startsWith("Sanford Brown Plaza")||label.startsWith("West Rock Creek Park")||label.startsWith("Freeway Park")||label.startsWith('Fairview Park')||label.startsWith('Cypress Park')||label.startsWith('Independence Plaza')||label.startsWith('Palmer Park')||label.startsWith('Skiles Park')||label.startsWith('Gregg/Klice')||label.startsWith('Prospect Plaza Park')||label.startsWith('Spring Valley Park')||label.startsWith('Lykins Square')||label.startsWith('Dunbar Park')||label.startsWith('Yvonne Starks Wilson Park')||label.startsWith('Central Park')||label.startsWith('Montgall Park')||label.startsWith('Harmony Park')||label.startsWith('Chelsea Park')||label.startsWith('Indiana Park')||label.startsWith('Ashland Square Park')||label.startsWith('Nelson C. Crews Square')||label.startsWith('The Grove Park')||label.startsWith('Van Brunt Park')||label.startsWith('9th & Van Brunt Athletic Fields')||label.startsWith('Mary Williams-Neal Community Center')||label.startsWith('Blue Valley Recreation Center Park Football Field')||label.startsWith('Maple Park')||label.startsWith('Concourse Park')||label.startsWith('Vineyard Park')||label.startsWith('Troost Park')||label.startsWith('Seven Oaks tennis courts')||label.startsWith('Blues Park')||label.startsWith("Cleveland Park")||label.startsWith("Blue Banks Park")||label.startsWith("Satchel Paige Memorial Stadium")||label.startsWith("Eastwood Park")||label.startsWith("Bales Lake")||label.startsWith("Santa Fe Trail Park"))?original(lat,lon,label):Promise.resolve();});
  const next=page.getByRole('button',{name:'Next stop',exact:true});
  for(let i=2;i<=5;i++){await next.click();await page.getByText('Stop '+i+' of 58',{exact:false}).waitFor();}
  await page.getByText(/Stop 5 of 58 · Prospect Plaza Park/).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/prospect-plaza-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.100584083407)<1e-7&&Math.abs(w.lon+94.551399803235)<1e-7&&location.search.includes('39.10058');});
  for(let i=6;i<=9;i++){await next.click();await page.getByText('Stop '+i+' of 58',{exact:false}).waitFor();}
  await page.getByText(/Stop 9 of 58 · Gregg\/Klice/).waitFor();
  const osm=page.getByRole('link',{name:'© OpenStreetMap contributors'});
  assert.equal(await osm.getAttribute('href'),'https://www.openstreetmap.org/copyright');
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/greggklice-community-center/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.09204920136377)<1e-7&&Math.abs(w.lon+94.56330040059264)<1e-7&&location.search.includes('39.09205');});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null&&!document.querySelector('#say').textContent.startsWith('Loading'),null,{timeout:40000});
  await osm.scrollIntoViewIfNeeded();assert.ok(await osm.isVisible());
  // Reproduce the cramped viewport case with the live radio panel occupying
  // the same pixels as a district link. Both overlays remain mounted; the foreground
  // district controls must receive pointer hits, not the radio underneath.
  if(mobile){
    const hit=await osm.evaluate(link=>{
      const radio=document.querySelector('.sx8');if(!radio)throw Error('radio not mounted');
      const old=radio.getAttribute('style'),q=link.getBoundingClientRect(),x=(q.left+q.right)/2,y=(q.top+q.bottom)/2;
      try{
        radio.style.setProperty('position','fixed','important');radio.style.setProperty('transition','none','important');radio.style.setProperty('translate','none','important');radio.style.setProperty('width','120px','important');radio.style.setProperty('height','120px','important');radio.style.setProperty('left',Math.max(0,x-30)+'px','important');
        radio.style.setProperty('top',Math.max(0,y-30)+'px','important');
        radio.style.setProperty('right','auto','important');radio.style.setProperty('bottom','auto','important');
        radio.style.setProperty('transform','none','important');
        const target=document.elementFromPoint(x,y),r=radio.getBoundingClientRect();
        return {covered:x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom,hit:link.contains(target),target:target?.className||target?.tagName,point:[x,y],radioRect:[r.left,r.top,r.right,r.bottom]};
      }finally{if(old===null)radio.removeAttribute('style');else radio.setAttribute('style',old);}
    });
    assert.ok(hit.covered,'exercise overlapping radio and district '+JSON.stringify(hit));assert.ok(hit.hit,'district link obstructed by '+hit.target);
  }
  // Verify actual current foreground link and navigation hit targets, without
  // following external URLs or triggering any production action.
  for(const control of [osm,next]){
    await control.scrollIntoViewIfNeeded();
    assert.ok(await control.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));}),'district control obstructed');
  }

  await page.screenshot({path:out+'/'+(mobile?'mobile':'desktop')+'-gregg-klice.png'});
  await next.click();await page.getByText('Stop 10 of 58',{exact:false}).waitFor();assert.ok(!(await osm.isVisible()));
  for(let i=11;i<=17;i++){await next.click();await page.getByText('Stop '+i+' of 58',{exact:false}).waitFor();}
  await page.getByText(/Stop 17 of 58 · Lykins Square/).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/lykins-dr-johnstone-square/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.103860143981)<1e-7&&Math.abs(w.lon+94.53395957949)<1e-7&&location.search.includes('39.10386');});
  await next.click();await page.getByText(/Stop 18 of 58 · Spring Valley Park/).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/spring-valley-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.073696579751)<1e-7&&Math.abs(w.lon+94.557849946879)<1e-7&&location.search.includes('39.07370');});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText(/Stop 19 of 58 · Dunbar Park/).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/dunbar-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.059886593632)<1e-7&&Math.abs(w.lon+94.51942636289)<1e-7;});
  await next.click();await page.getByText(/Stop 20 of 58 · Yvonne Starks Wilson Park/).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/starks-wilson-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.062792749731)<1e-7&&Math.abs(w.lon+94.516546991661)<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 21 of 58 · Central Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/central-park-2-2/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.069495600637))<1e-7&&Math.abs(w.lon-(-94.5434740128))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 22 of 58 · Montgall Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/montgall-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.086418875474))<1e-7&&Math.abs(w.lon-(-94.545751475438))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 23 of 58 · Harmony Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/harmony-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.101240481297))<1e-7&&Math.abs(w.lon-(-94.546889640888))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 24 of 58 · Chelsea Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/chelsea-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.078001940618))<1e-7&&Math.abs(w.lon-(-94.526677941267))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 25 of 58 · Indiana Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/indiana-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.080460486927)<1e-7&&Math.abs(w.lon-(-94.543005680652))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 26 of 58 · Ashland Square Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/ashland-square/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.085337554247))<1e-7&&Math.abs(w.lon-(-94.529552160309))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 27 of 58 · Nelson C. Crews Square',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/crews-nelson-c-square/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.07915229881))<1e-7&&Math.abs(w.lon-(-94.561536416834))<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();await page.getByText('Stop 28 of 58 · The Grove Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/the-grove-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.094494301509954)<1e-7&&Math.abs(w.lon+94.54713627464956)<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 29 of 58 · Van Brunt Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/van-brunt-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.092334)<1e-7&&Math.abs(w.lon+94.52347)<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 30 of 58 · 9th & Van Brunt Athletic Fields',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/9th-van-brunt-athletic-fields/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.101383)<1e-7&&Math.abs(w.lon+94.525977)<1e-7;});
  await page.waitForFunction(()=>!document.querySelector('.th-tour button').disabled&&KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 31 of 58 · Mary Williams-Neal Community Center',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/williams-neal-community-center/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.037831)<1e-7&&Math.abs(w.lon+94.540664)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 32 of 58 · Blue Valley Recreation Center Park Football Field',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/blue-valley-recreation-center-park-football-field/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.089675551543)<1e-7&&Math.abs(w.lon+94.512598611126)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 33 of 58 · Maple Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/maple-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.109281796954)<1e-7&&Math.abs(w.lon+94.559307453584)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 34 of 58 · Concourse Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/the-concourse/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.112363197659)<1e-7&&Math.abs(w.lon+94.544397669941)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 35 of 58 · Vineyard Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/vineyard-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.049665)<1e-7&&Math.abs(w.lon+94.529053)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 36 of 58 · Troost Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/troost-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.070344)<1e-7&&Math.abs(w.lon+94.566733)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 37 of 58 · Seven Oaks tennis courts',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/seven-oaks-park-tennis-courts/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.057583678534)<1e-7&&Math.abs(w.lon+94.534937604652)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  await next.click();
  await page.getByText('Stop 38 of 58 · Blues Park',{exact:false}).waitFor();
  assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),'https://kcparks.org/places/blues-park/');
  await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.088188443627)<1e-7&&Math.abs(w.lon+94.554174685089)<1e-7;});
  await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 39 of 58 · Cleveland Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/cleveland-park/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.049361050997))<1e-7&&Math.abs(w.lon-(-94.539991087502))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 40 of 58 · Blue Banks Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/blue-banks-park/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.038099749278))<1e-7&&Math.abs(w.lon-(-94.523342024471))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 41 of 58 · Satchel Paige Memorial Stadium",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/paige-satchel-stadium/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-(39.033456876029))<1e-7&&Math.abs(w.lon-(-94.544528688491))<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 42 of 58 · Eastwood Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://data.kcmo.org/d/6mtg-8522");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.036086707641)<1e-7&&Math.abs(w.lon+94.509916463794)<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 43 of 58 · Santa Fe Trail Park",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/santa-fe-trail-park/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.075917)<1e-7&&Math.abs(w.lon+94.515662)<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    await next.click();await page.getByText("Stop 44 of 58 · Bales Lake",{exact:false}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),"https://kcparks.org/places/bales-lake/");
    await page.waitForFunction(()=>{const w=KC3D.third.where();return Math.abs(w.lat-39.080998)<1e-7&&Math.abs(w.lon+94.515418)<1e-7;});
    await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
  for(const [i,name,lat,lon,url] of [[45,'Palmer Park',39.02670623929005,-94.49531331267232,'https://kcparks.org/places/palmer-park/'],[46,'Skiles Park',39.03608139307728,-94.48867121668583,'https://kcparks.org/places/skiles-park/']]){
      await next.click();await page.getByText('Stop '+i+' of 58 · '+name,{exact:false}).waitFor();
      assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),url);
      await page.waitForFunction(([lat,lon])=>{const w=KC3D.third.where();return Math.abs(w.lat-lat)<1e-7&&Math.abs(w.lon-lon)<1e-7;},[lat,lon]);
      await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    }
    for(const [j,p] of [...civic44.newStops,...civic45.newStops,...civic46.newStops,...civic48.newStops].entries()){
      await next.click();await page.getByText('Stop '+(47+j)+' of 58 · '+p.name,{exact:false}).waitFor();
      assert.equal(await page.getByRole('link',{name:'Official stop information'}).getAttribute('href'),p.source);
      await page.waitForFunction(([lat,lon])=>{const w=KC3D.third.where();return Math.abs(w.lat-lat)<1e-7&&Math.abs(w.lon-lon)<1e-7;},[p.lat,p.lon]);
      await page.waitForFunction(()=>KC3D.ground(KC3D.cam.x,KC3D.cam.z)!==null,null,{timeout:40000});
    }
    assert.ok(await next.isDisabled());

  assert.deepEqual(errors,[]);console.log((mobile?'Mobile':'Desktop')+' civic catalog, historical raster, radar success/error fixture, NASA ground, paraglider movement, district tour PASS');await ctx.close();
 }
}finally{await browser.close();server.closeAllConnections?.();await new Promise(r=>server.close(r));}
