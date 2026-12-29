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
