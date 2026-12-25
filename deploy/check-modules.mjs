// Refuses a build whose game code cannot load: a stub, a cut-off file, a syntax error, an import of a file that
// isn't there, or an import of a name its file doesn't export. It is part of the build because every way of
// publishing the site runs the build, while Cloudflare's own Git build skips the tests: on December 24, 2026 it
// published a stub in place of truth-ave-core.js. Each file is parsed once and nothing is bundled or run.
import {parse} from 'acorn';
import {existsSync, readFileSync, readdirSync, rmSync, statSync} from 'node:fs';
import {join, relative, sep} from 'node:path';

const isCode = (f) => /\.m?js$/.test(f), nameOf = (n) => n.name ?? n.value;
const isFile = (f) => existsSync(f) && statSync(f).isFile();

/** The names a declaration or destructuring pattern creates. */
function bound(n) {
  if (!n) return [];
  if (n.type === 'Identifier') return [n.name];
  if (n.type === 'VariableDeclaration') return n.declarations.flatMap((d) => bound(d.id));
  if (n.type === 'ObjectPattern') return n.properties.flatMap((p) => bound(p.value || p.argument));
  if (n.type === 'ArrayPattern') return n.elements.flatMap(bound);
  if (n.type === 'AssignmentPattern') return bound(n.left);
  if (n.type === 'RestElement') return bound(n.argument);
  return bound(n.id); // function or class
}

/** Calls found(specifier) for each import('...') written with a plain string, at any depth. */
function dynamicImports(root, found) {
  const todo = [root];
  while (todo.length) {
    const n = todo.pop();
    if (n.type === 'ImportExpression' && typeof n.source.value === 'string') found(n.source.value);
    for (const k in n) { const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x?.type) todo.push(x); } else if (v?.type) todo.push(v); }
  }
}

/** A statement that does nothing. PLACEHOLDER_WILL_REPLACE on its own is legal JavaScript: a bare word. */
const isWord = (n) => n.type === 'ExpressionStatement' && n.expression.type === 'Identifier';
const isIdle = (n) => isWord(n) || n.type === 'EmptyStatement' || (n.type === 'ExpressionStatement' && n.expression.type === 'Literal')
  || (n.type === 'ExportNamedDeclaration' && !n.declaration && !n.source && !n.specifiers.length);

/** acorn recurses once per + and runs out of stack on the photo files, which join thousands of string lines. Browsers
 *  don't, so for those files only, "a" + (new line) "b" becomes one string continued over the line, and is read again. */
function read(code, options) {
  try { return parse(code, options); }
  catch (e) {
    if (!/stack/i.test(e.message)) throw e;
    return parse(code.replace(/(["'])[ \t]*\+[ \t]*\r?\n[ \t]*\1/g, '\\\n').replace(/(["'])[ \t]*\r?\n[ \t]*\+[ \t]*\1/g, '\\\n'), options);
  }
}

/** What one file imports and exports: {imports: [{from, name}], exports: Set, stars: [from], classic, error}. */
export function readModule(code) {
  const options = {ecmaVersion: 'latest', sourceType: 'module'};
  let tree, classic = false;
  try { tree = read(code, options); }
  catch (e) { // some files are classic scripts, which allow a few things modules don't
    try { tree = read(code, {...options, sourceType: 'script'}); classic = true; } catch { return {error: 'syntax error, or the file is cut off: ' + e.message}; }
  }
  if (tree.body.every(isIdle)) return {error: 'no code in this file'};
  const word = tree.body.find(isWord);
  if (word) return {error: `stray word where code should be: ${word.expression.name}`};
  const imports = [], exports = new Set(), stars = [];
  for (const n of tree.body) {
    const from = n.source?.value;
    if (n.type === 'ImportDeclaration') {
      imports.push({from});
      for (const s of n.specifiers) if (s.type !== 'ImportNamespaceSpecifier') imports.push({from, name: s.type === 'ImportDefaultSpecifier' ? 'default' : nameOf(s.imported)});
    } else if (n.type === 'ExportAllDeclaration') {
      imports.push({from});
      if (n.exported) exports.add(nameOf(n.exported)); else stars.push(from);
    } else if (n.type === 'ExportDefaultDeclaration') exports.add('default');
    else if (n.type === 'ExportNamedDeclaration') {
      if (from !== undefined) imports.push({from});
      for (const s of n.specifiers) { exports.add(nameOf(s.exported)); if (from !== undefined) imports.push({from, name: nameOf(s.local)}); }
      for (const name of bound(n.declaration)) exports.add(name);
    }
  }
  dynamicImports(tree, (from) => imports.push({from}));
  return {imports, exports, stars, classic};
}

/** Checks the scripts in `paths` (files or folders inside `root`). `browser`: also refuse imports only a bundler can find,
 *  such as "three". Returns {files, faults}; each fault names the file and what is missing. */
export function checkModules(root, paths = ['.'], {browser = true} = {}) {
  const seen = new Map(), faults = new Set();
  const key = (file) => relative(root, file).split(sep).join('/');
  const read = (file) => {
    if (!seen.has(file)) seen.set(file, isFile(join(root, file)) ? isCode(file) ? readModule(readFileSync(join(root, file), 'utf8')) : {asset: true} : null);
    return seen.get(file);
  };
  /** The file an import means, as a path in root; null for another site or a package. */
  const locate = (from, file) => {
    if (!/^\.{0,2}\//.test(from) || from.startsWith('//')) return null;
    return decodeURIComponent(new URL(from, 'http://site/' + file).pathname).slice(1);
  };
  /** true, false, or undefined when a broken file in between makes it impossible to say. */
  const gives = (file, name, trail = new Set()) => {
    const m = read(file);
    if (!m || m.error || m.asset) return undefined;
    if (m.exports.has(name)) return true;
    if (name === 'default' || trail.has(file)) return false; // export * leaves the default out
    trail.add(file);
    let answer = false;
    for (const from of m.stars) {
      const next = locate(from, file), got = next === null ? undefined : gives(next, name, trail);
      if (got) return true;
      if (got === undefined) answer = undefined;
    }
    return answer;
  };
  for (const p of paths) {
    const at = join(root, p);
    if (!existsSync(at)) faults.add(`${p}: missing`);
    else if (isFile(at)) read(key(at));
    else for (const f of readdirSync(at, {recursive: true})) if (isCode(f) && isFile(join(at, f))) read(key(join(at, f)));
  }
  for (const [file, m] of seen) { // files found through an import join the end of this list
    if (!m || m.asset) continue;
    if (m.error) { faults.add(`${file}: ${m.error}`); continue; }
    for (const {from, name} of m.imports) {
      const target = locate(from, file);
      if (target === null) { if (browser && !/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(from)) faults.add(`${file}: imports "${from}", which a browser cannot find`); continue; }
      const t = read(target);
      if (!t) faults.add(`${file}: imports ${from}, which is not in the build`);
      else if (t.classic) faults.add(`${file}: imports ${from}, which is not valid as a module`);
      else if (name !== undefined && gives(target, name) === false) faults.add(`${file}: imports ${name} from ${from}, which does not export it`);
    }
  }
  return {files: [...seen.values()].filter((m) => m && !m.asset).length, faults: [...faults].sort()};
}

/** Code that is bundled into the site, so a fault in it can be hidden by the bundler. */
export const BUNDLED = ['graphics', 'engine/axiom/src', ...['postfx-src.js', 'gltf-src.js', 'i70-kit-src.js', 'chess-rules-src.js', 'prospect-core.js'].map((f) => 'axiom0-casino/floor/' + f)];

/** The last step of the build: throws, listing every fault, if any game code cannot load. */
export function refuseBrokenBuild(repo, out, bundled = BUNDLED) {
  const faults = [...checkModules(out).faults, ...checkModules(repo, bundled, {browser: false}).faults.map((f) => 'source ' + f)];
  if (faults.length) throw Error(`This build was refused, because some game code cannot load:\n  ${faults.join('\n  ')}`);
}

/** Runs build() and returns its result. If it throws, deletes `out`, so nothing can publish a partial site, and throws the
 *  same error. When the delete fails too, that is only a warning: the first error is the one to fix. */
export function orDelete(out, build, remove = rmSync) {
  try { return build(); }
  catch (e) {
    try { remove(out, {recursive: true, force: true}); } catch (x) { console.error(`Could not delete the failed build in ${out}: ${x.message}. Do not publish it.`); }
    throw e;
  }
}
