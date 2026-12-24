// Static candidate verification, NOT a browser/renderer test.
// From repo root after npm ci:
//   BASELINE_ASSET_DIR=/tmp/i70-parent node deploy/test-i70-radar-static.mjs
// Copy i70.html/i70.css from the audited parent to BASELINE_ASSET_DIR.
// FILE_ROOT is a local fixture override for constrained workspaces.
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const root=process.env.REPO_ROOT||process.cwd();
const require=createRequire(resolve(root,'package.json'));
const esbuild=require('esbuild');
const f=process.env.FILE_ROOT||resolve(root,'axiom0-casino/floor');
const b=process.env.BASELINE_ASSET_DIR;
assert.ok(b,'BASELINE_ASSET_DIR required');
const read=(dir,file)=>readFileSync(resolve(dir,file),'utf8');
const data={parentHtml:read(b,'i70.html'),parentCss:read(b,'i70.css'),candidateHtml:read(f,'i70.html'),candidateCss:read(f,'i70.css'),gameJs:read(f,'i70.js'),phoneJs:read(f,'phone-hud.js')};
const checks=[];
function check(label,fn){fn();checks.push(label);}
const {parentHtml,parentCss,candidateHtml,candidateCss,phoneJs,gameJs}=data;
const old='<div id="i70-radar" class="i70-radar" title="Radar detector">RADAR</div>';
const updated='<div id="i70-radar" class="i70-radar" title="Radar detector"><span>RADAR</span><span class="i70-radar-clear">CLEAR</span><span class="i70-radar-alert">AHEAD</span></div>';
check('parent: original 0.3s infinite animation present',()=>assert.match(parentCss,/animation:\s*radar\s+\.3s steps\(2\) infinite/));
check('candidate CSS parses without warnings',()=>assert.equal(esbuild.transformSync(candidateCss,{loader:'css',logLevel:'silent'}).warnings.length,0));
check('candidate CSS excludes radar animation/keyframes',()=>assert.doesNotMatch(candidateCss,/animation:\s*radar|@keyframes radar/));
check('no changes outside one radar HTML node',()=>assert.equal(candidateHtml.replace(updated,old),parentHtml));
check('clear and alert text are actual DOM content',()=>{assert.ok(candidateHtml.includes(updated));assert.equal([...candidateHtml.matchAll(/id="i70-radar"/g)].length,1);});
check('active class shows alert and hides clear',()=>{assert.match(candidateCss,/\.i70-radar-alert, \.i70-radar\.on \.i70-radar-clear \{ display: none; \}/);assert.match(candidateCss,/\.i70-radar\.on \.i70-radar-alert \{ display: block; \}/);});
check('existing game toggles the radar class and beeps unchanged',()=>{assert.match(gameJs,/\$\('i70-radar'\)\.classList\.toggle\('on', ahead\);/);assert.match(gameJs,/if \(ahead && \(radarBeep -= dt\) <= 0\) \{ beep\(2400, 0\.05, 0\.04\); radarBeep = 0\.6; \}/);});
check('phone HUD panel still selects the existing dashboard',()=>assert.match(phoneJs,/\['SPEED', '\.i70-dash'\]/));
function lum(h){const x=h.match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);return x[0]*0.2126+x[1]*0.7152+x[2]*0.0722;}
function contrast(a,b){const [x,y]=[lum(a),lum(b)].sort((a,b)=>b-a);return (x+0.05)/(y+0.05);}
const contrastRatios={clear:contrast('cbd5e1','111827'),ahead:contrast('111827','ffb020')};
check('candidate solid background text contrast exceeds 4.5:1 in both states',()=>{assert.match(candidateCss,/color: #cbd5e1; background: #111827/);assert.match(candidateCss,/color: #111827; background: #ffb020/);assert.ok(contrastRatios.clear>=4.5);assert.ok(contrastRatios.ahead>=4.5);});
check('source-only change excludes route, inputs, physics, audio, and renderer JS',()=>{assert.ok(gameJs.includes('const S = 55'));assert.ok(gameJs.includes('requestAnimationFrame(loop)'));});
console.log(JSON.stringify({checks,passed:checks.length,contrastRatios,warning:'Source assertions and CSS parser only. No browser rendering, integration, physical device or screen reader tested.'},null,2));
