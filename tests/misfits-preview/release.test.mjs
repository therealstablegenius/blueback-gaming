import {test} from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { siteRedirect, sitePagePolicy } from '../../src/site-assets.ts';
test('both preview doors are unique and inside the existing Misfits Theatre New releases',()=>{
 const lobby=readFileSync('public/index.html','utf8');
 const section=lobby.slice(lobby.indexOf('<section id="misfits-theatre"'),lobby.indexOf('<section id="university"'));
 for(const id of ['hooligan-kc','what-the-mind-cannot']){
  assert.equal((section.match(new RegExp('href="/'+id+'"','g'))||[]).length,1);
  assert.equal(siteRedirect('/'+id),'/'+id+'/index.html');
  assert.equal(siteRedirect('/'+id+'/'),'/'+id+'/index.html');
  assert.ok(existsSync('public/'+id+'/index.html'));
  assert.ok(sitePagePolicy('/'+id+'/index.html').includes("frame-ancestors 'none'"));
 }
 for(const id of ['the-holler','hells-half-acre','the-gay-area','no-one-can-hear-you-scream','level-zero','genine','slaughterhouse9','the-don','mystery-reels','crossroads','slaughterhaus-8','alone','magic-girl-black','doobeflunkin','wicked-cricket','the-things-we-keep','keeper-of-the-rage','heavell','black-salt','black-salt-2','black-salt-3'])assert.ok(section.includes('href="/'+id+'"'), 'Existing title lost: '+id);
});
test('the exported Godot runtime and extracted Mind script are present and individually sized for hosting',()=>{
 for(const file of ['public/what-the-mind-cannot/game.js','public/what-the-mind-cannot/game.css','public/hooligan-kc/index.js','public/hooligan-kc/index.pck','public/hooligan-kc/build-info.json'])assert.ok(statSync(file).size>0,file);
 const h='public/hooligan-kc/';
 assert.ok(existsSync(h+'index.wasm')||existsSync(h+'index.wasm.gz'));
 if(existsSync(h+'index.wasm.gz'))assert.ok(existsSync(h+'wasm-loader.js'));
 for(const dir of [h,'public/what-the-mind-cannot/']) for(const f of readdirSync(dir))assert.ok(statSync(dir+f).size<25*1024*1024,f);
 assert.ok(!sitePagePolicy('/hooligan-kc/index.html').includes("'unsafe-eval'"));
 assert.ok(sitePagePolicy('/hooligan-kc/index.html').includes("'wasm-unsafe-eval'"));
 for(const dir of [h,'public/what-the-mind-cannot/']){
  const html=readFileSync(dir+'index.html','utf8');
  assert.ok(!/<script\b(?![^>]*\bsrc\s*=)[^>]*>\s*[^<\s]/i.test(html),'Unexpected inline executable script');
 }
});

test('versioned 3D previews preserve legacy routes and use manifest-verified local assets',async()=>{
 const {createHash}=await import('node:crypto');
 const manifest=JSON.parse(readFileSync('docs/misfits-3d-preview-release.json','utf8'));
 const lobby=readFileSync('public/index.html','utf8');
 for(const slug of ['hooligan-kc-3d','what-the-mind-cannot-3d']){
  assert.equal(siteRedirect('/'+slug),'/'+slug+'/index.html');
  assert.equal(siteRedirect('/'+slug+'/'),'/'+slug+'/index.html');
  assert.equal((lobby.match(new RegExp('href="/'+slug+'"','g'))||[]).length,1);
  assert.ok(sitePagePolicy('/'+slug+'/index.html').includes("frame-ancestors 'none'"));
  const html=readFileSync('public/'+slug+'/index.html','utf8');
  assert.ok(html.includes('This site provides applications using data'));
  assert.ok(!/<script\b(?![^>]*\bsrc\s*=)[^>]*>\s*[^<\s]/i.test(html));
 }
 assert.ok(sitePagePolicy('/hooligan-kc-3d/index.html').includes("'wasm-unsafe-eval'"));
 assert.ok(!readFileSync('public/what-the-mind-cannot-3d/src/game.mjs','utf8').includes('__WTMC_QA__'));
 for(const [path,digest] of Object.entries(manifest.assets)){
  assert.ok(path.startsWith('public/hooligan-kc-3d/')||path.startsWith('public/what-the-mind-cannot-3d/'));
  const b=readFileSync(path); assert.ok(b.length<25*1024*1024,path);
  assert.equal(createHash('sha256').update(b).digest('hex'),digest,path);
 }
 assert.ok(Object.keys(manifest.assets).length>=60);
});

test('Number One Fan lobby door uses the existing explicit nested game page',()=>{
 const lobby=readFileSync('public/index.html','utf8');
 const section=lobby.slice(lobby.indexOf('<section id="misfits-theatre"'),lobby.indexOf('<section id="university"'));
 const cards=[...section.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>\s*<b>NEW<\/b><strong>Number One Fan<\/strong>/g)];
 assert.equal(cards.length,1,'one existing Number One Fan door');
 const href=cards[0][1];
 const resolved=siteRedirect(href)||href;
 assert.equal(resolved,'/misfits/number-one-fan/index.html','door must resolve to an explicit published page');
 assert.ok(existsSync('public'+resolved),'target HTML exists in source');
});
