// So `node --test reserve/test/` works: Node runs a folder's index.js, and this loads every test file beside it.
import {readdirSync} from 'node:fs';
for (const f of readdirSync(new URL('./', import.meta.url)).filter((x) => x.endsWith('.test.mjs')).sort()) await import(new URL(f, import.meta.url));
