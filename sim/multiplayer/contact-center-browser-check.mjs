// Optional browser check. Requires Playwright and Chromium installed locally.
// Does not run in the focused dependency-free CI; use CHROMIUM_PATH if needed.
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
import {startContactCenter} from './contact-center-server.mjs';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const preview=await startContactCenter();
let browser;
try{
  browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true});
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(preview.launchUrl);await page.getByText('Connected to the local fictional city.').waitFor();
  await page.getByRole('button',{name:'Meet and introduce'}).first().click();
  await page.getByText('You met Maya Reed.').waitFor();
  await page.getByRole('button',{name:'In-game text',exact:true}).click();
  await page.getByText('In-game text · received').waitFor();
  await page.getByRole('button',{name:'In-game call',exact:true}).click();
  await page.getByRole('button',{name:'Accept in-game call'}).click();
  await page.getByText('In-game call · accepted').waitFor();
  await page.getByRole('button',{name:'SMS',exact:true}).click();
  await page.getByText('SMS · held provider unconfigured').waitFor();
  await page.getByRole('button',{name:'Request demo code'}).click();
  await page.getByText('Demo enrollment: verification required').waitFor();
  await page.locator('#code').fill('123456');await page.getByRole('button',{name:'Verify demo number'}).click();
  await page.getByText('Demo enrollment: verified').waitFor();
  await page.locator('.role-item').filter({hasText:'Library assistant'}).getByRole('button',{name:'Apply'}).click();
  await page.getByRole('button',{name:'Complete orientation'}).click();
  await page.getByRole('button',{name:'Start shift'}).click();
  await page.getByRole('button',{name:'Complete assigned task'}).click();
  await page.getByText('Library assistant practice badge').waitFor();
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  assert.deepEqual(errors,[]);
  console.log('Contact center browser checks passed. Audible voice is not tested.');
}finally{await browser?.close();await preview.close();}
