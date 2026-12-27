import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
const origin=process.env.SIMULATOR_ORIGIN||'https://bluebackgaming.com';
const roster=JSON.parse(readFileSync('institute/SIMKIT-WORKFORCE.json','utf8')).workstreams.filter(e=>!['bodywork','consent','range','vault'].includes(e.id));
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1050,height:800}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let response=await page.goto(origin+'/simulation-lab/',{waitUntil:'domcontentloaded'});assert.equal(response.status(),200);
 assert.match(await page.title(),/Simulation Laboratory/);
 assert.equal(await page.locator('main section a[href^="/simulation-lab/"]').count(),23);
 for(const e of roster){
  errors.length=0;
  response=await page.goto(origin+e.route,{waitUntil:'load',timeout:30000});
  assert.equal(response.status(),200,e.id);
  assert.match(page.url(),/\/simulation-lab\//,e.id);
  assert.ok(await page.locator('h1').first().isVisible(),e.id);
  const track=new URL(e.route,origin).searchParams.get('track');
  if(track){await page.waitForFunction(t=>document.querySelector('#track')?.value===t&&document.querySelector('#title')?.textContent?.trim(),track,{timeout:15000});assert.equal(await page.locator('#track').inputValue(),track,e.id);}
  const p={aircraft:'aircraft',yard:'truck',atc:'atc'}[e.id];if(p){await page.waitForFunction(v=>document.querySelector('#platform')?.value===v&&document.querySelector('#module-title')?.textContent?.trim(),p,{timeout:15000});assert.equal(await page.locator('#platform').inputValue(),p,e.id);}
  assert.deepEqual(errors,[],e.id);
  console.log('LIVE PASS',e.id,page.url());
 }
 if(origin==='https://bluebackgaming.com'){
   await page.goto(origin+'/university-directory.html?simulator-release=2#labs');
   await page.waitForURL('**/simulation-lab/',{timeout:20000});assert.match(await page.title(),/Simulation Laboratory/);console.log('SCHOOL NAVIGATION PASS');
 }
}finally{await browser.close();}
