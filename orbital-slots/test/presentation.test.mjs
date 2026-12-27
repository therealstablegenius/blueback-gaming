import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const source = read('../src/index.template.html');
const built = read('../index.html');
const engine = read('../src/engine.js');

test('single-file rebuild preserves the entire current template and exact engine bytes', () => {
  assert.equal(source.split('/*__ENGINE__*/').length, 2);
  assert.equal(built, source.replace('/*__ENGINE__*/', () => engine));
});
test('desktop fit and privacy link are canonical source, not artifact-only edits', () => {
  assert.match(source, /html\.bb-wide \.wrap\s*\{[^}]+grid-template-columns:/);
  assert.match(source, /<main class="machine" data-fit data-fit-reserve-w="440" data-fit-end="\.betRow">/);
  assert.equal(source.match(/href="\/privacy\/orbital-slots"/g)?.length, 1);
});
test('neutral material layers and narrow label space are static; existing outcome selectors survive', () => {
  assert.match(source, /repeat\(5,minmax\(0,1fr\)\)/);
  assert.match(source, /@media \(max-width:360px\)\{\.cell \.g\{[^}]+\} \.cell \.n\{letter-spacing:0\}\}/);
  assert.match(source, /@media \(forced-colors:active\)/);
  assert.match(source, /\.cell\.win\{border-color:var\(--win\)/);
  assert.match(source, /\.cell\.scatter\{border-color:var\(--gold\)/);
  const materials=source.slice(source.indexOf('/* Original matte cabinet'),source.indexOf('  .cell.win'));
  assert.doesNotMatch(materials,/animation:|transition:|url\(/);
});
