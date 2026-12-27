// This regression audits the exact explicit floor module pack without a full
// graphics build. It follows static and literal dynamic imports via the same
// parser used by the production build guard. No game code is executed.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {readModule} from './check-modules.mjs';
import {SIMKIT_FLOOR_FILES, SIMKIT_ROUTE_FILES} from './simkit-floor-files.mjs';

const FLOOR = join(import.meta.dirname, '..', 'axiom0-casino', 'floor');
const source = file => readFileSync(join(FLOOR, file), 'utf8');
const roots = new Set(['simkit-barber.js', 'court-cases.js', 'court-people.js', 'simkit-dynamics.js', 'simkit-rig.js', 'kc3d-simkit.js', 'kmkc-scenarios.js']);
const consumers = ['barber-chair.js', 'courtroom.js', 'diesel.js', 'kc-3d.js', 'kenworth-triples.js'];
// These are already staged by the existing assembler; Three is generated from the pinned dependency.
const leaves = new Set(['simkit-core.js', 'truth-ave-humans.js', 'kc-grid.js', 'kc-souls.js', 'three.module.js']);
const parse = file => {
  const result = readModule(source(file));
  assert.ok(!result.error, file + ': ' + result.error);
  return result;
};
const target = spec => spec.startsWith('./') ? spec.slice(2) : null;

test('SimKit packaging: consumer roots, transitive closure and named exports are shipped explicitly', () => {
  const staged = new Set(SIMKIT_FLOOR_FILES);
  assert.equal(staged.size, SIMKIT_FLOOR_FILES.length, 'no duplicate staging entries');
  for (const file of roots) assert.ok(staged.has(file), 'required root: ' + file);
  const seen = new Set(), pending = [...roots], parsed = new Map();
  const get = file => { if (!parsed.has(file)) parsed.set(file, parse(file)); return parsed.get(file); };
  const checkName = (file, edge, next) => {
    if (edge.name !== undefined && staged.has(next)) {
      assert.ok(get(next).exports.has(edge.name), file + ' imports missing ' + edge.name + ' from ' + next);
    }
  };
  const actualRoots = new Set();
  for (const file of consumers) for (const edge of get(file).imports) {
    const next = target(edge.from);
    if (!roots.has(next)) continue;
    actualRoots.add(next); checkName(file, edge, next);
  }
  assert.deepEqual([...actualRoots].sort(), [...roots].sort(), 'all seven roots are referenced by the real consumers');
  while (pending.length) {
    const file = pending.pop(); if (seen.has(file)) continue; seen.add(file);
    for (const edge of get(file).imports) {
      const next = target(edge.from);
      assert.ok(staged.has(next) || leaves.has(next), file + ' has unstaged dependency: ' + edge.from);
      checkName(file, edge, next);
      if (staged.has(next)) pending.push(next);
    }
  }
  assert.deepEqual([...seen].sort(), [...staged].sort(), 'no missing or unrelated SimKit modules');
});

test('SimKit packaging: the production assembler consumes the explicit pack, preflights source and copies it', () => {
  const build = readFileSync(new URL('./build-casino.mjs', import.meta.url), 'utf8');
  assert.ok(build.includes("import {SIMKIT_FLOOR_FILES, SIMKIT_ROUTE_FILES} from './simkit-floor-files.mjs';"));
  assert.ok(build.includes('floorFiles.push(...SIMKIT_FLOOR_FILES);'));
  assert.ok(build.includes('for(const name of floorFiles)if(!existsSync(join(floor,name)))throw Error'));
  assert.ok(build.includes('for(const name of floorFiles)cpSync(join(floor,name),join(target,name));'));
  for (const file of leaves) assert.ok(build.includes("'" + file + "'"), 'existing staged leaf: ' + file);
});

// Make the source integrity test a release gate and ensure a restored pack
// is copied to the matching sibling path rather than omitted from the build.
test('Discovery Flight: release gate requires recording inventory and assembler stages its restored voice pack', () => {
  const build = readFileSync(new URL('./build-casino.mjs', import.meta.url), 'utf8');
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.ok(pkg.scripts['test:release'].includes('test-discovery-narration.mjs'));
  assert.ok(build.includes("cpSync(join(floor,'discovery-voice'),join(target,'discovery-voice'),{recursive:true})"));
});

// Source route aliases are already registered; they must not resolve to a
// missing HTML file. Follow their real relative script/stylesheet references.
test('SimKit public routes: City Works and prison yard have a closed explicit asset pack', () => {
  const pack = new Set(SIMKIT_ROUTE_FILES), shared = new Set(SIMKIT_FLOOR_FILES);
  const entries = ['court-3d.html', 'dump-sim.html'];
  const registry = readFileSync(new URL('../src/site-assets.ts', import.meta.url), 'utf8');
  const build = readFileSync(new URL('./build-casino.mjs', import.meta.url), 'utf8');
  assert.ok(build.includes('floorFiles.push(...SIMKIT_ROUTE_FILES);'));
  for (const file of entries) assert.ok(registry.includes('/casino-floor/' + file), 'registered route: ' + file);
  assert.equal(pack.size, SIMKIT_ROUTE_FILES.length);
  const visited = new Set(), pending = [...entries];
  while (pending.length) {
    const file = pending.pop(); if (visited.has(file)) continue; visited.add(file);
    assert.ok(pack.has(file), 'missing route asset: ' + file);
    const code = source(file);
    const edges = file.endsWith('.html') ? [...code.matchAll(/(?:src|href)=["']([^"'/:]+\.(?:js|css))["']/g)].map(m => ({from: './' + m[1]}))
      : file.endsWith('.js') ? parse(file).imports : [];
    for (const edge of edges) {
      const next = target(edge.from);
      assert.ok(pack.has(next) || shared.has(next) || leaves.has(next), file + ' has unstaged route dependency: ' + edge.from);
      if (pack.has(next)) {
        pending.push(next);
        if (edge.name !== undefined) assert.ok(parse(next).exports.has(edge.name), file + ' missing export ' + edge.name + ' from ' + next);
      }
    }
  }
  assert.deepEqual([...visited].sort(), [...pack].sort(), 'only assets referenced by the two registered entry pages');
});
