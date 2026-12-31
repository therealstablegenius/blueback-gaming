// Optional automated browser QA; uses story-kit test hooks to bypass manual movement and missing atlas services.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
let playwright;try{playwright=require('playwright');}catch{playwright=createRequire(new URL('../engine/axiom/package.json',import.meta.url))('playwright');}
const { chromium }=playwright;
import { createLevelZeroPreview } from './serve-level-zero.mjs';
import { readFileSync } from 'node:fs';
const { LESSONS } = await import('data:text/javascript;base64,' + readFileSync(new URL('../axiom0-casino/floor/level-zero-lessons.js',import.meta.url)).toString('base64'));
const launch=()=>chromium.launch({headless:true,executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=LESSONS.flatMap(l=>l.questions);
test('custom hero, nine scripted scenes and fights, incorrect answer retry, final record and ending', {timeout:240000},async()=>{
  const {server,url}=await createLevelZeroPreview();let browser;
  try{
    browser=await launch();const page=await browser.newPage({viewport:{width:1100,height:900},reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.goto(url);await page.waitForFunction(()=>window.misfits&&document.querySelector('#lz-preview canvas'));
    assert.equal(await page.locator('#lz-profile-name').textContent(),'Howard Rice');
    await page.selectOption('#lz-mode','custom');await page.fill('#lz-name','QA Guardian');await page.selectOption('#lz-role','sentinel');await page.selectOption('#lz-suit','forest');await page.click('#enter');
    await page.evaluate(()=>{const {g,eye}=window.misfits;g.fast=45;g.auto=true;setInterval(()=>{if(g.spots?.length){const s=g.spots[0];eye.x=s.x;eye.z=s.z;s.act();}else if(window.misfits.target&&g.mode?.walk&&!window.misfits.W.held){eye.x=window.misfits.target.x;eye.z=window.misfits.target.z;}},80);});
    let wrong=false;const fought=new Set(),deadline=Date.now()+210000;
    while(Date.now()<deadline){
      const s=await page.evaluate(()=>({chapter:window.misfits.g.chapter,ended:!document.querySelector('#end').hidden,talk:!document.querySelector('#talk').hidden,opts:[...document.querySelectorAll('#picks button')].map(b=>b.textContent),battle:!document.querySelector('#lz-battle').hidden,intent:document.querySelector('#lz-intent').textContent,won:!document.querySelector('#lz-continue').hidden}));
      if(s.ended)break;
      if(s.battle){assert.equal(await page.locator('#lz-combat-hero').textContent(),'QA Guardian');fought.add(s.chapter);if(s.won)await page.locator('#lz-continue').click();else {const action={Advance:'strike',Barrier:'focus',Surge:'guard'}[s.intent.split(' ')[0]];if(action)await page.locator('[data-action="'+action+'"]').click();}}
      else if(s.talk&&s.opts.length){let i=0;const q=checks.find(q=>q.options.every((v,j)=>v===s.opts[j]));if(q){i=q.correct;if(q.id==='1-1'&&!wrong){wrong=true;i=(i+1)%q.options.length;}}await page.locator('#picks button').nth(i).click();}
      await page.waitForTimeout(100);
    }
    assert.ok(await page.locator('#end').isVisible(),'final ending screen reached');const r=await page.evaluate(()=>JSON.parse(localStorage.getItem('level-zero.record.v2')));
    assert.equal(fought.size,9);assert.equal(r.completed.length,9);assert.equal(r.victories.length,9);assert.equal(Object.keys(r.answers).length,18);assert.ok(Object.values(r.answers).every(q=>q.mastered));assert.equal(r.answers['1-1'].attempts,2);assert.deepEqual(errors,[]);
  }finally{await browser?.close();await new Promise(ok=>server.close(ok));}
});
test('mobile-sized character builder is usable without horizontal overflow',{timeout:45000},async()=>{
  const {server,url}=await createLevelZeroPreview();let browser;
  try{browser=await launch();const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await p.waitForFunction(()=>window.misfits&&document.querySelector('#lz-preview canvas'));await p.selectOption('#lz-mode','custom');await p.fill('#lz-name','Mobile Guardian');await p.selectOption('#lz-role','investigator');await p.locator('#enter').scrollIntoViewIfNeeded();assert.ok(await p.locator('#enter').isVisible());const layout=await p.evaluate(()=>({doc:document.documentElement.scrollWidth,width:innerWidth,scroll:document.querySelector('#intro').scrollWidth,client:document.querySelector('#intro').clientWidth}));assert.ok(layout.doc<=layout.width+1&&layout.scroll<=layout.client+1);assert.deepEqual(errors,[]);}finally{await browser?.close();await new Promise(ok=>server.close(ok));}
});
