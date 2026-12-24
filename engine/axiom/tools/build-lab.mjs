/** Bundles the lab (WebGPU build of three) and dist/axiom.webgl.js, which plugs into the games' existing three.module.js. */
import { build } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), three = join(root, 'node_modules/three'), dist = join(root, 'dist');
mkdirSync(join(dist, 'basis'), { recursive: true });
const webgpu = { name: 'three-webgpu', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: join(three, 'build/three.webgpu.js') })); } };
const common = { bundle: true, minify: true, format: 'esm', target: 'es2022', logLevel: 'warning', legalComments: 'none' };
await build({ ...common, entryPoints: [join(root, 'lab/lab.js')], outfile: join(dist, 'lab.js'), plugins: [webgpu] });
await build({ ...common, entryPoints: [join(root, 'src/index.js')], outfile: join(dist, 'axiom.webgl.js'), plugins: [{ name: 'shared-three', setup(b) { b.onResolve({ filter: /^three$/ }, () => ({ path: './three.module.js', external: true })); } }], logOverride: { 'import-is-undefined': 'silent' } });
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) cpSync(join(three, 'examples/jsm/libs/basis', f), join(dist, 'basis', f));
writeFileSync(join(dist, 'index.html'), readFileSync(join(root, 'lab/index.html')));
console.log('Built', dist);
