// Run after installing the repository's pinned three and esbuild packages.
import {build} from 'esbuild';
import {mkdirSync, readFileSync, writeFileSync, copyFileSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here,'../..');
const out = resolve(process.argv[2] || resolve(root,'dist/don-preview'));
const three = resolve(root,'node_modules/three');
const license = readFileSync(resolve(three,'LICENSE'),'utf8');
mkdirSync(out,{recursive:true});
const compile = async (entry,format) => (await build({
  absWorkingDir:root,preserveSymlinks:true,entryPoints:[resolve(here,entry)],bundle:true,write:false,format,target:'es2022',
  minify:format==='iife',legalComments:'inline',banner:{js:'/*!\n' + license + '\n*/'},
  plugins:[{name:'local-engine', setup(b) {
    b.onResolve({filter:/casino-floor\/three\.module\.js$/},()=>({path:resolve(three,'build/three.module.js')}));
    b.onResolve({filter:/casino-floor\/gltf\.js$/},()=>({path:resolve(here,'codecs.js')}));
  }}]
})).outputFiles[0].text;
const code = await compile('game.js','iife');
const html = readFileSync(resolve(here,'shell.html'),'utf8').replace('/*BUNDLE*/',()=>code);
if (html.match(/<\/script>/gi)?.length !== 1 || /<script[^>]*(src=|type="module")/i.test(html)) throw Error('Not a standalone build');
writeFileSync(resolve(out,'the-don-complete.html'),html);
writeFileSync(resolve(out,'DonWorldModules.js'),await compile('../../public/the-don/DonWorldModules.js','esm'));
for (const [dir,src,files] of [
  ['draco','draco/gltf',['draco_decoder.js','draco_decoder.wasm','draco_wasm_wrapper.js','../README.md']],
  ['basis','basis',['basis_transcoder.js','basis_transcoder.wasm','README.md']]
]) {
  mkdirSync(resolve(out,'codecs',dir),{recursive:true});
  for (const name of files) copyFileSync(resolve(three,'examples/jsm/libs',src,name),
    resolve(out,'codecs',dir,name.split('/').pop()));
}
