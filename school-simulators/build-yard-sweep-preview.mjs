// Reserve-only local build; never used by a deployment workflow.
import './build.mjs';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
const out='dist-school-preview/casino-floor';
for(const name of ['yard-clearance.html','yard-clearance.css','yard-clearance.js','yard-clearance-core.js','yard-sweep-core.js'])copyFileSync('axiom0-casino/floor/'+name,out+'/'+name);
const menu=out+'/index.html',source=readFileSync(menu,'utf8');
writeFileSync(menu,source.replace('<footer>','<section><h2>Reserve preview</h2><div class="grid"><a class="card" href="/simulation-lab/yard-clearance.html">Triple-bottom swept-clearance lab</a></div></section><footer>'));
console.log('Local reserve yard preview only; standard school directories unchanged.');
