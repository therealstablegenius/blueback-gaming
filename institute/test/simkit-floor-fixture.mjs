import { copyFileSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { after } from 'node:test';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const source = new URL('../../axiom0-casino/floor/', import.meta.url);

// The browser modules live under a CommonJS package. An isolated ESM directory
// retains their relative imports without adding a package boundary to production.
export function createFloorModuleLoader({ threeStub } = {}) {
  const folder = mkdtempSync(join(tmpdir(), 'blueback-simkit-test-'));
  after(() => rmSync(folder, { force: true, recursive: true }));
  writeFileSync(join(folder, 'package.json'), '{"type":"module"}\n');
  for (const name of readdirSync(source)) {
    if (/^simkit-.*\.js$/.test(name) || name === 'cdl-training-core.js') {
      copyFileSync(new URL(name, source), join(folder, name));
    }
  }
  if (threeStub !== undefined) {
    writeFileSync(join(folder, 'three.module.js'), threeStub);
  }
  return name => import(pathToFileURL(join(folder, name)).href);
}
