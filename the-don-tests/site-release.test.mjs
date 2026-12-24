import {test} from 'node:test';
import assert from 'node:assert/strict';
import {siteRedirect,siteAssetPath,sitePagePolicy,siteFrameOptions,assetType} from '../src/site-assets.ts';
test('THE DON route resolves exact HTML and preserves query; unrelated redirects remain',()=>{
 assert.equal(siteRedirect('/the-don/'),'/the-don/index.html');
 assert.equal(siteRedirect('/the-don','?quality=low'),'/the-don/index.html?quality=low');
 assert.equal(siteAssetPath('/the-don/index.html'),'/the-don/index.html');
 assert.equal(siteRedirect('/kc-3d'),'/casino-floor/kc-3d.html');
 assert.equal(assetType('/the-don/index.html','application/octet-stream'),'text/html; charset=utf-8');
});
test('THE DON game security scope allows only intentional same-origin cave and authorized video iframe',()=>{
 assert.match(sitePagePolicy('/the-don/index.html'),/frame-src 'self'/);
 assert.match(sitePagePolicy('/the-don/mobility.html'),/frame-ancestors 'self'/);
 assert.equal(siteFrameOptions('/the-don/mobility.html'),'SAMEORIGIN');
 assert.equal(siteFrameOptions('/the-don/index.html'),undefined);
 assert.equal(siteFrameOptions('/casino-floor/index.html'),undefined);
 assert.match(sitePagePolicy('/the-don/garden.html'),/frame-src https:\/\/www.youtube-nocookie.com/);
 assert.match(sitePagePolicy('/the-don/skyshield.html'),/frame-src 'none'/);
 assert.match(sitePagePolicy('/the-don/garden.html'),/connect-src 'self'/);
 assert.doesNotMatch(sitePagePolicy('/the-don/garden.html'),/unsafe-inline/);
});
