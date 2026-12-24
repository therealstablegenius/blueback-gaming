// The build must refuse code that cannot load, and must not complain about code that can. See check-modules.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {BUNDLED, checkModules, refuseBrokenBuild} from './check-modules.mjs';

const CORE = `export const EYE = 1.7;\nexport function rayAABB(a, b) {\n  return a < b;\n}\nexport class Core { run() { return EYE; } }\n`;
/** Writes the files to a new folder, hands it to use(), and removes it. */
function folder(t, files) {
  const dir = mkdtempSync(join(tmpdir(), 'check-modules-')); t.after(() => rmSync(dir, {recursive: true, force: true}));
  for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), {recursive: true}); writeFileSync(join(dir, f), text); }
  return dir;
}
const faults = (t, files, ...rest) => checkModules(folder(t, files), ...rest).faults;
const only = (list, ...parts) => { assert.equal(list.length, 1, list.join('\n')); for (const p of parts) assert.ok(list[0].includes(p), `${p} in: ${list[0]}`); };

test('a stub with no code is refused, whatever form it takes', (t) => {
  for (const stub of ['PLACEHOLDER_WILL_REPLACE', 'PLACEHOLDER_WILL_REPLACE\n', '', '\n', '// to do', '/* soon */;', "'use strict';", '"PLACEHOLDER"', 'export {};'])
    only(faults(t, {'core.js': stub, 'game.js': "import {EYE} from './core.js'; console.log(EYE);"}), 'core.js: no code');
  only(faults(t, {'core.js': 'PLACEHOLDER WILL REPLACE'}), 'core.js: syntax error');
});
test('a stub is refused even when the build has put other code in front of it', (t) => {
  only(faults(t, {'floor.js': '// Build 123\nwindow.Clips={"a":"b"};\nPLACEHOLDER_WILL_REPLACE'}), 'floor.js', 'PLACEHOLDER_WILL_REPLACE');
});
test('syntax errors and cut-off files are refused, with the place', (t) => {
  only(faults(t, {'a.js': 'export const x = ;'}), 'a.js: syntax error', '(1:17)');
  only(faults(t, {'core.js': CORE.slice(0, CORE.indexOf('return a')), 'game.js': "import {EYE, Core} from './core.js'; new Core(EYE);"}), 'core.js: syntax error');
  only(faults(t, {'a.js': 'export {gone};'}), 'a.js', 'gone');
});
test('a file cut off between two functions still parses, so the missing names give it away', (t) => {
  only(faults(t, {'core.js': CORE.slice(0, CORE.indexOf('export class')), 'game.js': "import {EYE, Core} from './core.js'; new Core(EYE);"}), 'game.js', 'imports Core', './core.js');
});
test('an import of a file that is not in the build is refused', (t) => {
  for (const code of ["import {a} from './gone.js'; a();", "import './gone.js';", "import * as g from './gone.js'; g.a();", "export * from './gone.js';", "export {a} from './gone.js';", "async function f() { if (1) return (await import('./gone.js')).a; } f();"])
    only(faults(t, {'game.js': code}), 'game.js', './gone.js', 'not in the build');
  only(faults(t, {'sub/a.js': "import '../three.js';", 'sub/three.js': 'run();'}), 'sub/a.js', '../three.js');
  only(faults(t, {'a.js': "import * as T from 'three'; T.go();"}), '"three"', 'browser cannot find');
  assert.deepEqual(faults(t, {'a.js': "import * as T from 'three'; T.go();"}, ['.'], {browser: false}), []);
});
test('an import of a name the file does not export is refused, however it is written', (t) => {
  const f = (code) => faults(t, {'core.js': CORE, 'all.js': "export * from './core.js';", 'game.js': code});
  only(f("import {EYE, gone} from './core.js'; gone(EYE);"), 'game.js', 'gone', './core.js');
  only(f("import {gone as EYE} from './core.js'; EYE();"), 'imports gone');
  only(f("import core from './core.js'; core();"), 'imports default');
  only(f("export {gone as here} from './core.js';"), 'imports gone');
  only(f("import {gone} from './all.js'; gone();"), 'imports gone', './all.js');
  only(f('import{EYE as a,gone as b}from"./core.js";a(b);'), 'imports gone');
  only(f("import {\n  EYE, // the eye\n  /* and */ gone,\n} from './core.js?v=2';\ngone(EYE);"), 'imports gone');
});
test('export * does not pass on a default, and circles of export * end', (t) => {
  only(faults(t, {'a.js': 'export default 1;', 'all.js': "export * from './a.js';", 'g.js': "import x from './all.js'; x();"}), 'imports default');
  only(faults(t, {'a.js': "export * from './b.js';", 'b.js': "export * from './a.js'; export const y = 1;", 'g.js': "import {x, y} from './a.js'; x(y);"}), 'imports x');
});
test('every fault is listed, and a broken file is not also blamed for its names', (t) => {
  const list = faults(t, {'core.js': 'export const EYE = {', 'g.js': "import {EYE, Core} from './core.js'; import './gone.js'; EYE(Core);", 'h.js': 'STUB'});
  assert.equal(list.length, 3, list.join('\n'));
});
test('code that loads passes', (t) => {
  const r = checkModules(folder(t, {
    'core.js': CORE + 'export default class {}\nconst q = 1, z = 2; export {q as renamed, z as "a name"};\nexport const {m, n: [o, ...p], ...rest} = {n: []}, [s = 1] = [];\nexport async function* gen() {}\nexport let later;',
    'all.js': "export * from './core.js'; export * as core from './core.js'; export {default as Main, EYE as eye} from './core.js';",
    'side.js': "'use strict';\nwindow.ready = true;",
    'data.js': 'export default "data:," +\n' + "'A'+\n".repeat(20000) + "'B';",
    'min.js': 'import{EYE as a,rayAABB as b}from"./core.js";import*as c from"./all.js";import d,{renamed as e}from"./core.js";import f,*as g from"./core.js";import"./side.js";a(b,c,d,e,f,g);export{a as default};',
    'game.js': `import Core, {EYE, rayAABB as ray, renamed, m, o, p, rest, s, gen, later, "a name" as named} from './core.js?v=1#x';
import {core, Main, eye, rayAABB} from './all.js'; import './side.js'; import '/side.js'; import min from './min.js'; import data from './data.js';
// import {gone} from './gone.js';
/* import './gone.js'; export {gone} from './core.js' */
const text = "import {gone} from './core.js';", t2 = \`
import './gone.js';
\`, re = /import '.\\/gone.js'/;
export const open = () => import('./sub/deep.js').catch(() => import(text)); const url = import.meta.url;
const far = () => import('https://example.com/x.js');
await open();`,
    'sub/deep.js': "import {EYE} from '../core.js'; import {EYE as two} from '/core.js'; console.log(EYE, two);",
    'classic.js': 'var delete_ = 010; with (Math) { max(1, 2); }',
    'notes.txt': 'PLACEHOLDER', 'pack.json': '{}',
  }));
  assert.deepEqual(r.faults, []); assert.equal(r.files, 8);
});
test('a long file of joined strings is still refused when it is cut off', (t) => {
  only(faults(t, {'photo.js': "export default 'x' +\n" + "'A'+\n".repeat(20000) + "'B"}), 'photo.js: syntax error');
  only(faults(t, {'photo.js': "export default 'x' +\n" + "'A'+\n".repeat(20000)}), 'photo.js: syntax error');
});
test('a script that is not a valid module cannot be imported', (t) => {
  only(faults(t, {'old.js': 'with (Math) max(1);', 'g.js': "import './old.js';"}), 'g.js', './old.js', 'not valid as a module');
});
test('a refused build is deleted; a good one is left alone; bundled sources count too', (t) => {
  const good = folder(t, {'dist/a.js': 'run();', 'src/table.js': "import {x} from './engine.js'; import * as T from 'three'; T.go(x);", 'src/engine.js': 'export const x = 1;'});
  refuseBrokenBuild(good, join(good, 'dist'), ['src']); assert.ok(existsSync(join(good, 'dist/a.js')));
  const bad = folder(t, {'dist/a.js': 'STUB', 'dist/index.html': 'x', 'src/a.js': 'run();'});
  assert.throws(() => refuseBrokenBuild(bad, join(bad, 'dist'), ['src']), /a\.js: no code/); assert.ok(!existsSync(join(bad, 'dist'))); assert.ok(existsSync(join(bad, 'src/a.js')));
  writeFileSync(join(good, 'src/engine.js'), 'STUB');
  assert.throws(() => refuseBrokenBuild(good, join(good, 'dist'), ['src']), /source src\/engine\.js: no code/); assert.ok(!existsSync(join(good, 'dist')));
});
test('the build runs the check last, and the sources it bundles are all sound', () => {
  const build = readFileSync(new URL('./build-casino.mjs', import.meta.url), 'utf8');
  assert.match(build, /stamp\(repo,out\);\s*refuseBrokenBuild\(repo,out\);[^\n]*\n\s*return /);
  assert.deepEqual(checkModules(join(import.meta.dirname, '..'), BUNDLED, {browser: false}).faults, []);
});
